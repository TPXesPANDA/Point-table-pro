import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { supabase } from '../lib/supabase.js';
import { installPlanGuard } from './planGuard.js';
import UpgradeModal from './UpgradeModal.jsx';

const Ctx = createContext(null);
export const usePlan = () => useContext(Ctx);

const DAY = 86400000;

// Loads the account's plan from the database, shows the upgrade prompt, and installs the limit guard.
export default function PlanProvider({ children }) {
  const [ent, setEnt] = useState(null);
  const [offset, setOffset] = useState(0);       // server clock − device clock, so changing the device date doesn't extend a trial
  const [upgrade, setUpgrade] = useState(null);  // null | { reason }
  const entRef = useRef(null);

  const refresh = useCallback(async () => {
    const { data, error } = await supabase.rpc('my_entitlement');
    if (error || !data || data.state === 'none') return null;
    setOffset(new Date(data.now).getTime() - Date.now());
    entRef.current = data;
    setEnt(data);
    return data;
  }, []);

  useEffect(() => { refresh(); const t = setInterval(refresh, 5 * 60 * 1000); return () => clearInterval(t); }, [refresh]);

  const openUpgrade = useCallback((reason) => setUpgrade({ reason }), []);

  useEffect(() => installPlanGuard({
    getPlan: () => entRef.current,
    consume: async (feature) => {
      const { data, error } = await supabase.rpc('consume_feature', { feature_name: feature });
      if (error || !data) return { ok: false, reason: 'error' };
      if (data.ok) refresh();
      return data;
    },
    onBlocked: openUpgrade,
  }), [refresh, openUpgrade]);

  const value = useMemo(() => {
    const now = Date.now() + offset;
    const left = (iso) => (iso ? Math.max(0, Math.ceil((new Date(iso).getTime() - now) / DAY)) : 0);
    return {
      ent, refresh, openUpgrade,
      state: ent?.state,
      trialDaysLeft: ent?.state === 'trial' ? left(ent.trial_ends_at) : 0,
      proDaysLeft: ent?.state === 'pro' ? left(ent.plan_until) : 0,
    };
  }, [ent, offset, refresh, openUpgrade]);

  return (
    <Ctx.Provider value={value}>
      {children}
      {upgrade && <UpgradeModal reason={upgrade.reason} onClose={() => setUpgrade(null)} />}
    </Ctx.Provider>
  );
}
