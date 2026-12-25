import { useEffect, useRef, useState } from 'react';
import Editor from './Editor.jsx';
import GuestLayer from './auth/GuestLayer.jsx';
import './auth/auth.css';
import { AuthProvider, useAuth } from './auth/AuthProvider.jsx';
import SyncGate from './auth/SyncGate.jsx';
import AccountMenu from './auth/AccountMenu.jsx';
import Notice from './auth/Notice.jsx';
import PlanProvider from './plan/PlanProvider.jsx';
import { configured, supabase } from './lib/supabase.js';
import { clearLocalData } from './lib/sync.js';

function Gate() {
  const { session, profile, loading, isAdmin, signOut, refreshProfile } = useAuth();
  const [maint, setMaint] = useState(null);
  const uid = session?.user?.id;

  useEffect(() => {
    if (!uid) return;
    supabase.from('site_settings').select('value').eq('key', 'maintenance').maybeSingle()
      .then(({ data }) => setMaint(data?.value || { enabled: false }), () => setMaint({ enabled: false }));
  }, [uid]);

  // Was this page started as a visitor (no session) or as a signed-in user?
  const bootedAsGuest = useRef(null);
  if (bootedAsGuest.current === null && !loading) bootedAsGuest.current = !session;

  useEffect(() => {
    if (loading || bootedAsGuest.current === null) return;
    // Visitor just signed in: restart so the editor loads that account's data.
    if (session && bootedAsGuest.current) window.location.reload();
    // Signed out elsewhere while using the editor: wipe the local copy and restart as a visitor.
    if (!session && !bootedAsGuest.current) { clearLocalData(); window.location.reload(); }
  }, [loading, session]);

  if (loading) return <Notice title="Loading…" />;
  // Everyone can browse the themes; the guard asks for sign-in as soon as they try to use one.
  if (!session) return (<><Editor /><GuestLayer /></>);
  if (bootedAsGuest.current) return <Notice title="Signing you in…" />;
  const out = <button className="pt-btn ghost" onClick={signOut}>Sign out</button>;
  if (!profile) return <Notice title="Couldn't load your account" actions={<><button className="pt-btn" onClick={refreshProfile}>Try again</button>{out}</>}>Please check your connection and try again.</Notice>;
  if (profile.banned) return <Notice title="Account banned" actions={out}>This account has been banned{profile.ban_reason ? `: ${profile.ban_reason}` : '.'} Contact the site administrator if you think this is a mistake.</Notice>;
  if (profile.status === 'suspended') return <Notice title="Account suspended" actions={out}>Your account has been suspended. Contact the site administrator if you think this is a mistake.</Notice>;
  if (maint === null) return <Notice title="Loading…" />;
  if (maint.enabled && !isAdmin) return <Notice title="Down for maintenance" actions={out}>{maint.message}</Notice>;

  return (
    <SyncGate userId={uid}>
      <PlanProvider>
        <Editor />
        <AccountMenu />
      </PlanProvider>
    </SyncGate>
  );
}

export default function App() {
  if (!configured) {
    return <Notice title="Backend not configured">Copy .env.example to .env, fill in VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY, then restart the dev server.</Notice>;
  }
  return <AuthProvider><Gate /></AuthProvider>;
}
