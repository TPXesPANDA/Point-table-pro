import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from '../lib/supabase.js';

const SAMPLE = {
  name: '', width: 800, premium: false, published: false, sort: 0,
  html: `<div class="xtheme">
  <header><small>{{brand}}</small><h1>{{title}}</h1><p>{{heading}} · {{sub}}</p></header>
  <ol>
  {{#teams}}<li><b>{{rank2}}</b><span class="n">{{logo}}{{name}}</span><em>{{kills}} kills</em><strong>{{total}}</strong></li>{{/teams}}
  </ol>
  <footer>{{foot}}</footer>
</div>`,
  css: `.xtheme{background:{{c_bg}};padding:28px;color:{{c_txt}}}
.xtheme header{text-align:center;margin-bottom:18px}
.xtheme h1{margin:4px 0;font-size:54px;color:{{c_head}}}
.xtheme ol{list-style:none;margin:0;padding:0;display:grid;gap:8px}
.xtheme li{display:grid;grid-template-columns:54px 1fr 110px 90px;align-items:center;background:{{c_row}};border-radius:10px;overflow:hidden;font-size:26px}
.xtheme li b{background:{{c_rank}};padding:10px 0;text-align:center}
.xtheme .n{padding:0 14px;display:flex;align-items:center;gap:10px}
.xtheme .n img{width:34px;height:34px;object-fit:contain}
.xtheme em{font-style:normal;font-size:18px;opacity:.8}
.xtheme li strong{background:{{c_tot}};padding:10px 0;text-align:center}`,
  js: '',
};
const PLAYERS = {
  width: 900,
  html: `<div class="xtheme xp">
  <header><small>{{brand}}</small><h1>{{title}}</h1><p>{{heading}} · {{sub}}</p></header>
  <div class="pg">
  {{#allplayers}}<div class="pc"><div class="pf">{{photo}}</div><b>{{pn}}</b><span>{{team}}</span></div>{{/allplayers}}
  </div>
  <footer>{{foot}}</footer>
</div>`,
  css: `.xp{background:{{c_bg}};padding:30px;color:{{c_txt}}}
.xp header{text-align:center;margin-bottom:22px}
.xp h1{margin:4px 0;font-size:52px;color:{{c_head}}}
.xp small,.xp p,.xp footer{opacity:.8;margin:0;text-align:center;display:block}
.xp .pg{display:grid;grid-template-columns:repeat(3,1fr);gap:14px}
.xp .pc{background:{{c_row}};border-radius:14px;overflow:hidden;text-align:center;padding-bottom:12px}
.xp .pf{aspect-ratio:1/1;background:{{c_rank}};display:flex;align-items:flex-end;justify-content:center;overflow:hidden}
.xp .pf img{width:100%;height:100%;object-fit:cover}
.xp .pc b{display:block;font-size:26px;margin-top:10px}
.xp .pc span{font-size:16px;opacity:.75}
.xp footer{margin-top:18px;font-size:16px}`,
};
const slugify = (s) => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);

export default function ThemesTab({ setErr, say, isSuper }) {
  const [rows, setRows] = useState(null);
  const [edit, setEdit] = useState(null); // null | theme (isNew true for a new one)

  const load = useCallback(async () => {
    const { data, error } = await supabase.from('site_themes').select('*').order('sort').order('name');
    if (error) setErr(error.message); else { setErr(''); setRows(data); }
  }, [setErr]);
  useEffect(() => { load(); }, [load]);

  async function save(t) {
    const name = t.name.trim();
    const id = t.isNew ? slugify(t.id || name) : t.id;
    if (!name) { setErr('Give the theme a name.'); return; }
    if (id.length < 2) { setErr('The theme id needs at least 2 letters or numbers.'); return; }
    if (!t.html.trim()) { setErr('The HTML template is empty.'); return; }
    const row = {
      name: name.slice(0, 60), width: Math.min(2400, Math.max(300, Math.floor(+t.width) || 800)),
      html: t.html, css: t.css, js: t.js || '', premium: !!t.premium, published: !!t.published, sort: Math.floor(+t.sort) || 0,
    };
    const q = t.isNew ? supabase.from('site_themes').insert({ id, ...row }) : supabase.from('site_themes').update(row).eq('id', id);
    const { error } = await q;
    if (error) { setErr(error.message.includes('duplicate') ? 'A theme with that id already exists.' : error.message); return; }
    setErr(''); say(row.published ? 'Theme saved and live' : 'Theme saved as draft'); setEdit(null); load();
  }

  async function togglePublish(t) {
    const { error } = await supabase.from('site_themes').update({ published: !t.published }).eq('id', t.id);
    if (error) setErr(error.message); else { say(t.published ? 'Theme hidden' : 'Theme is live'); load(); }
  }

  async function remove(t) {
    if (!window.confirm(`Delete “${t.name}”? Anyone using it is moved to the Classic theme.`)) return;
    const { error } = await supabase.from('site_themes').delete().eq('id', t.id);
    if (error) setErr(error.message); else { say('Theme deleted'); load(); }
  }

  if (edit) return <ThemeForm initial={edit} isSuper={isSuper} setErr={setErr} onSave={save} onCancel={() => setEdit(null)} />;
  return (
    <>
      <button className="pt-btn" onClick={() => setEdit({ ...SAMPLE, isNew: true, id: '' })}>+ New theme</button>
      <p className="pt-muted">Official themes appear for every visitor under “Official themes” in the theme list. Add one or edit an existing one here: no code change or redeploy. Edits reach people on their next page load. Drafts are hidden from visitors.</p>
      {rows === null && <p className="pt-muted">Loading…</p>}
      <div className="pt-ulist">
        {rows?.map((t) => (
          <div key={t.id} className="pt-u"><div className="pt-uedit">
            <div className="pt-payrow"><b>{t.name}</b><em>{t.id} · v{t.version} · {t.width}px</em></div>
            <div className="pt-facts">
              <span className={`pt-chip${t.published ? '' : ' sus'}`}>{t.published ? 'live' : 'draft'}</span>
              {t.premium && <span className="pt-chip">premium</span>}
              {t.js.trim() && <span className="pt-chip">has JavaScript</span>}
            </div>
            <div className="pt-row">
              <button className="pt-btn sm" onClick={() => setEdit({ ...t })}>Edit</button>
              <button className="pt-btn sm ghost" onClick={() => togglePublish(t)}>{t.published ? 'Hide' : 'Publish'}</button>
              <button className="pt-btn sm danger" onClick={() => remove(t)}>Delete</button>
            </div>
          </div></div>
        ))}
        {rows && !rows.length && <p className="pt-muted">No official themes yet.</p>}
      </div>
    </>
  );
}

