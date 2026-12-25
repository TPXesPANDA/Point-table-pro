import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase.js';
import { usePlan } from './PlanProvider.jsx';
import { money, showLimit } from './limits.js';

const PER = { month: '/ month', year: '/ year', lifetime: 'one-time', custom: '' };

export default function UpgradeModal({ reason, onClose }) {
  const { ent, state, trialDaysLeft } = usePlan();
  const [plans, setPlans] = useState(null);
  const L = ent?.limits || {};
  const up = ent?.upgrade || {};
  const expired = state === 'free';

  useEffect(() => {
    supabase.from('plans').select('*').eq('active', true).eq('visible', true).order('sort').order('price')
      .then(({ data }) => setPlans(data || []), () => setPlans([]));
    const k = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onClose]);

  const why = {
    tournaments: `You've reached your limit of ${showLimit(L.max_tournaments)} saved tournaments.`,
    teams: `You've reached your limit of ${showLimit(L.max_teams)} teams per tournament.`,
    players: `You've reached your limit of ${showLimit(L.max_players)} players per tournament.`,
    exports: `You've used all ${showLimit(L.exports_per_month)} image exports for this month.`,
    uploads: `You've used all ${showLimit(L.uploads_per_month)} image uploads for this month.`,
    theme: 'This theme is part of Pro.',
    customThemes: L.max_custom_themes === 0 ? 'Saving custom themes is part of Pro.' : `You've reached your limit of ${showLimit(L.max_custom_themes)} custom themes.`,
    error: "We couldn't check your plan. Check your connection and try again.",
  }[reason];

  return (
    <div className="pt-screen pt-modal" role="dialog" aria-modal="true" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="pt-card" style={{ maxWidth: 440 }}>
        <h1 className="pt-brand">▦ Point Table Pro</h1>
        <h2>{reason === 'error' ? 'Something went wrong' : state === 'pro' ? 'Your subscription' : expired ? 'Upgrade to unlock Pro' : 'Go Pro'}</h2>
        {why && <p className="pt-muted">{why}</p>}
        {reason !== 'error' && (
          <>
            {expired
              ? <p className="pt-muted">Your free trial has ended. Your work is safe — you can still open, edit and delete everything you saved.</p>
              : state === 'trial' && <p className="pt-muted">Your free trial has {trialDaysLeft} day{trialDaysLeft === 1 ? '' : 's'} left, with every feature unlocked.</p>}
            <div className="pt-plans">
              {plans === null && <span className="pt-muted">Loading plans…</span>}
              {plans?.map((p) => {
                const link = p.payment_url || up.url;
                return (
                  <div key={p.id} className="pro">
                    <b>{p.name} · {money(p.price, p.currency)} <small>{PER[p.billing]}</small></b>
                    {p.description && <span>{p.description}</span>}
                    {link
                      ? <a className="pt-btn sm" href={link} target="_blank" rel="noopener noreferrer">Buy {p.name}</a>
                      : <span className="pt-muted">Contact the site owner to buy.</span>}
                  </div>
                );
              })}
              {plans && !plans.length && <span className="pt-muted">{up.message || 'Contact the site owner to upgrade.'}</span>}
            </div>
            <p className="pt-muted">After you pay, your plan is activated on your account{up.message ? ` — ${up.message}` : ''}.</p>
          </>
        )}
        <div className="pt-row"><button className="pt-btn ghost" onClick={onClose}>{reason === 'error' ? 'Close' : 'Not now'}</button></div>
      </div>
    </div>
  );
}
