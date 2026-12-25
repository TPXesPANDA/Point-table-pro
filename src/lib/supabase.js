import { createClient } from '@supabase/supabase-js';

const url = window.LIVE?.url || import.meta.env.VITE_SUPABASE_URL;
const key = window.LIVE?.key || import.meta.env.VITE_SUPABASE_ANON_KEY;

export const configured = Boolean(url && key);
export const supabase = configured ? createClient(url, key) : null;

// Best-effort activity log; never blocks or breaks the UI.
export function logActivity(userId, action, details = {}) {
  if (!supabase || !userId) return;
  supabase.from('activity_logs').insert({ user_id: userId, action, details }).then(() => {}, () => {});
}
