/* UI layer: theme toggle, home cards (pin/rename/duplicate/preview), continue + demo, mobile nav, motion, shortcuts, autosave label */
(function(){
const $=id=>document.getElementById(id),E=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ls={get:(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}},set:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch(e){return false}}};
const RM=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
const ico=d=>`<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const I={home:'<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/>',table:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M9 4v16"/>',dash:'<path d="M4 20V10M10 20V4M16 20v-8M22 20H2"/>',dl:'<path d="M12 3v12M7 10l5 5 5-5M4 21h16"/>',sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5"/>',moon:'<path d="M21 13A9 9 0 1111 3a7 7 0 0010 10z"/>'};
I.plus='<path d="M12 5v14M5 12h14"/>';
const ago=t=>{const s=(Date.now()-t)/1e3;return s<45?'just now':s<3600?Math.round(s/60)+' min ago':s<86400?Math.round(s/3600)+' h ago':Math.round(s/86400)+' d ago'};
const say=t=>{const e=$('toast');if(e){e.textContent=t;e.classList.add('on');setTimeout(()=>e.classList.remove('on'),2200)}};
/* theme */
const bar=document.querySelector('.xbar'),tb=document.createElement('button');tb.className='btn';tb.id='xT';tb.type='button';
function paintT(){const d=document.documentElement.dataset.theme!=='light';tb.innerHTML=ico(d?I.sun:I.moon);tb.title=tb.ariaLabel=d?'Switch to light mode':'Switch to dark mode'}
tb.onclick=()=>{const n=document.documentElement.dataset.theme==='light'?'dark':'light';document.documentElement.dataset.theme=n;ls.set('ptm_theme',n);try{localStorage.setItem('ptm_theme',n)}catch(e){}paintT()};
bar.insertBefore(tb,bar.firstChild);paintT();
const sv=document.createElement('span');sv.className='xsv';sv.setAttribute('aria-live','polite');bar.insertBefore(sv,bar.firstChild);
let stamp=0;const paintSv=()=>{sv.textContent=stamp?'Saved '+ago(stamp):''};
const o0=window.save;window.save=function(){o0.apply(this,arguments);stamp=Date.now();paintSv()};setInterval(paintSv,15000);
/* tournament timestamps, last opened */
const ts=()=>ls.get('ptm_ts',{}),pins=()=>ls.get('ptm_pin',[]);
const D=window.xDash;
window.xSaved=function(n,onlyOpen){const k=String(n).trim().slice(0,60);if(!onlyOpen){const t=ts();t[k]=Date.now();ls.set('ptm_ts',t)}ls.set('ptm_last',k)};
const write=m=>{try{localStorage.setItem('ptm2_t',JSON.stringify(m));return true}catch(e){say('Not enough browser storage');return false}};
function top3(s){const n=Math.max(0,Math.min(30,Math.floor(+s.matches)||0)),a=String(s.ptab||'').split(',').map(x=>+x||0),km=isNaN(+s.kmult)?1:+s.kmult;
 return(s.teams||[]).map(t=>{let p=0,k=0;if(n){for(let i=0;i<n;i++){const e=t.ms&&t.ms[i];if(!e)continue;const r=+e[0]||0,kl=+e[1]||0;if(!r&&!kl)continue;p+=r>0?(a[r-1]||0):0;k+=kl}}else{p=+t.place||0;k=+t.kills||0}return{n:t.n||'Team',t:Math.round((p+k*km)*100)/100,k}}).sort((x,y)=>y.t-x.t||y.k-x.k).slice(0,3)}
/* home */
const gmeta=o=>{const G=window.GX,id=G&&G.games[o&&o.game]?o.game:'pubg',g=G?G.games[id]:{name:'',c:['#888','#444']};return{id,name:g.name,g1:g.c[0],g2:g.c[1],src:G?G.logo(id):''}};
window.xHome=function(){const m=tourMap(),all=Object.keys(m),q=($('hSearch').value||'').trim().toLowerCase(),T=ts(),P=pins(),
 ks=all.filter(k=>k.toLowerCase().includes(q)).sort((a,b)=>(P.includes(b)-P.includes(a))||((T[b]||0)-(T[a]||0)));
 $('sTour').textContent=all.length;const hc=$('hCount');if(hc)hc.textContent=all.length?(ks.length===all.length?all.length+' saved':ks.length+' of '+all.length+' shown'):'Nothing saved yet';$('sTeams').textContent=all.reduce((a,k)=>a+((m[k].teams||[]).length),0);
 const last=ls.get('ptm_last',''),c=$('xCont');if(c){c.style.display=m[last]?'':'none';c.textContent='Continue: '+last}
 $('hList').innerHTML=ks.length?ks.map(k=>{const n=(m[k].teams||[]).length,top=top3(m[k]),pn=P.includes(k);
  return`<div class="tc"><div class="th"><span class="tav gi" style="--g1:${gmeta(m[k]).g1};--g2:${gmeta(m[k]).g2}"><img src="${gmeta(m[k]).src}" alt=""></span><div class="ti"><b title="${E(k)}">${E(k)}</b><small>${E(gmeta(m[k]).name)} · ${n} team${n===1?'':'s'}${T[k]?' · updated '+ago(T[k]):''}</small></div><button class="btn xpin${pn?' on':''}" data-pin="${E(k)}" aria-pressed="${pn}" aria-label="${pn?'Unpin':'Pin'} ${E(k)}" title="${pn?'Unpin':'Pin to top'}">★</button></div>
  <div class="xmini">${top.length?top.map((r,i)=>`<div><i>${i+1}</i><span>${E(r.n)}</span><b>${r.t}</b></div>`).join(''):'<p class="mo">Add teams to see the leaders</p>'}</div>
  <div class="ta"><button class="btn p" data-open="${E(k)}">Open</button><button class="btn" data-dup="${E(k)}">Duplicate</button><button class="btn" data-ren="${E(k)}">Rename</button><button class="btn" data-rm="${E(k)}">Delete</button></div></div>`}).join(''):`<div class="empty">${all.length?'No tournaments match your search.':'No saved tournaments yet. Create your first one above, or try the demo.'}</div>`};

$('hList').addEventListener('click',e=>{const d=e.target.dataset,m=tourMap();
 if(d.open&&m[d.open]){ls.set('ptm_last',d.open);D.openT(d.open);return}
 if(d.rm&&m[d.rm]){const b=e.target;if(!b.dataset.arm){b.dataset.arm='1';b.textContent='Tap again to delete';setTimeout(()=>{if(b.isConnected&&b.dataset.arm){delete b.dataset.arm;b.textContent='Delete'}},3000);return}
  const k=d.rm;delete m[k];if(write(m)){const t=ts();delete t[k];ls.set('ptm_ts',t);ls.set('ptm_pin',pins().filter(x=>x!==k));if(ls.get('ptm_last','')===k)ls.set('ptm_last','');try{tourSel()}catch(x){}window.xHome();say('Deleted');return}}
 if(d.pin){const P=pins(),i=P.indexOf(d.pin);i<0?P.push(d.pin):P.splice(i,1);ls.set('ptm_pin',P);window.xHome()}
 if(d.dup&&m[d.dup]){let n=d.dup+' (copy)',i=2;while(m[n])n=d.dup+' (copy '+i++ +')';m[n]=JSON.parse(JSON.stringify(m[d.dup]));m[n].title=n;if(write(m)){const t=ts();t[n]=Date.now();ls.set('ptm_ts',t);try{tourSel()}catch(x){}window.xHome();say('Duplicated')}}
 if(d.ren&&m[d.ren]){const b=e.target.closest('.tc').querySelector('.ti b'),inp=document.createElement('input');inp.value=d.ren;inp.maxLength=60;inp.className='xren';inp.setAttribute('aria-label','Tournament name');b.replaceWith(inp);inp.focus();inp.select();let done=0;
  const fin=ok=>{if(done)return;done=1;const v=inp.value.trim().slice(0,60);if(!ok||!v||v===d.ren||m[v]){window.xHome();if(ok&&m[v]&&v!==d.ren)say('That name is already used');return}
   m[v]=m[d.ren];m[v].title=v;delete m[d.ren];if(write(m)){const t=ts();t[v]=t[d.ren]||Date.now();delete t[d.ren];ls.set('ptm_ts',t);ls.set('ptm_pin',pins().map(x=>x===d.ren?v:x));if(ls.get('ptm_last','')===d.ren)ls.set('ptm_last',v);try{tourSel()}catch(x){}}window.xHome()};
  inp.onkeydown=ev=>{if(ev.key==='Enter')fin(true);if(ev.key==='Escape')fin(false)};inp.onblur=()=>fin(true)}});
/* continue + demo */
const cb=$('xCont'),db=$('xDemo');
cb.onclick=()=>{const k=ls.get('ptm_last','');if(tourMap()[k])D.openT(k)};
db.onclick=()=>{const N='Demo Cup';if(tourMap()[N]){D.openT(N);return}
 const nm=['Alpha Esports','Bravo Squad','Cobra Clan','Delta Force','Eclipse','Falcon X','Ghost Unit','Hydra'];let x=7;const r=()=>(x=(x*1103515245+12345)&0x7fffffff)/0x7fffffff;
 const teams=nm.map(n=>({n,mp:0,win:0,place:0,kills:0,ms:{}}));
 for(let m=0;m<4;m++){const o=nm.map((_,i)=>i).sort(()=>r()-.5);o.forEach((ti,pos)=>{teams[ti].ms[m]=[pos+1,Math.max(0,Math.round(r()*7-pos*.5))]})}
 S=Object.assign(JSON.parse(JSON.stringify(SAMPLE)),{title:N,teams,matches:4});D.setCur('');D.tsave(N);init();D.view('dash')};
/* mobile bottom nav: Home, Dashboard, New (raised), Poster, Export */
const nav=document.createElement('nav');nav.className='xnav';nav.setAttribute('aria-label','Main');
nav.innerHTML=[['vHome','Home',I.home],['vDash','Dashboard',I.dash],['new','New',I.plus],['vEdit','Control',I.table],['dl','Export',I.dl]].map(a=>`<button type="button" data-g="${a[0]}"${a[0]==='new'?' aria-label="New tournament"':''}>${ico(a[2])}<span>${a[1]}</span></button>`).join('');document.body.appendChild(nav);
nav.onclick=e=>{const g=e.target.closest('button');if(!g)return;const id=g.dataset.g;if(id==='dl'){$('vEdit').click();setTimeout(()=>$('dl').click(),250)}else if(id==='new')$('hCreate').click();else $(id).click()};
/* number keypads, swipe between matches */
new MutationObserver(()=>document.querySelectorAll('#mrows input,#teams input[type=number]').forEach(i=>{i.inputMode='numeric';i.enterKeyHint='next'})).observe(document.body,{childList:true,subtree:true});
let sx=null;const mp=$('mpanel');mp.addEventListener('touchstart',e=>{sx=e.touches[0].clientX},{passive:true});
mp.addEventListener('touchend',e=>{if(sx==null)return;const dx=e.changedTouches[0].clientX-sx;sx=null;if(Math.abs(dx)<70)return;const s=$('mpick'),i=s.selectedIndex+(dx<0?1:-1);if(i>=0&&i<s.options.length){s.selectedIndex=i;s.dispatchEvent(new Event('change',{bubbles:true}));say('Match '+(i+1))}});
/* count-up numbers */
function up(el){const t=el.textContent.trim();if(!/^-?\d+(\.\d+)?$/.test(t)||el._a)return;const to=+t;if(el._v===to)return;const from=el._v||0;el._v=to;if(RM()||from===to)return;el._a=1;const t0=performance.now(),dec=t.includes('.')?(t.split('.')[1].length):0;
 (function f(n){const k=Math.min(1,(n-t0)/450),v=from+(to-from)*(1-Math.pow(1-k,3));el.textContent=v.toFixed(dec);if(k<1)requestAnimationFrame(f);else{el.textContent=t;el._a=0}})(t0)}
new MutationObserver(()=>document.querySelectorAll('.kpi b,.hstats b').forEach(up)).observe(document.body,{childList:true,subtree:true,characterData:true});
/* shortcuts + help */
const help=document.createElement('div');help.id="xHelp";help.hidden=true;help.setAttribute('role','dialog');help.setAttribute('aria-label','Keyboard shortcuts');
help.innerHTML='<h2>Keyboard shortcuts</h2><dl><dt>N</dt><dd>New tournament (Home) or new team</dd><dt>Ctrl+S</dt><dd>Save tournament</dd><dt>Ctrl+Z / Ctrl+Y</dt><dd>Undo / redo</dd><dt>Enter</dt><dd>Next score box</dd><dt>?</dt><dd>Show or hide this help</dd><dt>Esc</dt><dd>Close</dd></dl>';document.body.appendChild(help);
const hk=document.createElement('button');hk.className='btn';hk.type='button';hk.textContent='Keyboard shortcuts';hk.onclick=()=>{help.hidden=!help.hidden;const d=document.querySelector('.xm');if(d)d.open=false};document.querySelector('.xmm').appendChild(hk);
document.addEventListener('keydown',e=>{const t=e.target,typing=t&&/INPUT|TEXTAREA|SELECT/.test(t.tagName);
 if(e.key==='Escape')help.hidden=true;
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){e.preventDefault();const b=$('vSave');if(b&&b.offsetParent)b.click()}
 if(typing||e.ctrlKey||e.metaKey||e.altKey)return;
 if(e.key==='?'){help.hidden=!help.hidden}
 if(e.key.toLowerCase()==='n'){if(document.body.dataset.view==='home'){e.preventDefault();$('hCreate').click()}else{const f=$('qTeam');if(f&&f.offsetParent){e.preventDefault();f.focus()}}}});
/* active tab in bottom nav */
const paintNav=()=>{const v=document.body.dataset.view,id={home:'vHome',edit:'vEdit',dash:'vDash'}[v];nav.querySelectorAll('button').forEach(b=>{b.dataset.g===id?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current')})};
new MutationObserver(paintNav).observe(document.body,{attributes:true,attributeFilter:['data-view']});paintNav();
window.xHome();
})();
