import supabase from './db-client.js';
import { cors, requireAdmin, logTx } from './_auth.js';

export default async function handler(req, res) {
  cors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    const admin = await requireAdmin(req, res);
    if (!admin) return;

    const resource = req.query.resource || req.body?.resource;

    // ---------- GET ----------
    if (req.method === 'GET') {
      if (resource === 'stats') {
        const [{ count: users }, { count: sessions }, { count: flagged }, { data: deps }, { data: wds }] = await Promise.all([
          supabase.from('profiles').select('*', { count: 'exact', head: true }),
          supabase.from('game_sessions').select('*', { count: 'exact', head: true }),
          supabase.from('profiles').select('*', { count: 'exact', head: true }).gt('cheat_flags', 0),
          supabase.from('deposits').select('amount_usd, status'),
          supabase.from('withdrawals').select('amount_usd, status'),
        ]);
        const totalDeposits = (deps || []).filter(d => d.status === 'completed').reduce((s, d) => s + Number(d.amount_usd), 0);
        const pendingWithdrawals = (wds || []).filter(w => w.status === 'pending').reduce((s, w) => s + Number(w.amount_usd), 0);
        return res.status(200).json({ users: users || 0, sessions: sessions || 0, flagged_users: flagged || 0, total_deposits: totalDeposits, pending_withdrawals: pendingWithdrawals });
      }
      if (resource === 'users') {
        const { data, error } = await supabase.from('profiles').select('*').order('created_at', { ascending: false }).limit(500);
        if (error) throw error;
        // attach extended personal details collected at sign-up
        const ids = (data || []).map((u) => u.id);
        let details = {};
        if (ids.length) {
          const { data: d } = await supabase.from('user_details').select('*').in('id', ids);
          for (const x of d || []) details[x.id] = x;
        }
        return res.status(200).json((data || []).map((u) => ({ ...u, details: details[u.id] || null })));
      }
      if (resource === 'withdrawals') {
        const { data, error } = await supabase.from('withdrawals').select('*').order('id', { ascending: false }).limit(500);
        if (error) throw error;
        const ids = [...new Set((data || []).map(d => d.user_id))];
        let names = {};
        if (ids.length) { const { data: p } = await supabase.from('profiles').select('id, username, email').in('id', ids); for (const x of p||[]) names[x.id] = x; }
        return res.status(200).json((data||[]).map(w => ({ ...w, user: names[w.user_id] })));
      }
      if (resource === 'deposits') {
        const { data, error } = await supabase.from('deposits').select('*').order('id', { ascending: false }).limit(500);
        if (error) throw error;
        const ids = [...new Set((data || []).map(d => d.user_id))];
        let names = {};
        if (ids.length) { const { data: p } = await supabase.from('profiles').select('id, username, email').in('id', ids); for (const x of p||[]) names[x.id] = x; }
        return res.status(200).json((data||[]).map(w => ({ ...w, user: names[w.user_id] })));
      }
      if (resource === 'anticheat') {
        const { data, error } = await supabase.from('anticheat_logs').select('*').order('id', { ascending: false }).limit(500);
        if (error) throw error;
        const ids = [...new Set((data || []).map(d => d.user_id))];
        let names = {};
        if (ids.length) { const { data: p } = await supabase.from('profiles').select('id, username').in('id', ids); for (const x of p||[]) names[x.id] = x; }
        return res.status(200).json((data||[]).map(w => ({ ...w, user: names[w.user_id] })));
      }
      if (resource === 'market') {
        const { data, error } = await supabase.from('market_items').select('*').order('id', { ascending: true });
        if (error) throw error;
        return res.status(200).json(data);
      }
      if (resource === 'settings') {
        const { data, error } = await supabase.from('settings').select('*');
        if (error) throw error;
        const obj = {};
        for (const s of data || []) obj[s.key] = s.value;
        return res.status(200).json(obj);
      }
      return res.status(400).json({ error: 'Unknown resource' });
    }

    // ---------- POST (actions) ----------
    if (req.method === 'POST') {
      const action = req.body.action;

      if (action === 'update_user') {
        const { user_id, patch } = req.body;
        const allowed = {};
        ['balance_coin', 'balance_real', 'is_admin', 'is_banned', 'username', 'cheat_flags'].forEach(k => {
          if (patch[k] !== undefined) allowed[k] = patch[k];
        });
        const { data, error } = await supabase.from('profiles').update(allowed).eq('id', user_id).select().single();
        if (error) throw error;
        return res.status(200).json(data);
      }

      if (action === 'adjust_balance') {
        const { user_id, coin, real, note } = req.body;
        const { data: p } = await supabase.from('profiles').select('*').eq('id', user_id).maybeSingle();
        if (!p) return res.status(404).json({ error: 'Kullanıcı yok' });
        const newCoin = Number(p.balance_coin) + (Number(coin) || 0);
        const newReal = Number(p.balance_real) + (Number(real) || 0);
        await supabase.from('profiles').update({ balance_coin: newCoin, balance_real: newReal }).eq('id', user_id);
        await logTx(user_id, 'admin_adjust', Number(coin)||0, Number(real)||0, note || 'Admin bakiye düzenleme');
        return res.status(200).json({ ok: true, balance_coin: newCoin, balance_real: newReal });
      }

      if (action === 'process_withdrawal') {
        const { withdrawal_id, approve, txid } = req.body;
        const { data: w } = await supabase.from('withdrawals').select('*').eq('id', withdrawal_id).maybeSingle();
        if (!w) return res.status(404).json({ error: 'Çekim yok' });
        if (w.status !== 'pending') return res.status(400).json({ error: 'Zaten işlenmiş.' });
        if (approve) {
          await supabase.from('withdrawals').update({ status: 'completed', txid: txid || null, processed_at: new Date().toISOString() }).eq('id', withdrawal_id);
          await logTx(w.user_id, 'withdraw_paid', 0, 0, `Çekim ödendi: $${w.amount_usd}`);
        } else {
          // refund held funds
          const { data: p } = await supabase.from('profiles').select('balance_real').eq('id', w.user_id).maybeSingle();
          if (p) await supabase.from('profiles').update({ balance_real: Number(p.balance_real) + Number(w.amount_usd) }).eq('id', w.user_id);
          await supabase.from('withdrawals').update({ status: 'rejected', processed_at: new Date().toISOString() }).eq('id', withdrawal_id);
          await logTx(w.user_id, 'withdraw_refund', 0, Number(w.amount_usd), 'Çekim reddedildi - iade');
        }
        return res.status(200).json({ ok: true });
      }

      if (action === 'approve_deposit') {
        // manual deposit confirmation
        const { deposit_id } = req.body;
        const { data: dep } = await supabase.from('deposits').select('*').eq('id', deposit_id).maybeSingle();
        if (!dep) return res.status(404).json({ error: 'Yatırma yok' });
        if (dep.status === 'completed') return res.status(400).json({ error: 'Zaten onaylı.' });
        const { data: p } = await supabase.from('profiles').select('balance_real').eq('id', dep.user_id).maybeSingle();
        if (p) await supabase.from('profiles').update({ balance_real: Number(p.balance_real) + Number(dep.amount_usd) }).eq('id', dep.user_id);
        await supabase.from('deposits').update({ status: 'completed' }).eq('id', deposit_id);
        await logTx(dep.user_id, 'deposit', 0, Number(dep.amount_usd), 'Manuel yatırma onayı');
        return res.status(200).json({ ok: true });
      }

      if (action === 'save_settings') {
        const { settings } = req.body;
        for (const [key, value] of Object.entries(settings)) {
          const { data: existing } = await supabase.from('settings').select('key').eq('key', key).maybeSingle();
          if (existing) await supabase.from('settings').update({ value: String(value) }).eq('key', key);
          else await supabase.from('settings').insert({ key, value: String(value) });
        }
        return res.status(200).json({ ok: true });
      }

      if (action === 'save_market_item') {
        const { item } = req.body;
        if (item.id) {
          const { data, error } = await supabase.from('market_items').update({
            name: item.name, description: item.description, price_coin: item.price_coin,
            color: item.color, color2: item.color2, pattern: item.pattern, rarity: item.rarity, active: item.active,
          }).eq('id', item.id).select().single();
          if (error) throw error;
          return res.status(200).json(data);
        } else {
          const { data, error } = await supabase.from('market_items').insert({
            item_key: item.item_key, name: item.name, description: item.description, price_coin: item.price_coin,
            color: item.color, color2: item.color2, pattern: item.pattern, rarity: item.rarity, active: item.active !== false,
          }).select().single();
          if (error) throw error;
          return res.status(200).json(data);
        }
      }

      return res.status(400).json({ error: 'Unknown action' });
    }

    res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('admin error:', err);
    res.status(500).json({ error: err.message });
  }
}
