// The limits an admin can set, per plan, for the Free plan, or for one account. -1 means unlimited.
export const LIMIT_DEFS = [
  ['max_tournaments', 'Saved tournaments'],
  ['max_teams', 'Teams per tournament'],
  ['max_players', 'Players per tournament'],
  ['max_custom_themes', 'Saved custom themes'],
  ['exports_per_month', 'Image exports / month'],
  ['uploads_per_month', 'Image uploads / month'],
];
export const showLimit = (n) => (n == null ? '—' : n < 0 ? 'Unlimited' : String(n));
export const money = (amount, currency) => {
  try { return new Intl.NumberFormat(undefined, { style: 'currency', currency: currency || 'USD' }).format(+amount || 0); }
  catch { return `${amount} ${currency || ''}`; }
};
