/* Match Manager: match status, single or bulk data entry, single-match and overall results, backups.
   Works on the existing data (S.matches, team.ms, team.pms). It only adds S.tid and S.mstat; nothing existing is changed or removed.
   Runs after app.js, dash.js and newtour.js (shares their globals). */
(function(){
const list=document.getElementById('teams');if(!list||!window.ptmFill)return;
const $=id=>document.getElementById(id);
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const MAXM=30,BK='ptm_mbk';
const ui={tab:'matches',mode:'single',res:'overall',sel:0,onlyDone:false,msg:'',bulkMsg:''};
const km=()=>isNaN(+S.kmult)?1:+S.kmult;
const r2=x=>Math.round(x*100)/100;
const tid=()=>{if(!S.tid)S.tid='T'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);return S.tid};
const mid=i=>tid()+'-M'+(i+1);

/* ---------- data helpers ---------- */
const entry=(t,i)=>{const e=t.ms&&t.ms[i];return e&&((+e[0]||0)||(+e[1]||0))?e:null};
const stat=i=>(S.mstat&&S.mstat[i]==='done')?'done':(S.teams.some(t=>entry(t,i))?'data':'pending');
const LABEL={pending:'Pending',data:'Data Added',done:'Completed'};
function calc(t,i){const e=entry(t,i);if(!e)return null;const r=+e[0]||0,k=+e[1]||0,pl=(e[2]!=null&&e[2]!=='')?(+e[2]||0):pts(r),kp=r2(k*km());return{r,k,pl,kp,tot:r2(pl+kp)}}
function overall(){
 const idx=[];for(let i=0;i<MN();i++){const s=stat(i);if(s==='done'||(!ui.onlyDone&&s==='data'))idx.push(i)}
 const rows=S.teams.map(t=>{let mp=0,win=0,pl=0,k=0;idx.forEach(i=>{const c=calc(t,i);if(!c)return;mp++;if(c.r===1)win++;pl+=c.pl;k+=c.k});return{t,mp,win,pl,k,kp:r2(k*km()),tot:r2(pl+k*km())}}).filter(r=>r.t.n||r.mp);
 rows.sort((a,b)=>b.tot-a.tot||b.k-a.k||b.win-a.win);return{rows,idx}}
function issues(i){
 const out=[],seen={},n=S.teams.filter(t=>t.n).length;
 S.teams.forEach(t=>{const e=entry(t,i);if(!e)return;const r=+e[0]||0,nm=t.n||'A team';
  if(r>n)out.push(nm+': rank '+r+' is higher than the number of teams ('+n+').');
  if(r){if(seen[r])out.push('Rank '+r+' is used twice ('+seen[r]+' and '+nm+').');else seen[r]=nm}
  else out.push(nm+': rank is missing.')});
 return out}
function lastPlaces(){return S.teams.filter(t=>t.n).length}

/* ---------- backups (match data only, never photos or other records) ---------- */
const bkAll=()=>{try{return JSON.parse(localStorage.getItem(BK)||'{}')||{}}catch(e){return{}}};
const snap=()=>({matches:MN(),mstat:S.mstat||{},teams:S.teams.map(t=>({n:t.n,ms:t.ms||{},pms:t.pms||{}}))});
function backup(label){const a=bkAll(),k=tid(),l=a[k]||[];l.unshift({at:Date.now(),label,data:JSON.parse(JSON.stringify(snap()))});a[k]=l.slice(0,10);
 try{localStorage.setItem(BK,JSON.stringify(a));return true}catch(e){return false}}
function restore(n){const b=(bkAll()[tid()]||[])[n];if(!b)return false;backup('Before restore');const d=b.data;
 S.matches=Math.max(MN(),d.matches||0);S.mstat=Object.assign({},d.mstat);
 d.teams.forEach(x=>{const t=S.teams.find(y=>y.n===x.n);if(!t)return;t.ms=JSON.parse(JSON.stringify(x.ms||{}));t.pms=JSON.parse(JSON.stringify(x.pms||{}));if(window.ptmAgg&&Object.keys(t.pms).length)window.ptmAgg(t)});
 return true}
const when=ts=>new Date(ts).toLocaleString([],{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});

/* ---------- changes (each touches only the chosen match) ---------- */
function refresh(){try{matchList()}catch(e){}try{teamList()}catch(e){}render()}
function clearMatch(i){
 backup('Before clearing Match '+(i+1));
 S.teams.forEach(t=>{const had=t.pms&&t.pms[i+1];if(t.ms)delete t.ms[i];if(t.pms)delete t.pms[i+1];
  if(had){if(t.pms&&Object.keys(t.pms).length&&window.ptmAgg)window.ptmAgg(t);else(t.players||[]).forEach(p=>{if(p){p.k=0;p.dmg=0;p.t=''}})}});
 if(S.mstat)delete S.mstat[i];refresh()}
function setCount(n){n=Math.max(0,Math.min(MAXM,Math.floor(+n)||0));
 let top=0;for(let i=0;i<MAXM;i++)if(S.teams.some(t=>entry(t,i)||(t.pms&&t.pms[i+1])))top=i+1;
 if(n<top){ui.msg='Match '+top+' already has data. Clear it first to go below '+top+' matches.';return false}
 S.matches=n;ui.msg='';if(ui.sel>=n)ui.sel=Math.max(0,n-1);refresh();return true}

/* ---------- the dialog ---------- */
const css=document.createElement('style');
css.textContent=`.mm{width:min(760px,96vw);max-height:92vh;padding:0;border:1px solid #475569;border-radius:14px;background:#0f172a;color:#f1f5f9;overflow:hidden}
.mm[open]{display:flex;flex-direction:column}.mm::backdrop{background:rgba(2,6,23,.7)}
.mm-h{display:flex;gap:8px;align-items:center;justify-content:space-between;padding:12px 14px;border-bottom:1px solid #334155}
.mm-h h3{margin:0;font-size:18px}.mm-h small{color:#94a3b8}
.mm-b{padding:12px 14px;overflow:auto;flex:1}
.mm-tabs{display:flex;gap:6px;padding:8px 14px;border-bottom:1px solid #334155;flex-wrap:wrap}
.mm button{cursor:pointer}.mm .on{outline:2px solid #38bdf8}
.mm-seg{display:inline-flex;gap:0;border:1px solid #475569;border-radius:10px;overflow:hidden;margin:2px 0 10px}
.mm-seg button{border:0;border-radius:0;margin:0}
.mm-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px}
.mm-card{border:1px solid #334155;border-radius:10px;padding:8px;background:#111c33;display:flex;flex-direction:column;gap:6px}
.mm-chip{display:inline-block;padding:2px 8px;border-radius:99px;font-size:12px;width:fit-content}
.mm-pending{background:#334155}.mm-data{background:#92400e}.mm-done{background:#166534}
.mm-row{display:grid;grid-template-columns:minmax(0,2fr) 1fr 1fr 1fr;gap:6px;margin-top:5px;align-items:center}
.mm-row input{min-width:0;width:100%}.mm-n{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.mm-warn{color:#fbbf24;font-size:13px;margin:6px 0}.mm-ok{color:#4ade80;font-size:13px}
.mm-scroll{overflow-x:auto}.mm-t{border-collapse:collapse;width:100%;min-width:430px}
.mm-t th,.mm-t td{padding:5px 6px;text-align:right;border-bottom:1px solid #1e293b}.mm-t th:nth-child(2),.mm-t td:nth-child(2){text-align:left}
.mm-t th{color:#94a3b8;font-weight:600;font-size:12px}
.mm textarea{width:100%;min-height:110px;font-family:inherit}
.mm h4{margin:12px 0 4px}.mm small{color:#94a3b8}
.mm-bar{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}`;
document.head.appendChild(css);
const dlg=document.createElement('dialog');dlg.className='mm';dlg.setAttribute('aria-label','Match Manager');document.body.appendChild(dlg);
const btn=document.createElement('button');btn.type='button';btn.className='btn p full';btn.textContent='🎯 Match Manager';
list.before(btn);

const tabBtn=(k,l)=>`<button type="button" class="btn${ui.tab===k?' p on':''}" data-tab="${k}">${l}</button>`;
const seg=(attr,cur,opts)=>`<div class="mm-seg" role="group">${opts.map(([v,l])=>`<button type="button" class="btn${cur===v?' p on':''}" ${attr}="${v}">${l}</button>`).join('')}</div>`;
const matchSel=(id)=>`<select id="${id}" data-pick aria-label="Match">${Array.from({length:MN()},(_,i)=>`<option value="${i}"${i===ui.sel?' selected':''}>Match ${i+1} - ${LABEL[stat(i)]}</option>`).join('')}</select>`;

function viewMatches(){
 const n=MN();
 let h=`<div class="mm-bar" style="margin:0 0 10px"><label for="mmN" style="align-self:center">Total matches</label>${[6,12,18].map(v=>`<button type="button" class="btn${n===v?' p on':''}" data-count="${v}">${v}</button>`).join('')}<input type="number" id="mmN" min="0" max="${MAXM}" inputmode="numeric" value="${n||''}" placeholder="Custom" style="width:90px" aria-label="Custom match count"><button type="button" class="btn" data-count="custom">Set</button></div>`;
 if(ui.msg)h+=`<p class="mm-warn">${E(ui.msg)}</p>`;
 if(!n)return h+'<p>Choose how many matches this tournament has. Match 1, Match 2 and so on are created automatically.</p>';
 h+='<div class="mm-grid">'+Array.from({length:n},(_,i)=>{const s=stat(i),c=S.teams.filter(t=>entry(t,i)).length;
  return `<div class="mm-card"><b>Match ${i+1}</b><span class="mm-chip mm-${s}">${LABEL[s]}</span><small>${c} of ${S.teams.length} teams</small><div class="mm-bar" style="margin:0"><button type="button" class="btn" data-go="entry:${i}">Enter</button><button type="button" class="btn" data-go="result:${i}">Result</button></div>${s==='pending'?'':`<button type="button" class="btn" data-done="${i}">${s==='done'?'Reopen':'Mark completed'}</button>`}</div>`}).join('')+'</div>';
 const bk=(bkAll()[tid()]||[]);
 h+=`<h4>Backup and recovery</h4><small>Backups hold match data only. Restoring never deletes teams, players or photos.</small><div class="mm-bar"><button type="button" class="btn" data-act="backup">Back up now</button></div>`;
 if(bk.length)h+=`<div class="mm-bar"><select id="mmBk" aria-label="Choose a backup">${bk.map((b,i)=>`<option value="${i}">${E(when(b.at))} - ${E(b.label)}</option>`).join('')}</select><button type="button" class="btn" data-act="restore">Restore</button></div>`;
 return h+`<p class="mm-ok" data-bkmsg>${E(ui.bkMsg||'')}</p><small>Tournament ID ${E(tid())}</small>`}

function viewEntry(){
 const n=MN();if(!n)return '<p>Set the total number of matches first (Matches tab).</p>';
 let h=seg('data-mode',ui.mode,[['single','Single match'],['multi','Multiple matches']]);
 if(ui.mode==='multi'){
  return h+`<p>One player per line, with the match number first:</p><p><code>Match, Slot, Team, Player, Kills, Damage, Time, Placement points</code></p>
  <label for="mmBM">Add this list to</label><select id="mmBM" data-bulkm><option value="0">Match number is in each line</option>${Array.from({length:n},(_,k)=>`<option value="${k+1}"${ui.bulkM===k+1?' selected':''}>Match ${k+1} (every line)</option>`).join('')}</select><textarea data-bulk placeholder="1, 1, DK, ShadowX, 5, 1240, 18:30, 10&#10;2, 1, DK, ShadowX, 3, 900, 15:00, 6"></textarea>
  <label style="display:block;margin-top:6px"><input type="checkbox" data-upd> Also update matches that already have data (off: existing data is never replaced)</label>
  <div class="mm-bar"><button type="button" class="btn p" data-act="bulk">Add data</button></div><p class="mm-ok" data-bulkmsg>${E(ui.bulkMsg)}</p>`}
 const i=Math.min(ui.sel,n-1);ui.sel=i;
 h+=`<div class="mm-bar" style="margin:0 0 6px">${matchSel('mmE')}<span class="mm-chip mm-${stat(i)}">${LABEL[stat(i)]}</span></div>`;
 h+=`<small>Rank 1 is the winner. Leave Place pts empty to use the points table.</small><div class="mm-row"><b>Team</b><b>Rank</b><b>Kills</b><b>Place pts</b></div>`;
 h+=S.teams.map((t,j)=>{const e=(t.ms&&t.ms[i])||[];const p=(e[2]!=null&&e[2]!=='')?e[2]:'';
  return `<div class="mm-row"><span class="mm-n">${E(t.n||'Team '+(j+1))}</span>${['0','1','2'].map((c,x)=>`<input type="number" min="0" inputmode="numeric" data-t="${j}" data-c="${c}" value="${x===2?p:(e[x]||'')}" placeholder="${x===2&&e[0]?pts(+e[0]):''}" aria-label="${['Rank','Kills','Placement points'][x]} for ${E(t.n||'team')}">`).join('')}</div>`}).join('');
 h+=`<div data-iss>${issuesHtml(i)}</div>`;
 h+=`<h4>Player stats for this match</h4><small>Team, Player, Kills, Damage, Time (existing players of this match are updated)</small><textarea data-pl placeholder="DK, ShadowX, 5, 1240, 18:30"></textarea><div class="mm-bar"><button type="button" class="btn" data-act="players">Save player stats</button><button type="button" class="btn" data-act="clear">Clear this match</button></div><p class="mm-ok" data-plmsg>${E(ui.plMsg||'')}</p>`;
 return h}
function issuesHtml(i){const a=issues(i);return a.length?a.map(x=>`<p class="mm-warn">${E(x)}</p>`).join(''):(stat(i)==='pending'?'':'<p class="mm-ok">No problems found.</p>')}

function viewResults(){
 const n=MN();if(!n)return '<p>Set the total number of matches first (Matches tab).</p>';
 let h=seg('data-res',ui.res,[['single','Single match result'],['overall','Overall tournament']]);
 if(ui.res==='single'){
  const i=Math.min(ui.sel,n-1);ui.sel=i;
  const rows=S.teams.map(t=>({t,c:calc(t,i)})).filter(x=>x.c).sort((a,b)=>a.c.r-b.c.r||b.c.tot-a.c.tot);
  h+=`<div class="mm-bar" style="margin:0 0 6px">${matchSel('mmR')}<span class="mm-chip mm-${stat(i)}">${LABEL[stat(i)]}</span><button type="button" class="btn" data-poster="${i}">Show on poster</button></div>`;
  if(!rows.length)return h+'<p>No data for this match yet.</p>';
  h+=`<div class="mm-scroll"><table class="mm-t"><tr><th>Place</th><th>Team</th><th>Place pts</th><th>Kills</th><th>Kill pts</th><th>Total</th></tr>${rows.map(x=>`<tr><td>${x.c.r}</td><td>${E(x.t.n)}</td><td>${x.c.pl}</td><td>${x.c.k}</td><td>${x.c.kp}</td><td><b>${x.c.tot}</b></td></tr>`).join('')}</table></div>`;
  const pl=S.teams.filter(t=>t.pms&&t.pms[i+1]);
  h+='<h4>Player statistics</h4>';
  h+=pl.length?pl.map(t=>`<b>${E(t.n)}</b><div class="mm-scroll"><table class="mm-t"><tr><th>#</th><th>Player</th><th>Kills</th><th>Damage</th><th>Time</th></tr>${Object.entries(t.pms[i+1]).map(([nm,q],x)=>`<tr><td>${x+1}</td><td>${E(nm)}</td><td>${q.k}</td><td>${q.dmg}</td><td>${E(q.t)}</td></tr>`).join('')}</table></div>`).join(''):'<small>No player stats saved for this match.</small>';
  return h}
 const o=overall();
 h+=`<label style="display:block;margin-bottom:6px"><input type="checkbox" data-onlydone${ui.onlyDone?' checked':''}> Count completed matches only</label><small>Matches counted: ${o.idx.length?o.idx.map(i=>i+1).join(', '):'none yet'}</small>`;
 if(!o.idx.length)return h+'<p>Add match data to see the overall standings.</p>';
 h+=`<div class="mm-bar" style="margin:6px 0"><button type="button" class="btn" data-poster="-1">Show on poster</button></div><div class="mm-scroll"><table class="mm-t"><tr><th>Rank</th><th>Team</th><th>M</th><th>WWCD</th><th>Place pts</th><th>Kill pts</th><th>Kills</th><th>Total</th></tr>${o.rows.map((r,x)=>`<tr><td>${x+1}</td><td>${E(r.t.n)}</td><td>${r.mp}</td><td>${r.win}</td><td>${r.pl}</td><td>${r.kp}</td><td>${r.k}</td><td><b>${r2(r.tot)}</b></td></tr>`).join('')}</table></div>`;
 return h}

function draw(){
 dlg.innerHTML=`<div class="mm-h"><div><h3>Match Manager</h3><small>${E(S.title||'Untitled tournament')} - ${MN()} match${MN()===1?'':'es'}</small></div><div class="mm-bar" style="margin:0"><button type="button" class="btn" data-act="save">💾 Save</button><button type="button" class="btn p" data-act="close">Done</button></div></div>
 <div class="mm-tabs">${tabBtn('matches','Matches')}${tabBtn('entry','Data entry')}${tabBtn('results','Results')}</div>
 <div class="mm-b">${ui.tab==='matches'?viewMatches():ui.tab==='entry'?viewEntry():viewResults()}<p class="mm-ok" data-top>${E(ui.top||'')}</p></div>`}
const open=()=>{if(!dlg.open)dlg.showModal();draw()};
btn.onclick=()=>{tid();ui.top='';draw();dlg.showModal()};

dlg.addEventListener('click',e=>{
 const g=k=>{const x=e.target.closest('['+k+']');return x&&dlg.contains(x)?x:null};let b;
 if(b=g('data-tab')){ui.tab=b.dataset.tab;ui.top='';return draw()}
 if(b=g('data-mode')){ui.mode=b.dataset.mode;return draw()}
 if(b=g('data-res')){ui.res=b.dataset.res;return draw()}
 if(b=g('data-go')){const [t,i]=b.dataset.go.split(':');ui.sel=+i;ui.tab=t==='entry'?'entry':'results';if(t==='entry')ui.mode='single';else ui.res='single';return draw()}
 if(b=g('data-done')){const i=+b.dataset.done;S.mstat=S.mstat||{};if(S.mstat[i]==='done')delete S.mstat[i];else S.mstat[i]='done';render();return draw()}
 if(b=g('data-count')){const v=b.dataset.count==='custom'?dlg.querySelector('#mmN').value:b.dataset.count;setCount(v);return draw()}
 if(b=g('data-poster')){const v=+b.dataset.poster;try{matchList()}catch(x){}const pv=$('pview');if(pv){pv.value=String(v);pv.dispatchEvent(new Event('change'))}ui.top=v<0?'Poster now shows the overall standings.':'Poster now shows Match '+(v+1)+'.';return draw()}
 if(!(b=g('data-act')))return;
 const act=b.dataset.act,i=ui.sel;
 if(act==='close')return dlg.close();
 if(act==='save'){const n=String(S.title||'').trim();ui.top=!n?'Enter a tournament name first.':(window.xDash&&window.xDash.tsave(n)?'Saved "'+n+'".':'Could not save in this browser.');return draw()}
 if(act==='backup'){ui.bkMsg=backup('Manual backup')?'Backup saved.':'Not enough browser storage for a backup.';return draw()}
 if(act==='restore'){const s=dlg.querySelector('#mmBk');if(s&&restore(+s.value)){refresh();ui.bkMsg='Restored. Your state before restoring was backed up too.'}else ui.bkMsg='Could not restore that backup.';return draw()}
 if(act==='clear'){if(!b.dataset.arm){b.dataset.arm='1';b.textContent='Tap again to clear Match '+(i+1);setTimeout(()=>{if(b.isConnected){delete b.dataset.arm;b.textContent='Clear this match'}},3000);return}
  clearMatch(i);ui.plMsg='Match '+(i+1)+' cleared. A backup was saved first.';return draw()}
 if(act==='bulk'){const ta=dlg.querySelector('[data-bulk]'),txt=ta.value;if(!txt.trim()){ui.bulkMsg='Paste some lines first.';return draw()}
  backup('Before bulk add');const upd=dlg.querySelector('[data-upd]').checked;
  ptmFill(txt,{keep:!upd,max:MN(),needM:!ui.bulkM,defM:ui.bulkM||0});const s=window.ptmFillStats;
  ui.bulkMsg='Added '+s.done+' lines to '+s.matches.length+' match'+(s.matches.length===1?'':'es')+(s.matches.length?' ('+s.matches.map(x=>x).sort((a,b)=>a-b).join(', ')+')':'')+'. Skipped: '+s.dup+' duplicate, '+s.kept+' in matches that already have data, '+s.bad+' invalid or outside 1-'+MN()+'.';
  refresh();return draw()}
 if(act==='players'){const ta=dlg.querySelector('[data-pl]'),txt=ta.value;if(!txt.trim()){ui.plMsg='Paste some lines first.';return draw()}
  backup('Before player stats, Match '+(i+1));
  ptmFill(txt,{defM:i+1,players:true,noNew:true,max:MN()});const s=window.ptmFillStats;
  ui.plMsg='Saved '+s.done+' players. Skipped: '+s.dup+' duplicate, '+s.bad+' unknown team or invalid.';refresh();return draw()}
});
dlg.addEventListener('change',e=>{
 const t=e.target;
 if(t.matches('[data-pick]')){ui.sel=+t.value;return draw()}
 if(t.matches('[data-bulkm]')){ui.bulkM=+t.value||0;return}
 if(t.matches('[data-onlydone]')){ui.onlyDone=t.checked;return draw()}
});
dlg.addEventListener('input',e=>{
 const el=e.target;if(el.dataset.t==null)return;
 const t=S.teams[+el.dataset.t],i=ui.sel,c=+el.dataset.c;if(!t)return;
 t.ms=t.ms||{};const e0=(t.ms[i]||[0,0]).slice();while(e0.length<2)e0.push(0);
 const v=el.value;
 if(c<2)e0[c]=Math.max(0,Math.floor(+v)||0);
 else if(v==='')e0.length=2;else e0[2]=Math.max(0,+v||0);
 if(!e0[0]&&!e0[1]&&e0.length<3)delete t.ms[i];else t.ms[i]=e0;
 const box=dlg.querySelector('[data-iss]');if(box)box.innerHTML=issuesHtml(i);
 try{matchList()}catch(x){}render()});
dlg.addEventListener('close',()=>{try{teamList()}catch(e){}});
window.ptmMatchMgr={open:()=>{tid();draw();dlg.showModal()}};
})();
