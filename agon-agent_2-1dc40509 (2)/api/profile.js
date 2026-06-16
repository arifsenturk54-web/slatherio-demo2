import supabase from './db-client.js';
import { cors, requireProfile } from './_auth.js';

export default async function handler(req, res) {
  cors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    const profile = await requireProfile(req, res);
    if (!profile) return;

    if (req.method === 'GET') {
      return res.status(200).json(profile);
    }

    if (req.method === 'PUT') {
      const { username, active_skin } = req.body;
      const patch = {};
      if (typeof username === 'string' && username.trim()) patch.username = username.trim().slice(0, 24);
      if (typeof active_skin === 'string' && active_skin) {
        // verify ownership of skin (default always allowed)
        if (active_skin !== 'default') {
          const { data: owned } = await supabase
            .from('inventory')
            .select('id')
            .eq('user_id', profile.id)
            .eq('item_key', active_skin)
            .maybeSingle();
          if (!owned) return res.status(400).json({ error: 'Bu görünüme sahip değilsiniz.' });
        }
        patch.active_skin = active_skin;
      }
      const { data, error } = await supabase
        .from('profiles')
        .update(patch)
        .eq('id', profile.id)
        .select()
        .single();
      if (error) throw error;
      return res.status(200).json(data);
    }

    res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('profile error:', err);
    res.status(500).json({ error: err.message });
  }
}
