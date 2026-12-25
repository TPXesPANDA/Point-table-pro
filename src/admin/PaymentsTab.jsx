import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase.js';
import { money } from '../plan/limits.js';

const fmt = (iso) => new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });

export default function PaymentsTab({ setErr, say }) {
  const [rows, setRows] = useState(null);
  const [q, setQ] = useState('');

  const load = useCallback(async () => {
    const { data, error } = await supabase.from('payments').select('*').order('created_at', { ascending: false }).limit(500);
    if (error) setErr(error.message); else { setErr(''); setRows(data); }
  }, [setErr]);
  useEffect(() => { load(); }, [load]);

  async function setStatus(p, status) {
    const { error } = await supabase.from('payments').update({ status }).eq('id', p.id);
    if (error) setErr(error.message); else { say('Payment updated'); load(); }
  }

  const t = q.trim().toLowerCase();
  const shown = (rows || []).filter((p) => !t || `${p.user_email} ${p.plan_name} ${p.reference || ''}`.toLowerCase().includes(t));
  return (
    <>
      <input placeholder="Search email, plan or reference" value={q} onChange={(e) => setQ(e.target.value)} />
      <p className="pt-muted">Payments are recorded when you give a plan in Users → Subscription with “Record payment” ticked (or by a payment webhook).</p>
      {rows === null && <p className="pt-muted">Loading…</p>}
      <div className="pt-ulist">
        {shown.map((p) => (
          <div key={p.id} className="pt-u"><div className="pt-uedit">
            <div className="pt-payrow"><b>{p.user_email}</b><em>{money(p.amount, p.currency)}</em></div>
            <div className="pt-facts">
              <span>{p.plan_name}</span><span>{fmt(p.created_at)}</span>
              {p.method && <span>{p.method}</span>}{p.reference && <span>Ref {p.reference}</span>}
              {p.period_end && <span>Until {fmt(p.period_end)}</span>}{p.note && <span>{p.note}</span>}
            </div>
            <div className="pt-row"><span className={`pt-chip ${p.status === 'paid' ? 'pro' : 'sus'}`}>{p.status}</span>
              <select value={p.status} onChange={(e) => setStatus(p, e.target.value)}>
                <option value="paid">Paid</option><option value="pending">Pending</option><option value="refunded">Refunded</option><option value="failed">Failed</option>
              </select></div>
          </div></div>
        ))}
        {rows && !shown.length && <p className="pt-muted">No payments.</p>}
      </div>
    </>
  );
}
