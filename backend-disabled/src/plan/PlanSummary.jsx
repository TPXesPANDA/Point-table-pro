import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase.js';
import { usePlan } from './PlanProvider.jsx';
import { money } from './limits.js';

const fmt = (iso) => new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
const read = (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null') || {}; } catch { return {}; } };

function Meter({ label, used, max }) {
  if (max == null || max < 0) return <div className="pt-meter"><span>{label}</span><em>{used} · unlimited</em></div>;
  const pct = max === 0 ? 100 : Math.min(100, Math.round((used / max) * 100));
  return (
    <div className="pt-meter"><span>{label}</span><em>{used} / {max}</em>
      <i><b className={pct >= 100 ? 'full' : pct >= 80 ? 'near' : ''} style={{ width: `${pct}%` }} /></i></div>
  );
}

// Plan status for the account menu: trial countdown, subscription, usage and payment history.
export default function PlanSummary() {
  const { ent, state, trialDaysLeft, proDaysLeft, openUpgrade } = usePlan();
  const [pay, setPay] = useState([]);
  useEffect(() => {
    supabase.from('payments').select('id,plan_name,amount,currency,status,created_at,period_end').order('created_at', { ascending: false }).limit(5)
      .then(({ data }) => setPay(data || []), () => {});
  }, []);
  if (!ent) return null;
  const L = ent.limits || {}, u = ent.usage || {};
  const tours = Object.keys(read('ptm2_t')).length;

  const title = { trial: 'Free trial', pro: ent.plan?.name || 'Pro', free: 'Free plan', admin: 'Admin (no limits)' }[state];
  const line = state === 'trial' ? `${trialDaysLeft} day${trialDaysLeft === 1 ? '' : 's'} left · ends ${fmt(ent.trial_ends_at)}`
    : state === 'pro' ? (proDaysLeft > 3650 ? 'Lifetime access' : `Active until ${fmt(ent.plan_until)} (${proDaysLeft}d)`)
    : state === 'free' ? 'Trial ended — Pro features are locked' : '';

  return (
    <div className="pt-planbox">
      <div className="pt-planhead"><b>{title}</b><span>{line}</span></div>
      {state !== 'admin' && (
        <>
          <Meter label="Tournaments" used={tours} max={L.max_tournaments} />
          <Meter label="Exports this month" used={u.export || 0} max={L.exports_per_month} />
          <Meter label="Uploads this month" used={u.upload || 0} max={L.uploads_per_month} />
          {state !== 'pro' || proDaysLeft <= 7
            ? <button className="pt-btn sm" onClick={() => openUpgrade('info')}>{state === 'pro' ? 'Renew' : 'View plans & upgrade'}</button>
            : <button className="pt-btn sm ghost" onClick={() => openUpgrade('info')}>View plans</button>}
        </>
      )}
      {pay.length > 0 && (
        <details><summary>Payment history</summary>
          {pay.map((p) => <div key={p.id} className="pt-payrow"><span>{fmt(p.created_at)} · {p.plan_name}</span><em>{money(p.amount, p.currency)}{p.status !== 'paid' ? ` (${p.status})` : ''}</em></div>)}
        </details>
      )}
    </div>
  );
}
