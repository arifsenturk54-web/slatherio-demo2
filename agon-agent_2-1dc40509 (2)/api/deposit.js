import crypto from 'crypto';
import supabase from './db-client.js';
import { cors, requireProfile, getSetting } from './_auth.js';

// Creates a CoinPayments transaction for a real-money deposit.
function cpSign(payload, secret) {
  return crypto.createHmac('sha512', secret).update(payload).digest('hex');
}

export default async function handler(req, res) {
  cors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    const profile = await requireProfile(req, res);
    if (!profile) return;

    if (req.method === 'POST') {
      const { amount_usd, currency } = req.body;
      const amt = Number(amount_usd) || 0;
      if (amt < 1) return res.status(400).json({ error: 'En az $1 yatırabilirsiniz.' });
      const coin = (currency || 'USDT.TRC20').toString();

      const publicKey = await getSetting('cp_public_key', '');
      const privateKey = await getSetting('cp_private_key', '');
      const merchantEmail = await getSetting('cp_merchant_email', '');

      // create internal deposit record first
      const { data: dep, error: depErr } = await supabase
        .from('deposits')
        .insert({
          user_id: profile.id,
          amount_usd: amt,
          currency: coin,
          status: 'created',
        })
        .select()
        .single();
      if (depErr) throw depErr;

      if (!publicKey || !privateKey) {
        // Sandbox / not configured: return a record marked awaiting manual config
        await supabase.from('deposits').update({ status: 'unconfigured' }).eq('id', dep.id);
        return res.status(200).json({
          configured: false,
          deposit_id: dep.id,
          message:
            'CoinPayments API bilgileri admin panelinden henüz girilmemiş. Talep kaydedildi; yönetici manuel onaylayabilir.',
        });
      }

      // Build CoinPayments create_transaction request
      const ipnUrl = `${req.headers.origin || 'https://' + req.headers.host}/api/coinpayments-ipn`;
      const params = new URLSearchParams({
        version: '1',
        cmd: 'create_transaction',
        key: publicKey,
        amount: amt.toString(),
        currency1: 'USD',
        currency2: coin,
        buyer_email: profile.email || merchantEmail || 'noemail@example.com',
        item_name: `Bakiye yükleme - ${profile.username}`,
        custom: JSON.stringify({ deposit_id: dep.id, user_id: profile.id }),
        ipn_url: ipnUrl,
        format: 'json',
      });
      const body = params.toString();
      const hmac = cpSign(body, privateKey);

      let cpData;
      try {
        const cpRes = await fetch('https://www.coinpayments.net/api.php', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
            HMAC: hmac,
          },
          body,
        });
        cpData = await cpRes.json();
      } catch (e) {
        await supabase.from('deposits').update({ status: 'error', meta: { error: String(e) } }).eq('id', dep.id);
        return res.status(502).json({ error: 'CoinPayments API\'ye ulaşılamadı.' });
      }

      if (cpData.error && cpData.error !== 'ok') {
        await supabase.from('deposits').update({ status: 'error', meta: cpData }).eq('id', dep.id);
        return res.status(400).json({ error: `CoinPayments hatası: ${cpData.error}` });
      }

      await supabase
        .from('deposits')
        .update({
          status: 'pending',
          cp_txn_id: cpData.result?.txn_id || null,
          pay_address: cpData.result?.address || null,
          pay_amount: cpData.result?.amount || null,
          checkout_url: cpData.result?.checkout_url || null,
          qrcode_url: cpData.result?.qrcode_url || null,
          meta: cpData.result || {},
        })
        .eq('id', dep.id);

      return res.status(200).json({
        configured: true,
        deposit_id: dep.id,
        txn_id: cpData.result?.txn_id,
        address: cpData.result?.address,
        amount: cpData.result?.amount,
        checkout_url: cpData.result?.checkout_url,
        qrcode_url: cpData.result?.qrcode_url,
        confirms_needed: cpData.result?.confirms_needed,
        timeout: cpData.result?.timeout,
      });
    }

    if (req.method === 'GET') {
      const { data, error } = await supabase
        .from('deposits')
        .select('*')
        .eq('user_id', profile.id)
        .order('id', { ascending: false })
        .limit(50);
      if (error) throw error;
      return res.status(200).json(data);
    }

    res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('deposit error:', err);
    res.status(500).json({ error: err.message });
  }
}
