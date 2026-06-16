import supabase from './db-client.js';
import { cors, requireProfile } from './_auth.js';

// Saves extended personal info collected at sign-up (and lets the user view/update it).
export default async function handler(req, res) {
  cors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    const profile = await requireProfile(req, res);
    if (!profile) return;

    if (req.method === 'GET') {
      const { data, error } = await supabase
        .from('user_details')
        .select('*')
        .eq('id', profile.id)
        .maybeSingle();
      if (error) throw error;
      return res.status(200).json(data || {});
    }

    if (req.method === 'POST' || req.method === 'PUT') {
      const { full_name, phone, country, city, date_of_birth, username } = req.body || {};

      // Optionally update the public username on the profile too
      if (typeof username === 'string' && username.trim()) {
        await supabase
          .from('profiles')
          .update({ username: username.trim().slice(0, 24) })
          .eq('id', profile.id);
      }

      const row = {
        id: profile.id,
        full_name: (full_name || '').toString().slice(0, 80) || null,
        phone: (phone || '').toString().slice(0, 32) || null,
        country: (country || '').toString().slice(0, 60) || null,
        city: (city || '').toString().slice(0, 60) || null,
        date_of_birth: (date_of_birth || '').toString().slice(0, 20) || null,
      };

      const { data: existing } = await supabase
        .from('user_details')
        .select('id')
        .eq('id', profile.id)
        .maybeSingle();

      if (existing) {
        const { error } = await supabase.from('user_details').update(row).eq('id', profile.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('user_details').insert(row);
        if (error) throw error;
      }
      return res.status(200).json({ ok: true });
    }

    res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('register-details error:', err);
    res.status(500).json({ error: err.message });
  }
}
