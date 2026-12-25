import { supabase } from './supabase.js';

// The editor stores everything in localStorage under keys starting with "ptm".
// This module mirrors those keys to the signed-in user's row in `user_data`,
// so their work follows them across devices and is never shared between accounts.
const PREFIX = 'ptm';
const OWNER = 'ptm_owner';          // which user the local copy belongs to
const BACKUP = 'pt_prelogin_backup'; // safety copy of pre-account local data (not synced)

let uid = null;
let timer = null;
let applying = false;
let patched = false;
let status = 'saved'; // saved | saving | error
const listeners = new Set();

const setStatus = (s) => { status = s; listeners.forEach((f) => f(s)); };
export const getStatus = () => status;
export const subscribeStatus = (f) => { listeners.add(f); return () => listeners.delete(f); };

const syncedKeys = () => Object.keys(localStorage).filter((k) => k.startsWith(PREFIX) && k !== OWNER);

function snapshot() {
  const o = {};
  syncedKeys().forEach((k) => { o[k] = localStorage.getItem(k); });
  return o;
}

export function clearLocalData() {
  applying = true;
  try {
    syncedKeys().forEach((k) => localStorage.removeItem(k));
    localStorage.removeItem(OWNER);
  } finally { applying = false; }
}

export async function pushNow() {
  clearTimeout(timer); timer = null;
  if (!uid) return;
  setStatus('saving');
  const { error } = await supabase.from('user_data')
    .upsert({ user_id: uid, data: snapshot() }, { onConflict: 'user_id' });
  setStatus(error ? 'error' : 'saved');
  if (error) console.error('Save failed:', error.message);
}

function schedule() {
  if (!uid) return;
  setStatus('saving');
  clearTimeout(timer);
  timer = setTimeout(pushNow, 1200);
}

function patchStorage() {
  if (patched) return;
  patched = true;
  const set = Storage.prototype.setItem;
  const rem = Storage.prototype.removeItem;
  const watch = (self, k) => self === localStorage && !applying && String(k).startsWith(PREFIX) && k !== OWNER;
  Storage.prototype.setItem = function (k, v) { set.call(this, k, v); if (watch(this, k)) schedule(); };
  Storage.prototype.removeItem = function (k) { rem.call(this, k); if (watch(this, k)) schedule(); };
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && timer) pushNow(); });
  window.addEventListener('pagehide', () => { if (timer) pushNow(); });
}

// Call once after sign-in, BEFORE the editor starts.
export async function hydrate(userId) {
  const { data, error } = await supabase.from('user_data').select('data').eq('user_id', userId).maybeSingle();
  if (error) throw error;

  const owner = localStorage.getItem(OWNER);
  const local = snapshot();
  const hasLocal = Object.keys(local).length > 0;

  applying = true;
  try {
    if (data) {
      // Account already has saved data: it wins. Keep any pre-account local work as a safety copy.
      if (hasLocal && !owner) localStorage.setItem(BACKUP, JSON.stringify({ at: new Date().toISOString(), data: local }));
      syncedKeys().forEach((k) => localStorage.removeItem(k));
      Object.entries(data.data || {}).forEach(([k, v]) => localStorage.setItem(k, v));
    } else if (owner && owner !== userId) {
      // Local data belongs to someone else on this browser: never carry it into this account.
      syncedKeys().forEach((k) => localStorage.removeItem(k));
    }
    localStorage.setItem(OWNER, userId);
  } finally { applying = false; }

  uid = userId;
  patchStorage();
  // New account adopting local work from before accounts existed (or a brand-new empty account).
  if (!data) await pushNow();
}

export async function stopSync() {
  if (timer) await pushNow();
  uid = null;
}
