import { useEffect, useState } from 'react';
import { money } from '../plan/limits.js';

export default function OverviewTab({ call }) {
  const [s, setS] = useState(null);
  useEffect(() => { call('admin_stats', {}).then((d) => d && setS(d)); }, [call]);
  if (!s) return <p className="pt-muted">Loading…</p>;
  const cards = [
    ['Users', s.users], ['New · 7 days', s.new_7d], ['New · 30 days', s.new_30d], ['Active · 7 days', s.active_7d],
    ['On trial', s.trial], ['Trial ends in 3 days', s.trial_ending], ['Pro subscribers', s.pro], ['Free accounts', s.free],
    ['Suspended', s.suspended], ['Banned', s.banned], ['Exports this month', s.exports_month], ['Uploads this month', s.uploads_month],
  ];
  return (
    <>
      <div className="pt-cards">{cards.map(([l, v]) => <div key={l}><b>{v}</b><span>{l}</span></div>)}</div>
      <h4>Revenue <small>from recorded payments</small></h4>
      {s.revenue?.length
        ? s.revenue.map((r) => <div key={r.currency} className="pt-payrow"><span>{r.currency} · last 30 days {money(r.last_30d || 0, r.currency)}</span><em>Total {money(r.total, r.currency)}</em></div>)
        : <p className="pt-muted">No payments recorded yet.</p>}
    </>
  );
}
