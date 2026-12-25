/* Modern UI helpers: collapsible editor sections (remembered) and game filter chips for the theme gallery. */
(function(){
const $=id=>document.getElementById(id);
const KEY='ptm_acc',ls={get(){try{return JSON.parse(localStorage.getItem(KEY))||{}}catch(e){return{}}},set(v){try{localStorage.setItem(KEY,JSON.stringify(v))}catch(e){}}};
const OPEN=/^(game|text|teams)/i;

/* 1) editor sections become accordions. Nodes are not moved, so every button keeps working. */
function accordion(){
 const st=ls.get();
 document.querySelectorAll('.ctrl>.panel').forEach((p,i)=>{
  const h=p.querySelector(':scope>h2');if(!h||p.classList.contains('acc'))return;
  const name=h.textContent.trim();p.classList.add('acc');
  const shut=name in st?!st[name]:!OPEN.test(name);
  p.classList.toggle('shut',shut);
  h.tabIndex=0;h.setAttribute('role','button');h.setAttribute('aria-expanded',String(!shut));
  const flip=()=>{const s=p.classList.toggle('shut');h.setAttribute('aria-expanded',String(!s));const m=ls.get();m[name]=!s;ls.set(m)};
  h.addEventListener('click',flip);
  h.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();flip()}});
 });
}
accordion();

/* 2) game filter above the theme gallery */
function filter(){
 const G=window.GX,L=$('xGalList');if(!G||!L)return;
 let bar=$('gxFilter');
 if(!bar){
  bar=document.createElement('div');bar.id='gxFilter';bar.className='gx-filter';bar.setAttribute('role','group');bar.setAttribute('aria-label','Filter themes by game');
  const items=[['all','All games'],...['ff','pubg','codm','val'].map(k=>[k,G.games[k].name]),['any','Any game']];
  bar.innerHTML=items.map(a=>`<button type="button" data-f="${a[0]}" aria-pressed="${a[0]==='all'}">${a[1]}</button>`).join('');
  L.parentNode.insertBefore(bar,L);
  bar.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;bar.dataset.f=b.dataset.f;[...bar.children].forEach(x=>x.setAttribute('aria-pressed',String(x===b)));apply()});
 }
 apply();
}
function apply(){
 const bar=$('gxFilter'),L=$('xGalList');if(!bar||!L)return;const f=bar.dataset.f||'all',G=window.GX;
 const set=f==='all'?null:f==='any'?[...G.games.any.themes,...G.universal,'summer','custom']:G.games[f].themes;
 let shown=0;
 L.querySelectorAll('.xg').forEach(c=>{const ok=!set||set.includes(c.dataset.v);c.hidden=!ok;if(ok)shown++});
 const sm=document.querySelector('#xGal .hhead small');if(sm&&set)sm.textContent=shown+' themes \u00B7 tap any to preview';
}
/* the gallery is rebuilt by gallery.js, so watch for it */
const home=$('home');
if(home){
 let busy=false;
 new MutationObserver(()=>{if(busy)return;busy=true;requestAnimationFrame(()=>{busy=false;filter()})}).observe(home,{childList:true,subtree:true});
 filter();
}
})();
