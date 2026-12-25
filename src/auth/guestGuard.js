// Lets visitors browse the home page and theme previews, but asks them to sign in
// the moment they try to use anything. Runs in the capture phase so the editor's own
// handlers never see the blocked event.
// Visitors may browse: open theme cards and use the popup viewer. "Use this theme" still needs an account.
const ALLOWED = '#vHome, .logo, .xnav [data-g="vHome"], .xg, #tvModal, .pt-screen, .pt-signin, .pt-account';

export function installGuard(onBlocked) {
  const isAllowed = (t) => !t || !t.closest || (t.closest(ALLOWED) && !t.closest('.tv-use'));
  const block = (e) => { e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); onBlocked(); };

  const onClick = (e) => { if (!isAllowed(e.target)) block(e); };
  const onFocus = (e) => {
    const t = e.target;
    if (isAllowed(t) || !/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
    t.blur(); onBlocked();
  };
  const onKey = (e) => {
    const t = e.target;
    if (isAllowed(t)) return;
    if (e.ctrlKey || e.metaKey || (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) block(e);
  };
  const types = ['submit', 'change', 'paste', 'drop', 'dragstart'];

  window.addEventListener('click', onClick, true);
  window.addEventListener('focusin', onFocus, true);
  window.addEventListener('keydown', onKey, true);
  types.forEach((t) => window.addEventListener(t, onClick, true));
  return () => {
    window.removeEventListener('click', onClick, true);
    window.removeEventListener('focusin', onFocus, true);
    window.removeEventListener('keydown', onKey, true);
    types.forEach((t) => window.removeEventListener(t, onClick, true));
  };
}
