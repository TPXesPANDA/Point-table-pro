import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase.js';
import { subscribeStatus, getStatus } from '../lib/sync.js';
import { useAuth } from './AuthProvider.jsx';
import PlanBadge from '../plan/PlanBadge.jsx';
import AdminPanel from '../admin/AdminPanel.jsx';
import PlanSummary from '../plan/PlanSummary.jsx';

const LABEL = { saved: 'All changes saved', saving: 'Saving…', error: 'Save failed — retrying on next change' };

export default function AccountMenu() {
  const { user, profile, isAdmin, signOut, refreshProfile } = useAuth();
  const [open, setOpen] = useState(false);
  const [admin, setAdmin] = useState(false);
  const [sync, setSync] = useState(getStatus());
  const [name, setName] = useState(profile?.display_name || '');
  const [pw, setPw] = useState('');
  const [msg, setMsg] = useState('');

  useEffect(() => subscribeStatus(setSync), []);

  const initial = (profile?.display_name || user?.email || '?').trim()[0]?.toUpperCase();

  async function saveName() {
    const { error } = await supabase.from('profiles').update({ display_name: name.trim() || null }).eq('id', user.id);
    setMsg(error ? error.message : 'Name saved.');
    if (!error) refreshProfile();
  }
  async function changePw() {
    if (pw.length < 8) { setMsg('Password must be at least 8 characters.'); return; }
    const { error } = await supabase.auth.updateUser({ password: pw });
    setMsg(error ? error.message : 'Password updated.');
    if (!error) setPw('');
  }

  return (
    <div className="pt-account">
      {open && (
        <div className="pt-panel" role="dialog" aria-label="Account">
          <div className="pt-who">
            <b>{profile?.display_name || 'Your account'}</b>
            <span>{user?.email}</span>
            {profile?.role !== 'user' && <em>{profile.role.replace('_', ' ')}</em>}
          </div>
          <div className={`pt-sync ${sync}`}>{LABEL[sync]}</div>
          <PlanSummary />

          <label>Display name
            <span className="pt-inline"><input value={name} maxLength={60} onChange={(e) => setName(e.target.value)} />
              <button className="pt-btn sm" onClick={saveName}>Save</button></span>
          </label>
          <label>New password
            <span className="pt-inline"><input type="password" value={pw} minLength={8} autoComplete="new-password" onChange={(e) => setPw(e.target.value)} />
              <button className="pt-btn sm" onClick={changePw}>Update</button></span>
          </label>
          {msg && <div className="pt-msg ok">{msg}</div>}
          {isAdmin && <button className="pt-btn" onClick={() => { setAdmin(true); setOpen(false); }}>Admin panel</button>}
          <button className="pt-btn ghost" onClick={signOut}>Sign out</button>
        </div>
      )}
      <div className="pt-acctrow">
        <button className={`pt-avatar ${sync}`} onClick={() => setOpen((o) => !o)} aria-label="Account menu" title={LABEL[sync]}>{initial}</button>
        <PlanBadge />
      </div>
      {admin && <AdminPanel onClose={() => setAdmin(false)} />}
    </div>
  );
}
