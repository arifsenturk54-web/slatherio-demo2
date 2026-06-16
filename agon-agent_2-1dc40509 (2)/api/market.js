import supabase from './db-client.js';
import { cors, requireProfile, logTx } from './_auth.js';

export default async function handler(req, res) {
  cors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    // GET market list is public-ish but we still require login to know ownership
    if (req.method === 'GET') {
      const profile = await requireProfile(req, res);
      if (!profile) return;
      const { data: items, error } = await supabase
        .from('market_items')
        .select('*')
        .eq('active', true)
        .order('price_coin', { ascending: true });
      if (error) throw error;
      const { data: inv } = await supabase
        .from('inventory')
        .select('item_key')
        .eq('user_id', profile.id);
      const owned = new Set((inv || []).map((i) => i.item_key));
      const withOwnership = items.map((it) => ({ ...it, owned: owned.has(it.item_key) }));
      return res.status(200).json(withOwnership);
    }

    if (req.method === 'POST') {
      const profile = await requireProfile(req, res);
      if (!profile) return;
      const { item_key } = req.body;
      if (!item_key) return res.status(400).json({ error: 'Ürün belirtilmedi.' });

      const { data: item } = await supabase
        .from('market_items')
        .select('*')
        .eq('item_key', item_key)
        .eq('active', true)
        .maybeSingle();
      if (!item) return res.status(404).json({ error: 'Ürün bulunamadı.' });

      const { data: already } = await supabase
        .from('inventory')
        .select('id')
        .eq('user_id', profile.id)
        .eq('item_key', item_key)
        .maybeSingle();
      if (already) return res.status(400).json({ error: 'Bu ürüne zaten sahipsiniz.' });

      if (profile.balance_coin < item.price_coin) {
        return res.status(400).json({ error: 'Yetersiz oyun parası.' });
      }

      const newBalance = profile.balance_coin - item.price_coin;
      const { error: upErr } = await supabase
        .from('profiles')
        .update({ balance_coin: newBalance })
        .eq('id', profile.id);
      if (upErr) throw upErr;

      await supabase.from('inventory').insert({
        user_id: profile.id,
        item_key: item.item_key,
      });
      await logTx(profile.id, 'purchase', -item.price_coin, 0, `Satın alma: ${item.name}`);

      return res.status(200).json({ ok: true, balance_coin: newBalance });
    }

    res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('market error:', err);
    res.status(500).json({ error: err.message });
  }
}
