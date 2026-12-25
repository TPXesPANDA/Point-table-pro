/* New tournament flow. Step 1: choose a game (name + icon). Step 2: name it. The game's scoring, columns and theme are applied on create.
   Also fills the "Start with your game" tiles on the home page. Runs after dash.js, games.js and ui.js (shares their globals). */
(function(){
const $=id=>document.getElementById(id);
const G=window.GX,D=window.xDash;
if(!G||!D||!D.create||!$('hCreate'))return;
const E=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const GAMES=G.games,ORDER=['ff','pubg','codm','val','any'].filter(k=>GAMES[k]);
const themeName=v=>{const o=$('theme')&&$('theme').querySelector('option[value="'+v+'"]');return o?o.textContent.replace(/\s*\(.*?\)\s*/g,'').trim():v};
const icon=(id,sz)=>{const g=GAMES[id];return`<span class="gi ${sz||''}" style="--g1:${g.c[0]};--g2:${g.c[1]}"><img src="${G.logo(id)}" alt=""></span>`};
const ico=d=>`<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ARROW=ico('<path d="M5 12h14M13 6l6 6-6 6"/>');

/* ---------- home: game tiles ---------- */
const grid=$('hGameGrid');
if(grid){
 grid.innerHTML=ORDER.map(k=>{const g=GAMES[k];return`<button type="button" class="gt" data-game="${k}" style="--g1:${g.c[0]};--g2:${g.c[1]}" aria-label="New ${E(g.name)} tournament">${icon(k,'lg')}<span class="gt-t"><b>${E(g.name)}</b><small>${E(g.genre||'')}</small></span><span class="gt-go" aria-hidden="true">${ARROW}</span></button>`}).join('');
 grid.addEventListener('click',e=>{const b=e.target.closest('.gt');if(b)open({game:b.dataset.game,from:b})});
}

/* ---------- modal ---------- */
const st={game:'',theme:'',themeName:'',step:1,from:null};
const box=document.createElement('div');box.id='ntModal';box.className='nt';box.hidden=true;
box.innerHTML=`<div class="nt-box" role="dialog" aria-modal="true" aria-label="New tournament">
 <div class="nt-top"><ol class="nt-steps" aria-label="Progress"><li data-s="1"><i>1</i>Game</li><li data-s="2"><i>2</i>Details</li></ol><button type="button" class="nt-x" id="ntClose" aria-label="Close">\u2715</button></div>
 <div class="nt-pane" data-p="1">
  <h2 id="ntTitle">Which game is this tournament for?</h2>
  <p class="nt-sub">We set up scoring, columns and a matching poster theme. You can change everything later.</p>
  <div class="nt-games" role="group" aria-label="Choose a game">${ORDER.map(k=>{const g=GAMES[k];return`<button type="button" class="ng" data-game="${k}" style="--g1:${g.c[0]};--g2:${g.c[1]}">${icon(k,'lg')}<span class="ng-t"><b>${E(g.name)}</b><small>${E(g.genre||'')}</small><em>${g.themes.length} poster theme${g.themes.length===1?'':'s'}</em></span><span class="ng-ck" aria-hidden="true">${ico('<path d="M5 12l5 5 9-10"/>')}</span></button>`}).join('')}</div>
 </div>
 <div class="nt-pane" data-p="2" hidden>
  <div class="nt-chosen" id="ntChosen"></div>
  <h2 id="ntTitle2">Name your tournament</h2>
  <label for="ntName">Tournament name</label>
  <input type="text" id="ntName" maxlength="60" autocomplete="off" placeholder="e.g. Weekend Scrims Week 3">
  <label id="ntMcL">Total matches</label>
  <div id="ntMc" role="group" aria-labelledby="ntMcL" style="display:flex;flex-wrap:wrap;gap:6px;align-items:center">${[6,12,18].map(n=>`<button type="button" class="btn" data-mc="${n}" aria-pressed="false">${n} matches</button>`).join('')}<button type="button" class="btn" data-mc="custom" aria-pressed="false">Custom</button><input type="number" id="ntMcN" min="1" max="30" inputmode="numeric" placeholder="1 to 30" aria-label="Custom match count" style="width:96px" hidden></div>
  <p class="hint">Optional. Matches are created for you and can be changed later in Match Manager.</p>
  <div class="nt-err" id="ntErr" role="alert"></div>
  <div class="nt-sum" id="ntSum" aria-label="Setup that will be applied"></div>
  <p class="hint" id="ntNote"></p>
 </div>
 <div class="nt-bar"><button type="button" class="btn" id="ntBack">Back</button><button type="button" class="btn p" id="ntCreate">Create tournament</button></div>
</div>`;
document.body.appendChild(box);

function chips(){
 const g=GAMES[st.game];if(!g)return'';
 const pts=g.ptab?g.ptab.split(',').slice(0,6).join('-')+(g.ptab.split(',').length>6?'\u2026':''):'Enter points by hand';
 const th=st.theme?themeName(st.theme):themeName(g.theme);
 return[['Placement points',pts],['Kill points',g.kmult?g.kmult+' per kill':'Not counted'],['Matches',g.matches?g.matches+' matches':'Type totals'],['Poster theme',th]]
  .map(a=>`<div><small>${E(a[0])}</small><b>${E(a[1])}</b></div>`).join('');
}
function show(step){
 st.step=step;
 box.querySelectorAll('.nt-pane').forEach(p=>p.hidden=+p.dataset.p!==step);
 box.querySelectorAll('.nt-steps li').forEach(li=>{const n=+li.dataset.s;li.classList.toggle('on',n===step);li.classList.toggle('done',n<step);n===step?li.setAttribute('aria-current','step'):li.removeAttribute('aria-current')});
 $('ntBack').hidden=step===1;$('ntCreate').hidden=step===1;
 box.querySelectorAll('.ng').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.game===st.game)));
 if(step===2){
  const g=GAMES[st.game];
  $('ntChosen').innerHTML=`${icon(st.game,'lg')}<div><small>Game</small><b>${E(g.name)}</b></div><button type="button" class="btn" id="ntChange">Change</button>`;
  $('ntChange').onclick=()=>show(1);
  $('ntSum').innerHTML=chips();
  $('ntNote').textContent=g.note+' You can edit all of this in the poster editor.';
  err('');if($('ntMc')){$('ntMc').querySelectorAll('[data-mc]').forEach(x=>x.setAttribute('aria-pressed','false'));$('ntMcN').hidden=true;$('ntMcN').value=''}setTimeout(()=>$('ntName').focus(),30);
 }else{const b=box.querySelector('.ng[aria-pressed=true]')||box.querySelector('.ng');if(b)setTimeout(()=>b.focus(),30)}
}
const err=t=>{$('ntErr').textContent=t;$('ntName').toggleAttribute('aria-invalid',!!t)};

function open(o){
 o=o||{};
 st.theme=o.theme||'';
 /* a theme that belongs to one game pre-selects it */
 let g=o.game||'';
 if(!g&&st.theme)g=['ff','codm','val'].find(k=>GAMES[k].themes.includes(st.theme))||'';
 st.game=GAMES[g]?g:'';
 st.from=o.from||document.activeElement;
 $('ntName').value='';err('');
 show(st.game?2:1);
 box.hidden=false;document.body.classList.add('nt-lock');
}
function close(keepFocus){
 box.hidden=true;document.body.classList.remove('nt-lock');
 if(!keepFocus&&st.from&&st.from.focus&&st.from.isConnected)st.from.focus();
}
window.PTM_NEW=open;
const mcBox=$('ntMc'),mcN=$('ntMcN');
const mcCount=()=>{const p=mcBox.querySelector('[aria-pressed="true"]');if(!p)return 0;if(p.dataset.mc==='custom')return Math.max(0,Math.min(30,Math.floor(+mcN.value)||0));return +p.dataset.mc};
mcBox.addEventListener('click',e=>{const b=e.target.closest('[data-mc]');if(!b)return;const on=b.getAttribute('aria-pressed')==='true';mcBox.querySelectorAll('[data-mc]').forEach(x=>x.setAttribute('aria-pressed','false'));if(!on)b.setAttribute('aria-pressed','true');mcN.hidden=!(b.dataset.mc==='custom'&&!on);if(!mcN.hidden)mcN.focus()});

$('hCreate').addEventListener('click',()=>open({from:$('hCreate')}));
const vn=$('vNew');if(vn)vn.addEventListener('click',()=>open({from:vn}));
$('ntClose').onclick=()=>close();
box.addEventListener('mousedown',e=>{if(e.target===box)close()});
$('ntBack').onclick=()=>show(1);
box.querySelector('.nt-games').addEventListener('click',e=>{const b=e.target.closest('.ng');if(!b)return;st.game=b.dataset.game;show(2)});
$('ntName').addEventListener('input',()=>err(''));
$('ntName').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();$('ntCreate').click()}});
$('ntCreate').addEventListener('click',()=>{
 const n=$('ntName').value.trim().slice(0,60);
 if(!st.game){show(1);return}
 if(!n){err('Give your tournament a name.');$('ntName').focus();return}
 if(typeof tourMap==='function'&&tourMap()[n]){err('You already have a tournament with this name. Choose another.');$('ntName').focus();return}
 const mc=mcCount();
 if(D.create(n,st.game,st.theme)){if(mc>0){const mi=$('matches');if(mi){mi.value=mc;mi.dispatchEvent(new Event('input',{bubbles:true}));try{D.tsave(n)}catch(x){}}}close(true)}else err('Could not save in this browser. Free some storage and try again.');
});
/* keyboard: Esc closes, Tab stays inside the dialog */
document.addEventListener('keydown',e=>{
 if(box.hidden)return;
 if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close();return}
 if(e.key!=='Tab')return;
 const f=[...box.querySelectorAll('button,input')].filter(x=>!x.disabled&&x.offsetParent!==null);
 if(!f.length)return;const a=f[0],z=f[f.length-1];
 if(e.shiftKey&&document.activeElement===a){e.preventDefault();z.focus()}
 else if(!e.shiftKey&&document.activeElement===z){e.preventDefault();a.focus()}
},true);
})();
