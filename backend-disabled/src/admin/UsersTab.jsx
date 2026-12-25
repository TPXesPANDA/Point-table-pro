import { useCallback, useEffect, useMemo, useState } from 'react';
import { supabase } from '../lib/supabase.js';
import { LIMIT_DEFS, showLimit } from '../plan/limits.js';
import { ActivityList } from './ActivityTab.jsx';

const DAY = 86400000;
const fmtDate = (iso) => (iso ? new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : '—');
const daysLeft = (iso) => Math.ceil((new Date(iso).getTime() - Date.now()) / DAY);

export default function UsersTab({ call, isSuper, user, setErr }) {
  const [rows, setRows] = useState(null);
  const [plans, setPlans] = useState([]);
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState('all');
  const [open, setOpen] = useState(null);

  const load = useCallback(async () => {
    const d = await call('admin_users', {});
    if (d) setRows(d);
  }, [call]);
  useEffect(() => {
    load();
    supabase.from('plans').select('*').order('sort').then(({ data }) => setPlans(data || []));
  }, [load]);

  // run an admin function, then refresh the list
  const act = useCallback(async (fn, args, done) => { const r = await call(fn, args, done); if (r) await load(); return r; }, [call, load]);

  const shown = useMemo(() => (rows || []).filter((r) => {
    const flag = r.banned ? 'banned' : r.status === 'suspended' ? 'suspended' : r.state;
    if (filter !== 'all' && flag !== filter) return false;
    const t = q.trim().toLowerCase();
    return !t || r.email.toLowerCase().includes(t) || (r.display_name || '').toLowerCase().includes(t);
  }), [rows, q, filter]);

  return (
    <>
      <div className="pt-row">
        <input placeholder="Search email or name" value={q} onChange={(e) => setQ(e.target.value)} />
        <select value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="all">All</option><option value="trial">Trial</option><option value="pro">Pro</option><option value="free">Free</option>
          <option value="admin">Admins</option><option value="suspended">Suspended</option><option value="banned">Banned</option>
        </select>
      </div>
      {rows === null && <p className="pt-muted">Loading…</p>}
      <div className="pt-ulist">
        {shown.map((r) => {
          const flag = r.banned ? 'banned' : r.status === 'suspended' ? 'suspended' : r.state;
          return (
            <div key={r.id} className={`pt-u ${r.status === 'suspended' ? 'sus' : ''}`}>
              <button className="pt-uhead" onClick={() => setOpen(open === r.id ? null : r.id)}>
                <span className="pt-uname"><b>{r.display_name || r.email}</b>{r.display_name && <small>{r.email}</small>}</span>
                <span className={`pt-chip ${flag === 'banned' || flag === 'suspended' ? 'sus' : flag}`}>{flag}</span>
              </button>
              {open === r.id && <UserEditor row={r} plans={plans} isSuper={isSuper} self={r.id === user.id} act={act} call={call} setErr={setErr} />}
            </div>
          );
        })}
        {rows && !shown.length && <p className="pt-muted">No users match.</p>}
      </div>
    </>
  );
}

