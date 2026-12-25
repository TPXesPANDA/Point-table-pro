/* Extras: undo/redo, Enter-key score entry, templates, insights (rank movement, form, qualification, head-to-head) */
(function(){
const $=id=>document.getElementById(id),E=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ls={get:(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}},set:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch(e){return false}}};
const say=t=>{const e=$('toast');if(e){e.textContent=t;e.classList.add('on');setTimeout(()=>e.classList.remove('on'),2200)}};
/* ---- undo / redo ---- */
const hist=[],fwd=[];let cur=JSON.stringify(S),tm;
const osave=window.save;
window.save=function(){osave.apply(this,arguments);clearTimeout(tm);tm=setTimeout(snap,500)};
function snap(){const j=JSON.stringify(S);if(j===cur)return;hist.push(cur);if(hist.length>60)hist.shift();fwd.length=0;cur=j;btns()}
function put(j){cur=j;S=JSON.parse(j);init();try{localStorage.setItem('ptm2',j)}catch(e){}btns()}
function undo(){clearTimeout(tm);snap();if(!hist.length)return;fwd.push(cur);put(hist.pop())}
function redo(){if(!fwd.length)return;hist.push(cur);put(fwd.pop())}
const bar=document.createElement('div');bar.className='xbar';
bar.innerHTML='<button class="btn" id="xU" type="button" title="Undo (Ctrl+Z)" aria-label="Undo">↶</button><button class="btn" id="xR" type="button" title="Redo (Ctrl+Y)" aria-label="Redo">↷</button><details class="xm"><summary class="btn">Tools</summary><div class="xmm"><button class="btn" id="xTs" type="button">Save as template</button><div id="xTl"></div><button class="btn" id="xNw" type="button">Start new week (clear scores)</button></div></details>';
document.querySelector('.top').appendChild(bar);
function btns(){$('xU').disabled=!hist.length;$('xR').disabled=!fwd.length}btns();
$('xU').onclick=undo;$('xR').onclick=redo;
document.addEventListener('keydown',e=>{const t=e.target,typing=t&&/INPUT|TEXTAREA|SELECT/.test(t.tagName);
 if((e.ctrlKey||e.metaKey)&&!typing){const k=e.key.toLowerCase();if(k==='z'){e.preventDefault();e.shiftKey?redo():undo()}else if(k==='y'){e.preventDefault();redo()}}
 if(e.key==='Enter'&&t&&t.closest&&t.closest('#mrows')&&t.tagName==='INPUT'){e.preventDefault();const a=[...$('mrows').querySelectorAll('input')],n=a[a.indexOf(t)+1];if(n){n.focus();n.select()}}});
/* ---- templates ---- */
const wipe=s=>{const c=JSON.parse(JSON.stringify(s));c.teams=(c.teams||[]).map(t=>({...t,ms:{},mp:0,win:0,place:0,kills:0}));return c};
function tpl(){const T=ls.get('ptm_tpl',{}),l=$('xTl');l.innerHTML=Object.keys(T).map(k=>`<div class="xr"><button class="btn" data-use="${E(k)}">${E(k)}</button><button class="btn" data-del="${E(k)}" aria-label="Delete template">✕</button></div>`).join('')||'<p class="sub">No templates yet.</p>'}
tpl();
$('xTs').onclick=()=>{const n=(S.title||'Template').trim().slice(0,30)||'Template',T=ls.get('ptm_tpl',{});T[n]=wipe(S);say(ls.set('ptm_tpl',T)?'Template saved: '+n:'Not enough browser storage');tpl()};
$('xTl').onclick=e=>{const T=ls.get('ptm_tpl',{}),u=e.target.dataset.use,d=e.target.dataset.del;if(u&&T[u]){put(JSON.stringify(Object.assign({},S,T[u])));say('Template loaded')}if(d){delete T[d];ls.set('ptm_tpl',T);tpl()}};
let arm=0;$('xNw').onclick=function(){if(!arm){arm=setTimeout(()=>{arm=0;this.textContent='Start new week (clear scores)'},3000);this.textContent='Click again to confirm';return}clearTimeout(arm);arm=0;this.textContent='Start new week (clear scores)';put(JSON.stringify(wipe(S)));say('New week started: teams and design kept')};
/* ---- insights ---- */
const sec=document.createElement('section');sec.id='insights';$('dash').after(sec);
let hA=0,hB=1,sig='';
const km=()=>isNaN(+S.kmult)?1:+S.kmult;
function model(){const n=MN(),T=S.teams.map((t,i)=>({i,n:t.n||'Team '+(i+1),m:Array.from({length:n},(_,k)=>{const e=(t.ms&&t.ms[k])||[],r=+e[0]||0,kl=+e[1]||0,pl=!!(r||kl);return{r,k:kl,pl,p:pl?pts(r)+kl*km():0}})}));
 let played=0;for(let k=0;k<n;k++)if(T.some(t=>t.m[k].pl))played=k+1;
 const sum=(t,u,f)=>t.m.slice(0,u).reduce((a,x)=>a+x[f],0),order=u=>T.slice().sort((a,b)=>sum(b,u,'p')-sum(a,u,'p')||sum(b,u,'k')-sum(a,u,'k')||a.i-b.i);
 return{n,T,played,sum,order}}
