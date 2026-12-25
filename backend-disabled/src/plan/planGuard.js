// Enforces plan limits inside the editor. Runs in the capture phase (like guestGuard.js) so the editor's
// own handlers never see a blocked action. The database repeats the saved-data limits (tournaments, teams,
// players, custom themes) and counts exports and uploads, so this layer mainly explains *why* and offers the upgrade.
const $ = (id) => document.getElementById(id);
const read = (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch { return null; } };
const cap = (v) => (v == null || isNaN(+v) ? -1 : +v);
const wouldExceed = (cur, add, max) => cap(max) >= 0 && cur + add > cap(max);

const tours = () => read('ptm2_t') || {};
const editor = () => read('ptm2') || {};               // the editor autosaves its current state here
const teamCount = () => (editor().teams || []).length;
const playerCount = () => (editor().teams || []).reduce((a, t) => a + Math.min(6, Math.max(0, +t?.pc || 0)), 0);

export function installPlanGuard({ getPlan, consume, onBlocked }) {
  const lim = () => getPlan()?.limits || null;
  const live = () => !!getPlan();                        // until the plan has loaded, don't block anything
  const stop = (e) => { e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); };
  const block = (e, reason) => { stop(e); onBlocked(reason); };

  const premiumTheme = () => {
    const p = getPlan(); const l = p?.limits;
    if (!l || l.premium_themes) return false;
    const v = $('theme')?.value;
    if (v && v.startsWith('s:')) return !!window.PTM_SITE?.[v.slice(2)]?.premium; // official themes carry their own flag
    return !!v && !(p.free_themes || []).includes(v);
  };
  const newTournament = (name) => !!name && !(name in tours());
  const atTourLimit = () => wouldExceed(Object.keys(tours()).length, 1, lim().max_tournaments);
  const addPlayers = () => Math.min(6, Math.max(0, +$('qPc')?.value || 0));

  let exportPass = false;
  let uploadPass = false;

  const onClick = async (e) => {
    if (!live() || !e.target.closest) return;
    const t = e.target, L = lim();

    // Image export: premium theme → too many teams/players → monthly quota (the server counts it)
    const ex = t.closest('#dl, #cp');
    if (ex) {
      if (exportPass) { exportPass = false; return; }
      stop(e);
      if (premiumTheme()) return onBlocked('theme');
      if (wouldExceed(teamCount(), 0, L.max_teams)) return onBlocked('teams');
      if (wouldExceed(playerCount(), 0, L.max_players)) return onBlocked('players');
      const r = await consume('export');
      if (r.ok) { exportPass = true; ex.click(); }
      else onBlocked(r.reason === 'limit' ? 'exports' : 'error');
      return;
    }

    if (t.closest('#ntCreate') && newTournament($('ntName')?.value.trim().slice(0, 60)) && atTourLimit()) return block(e, 'tournaments');
    if (t.closest('#tSave')) {
      const n = ($('tname')?.value.trim() || String(editor().title || '').trim()).slice(0, 60);
      if (newTournament(n) && atTourLimit()) return block(e, 'tournaments');
    }
    if (t.closest('[data-dup]') && atTourLimit()) return block(e, 'tournaments');
    if (t.closest('#add, #qAdd')) {
      if (wouldExceed(teamCount(), 1, L.max_teams)) return block(e, 'teams');
      if (t.closest('#qAdd') && wouldExceed(playerCount(), addPlayers(), L.max_players)) return block(e, 'players');
    }
    if (t.closest('#ctSave')) {
      const n = $('ctName')?.value.trim().slice(0, 40);
      const library = read('ptm2_ct') || {};
      if (n && !(n in library) && wouldExceed(Object.keys(library).length, 1, L.max_custom_themes)) return block(e, 'customThemes');
    }
  };

  const onKey = (e) => {
    if (!live() || e.key !== 'Enter') return;
    const id = e.target?.id, L = lim();
    if (id === 'ntName' && newTournament($('ntName').value.trim().slice(0, 60)) && atTourLimit()) block(e, 'tournaments');
    if (id === 'qTeam') {
      if (wouldExceed(teamCount(), 1, L.max_teams)) block(e, 'teams');
      else if (wouldExceed(playerCount(), addPlayers(), L.max_players)) block(e, 'players');
    }
  };

  const onPaste = (e) => {
    if (live() && e.target?.id === 'qTeam' && wouldExceed(teamCount(), 1, lim().max_teams)) block(e, 'teams');
  };

  const onChange = async (e) => {
    if (!live()) return;
    const t = e.target;

    // Picture uploads (logos, player photos, backgrounds) count against the monthly upload limit.
    if (t?.type === 'file' && t.id !== 'slotFile' && /image/i.test(t.accept || '') && t.files?.length) {
      if (uploadPass) { uploadPass = false; return; }
      stop(e);
      const r = await consume('upload');
      if (r.ok) { uploadPass = true; t.dispatchEvent(new Event('change', { bubbles: true })); }
      else { t.value = ''; onBlocked(r.reason === 'limit' ? 'uploads' : 'error'); }
      return;
    }

    if (t?.id === 'theme' && premiumTheme()) {
      stop(e);
      t.value = editor().theme || 'classic';           // put the picker back on the theme actually in use
      onBlocked('theme');
    }
  };

  window.addEventListener('click', onClick, true);
  window.addEventListener('keydown', onKey, true);
  window.addEventListener('paste', onPaste, true);
  window.addEventListener('change', onChange, true);
  return () => {
    window.removeEventListener('click', onClick, true);
    window.removeEventListener('keydown', onKey, true);
    window.removeEventListener('paste', onPaste, true);
    window.removeEventListener('change', onChange, true);
  };
}
