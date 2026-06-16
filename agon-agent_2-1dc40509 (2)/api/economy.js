import supabase from './db-client.js';
import { cors, requireProfile, logTx, getSetting } from './_auth.js';

// Convert game coins -> real balance using configured exchange rate.
export default async function handler(req, res) {
  cors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    const profile = await requireProfile(req, res);
    if (!profile) return;

    if (req.method === 'GET') {
      const coinPerUsd = Number(await getSetting('coin_per_usd', 1000));
      const entryFee = Number(await getSetting('entry_fee_coin', 100));
      const coinPerFood = Number(await getSetting('coin_per_food', 5));
      const minConvertCoin = Number(await getSetting('min_convert_coin', 5000));
      const minWithdrawUsd = Number(await getSetting('min_withdraw_usd', 10));
      const boostCost = Number(await getSetting('boost_food_cost_per_sec', 4));
      const minRealToCoin = Number(await getSetting('min_real_to_coin_usd', 1));
      const botAggression = Number(await getSetting('bot_aggression', 0.5));
      const botCount = Number(await getSetting('bot_count', 8));
      return res.status(200).json({ coin_per_usd: coinPerUsd, entry_fee_coin: entryFee, coin_per_food: coinPerFood, min_convert_coin: minConvertCoin, min_withdraw_usd: minWithdrawUsd, boost_food_cost_per_sec: boostCost, min_real_to_coin_usd: minRealToCoin, bot_aggression: botAggression, bot_count: botCount });
    }

    if (req.method === 'POST') {
      const direction = req.body?.direction === 'real_to_coin' ? 'real_to_coin' : 'coin_to_real';
      const coinPerUsd = Number(await getSetting('coin_per_usd', 1000));

      if (direction === 'coin_to_real') {
        // Game coins -> real balance
        const amt = Math.floor(Number(req.body.coin_amount) || 0);
        if (amt <= 0) return res.status(400).json({ error: 'Geçersiz miktar.' });
        const minConvertCoin = Number(await getSetting('min_convert_coin', 5000));
        if (amt < minConvertCoin) return res.status(400).json({ error: `En az ${minConvertCoin} coin dönüştürebilirsiniz.` });
        if (Number(profile.balance_coin) < amt) return res.status(400).json({ error: 'Yetersiz oyun parası.' });

        const usd = amt / coinPerUsd;
        const newCoin = Number(profile.balance_coin) - amt;
        const newReal = Number(profile.balance_real) + usd;
        const { error } = await supabase
          .from('profiles')
          .update({ balance_coin: newCoin, balance_real: newReal })
          .eq('id', profile.id);
        if (error) throw error;
        await logTx(profile.id, 'convert', -amt, usd, `${amt} coin -> $${usd.toFixed(2)}`);
        return res.status(200).json({ ok: true, balance_coin: newCoin, balance_real: newReal, usd, coins: amt });
      }

      // direction === 'real_to_coin' : real balance -> game coins
      const usd = Number(req.body.usd_amount) || 0;
      if (usd <= 0) return res.status(400).json({ error: 'Geçersiz miktar.' });
      const minRealToCoin = Number(await getSetting('min_real_to_coin_usd', 1));
      if (usd < minRealToCoin) return res.status(400).json({ error: `En az $${minRealToCoin} dönüştürebilirsiniz.` });
      // round to cents to avoid float dust
      const usdRounded = Math.round(usd * 100) / 100;
      if (Number(profile.balance_real) < usdRounded) return res.status(400).json({ error: 'Yetersiz gerçek bakiye.' });

      const coins = Math.floor(usdRounded * coinPerUsd);
      const newReal = Number(profile.balance_real) - usdRounded;
      const newCoin = Number(profile.balance_coin) + coins;
      const { error } = await supabase
        .from('profiles')
        .update({ balance_coin: newCoin, balance_real: newReal })
        .eq('id', profile.id);
      if (error) throw error;
      await logTx(profile.id, 'convert', coins, -usdRounded, `$${usdRounded.toFixed(2)} -> ${coins} coin`);
      return res.status(200).json({ ok: true, balance_coin: newCoin, balance_real: newReal, coins, usd: usdRounded });
    }

    res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('economy error:', err);
    res.status(500).json({ error: err.message });
  }
}
