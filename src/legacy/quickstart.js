/* Quick start: poster-first flow. Paste many teams at once, switch theme in one tap, download from the top bar. */
(function(){
const $=id=>document.getElementById(id);
const panel=document.querySelector('#quick .panel');
if(!panel||!$('qTeam')||!$('theme'))return;

/* 1. paste a whole list of teams (one per line, or separated by commas) */
function parse(txt){
 const seen=new Set((S.teams||[]).map(t=>String(t.n||'').trim().toLowerCase()));
 const out=[];
 String(txt).split(/[\n\r,;\t]+/).forEach(x=>{
  const n=x.replace(/^\s*\d+\s*[\).:\-]\s*/,'').trim().slice(0,40);
  if(!n||seen.has(n.toLowerCase()))return;
  seen.add(n.toLowerCase());out.push(n)});
 return out.slice(0,60);
}
function addMany(names){
 names.forEach(n=>S.teams.push(Object.assign({n,mp:0,win:0,place:0,kills:0},window.ptmNew?window.ptmNew():{})));
 teamList();render();
}
const qt=$('qTeam');
qt.placeholder='Team name, or paste a whole list';
qt.addEventListener('paste',e=>{
 const t=(e.clipboardData||window.clipboardData).getData('text');
 if(!/[\n\r,;\t]/.test(t.trim()))return;
 e.preventDefault();
 const names=parse(t);
 if(!names.length)return;
 addMany(names);
 const m=$('toast');if(m){m.textContent=names.length+' teams added';m.classList.add('on');setTimeout(()=>m.classList.remove('on'),2000)}
});

/* 2. quick bar: theme strip + download */
const bar=document.createElement('div');bar.className='xq-bar';
bar.innerHTML='<div class="xq-top"><b>Poster style</b><button type="button" class="btn p" id="xqDl">Download PNG</button></div><div class="xq-th" id="xqTh" role="group" aria-label="Poster style"></div><p class="xq-hint">Tip: paste a list of team names (one per line) to add them all at once. The poster updates as you type.</p>';
panel.insertBefore(bar,panel.firstChild);
$('xqDl').onclick=()=>$('dl').click();

const sel=$('theme'),th=$('xqTh');
let sig='';
function paint(){
 const opts=[...sel.options].filter(o=>o.value!=='custom');
 const s=opts.map(o=>o.value+'|'+o.textContent).join('~');
 if(s!==sig){
  sig=s;th.innerHTML='';
  opts.forEach(o=>{const b=document.createElement('button');b.type='button';b.dataset.v=o.value;b.textContent=o.textContent.replace(/\s*\(.*?\)\s*/g,'').trim();b.onclick=()=>{sel.value=o.value;sel.dispatchEvent(new Event('input',{bubbles:true}))};th.appendChild(b)});
 }
 [...th.children].forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v===sel.value)));
}
sel.addEventListener('input',paint);
paint();setInterval(paint,600);
})();
