import { usePlan } from './PlanProvider.jsx';

// Small status chip next to the account button: trial countdown, Pro, or Free + Upgrade.
export default function PlanBadge() {
  const { state, trialDaysLeft, proDaysLeft, openUpgrade } = usePlan();
  if (!state || state === 'admin') return null;
  const text = state === 'trial' ? `Free trial · ${trialDaysLeft}d left`
    : state === 'pro' ? (proDaysLeft > 3650 ? 'Pro' : `Pro · ${proDaysLeft}d left`)
    : 'Free plan · Upgrade';
  const warn = state === 'free' || (state === 'trial' && trialDaysLeft <= 2);
  return (
    <button className={`pt-plan ${state}${warn ? ' warn' : ''}`} onClick={() => state !== 'pro' && openUpgrade('info')}>{text}</button>
  );
}