function ThemeForm({ initial, isSuper, setErr, onSave, onCancel }) {
  const [t, setT] = useState(initial);
  const file = useRef(null);
  const set = (k, v) => setT((o) => ({ ...o, [k]: v }));

  function download() {
    const body = JSON.stringify({ format: 'ptm-theme', v: 1, name: t.name, width: +t.width || 800, html: t.html, css: t.css, js: t.js }, null, 1);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([body], { type: 'application/json' }));
    a.download = `${slugify(t.name || 'theme') || 'theme'}.ptm-theme.json`;
    a.click(); URL.revokeObjectURL(a.href);
  }
  function importFile(e) {
    const f = e.target.files?.[0]; e.target.value = '';
    if (!f) return;
    const r = new FileReader();
    r.onload = () => {
      try {
        const d = JSON.parse(r.result);
        if (d.format !== 'ptm-theme' || typeof d.html !== 'string') throw 0;
        setErr('');
        setT((o) => ({ ...o, name: o.name || String(d.name || '').slice(0, 60), width: +d.width || 800, html: d.html, css: String(d.css || ''), js: String(d.js || '') }));
      } catch { setErr('That file is not a Point Table theme (.ptm-theme.json).'); }
    };
    r.readAsText(f);
  }

  return (
    <div className="pt-uedit">
      <h4>{t.isNew ? 'New official theme' : 'Edit theme'}</h4>
      <div className="pt-limits">
        <label>Name<input value={t.name} maxLength={60} onChange={(e) => set('name', e.target.value)} /></label>
        {t.isNew && <label>Id (letters, numbers, dashes)<input value={t.id} maxLength={40} placeholder={slugify(t.name) || 'my-theme'} onChange={(e) => set('id', e.target.value)} /></label>}
        <label>Poster width (px)<input type="number" min="300" max="2400" value={t.width} onChange={(e) => set('width', e.target.value)} /></label>
        <label>Order<input type="number" value={t.sort} onChange={(e) => set('sort', e.target.value)} /></label>
      </div>
      <div className="pt-limits">
        <label className="pt-check"><input type="checkbox" checked={t.published} onChange={(e) => set('published', e.target.checked)} /> Live (visible to everyone)</label>
        <label className="pt-check"><input type="checkbox" checked={t.premium} onChange={(e) => set('premium', e.target.checked)} /> Premium (locked on plans without premium themes)</label>
      </div>
      <label>HTML template<textarea rows={9} spellCheck={false} value={t.html} onChange={(e) => set('html', e.target.value)} /></label>
      <label>CSS<textarea rows={9} spellCheck={false} value={t.css} onChange={(e) => set('css', e.target.value)} /></label>
      <label>JavaScript (optional{isSuper ? '' : ', super admin only'})
        <textarea rows={4} spellCheck={false} disabled={!isSuper} value={t.js} onChange={(e) => set('js', e.target.value)} />
      </label>
      <p className="pt-muted">Same format as the editor’s “custom HTML theme”: <code>{'{{#teams}}…{{/teams}}'}</code> for rows, <code>{'{{title}} {{rank2}} {{name}} {{total}} {{c_bg}}'}</code> and so on. For a players-only theme use <code>{'{{#allplayers}}{{pn}} {{photo}} {{team}}{{/allplayers}}'}</code> (all players across teams). Start CSS selectors with <code>.xtheme</code>. You can import a <code>.ptm-theme.json</code> file exported from the editor. Test a draft by saving it, then tick Live.</p>
      <div className="pt-row">
        <button className="pt-btn" onClick={() => onSave(t)}>Save theme</button>
        <button className="pt-btn ghost" onClick={() => file.current?.click()}>Import file</button>
        <button className="pt-btn ghost" onClick={() => setT((o) => ({ ...o, ...PLAYERS, js: '' }))}>Player cards example</button>
        <button className="pt-btn ghost" onClick={download}>Export file</button>
        <button className="pt-btn ghost" onClick={onCancel}>Cancel</button>
        <input ref={file} type="file" accept=".json,application/json" hidden onChange={importFile} />
      </div>
    </div>
  );
}
