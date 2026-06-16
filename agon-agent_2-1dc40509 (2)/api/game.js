import supabase from './db-client.js';
import { cors, requireProfile, logTx, getSetting } from './_auth.js';

// Handles starting a game (pays entry fee) and ending a game (awards coins with anti-cheat checks)
export default async function handler(req, res) {
  cors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    const profile = await requireProfile(req, res);
    if (!profile) return;

    const action = req.body?.action || req.query?.action;

    if (req.method === 'POST' && action === 'start') {
      const entryFee = Number(await getSetting('entry_fee_coin', 100));
      if (profile.balance_coin < entryFee) {
        return res.status(400).json({ error: `Giriş ücreti için yeterli oyun paranız yok (${entryFee} coin gerekli).` });
      }
      // Close any stale open sessions
      await supabase
        .from('game_sessions')
        .update({ status: 'abandoned', ended_at: new Date().toISOString() })
        .eq('user_id', profile.id)
        .eq('status', 'active');

      const newBalance = profile.balance_coin - entryFee;
      await supabase.from('profiles').update({ balance_coin: newBalance }).eq('id', profile.id);

      const { data: session, error } = await supabase
        .from('game_sessions')
        .insert({
          user_id: profile.id,
          entry_fee: entryFee,
          status: 'active',
          food_eaten: 0,
          coins_earned: 0,
          started_at: new Date().toISOString(),
        })
        .select()
        .single();
      if (error) throw error;
      await logTx(profile.id, 'game_entry', -entryFee, 0, 'Oyun giriş ücreti');

      const coinPerFood = Number(await getSetting('coin_per_food', 5));
      return res.status(200).json({ session_id: session.id, balance_coin: newBalance, entry_fee: entryFee, coin_per_food: coinPerFood });
    }

    if (req.method === 'POST' && action === 'end') {
      const { session_id, food_eaten, duration_ms, outcome } = req.body;
      if (!session_id) return res.status(400).json({ error: 'Oturum bulunamadı.' });
      const died = outcome === 'death';

      const { data: session } = await supabase
        .from('game_sessions')
        .select('*')
        .eq('id', session_id)
        .eq('user_id', profile.id)
        .maybeSingle();
      if (!session) return res.status(404).json({ error: 'Oturum bulunamadı.' });
      if (session.status !== 'active') {
        return res.status(400).json({ error: 'Oturum zaten kapalı.' });
      }

      const reportedFood = Math.max(0, Math.floor(Number(food_eaten) || 0));
      const dur = Math.max(1000, Number(duration_ms) || 1000);
      const coinPerFood = Number(await getSetting('coin_per_food', 5));

      // ===== ANTI-CHEAT CHECKS =====
      const flags = [];
      const maxFoodPerSecond = Number(await getSetting('max_food_per_second', 12));
      const seconds = dur / 1000;
      const foodRate = reportedFood / seconds;
      let validFood = reportedFood;
      let flagged = false;

      // 1. Impossible eating rate
      if (foodRate > maxFoodPerSecond) {
        flagged = true;
        flags.push(`Aşırı yüksek yeme hızı: ${foodRate.toFixed(1)}/sn (limit ${maxFoodPerSecond})`);
        // cap to plausible amount
        validFood = Math.floor(maxFoodPerSecond * seconds);
      }
      // 2. Absurd absolute amount in short game
      const hardCap = Number(await getSetting('max_food_per_session', 5000));
      if (reportedFood > hardCap) {
        flagged = true;
        flags.push(`Tek oturumda imkansız yem sayısı: ${reportedFood}`);
        validFood = Math.min(validFood, hardCap);
      }
      // 3. Too-short duration with food
      if (dur < 1500 && reportedFood > 5) {
        flagged = true;
        flags.push('Çok kısa sürede şüpheli yem sayısı.');
        validFood = Math.min(validFood, 5);
      }

      // On death the player forfeits ALL earnings from this round.
      const coinsEarned = died ? 0 : validFood * coinPerFood;
      const newBalance = profile.balance_coin + coinsEarned;

      let status;
      if (died) status = flagged ? 'died_flagged' : 'died';
      else status = flagged ? 'flagged' : 'completed';

      await supabase
        .from('game_sessions')
        .update({
          status,
          food_eaten: validFood,
          reported_food: reportedFood,
          coins_earned: coinsEarned,
          duration_ms: Math.floor(dur),
          ended_at: new Date().toISOString(),
        })
        .eq('id', session_id);

      if (coinsEarned > 0) {
        await supabase.from('profiles').update({ balance_coin: newBalance }).eq('id', profile.id);
        await logTx(profile.id, 'game_reward', coinsEarned, 0, `Oyun ödülü: ${validFood} yem`);
      } else if (died) {
        await logTx(profile.id, 'game_death', 0, 0, `Öldün — ${validFood} yemlik kazanç kaybedildi`);
      }

      if (flagged) {
        await supabase.from('anticheat_logs').insert({
          user_id: profile.id,
          session_id,
          reason: flags.join(' | '),
          reported_food: reportedFood,
          accepted_food: validFood,
          duration_ms: Math.floor(dur),
        });
        // increment flag count
        await supabase
          .from('profiles')
          .update({ cheat_flags: (profile.cheat_flags || 0) + 1 })
          .eq('id', profile.id);
      }

      return res.status(200).json({
        ok: true,
        coins_earned: coinsEarned,
        valid_food: validFood,
        balance_coin: newBalance,
        flagged,
        died,
      });
    }

    res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('game error:', err);
    res.status(500).json({ error: err.message });
  }
}
