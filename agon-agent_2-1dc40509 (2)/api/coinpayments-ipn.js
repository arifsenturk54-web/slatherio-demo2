import crypto from 'crypto';
import supabase from './db-client.js';
import { cors, logTx, getSetting } from './_auth.js';

// CoinPayments IPN webhook. Automatically credits user balance when payment is confirmed.
export const config = { api: { bodyParser: false } };

async function readRaw(req) {
  return new Promise((resolve) => {
    let data = '';
    req.on('data', (c) => (data += c));
    req.on('end', () => resolve(data));
  });
}

function parseForm(raw) {
  const params = new URLSearchParams(raw);
  const obj = {};
  for (const [k, v] of params.entries()) obj[k] = v;
  return obj;
}

export default async function handler(req, res) {
  cors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).send('Method not allowed');

  try {
    const raw = await readRaw(req);
    const data = parseForm(raw);

    const ipnSecret = await getSetting('cp_ipn_secret', '');
    const merchantId = await getSetting('cp_merchant_id', '');

    // Verify HMAC if secret configured
    if (ipnSecret) {
      const hmacHeader = req.headers['hmac'];
      const calc = crypto.createHmac('sha512', ipnSecret).update(raw).digest('hex');
      if (!hmacHeader || hmacHeader !== calc) {
        console.warn('IPN HMAC mismatch');
        return res.status(403).send('HMAC mismatch');
      }
    }
    if (merchantId && data.merchant && data.merchant !== merchantId) {
      return res.status(403).send('Merchant mismatch');
    }

    let custom = {};
    try { custom = JSON.parse(data.custom || '{}'); } catch {}
    const depositId = custom.deposit_id;
    const status = parseInt(data.status, 10);

    if (!depositId) return res.status(200).send('No deposit ref');

    const { data: dep } = await supabase.from('deposits').select('*').eq('id', depositId).maybeSingle();
    if (!dep) return res.status(200).send('Deposit not found');
    if (dep.status === 'completed') return res.status(200).send('Already completed');

    // status >= 100 or == 2 means complete/confirmed in CoinPayments
    if (status >= 100 || status === 2) {
      const { data: profile } = await supabase.from('profiles').select('*').eq('id', dep.user_id).maybeSingle();
      if (profile) {
        const credited = Number(data.amount1 || dep.amount_usd);
        const newReal = Number(profile.balance_real) + credited;
        await supabase.from('profiles').update({ balance_real: newReal }).eq('id', profile.id);
        await supabase.from('deposits').update({ status: 'completed', meta: { ...dep.meta, ipn: data } }).eq('id', dep.id);
        await logTx(profile.id, 'deposit', 0, credited, `Kripto yatırma onaylandı (${dep.currency})`);
      }
    } else if (status < 0) {
      await supabase.from('deposits').update({ status: 'cancelled', meta: { ...dep.meta, ipn: data } }).eq('id', dep.id);
    } else {
      await supabase.from('deposits').update({ status: 'processing', meta: { ...dep.meta, ipn: data } }).eq('id', dep.id);
    }

    return res.status(200).send('IPN OK');
  } catch (err) {
    console.error('IPN error:', err);
    return res.status(500).send('error');
  }
}
