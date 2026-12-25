import { useEffect, useState } from 'react';

export const when = (iso) => new Date(iso).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

export function ActivityList({ rows }) {
  if (!rows) return <p className="pt-muted">Loading…</p>;
  if (!rows.length) return <p className="pt-muted">No activity yet.</p>;
  return (
    <div className="pt-log">
      {rows.map((r) => (
        <div key={r.id}>
          <b>{r.action}</b><span>{r.email || 'deleted user'}</span><time>{when(r.created_at)}</time>
          {r.details && Object.keys(r.details).length > 0 && <small>{JSON.stringify(r.details)}</small>}
        </div>
      ))}
    </div>
  );
}

export default function ActivityTab({ call }) {
  const [rows, setRows] = useState(null);
  const [q, setQ] = useState('');
  useEffect(() => { call('admin_activity', { p_limit: 300 }).then((d) => d && setRows(d)); }, [call]);
  const t = q.trim().toLowerCase();
  const shown = rows && (t ? rows.filter((r) => `${r.email} ${r.action}`.toLowerCase().includes(t)) : rows);
  return (
    <>
      <input placeholder="Filter by email or action (login, export, upload, admin_…)" value={q} onChange={(e) => setQ(e.target.value)} />
      <ActivityList rows={shown} />
    </>
  );
}