const form=(t,pl)=>t.m.slice(Math.max(0,pl-5),pl).map(x=>`<i class="xf ${x.r===1?'g':x.r&&x.r<=3?'s':''}">${x.pl?(x.r||'–'):'·'}</i>`).join('');
function draw(){const d=model(),{T,n,played,sum,order}=d;
 if(!T.length||!played){sec.innerHTML='<div class="panel"><h2>Insights</h2><p class="sub">Enter match results in the editor (Match results panel) to see rank movement, form, qualification and charts here.</p></div>';return}
 const cut=Math.min(T.length,Math.max(1,+ls.get('ptm_cut',Math.min(12,T.length))||1)),cu=order(played),pv=played>1?order(played-1):cu,pp={};pv.forEach((t,i)=>pp[t.i]=i);
 const maxK=Math.max(1,...T.flatMap(t=>t.m.map(x=>x.k))),per=pts(1)+maxK*km(),R=n-played,line=sum(cu[cut-1],played,'p'),next=cut<cu.length?sum(cu[cut],played,'p'):-1/0;
 const rows=cu.map((t,i)=>{const p=sum(t,played,'p'),dl=pp[t.i]-i,mv=played<2||!dl?'<span class="xm0">–</span>':dl>0?`<span class="xup">▲${dl}</span>`:`<span class="xdn">▼${-dl}</span>`;
  let st;if(p>next+R*per&&i<cut)st=['Safe','g'];else if(p+R*per<line)st=['Out','r'];else st=i<cut?['In the cut','s']:[`${Math.max(0,line-p+1)} pts behind`,'a'];
  return`<tr data-i="${t.i}"><td>${i+1}</td><td>${E(t.n)}</td><td><b>${Math.round(p*100)/100}</b></td><td>${mv}</td><td>${form(t,played)}</td><td><span class="xs ${st[1]}">${st[0]}</span></td></tr>`}).join('');
 const kills=Array.from({length:played},(_,k)=>T.reduce((a,t)=>a+t.m[k].k,0)),mx=Math.max(1,...kills),W=Math.max(260,played*44);
 const chart=`<svg viewBox="0 0 ${W} 140" role="img" aria-label="Kills per match" style="width:100%;max-width:${W*1.3}px">${kills.map((v,k)=>{const h=v/mx*100;return`<rect x="${k*44+8}" y="${118-h}" width="30" height="${h}" rx="4" fill="var(--acc)"/><text x="${k*44+23}" y="${112-h}" text-anchor="middle" font-size="11" fill="currentColor">${v}</text><text x="${k*44+23}" y="134" text-anchor="middle" font-size="11" fill="currentColor" opacity=".6">M${k+1}</text>`}).join('')}</svg>`;
 const fr=Array.from({length:played},(_,k)=>{const w=T.slice().sort((x,y)=>y.m[k].k-x.m[k].k)[0];return`<li><span>Match ${k+1} · ${w.m[k].k?E(w.n):'–'}</span><b>${w.m[k].k} kills</b></li>`}).join('');
 hA=Math.min(hA,T.length-1);hB=Math.min(hB,T.length-1);const A=T[hA],B=T[hB],opt=v=>T.map((t,i)=>`<option value="${i}"${i===v?' selected':''}>${E(t.n)}</option>`).join('');
 let wa=0,wb=0;const h2=Array.from({length:played},(_,k)=>{const a=A.m[k].p,b=B.m[k].p;if(a>b)wa++;else if(b>a)wb++;return`<tr><td>M${k+1}</td><td class="${a>b?'xw':''}">${Math.round(a*100)/100}</td><td class="${b>a?'xw':''}">${Math.round(b*100)/100}</td></tr>`}).join('');
 sec.innerHTML=`<div class="panel"><h2>Standings, movement and qualification</h2><label class="xl">Qualify top <input type="number" id="xCut" min="1" max="${T.length}" value="${cut}"> teams <small>(estimate: assumes a team can score at most ${Math.round(per*100)/100} points per match)</small></label><div class="xw2"><table class="xt"><thead><tr><th>#</th><th>Team</th><th>Pts</th><th>Move</th><th>Form</th><th>Status</th></tr></thead><tbody>${rows}</tbody></table></div></div>
 <div class="xg"><div class="panel"><h2>Kills per match</h2>${chart}</div><div class="panel"><h2>MVP of each match</h2><ol class="xo">${fr}</ol></div></div>
 <div class="panel"><h2>Head to head</h2><div class="xhh"><select id="xA">${opt(hA)}</select><span>vs</span><select id="xB">${opt(hB)}</select></div><table class="xt"><thead><tr><th>Match</th><th>${E(A.n)}</th><th>${E(B.n)}</th></tr></thead><tbody>${h2}<tr><td><b>Won</b></td><td><b>${wa}</b></td><td><b>${wb}</b></td></tr></tbody></table></div>`}
sec.addEventListener('change',e=>{if(e.target.id==='xCut')ls.set('ptm_cut',+e.target.value);if(e.target.id==='xA')hA=+e.target.value;if(e.target.id==='xB')hB=+e.target.value;sig='';tick()});
function tick(){if(document.body.dataset.view!=='dash')return;const s=JSON.stringify([S.teams.map(t=>[t.n,t.ms]),S.matches,S.ptab,S.kmult,hA,hB]);if(s!==sig){sig=s;const o={};sec.querySelectorAll('tr[data-i]').forEach(r=>o[r.dataset.i]=r.getBoundingClientRect().top);draw();if(!matchMedia('(prefers-reduced-motion:reduce)').matches)sec.querySelectorAll('tr[data-i]').forEach(r=>{const d=o[r.dataset.i]-r.getBoundingClientRect().top;if(d)r.animate([{transform:`translateY(${d}px)`},{transform:'none'}],{duration:350,easing:'ease-out'})})}}
setInterval(tick,700);
})();
