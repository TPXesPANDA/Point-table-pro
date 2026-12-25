import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase.js';
import { LIMIT_DEFS, money, showLimit } from '../plan/limits.js';

const BLANK = { name: '', slug: '', description: '', billing: 'month', duration_days: 30, price: 0, currency: 'USD', payment_url: '', limits: {}, active: true, visible: true, sort: 0 };
const slugify = (s) => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export default function PlansTab({ setErr, say }) {
  const [plans, setPlans] = useState(null);
  const [edit, setEdit] = useState(null);   // null | plan object (id undefined = new)

  const load = useCallback(async () => {
    const { data, error } = await supabase.from('plans').select('*').order('sort').order('price');
    if (error) setErr(error.message); else { setErr(''); setPlans(data); }
  }, [setErr]);
  useEffect(() => { load(); }, [load]);

  async function save(p) {
    const row = {
      name: p.name.trim(), slug: (p.slug || slugify(p.name)).trim(), description: p.description?.trim() || null,
      billing: p.billing, duration_days: p.billing === 'lifetime' ? null : Math.max(1, Math.floor(+p.duration_days) || (p.billing === 'year' ? 365 : 30)),
      price: Math.max(0, +p.price || 0), currency: (p.currency || 'USD').toUpperCase().slice(0, 3), payment_url: p.payment_url?.trim() || null,
      limits: p.limits || {}, active: !!p.active, visible: !!p.visible, sort: Math.floor(+p.sort) || 0,
    };
    if (!row.name) { setErr('Give the plan a name.'); return; }
    const q = p.id ? supabase.from('plans').update(row).eq('id', p.id) : supabase.from('plans').insert(row);
    const { error } = await q;
    if (error) { setErr(error.message); return; }
    setErr(''); say('Plan saved'); setEdit(null); load();
  }

  async function remove(p) {
    if (!window.confirm(`Delete “${p.name}”? Customers keep their access until their end date. Payment history is kept.`)) return;
    const { error } = await supabase.from('plans').delete().eq('id', p.id);
    if (error) setErr(error.message); else { say('Plan deleted'); load(); }
  }

  if (edit) return <PlanForm initial={edit} onSave={save} onCancel={() => setEdit(null)} />;
  return (
    <>
      <button className="pt-btn" onClick={() => setEdit({ ...BLANK })}>+ New plan</button>
      <p className="pt-muted">Monthly, yearly, lifetime or custom plans. Blank limits mean unlimited. Hidden plans are for custom deals: you can give them to a user, but customers don’t see them.</p>
      {plans === null && <p className="pt-muted">Loading…</p>}
      <div className="pt-ulist">
        {plans?.map((p) => (
          <div key={p.id} className="pt-u"><div className="pt-uedit">
            <div className="pt-payrow"><b>{p.name}</b><em>{money(p.price, p.currency)} · {p.billing === 'lifetime' ? 'lifetime' : `${p.duration_days} days`}</em></div>
            <div className="pt-facts">
              {!p.active && <span className="pt-chip sus">off</span>}{!p.visible && <span className="pt-chip">hidden</span>}
              {LIMIT_DEFS.map(([k, l]) => <span key={k}>{l}: {showLimit(p.limits?.[k] ?? -1)}</span>)}
              <span>Premium themes: {p.limits?.premium_themes === false ? 'no' : 'yes'}</span>
            </div>
            <div className="pt-row">
              <button className="pt-btn sm" onClick={() => setEdit({ ...p, payment_url: p.payment_url || '', description: p.description || '' })}>Edit</button>
              <button className="pt-btn sm danger" onClick={() => remove(p)}>Delete</button>
            </div>
          </div></div>
        ))}
        {plans && !plans.length && <p className="pt-muted">No plans yet.</p>}
      </div>
    </>
  );
}

function PlanForm({ initial, onSave, onCancel }) {
  const [p, setP] = useState(initial);
  const set = (k, v) => setP((o) => ({ ...o, [k]: v }));
  const setLimit = (k, v) => setP((o) => {
    const l = { ...o.limits };
    if (v === '' || isNaN(+v)) delete l[k]; else l[k] = Math.max(-1, Math.floor(+v));
    return { ...o, limits: l };
  });
  return (
    <div className="pt-uedit">
      <h4>{p.id ? 'Edit plan' : 'New plan'}</h4>
      <label>Name<input value={p.name} maxLength={60} placeholder="Pro Monthly" onChange={(e) => set('name', e.target.value)} /></label>
      <label>Description (shown to customers)<input value={p.description} maxLength={140} onChange={(e) => set('description', e.target.value)} /></label>
      <div className="pt-limits">
        <label>Billing
          <select value={p.billing} onChange={(e) => { const b = e.target.value; setP((o) => ({ ...o, billing: b, duration_days: b === 'year' ? 365 : b === 'month' ? 30 : o.duration_days })); }}>
            <option value="month">Monthly</option><option value="year">Yearly</option><option value="custom">Custom length</option><option value="lifetime">Lifetime</option>
          </select>
        </label>
        {p.billing !== 'lifetime' && <label>Length (days)<input type="number" min="1" value={p.duration_days ?? ''} onChange={(e) => set('duration_days', e.target.value)} /></label>}
        <label>Price<input type="number" min="0" step="0.01" value={p.price} onChange={(e) => set('price', e.target.value)} /></label>
        <label>Currency (3 letters)<input value={p.currency} maxLength={3} onChange={(e) => set('currency', e.target.value)} /></label>
      </div>
      <label>Buy link (Stripe / Razorpay / PayPal / WhatsApp…)<input type="url" placeholder="https://" value={p.payment_url} onChange={(e) => set('payment_url', e.target.value)} /></label>

      <h4>What this plan includes <small>blank = unlimited · 0 = none</small></h4>
      <div className="pt-limits">
        {LIMIT_DEFS.map(([k, label]) => (
          <label key={k}>{label}<input type="number" min="-1" placeholder="unlimited" value={p.limits?.[k] ?? ''} onChange={(e) => setLimit(k, e.target.value)} /></label>
        ))}
        <label>Premium themes
          <select value={p.limits?.premium_themes === false ? 'false' : 'true'} onChange={(e) => setP((o) => ({ ...o, limits: { ...o.limits, premium_themes: e.target.value === 'true' } }))}>
            <option value="true">Included</option><option value="false">Not included</option>
          </select>
        </label>
      </div>
      <div className="pt-limits">
        <label className="pt-check"><input type="checkbox" checked={p.active} onChange={(e) => set('active', e.target.checked)} /> On sale / can be given</label>
        <label className="pt-check"><input type="checkbox" checked={p.visible} onChange={(e) => set('visible', e.target.checked)} /> Shown to customers</label>
        <label>Order<input type="number" value={p.sort} onChange={(e) => set('sort', e.target.value)} /></label>
      </div>
      <div className="pt-row">
        <button className="pt-btn" onClick={() => onSave(p)}>Save plan</button>
        <button className="pt-btn ghost" onClick={onCancel}>Cancel</button>
      </div>
    </div>
  );
}
