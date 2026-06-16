import supabase from './db-client.js';
import { cors, requireProfile, logTx, getSetting } from './_auth.js';

export default async function handler(req, res) {
  cors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    const profile = await requireProfile(req, res);
    if (!profile) return;

    if (req.method === 'GET') {
      const { data, error } = await supabase
        .from('withdrawals')
        .select('*')
        .eq('user_id', profile.id)
        .order('id', { ascending: false });
      if (error) throw error;
      return res.status(200).json(data);
    }

    if (req.method === 'POST') {
      const { amount_usd, currency, address } = req.body;
      const amt = Number(amount_usd) || 0;
      const minWithdrawUsd = Number(await getSetting('min_withdraw_usd', 10));
      if (amt < minWithdrawUsd) return res.status(400).json({ error: `En az $${minWithdrawUsd} çekebilirsiniz.` });
      if (!currency || !address) return res.status(400).json({ error: 'Para birimi ve cüzdan adresi gerekli.' });
      if (Number(profile.balance_real) < amt) return res.status(400).json({ error: 'Yetersiz gerçek bakiye.' });

      // create the withdrawal record first; only deduct funds if it succeeds
      const { data, error } = await supabase
        .from('withdrawals')
        .insert({
          user_id: profile.id,
          amount_usd: amt,
          currency,
          address,
          status: 'pending',
        })
        .select()
        .single();
      if (error) throw error;

      // hold (deduct) the funds
      const newReal = Number(profile.balance_real) - amt;
      const { error: balErr } = await supabase.from('profiles').update({ balance_real: newReal }).eq('id', profile.id);
      if (balErr) {
        // roll back the withdrawal record if we failed to hold funds
        await supabase.from('withdrawals').delete().eq('id', data.id);
        throw balErr;
      }
      await logTx(profile.id, 'withdraw_request', 0, -amt, `Çekim talebi: $${amt} (${currency})`);
      return res.status(200).json({ ok: true, withdrawal: data, balance_real: newReal });
    }

    res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('withdrawals error:', err);
    res.status(500).json({ error: err.message });
  }
}
