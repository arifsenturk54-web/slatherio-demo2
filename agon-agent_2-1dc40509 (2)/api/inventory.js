import supabase from './db-client.js';
import { cors, requireProfile } from './_auth.js';

export default async function handler(req, res) {
  cors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  try {
    const profile = await requireProfile(req, res);
    if (!profile) return;
    const { data: inv, error } = await supabase
      .from('inventory')
      .select('item_key, created_at')
      .eq('user_id', profile.id);
    if (error) throw error;
    const keys = (inv || []).map((i) => i.item_key);
    let items = [];
    if (keys.length) {
      const { data } = await supabase.from('market_items').select('*').in('item_key', keys);
      items = data || [];
    }
    return res.status(200).json(items);
  } catch (err) {
    console.error('inventory error:', err);
    res.status(500).json({ error: err.message });
  }
}
