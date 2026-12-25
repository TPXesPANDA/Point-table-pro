import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase.js';
import { LIMIT_DEFS } from '../plan/limits.js';

export default function SettingsTab({ user, say, setErr, call }) {
  const [plans, setPlans] = useState(null);
  const [maint, setMaint] = useState(null);

  useEffect(() => {
    supabase.from('site_settings').select('key,value').in('key', ['plans', 'maintenance']).then(({ data, error }) => {
      if (error) { setErr(error.message); return; }
      const m = Object.fromEntries((data || []).map((r) => [r.key, r.value]));
      setPlans(m.plans || { trial_days: 7, free: {}, free_themes: [], upgrade: {} });
      setMaint(m.maintenance || { enabled: false, message: '' });
    });
  }, [setErr]);

  if (!plans || !maint) return <p className="pt-muted">Loading…</p>;

  const setFree = (k, v) => setPlans({ ...plans, free: { ...plans.free, [k]: v } });
  const setUp = (k, v) => setPlans({ ...plans, upgrade: { ...plans.upgrade, [k]: v } });
  const num = (v) => (v === '' || isNaN(+v) ? -1 : Math.max(-1, Math.floor(+v)));

  async function save(key, value, what) {
    const { error } = await supabase.from('site_settings').upsert({ key, value, updated_at: new Date().toISOString(), updated_by: user.id });
    if (error) { setErr(error.message); return; }
    await supabase.from('activity_logs').insert({ user_id: user.id, action: 'admin_settings', details: { key } });
    setErr(''); say(`${what} saved`);
  }

  return (
    <div className="pt-uedit">
      <h4>Free trial</h4>
      <label>Trial length for new sign-ups (days)
        <input type="number" min="0" value={plans.trial_days ?? 7} onChange={(e) => setPlans({ ...plans, trial_days: Math.max(0, +e.target.value || 0) })} />
      </label>
      <p className="pt-muted">During the trial every feature is unlocked. Existing trials keep their end date; use Users → Extend trial to change one account.</p>

      <h4>Free plan <small>what users keep after the trial · -1 = unlimited</small></h4>
      <div className="pt-limits">
        {LIMIT_DEFS.map(([k, label]) => (
          <label key={k}>{label}<input type="number" min="-1" value={plans.free?.[k] ?? ''} onChange={(e) => setFree(k, num(e.target.value))} /></label>
        ))}
        <label>Premium themes
          <select value={String(!!plans.free?.premium_themes)} onChange={(e) => setFree('premium_themes', e.target.value === 'true')}>
            <option value="false">Locked</option><option value="true">Unlocked</option>
          </select>
        </label>
      </div>
      <label>Themes free users may use (theme ids, comma separated)
        <input value={(plans.free_themes || []).join(', ')} onChange={(e) => setPlans({ ...plans, free_themes: e.target.value.split(',').map((x) => x.trim()).filter(Boolean) })} />
      </label>
      <p className="pt-muted">Built-in ids: classic, clean, summer, slot, war, tnr, neon, gold, ice, custom, pm, gf, slot2. Your own themes start with “x:”.</p>

      <h4>Fallback upgrade message</h4>
      <label>Link used when a plan has no buy link<input type="url" placeholder="https://" value={plans.upgrade?.url || ''} onChange={(e) => setUp('url', e.target.value)} /></label>
      <label>Message shown on the upgrade screen<input value={plans.upgrade?.message || ''} onChange={(e) => setUp('message', e.target.value)} /></label>
      <button className="pt-btn" onClick={() => save('plans', plans, 'Plan settings')}>Save plan settings</button>

      <h4>Maintenance mode</h4>
      <label className="pt-check"><input type="checkbox" checked={!!maint.enabled} onChange={(e) => setMaint({ ...maint, enabled: e.target.checked })} /> Only admins can use the site</label>
      <label>Message<input value={maint.message || ''} onChange={(e) => setMaint({ ...maint, message: e.target.value })} /></label>
      <button className="pt-btn" onClick={() => save('maintenance', maint, 'Maintenance')}>Save maintenance</button>
    </div>
  );
}
