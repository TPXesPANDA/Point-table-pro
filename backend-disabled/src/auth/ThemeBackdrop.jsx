import { useEffect, useMemo, useState } from 'react';

// Slow, tilted rows of every poster theme behind the sign-in card.
// Reads the already-rendered theme previews from the home gallery, so new themes appear automatically.
function readThemes() {
  return [...document.querySelectorAll('#xGalList .xg')].map((b) => {
    const f = b.querySelector('iframe');
    return { w: parseFloat(f.style.width) || 800, doc: f.srcdoc };
  });
}

export default function ThemeBackdrop() {
  const [items, setItems] = useState([]);

  useEffect(() => {
    const first = readThemes();
    if (first.length) { setItems(first); return; }
    let tries = 0;
    const t = setInterval(() => {
      const list = readThemes();
      if (list.length) { setItems(list); clearInterval(t); }
      else if (++tries > 40) clearInterval(t);
    }, 300);
    return () => clearInterval(t);
  }, []);

  const rows = useMemo(() => {
    if (!items.length) return [];
    const n = Math.max(2, Math.min(3, Math.round(window.innerHeight / 300)));
    return Array.from({ length: n }, (_, r) => {
      const k = (r * 3) % items.length;
      return items.slice(k).concat(items.slice(0, k));
    });
  }, [items]);

  if (!rows.length) return null;
  const cell = (it, key) => (
    <div className="pt-cell" key={key}>
      <iframe title="" aria-hidden="true" tabIndex={-1} srcDoc={it.doc}
        style={{ width: it.w, height: Math.round(it.w * 1.25), transform: `scale(${200 / it.w})` }} />
    </div>
  );
  return (
    <div className="pt-bgwrap" aria-hidden="true">
      <div className="pt-bg">
        {rows.map((list, r) => (
          <div className={`pt-row${r % 2 ? ' rev' : ''}`} style={{ '--d': `${70 + r * 14}s` }} key={r}>
            <div className="pt-half">{list.map((it, i) => cell(it, i))}</div>
            <div className="pt-half">{list.map((it, i) => cell(it, i))}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
