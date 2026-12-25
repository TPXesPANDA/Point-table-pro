import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { supabase, logActivity } from '../lib/supabase.js';
import { stopSync, clearLocalData } from '../lib/sync.js';

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

async function loadProfile(uid) {
  const { data } = await supabase.from('profiles').select('*').eq('id', uid).maybeSingle();
  if (data) supabase.from('profiles').update({ last_seen_at: new Date().toISOString() }).eq('id', uid).then(() => {}, () => {});
  return data;
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    let alive = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!alive) return;
      setSession(data.session);
      if (!data.session) setLoading(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s);
      if (!s) { setProfile(null); setLoading(false); }
    });
    return () => { alive = false; sub.subscription.unsubscribe(); };
  }, []);

  const uid = session?.user?.id;
  useEffect(() => {
    if (!uid) return;
    let alive = true;
    setLoading(true);
    loadProfile(uid).then((p) => { if (alive) { setProfile(p); setLoading(false); } },
                          () => { if (alive) { setProfile(null); setLoading(false); } });
    return () => { alive = false; };
  }, [uid, reloadTick]);

  const refreshProfile = useCallback(() => setReloadTick((t) => t + 1), []);

  const signIn = async (email, password) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    logActivity(data.user?.id, 'login');
  };

  const signUp = async (email, password, displayName) => {
    const { data, error } = await supabase.auth.signUp({
      email, password, options: { data: { display_name: displayName || '' } },
    });
    if (error) throw error;
    return { needsConfirmation: !data.session };
  };

  const resetPassword = async (email) => {
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin });
    if (error) throw error;
  };

  const signOut = async () => {
    try { await stopSync(); } catch (e) { /* keep going: signing out matters more */ }
    clearLocalData();               // nothing of this account stays on a shared browser
    await supabase.auth.signOut();
    window.location.reload();       // the editor's scripts only start once per page load
  };

  const isAdmin = profile && profile.status === 'active' && ['admin', 'super_admin'].includes(profile.role);

  return (
    <Ctx.Provider value={{ session, user: session?.user, profile, loading, isAdmin, signIn, signUp, signOut, resetPassword, refreshProfile }}>
      {children}
    </Ctx.Provider>
  );
}
