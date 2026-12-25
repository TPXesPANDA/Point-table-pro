import { useCallback, useState } from 'react';
import { supabase } from '../lib/supabase.js';
import { useAuth } from '../auth/AuthProvider.jsx';
import OverviewTab from './OverviewTab.jsx';
import UsersTab from './UsersTab.jsx';
import PlansTab from './PlansTab.jsx';
import PaymentsTab from './PaymentsTab.jsx';
import ActivityTab from './ActivityTab.jsx';
import ThemesTab from './ThemesTab.jsx';
import SettingsTab from './SettingsTab.jsx';

const TABS = [['overview', 'Overview'], ['users', 'Users'], ['plans', 'Plans'], ['themes', 'Themes'], ['payments', 'Payments'], ['activity', 'Activity'], ['settings', 'Settings']];

// Admin panel shell. Every change goes through a database function that checks the caller's role again,
// so hiding this screen is only convenience — it is not what keeps the data safe.
export default function AdminPanel({ onClose }) {
  const { user, profile } = useAuth();
  const [tab, setTab] = useState('overview');
  const [err, setErr] = useState('');
  const [toast, setToast] = useState('');

  const say = useCallback((m) => { setToast(m); setTimeout(() => setToast(''), 2600); }, []);
  // call('admin_set_limits', {...}, 'Limits saved') → true on success
  const call = useCallback(async (fn, args, done) => {
    const { data, error } = await supabase.rpc(fn, args);
    if (error) { setErr(error.message); return null; }
    setErr(''); if (done) say(done);
    return data ?? true;
  }, [say]);

  const ctx = { user, isSuper: profile?.role === 'super_admin', say, setErr, call };

  return (
    <div className="pt-screen pt-admin" role="dialog" aria-label="Admin panel">
      <div className="pt-adm">
        <header>
          <h2>Admin panel</h2>
          <button className="pt-btn ghost sm" onClick={onClose}>Close</button>
        </header>
        <nav className="pt-tabs">
          {TABS.map(([k, label]) => <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{label}</button>)}
        </nav>
        {err && <div className="pt-msg err" onClick={() => setErr('')}>{err}</div>}
        {toast && <div className="pt-msg ok">{toast}</div>}
        {tab === 'overview' && <OverviewTab {...ctx} />}
        {tab === 'users' && <UsersTab {...ctx} />}
        {tab === 'plans' && <PlansTab {...ctx} />}
        {tab === 'themes' && <ThemesTab {...ctx} />}
        {tab === 'payments' && <PaymentsTab {...ctx} />}
        {tab === 'activity' && <ActivityTab {...ctx} />}
        {tab === 'settings' && <SettingsTab {...ctx} />}
      </div>
    </div>
  );
}
