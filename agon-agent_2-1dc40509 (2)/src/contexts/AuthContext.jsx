import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import supabase from '../lib/supabase';
import { apiGet, apiSend } from '../lib/api';

// If a user signed up with email confirmation, their extended details are
// stashed in localStorage and flushed once they have an active session.
async function flushPendingDetails() {
  const raw = localStorage.getItem('pending_details');
  if (!raw) return;
  try {
    const details = JSON.parse(raw);
    await apiSend('/api/register-details', 'POST', details);
    localStorage.removeItem('pending_details');
  } catch (e) {
    console.warn('pending details flush failed:', e.message);
  }
}

const AuthContext = createContext({ user: null, profile: null, loading: true, refreshProfile: () => {} });

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshProfile = useCallback(async () => {
    try {
      const p = await apiGet('/api/profile');
      setProfile(p);
      return p;
    } catch (e) {
      setProfile(null);
      return null;
    }
  }, []);

  useEffect(() => {
    let mounted = true;

    // Initial session check. We resolve `loading` as soon as we know whether a
    // session exists — the profile fetch happens in the background so the app
    // never gets stuck on the loading screen if the API is slow.
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!mounted) return;
      setUser(session?.user ?? null);
      setLoading(false);
      if (session?.user) {
        flushPendingDetails().finally(() => refreshProfile());
      }
    }).catch(() => { if (mounted) setLoading(false); });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, session) => {
      setUser(session?.user ?? null);
      setLoading(false);
      if (session?.user) {
        flushPendingDetails().finally(() => refreshProfile());
      } else {
        setProfile(null);
      }
    });

    // Safety net: never let the loading screen hang forever.
    const failsafe = setTimeout(() => { if (mounted) setLoading(false); }, 4000);

    return () => { mounted = false; clearTimeout(failsafe); subscription.unsubscribe(); };
  }, [refreshProfile]);

  return (
    <AuthContext.Provider value={{ user, profile, loading, refreshProfile, setProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