function UserEditor({ row, plans, isSuper, self, act, call }) {
  const id = row.id;
  const ov = row.limit_overrides || {};
  const eff = row.limits || {};
  const st = row.stats || {};
  const [vals, setVals] = useState(() => Object.fromEntries(LIMIT_DEFS.map(([k]) => [k, ov[k] == null ? '' : String(ov[k])])));
  const [prem, setPrem] = useState(ov.premium_themes == null ? 'default' : String(ov.premium_themes));
  const [note, setNote] = useState(row.admin_note || '');
  const [days, setDays] = useState('7');
  const [planId, setPlanId] = useState(row.plan_id || plans.find((p) => p.active)?.id || '');
  const [customDays, setCustomDays] = useState('');
  const [rec, setRec] = useState(true);
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState('');
  const [ref, setRef] = useState('');
  const [reason, setReason] = useState('');
  const [log, setLog] = useState(null);
  const chosen = plans.find((p) => p.id === planId);
  const isAdminRole = row.role !== 'user';
  const lifetime = row.plan_until && daysLeft(row.plan_until) > 3650;

  function saveLimits() {
    const o = {};
    LIMIT_DEFS.forEach(([k]) => { const v = vals[k].trim(); if (v !== '' && !isNaN(+v)) o[k] = Math.max(-1, Math.floor(+v)); });
    if (prem !== 'default') o.premium_themes = prem === 'true';
    act('admin_set_limits', { target: id, p_limits: o }, 'Limits saved');
  }

  function grant() {
    if (!chosen) return;
    const d = customDays.trim() ? Math.max(1, Math.floor(+customDays) || 1) : null;
    const amt = rec ? (amount.trim() === '' ? +chosen.price : +amount) : null;
    act('admin_grant_plan', {
      target: id, p_plan: chosen.id, p_days: d, p_amount: amt, p_currency: chosen.currency,
      p_method: method.trim() || null, p_reference: ref.trim() || null, p_note: null,
    }, `${chosen.name} activated`);
  }

  return (
    <div className="pt-uedit">
      <div className="pt-facts">
        <span>Joined {fmtDate(row.created_at)}</span><span>Last seen {fmtDate(row.last_seen_at)}</span>
        <span>Trial {daysLeft(row.trial_ends_at) > 0 ? `ends ${fmtDate(row.trial_ends_at)} (${daysLeft(row.trial_ends_at)}d left)` : 'ended'}</span>
        <span>Plan: {row.plan_until && daysLeft(row.plan_until) > 0 ? `${row.plan_name || 'Pro'} until ${lifetime ? 'lifetime' : fmtDate(row.plan_until)}` : 'none'}</span>
        <span>Paid total: {row.paid_total}</span>
      </div>
      <div className="pt-meters">
        {[
          ['Tournaments', st.tournaments, eff.max_tournaments], ['Max teams in one', st.max_teams, eff.max_teams],
          ['Max players in one', st.max_players, eff.max_players], ['Custom themes', st.custom_themes, eff.max_custom_themes],
          ['Exports this month', row.exports_month, eff.exports_per_month], ['Uploads this month', row.uploads_month, eff.uploads_per_month],
        ].map(([l, u, m]) => <span key={l}>{l}: <b>{u ?? 0}</b> / {showLimit(m)}</span>)}
      </div>
      {isAdminRole && <p className="pt-muted">Admins are never limited. Plan controls apply if this account becomes a normal user.</p>}

      <h4>Subscription</h4>
      <div className="pt-row">
        <select value={planId} onChange={(e) => setPlanId(e.target.value)}>
          {plans.map((p) => <option key={p.id} value={p.id} disabled={!p.active}>{p.name} · {p.price} {p.currency}{p.active ? '' : ' (off)'}</option>)}
        </select>
        <input type="number" min="1" placeholder={chosen?.duration_days ? `${chosen.duration_days} days` : 'days'} value={customDays} onChange={(e) => setCustomDays(e.target.value)} style={{ width: 110 }} />
      </div>
      <label className="pt-check"><input type="checkbox" checked={rec} onChange={(e) => setRec(e.target.checked)} /> Record a payment</label>
      {rec && (
        <div className="pt-row">
          <input type="number" min="0" step="0.01" placeholder={`Amount (${chosen?.price ?? ''})`} value={amount} onChange={(e) => setAmount(e.target.value)} />
          <input placeholder="Method (UPI, card…)" value={method} onChange={(e) => setMethod(e.target.value)} />
          <input placeholder="Reference" value={ref} onChange={(e) => setRef(e.target.value)} />
        </div>
      )}
      <div className="pt-row">
        <button className="pt-btn sm" disabled={!chosen} onClick={grant}>{row.plan_until && daysLeft(row.plan_until) > 0 ? 'Renew / extend plan' : 'Upgrade to plan'}</button>
        <button className="pt-btn sm ghost" onClick={() => window.confirm('Cancel the subscription? The account falls back to Free (or its remaining trial).') && act('admin_cancel_plan', { target: id }, 'Subscription cancelled')}>Cancel subscription</button>
        <button className="pt-btn sm ghost" onClick={() => window.confirm('Downgrade to Free now? This also ends the trial.') && act('admin_set_free', { target: id }, 'Moved to Free')}>Downgrade to Free</button>
      </div>

      <h4>Free trial</h4>
      <div className="pt-row">
        <input type="number" value={days} onChange={(e) => setDays(e.target.value)} aria-label="Days" style={{ width: 90 }} />
        <button className="pt-btn sm" onClick={() => act('admin_extend_trial', { target: id, p_days: Math.floor(+days) || 0 }, 'Trial updated')}>Extend trial (days)</button>
        <button className="pt-btn sm ghost" onClick={() => window.confirm('End this trial now?') && act('admin_cancel_trial', { target: id }, 'Trial cancelled')}>Cancel trial</button>
      </div>
      <p className="pt-muted">Use a negative number to shorten the trial.</p>

      <h4>Individual limits <small>blank = plan default · -1 = unlimited · 0 = none</small></h4>
      <div className="pt-limits">
        {LIMIT_DEFS.map(([k, label]) => (
          <label key={k}>{label}
            <input type="number" min="-1" placeholder={`default (${showLimit(eff[k])})`} value={vals[k]} onChange={(e) => setVals({ ...vals, [k]: e.target.value })} />
          </label>
        ))}
        <label>Premium themes
          <select value={prem} onChange={(e) => setPrem(e.target.value)}>
            <option value="default">Plan default</option><option value="true">Allowed</option><option value="false">Blocked</option>
          </select>
        </label>
      </div>
      <div className="pt-row">
        <button className="pt-btn sm" onClick={saveLimits}>Save limits</button>
        <button className="pt-btn sm ghost" onClick={() => act('admin_set_limits', { target: id, p_limits: {} }, 'Limits cleared')}>Clear individual limits</button>
      </div>

      <h4>Account</h4>
      <label>Private note
        <span className="pt-inline"><input value={note} maxLength={300} placeholder="e.g. paid via UPI 18 Dec" onChange={(e) => setNote(e.target.value)} />
          <button className="pt-btn sm" onClick={() => act('admin_set_note', { target: id, p_note: note }, 'Note saved')}>Save</button></span>
      </label>
      {!self && (
        <>
          <div className="pt-row">
            {row.banned
              ? <button className="pt-btn sm" onClick={() => act('admin_set_status', { target: id, p_action: 'unban' }, 'Unbanned')}>Unban</button>
              : row.status === 'active'
                ? <button className="pt-btn sm danger" onClick={() => window.confirm(`Suspend ${row.email}?`) && act('admin_set_status', { target: id, p_action: 'suspend' }, 'Suspended')}>Suspend</button>
                : <button className="pt-btn sm" onClick={() => act('admin_set_status', { target: id, p_action: 'activate' }, 'Activated')}>Activate</button>}
            {isSuper && (
              <select value={row.role} onChange={(e) => window.confirm(`Change role to ${e.target.value}?`) && act('admin_set_role', { target: id, p_role: e.target.value }, 'Role changed')}>
                <option value="user">User</option><option value="admin">Admin</option><option value="super_admin">Super admin</option>
              </select>
            )}
          </div>
          {!row.banned && (
            <div className="pt-row">
              <input placeholder="Ban reason (shown to the user)" value={reason} onChange={(e) => setReason(e.target.value)} />
              <button className="pt-btn sm danger" onClick={() => window.confirm(`Ban ${row.email}? They will be locked out.`) && act('admin_set_status', { target: id, p_action: 'ban', p_reason: reason }, 'Banned')}>Ban</button>
            </div>
          )}
          {row.banned && row.ban_reason && <p className="pt-muted">Ban reason: {row.ban_reason}</p>}
        </>
      )}

      <h4>Activity</h4>
      {log === null
        ? <button className="pt-btn sm ghost" onClick={async () => setLog((await call('admin_activity', { p_user: id, p_limit: 40 })) || [])}>Show recent activity</button>
        : <ActivityList rows={log} />}
    </div>
  );
}
