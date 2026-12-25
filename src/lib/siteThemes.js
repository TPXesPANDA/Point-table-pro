import { configured, supabase } from './supabase.js';

// Official themes live in the `site_themes` table. Admins add or change them in Admin panel → Themes;
// visitors get them on the next page load, or within a minute while the editor is open.
export async function fetchSiteThemes() {
  if (!configured) return null;
  const { data, error } = await supabase.from('site_themes').select('*').eq('published', true).order('sort').order('name');
  return error ? null : data;
}

let last = 0;
export function startSiteThemes() {
  const pull = async () => {
    last = Date.now();
    const rows = await fetchSiteThemes();
    if (rows && window.ptmSiteSync) window.ptmSiteSync(rows);
  };
  pull();
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && Date.now() - last > 60000) pull();
  });
}
