import supabase from './db-client.js';

export function cors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
}

// Returns the auth user (from token) or null
export async function getUser(req) {
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (!token) return null;
  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data?.user) return null;
  return data.user;
}

// Ensures a profile row exists for the auth user, returns the profile.
export async function ensureProfile(authUser) {
  if (!authUser) return null;
  let { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', authUser.id)
    .maybeSingle();

  if (!profile) {
    const username =
      authUser.user_metadata?.full_name ||
      authUser.user_metadata?.name ||
      (authUser.email ? authUser.email.split('@')[0] : 'player') +
        '_' + Math.floor(Math.random() * 9999);
    const { data: inserted } = await supabase
      .from('profiles')
      .insert({
        id: authUser.id,
        email: authUser.email || null,
        username,
        balance_real: 0,
        balance_coin: 1000,
        is_admin: false,
        is_banned: false,
        active_skin: 'default',
      })
      .select()
      .single();
    profile = inserted;
  }
  return profile;
}

export async function requireProfile(req, res) {
  const authUser = await getUser(req);
  if (!authUser) {
    res.status(401).json({ error: 'Unauthorized' });
    return null;
  }
  const profile = await ensureProfile(authUser);
  if (!profile) {
    res.status(401).json({ error: 'Profile not found' });
    return null;
  }
  if (profile.is_banned) {
    res.status(403).json({ error: 'Hesabınız engellenmiş.' });
    return null;
  }
  return profile;
}

export async function requireAdmin(req, res) {
  const profile = await requireProfile(req, res);
  if (!profile) return null;
  if (!profile.is_admin) {
    res.status(403).json({ error: 'Admin yetkisi gerekli.' });
    return null;
  }
  return profile;
}

export async function logTx(userId, type, coin, real, note) {
  await supabase.from('transactions').insert({
    user_id: userId,
    type,
    amount_coin: coin || 0,
    amount_real: real || 0,
    note: note || null,
  });
}

export async function getSetting(key, fallback) {
  const { data } = await supabase.from('settings').select('value').eq('key', key).maybeSingle();
  if (!data) return fallback;
  return data.value;
}
