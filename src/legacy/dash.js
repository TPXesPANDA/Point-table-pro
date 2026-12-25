(function(){
const fmt=n=>Number.isInteger(n)?n:(Math.round(n*10)/10);
const av=t=>(t&&t.logo)||gameLogo()||(window.ptmLogo?window.ptmLogo(String((t&&t.n)||'?')):'');
function dash(){
 const el=$("dash");if(!el)return;
 const ts=computed().filter(t=>String(t.n||"").trim());
 if(!ts.length){el.innerHTML='<div class="dhead"><div><small>Tournament dashboard</small><h1>'+esc(S.title||"Untitled")+'</h1></div></div><div class="panel empty"><b>No teams yet</b><br>Add teams in the box above, or open the Control Panel to paste a slot list.</div>';return}
 const m=isNaN(+S.kmult)?1:+S.kmult;
 const kills=ts.reduce((a,t)=>a+(+t.kills||0),0),tot=ts.reduce((a,t)=>a+t.tot,0);
 const mx=Math.max(1,...ts.map(t=>t.tot)),played=Math.max(0,...ts.map(t=>+t.mp||0));
 const by=k=>ts.slice().sort((a,b)=>(+b[k]||0)-(+a[k]||0))[0];
 const fr=by("kills"),wn=by("win"),pl=by("place");
 const top3=ts.slice(0,3),order=[1,0,2].filter(i=>top3[i]);
 const rows=ts.slice(0,16).map((t,i)=>{const pp=(+t.place||0)/mx*100,kp=(+t.kills||0)*m/mx*100;
  return `<div class="lr"><span class="rk">${i+1}</span><img class="av" src="${av(t)}" alt=""><span class="nm" title="${esc(t.n)}">${esc(t.n)}</span><div class="bar"><i class="a" style="width:${pp}%"></i><i class="b" style="width:${kp}%"></i></div><span class="tt">${fmt(t.tot)}</span></div>`}).join("");
 const tr=ts.map((t,i)=>`<tr class="${i<3?'r'+(i+1):''}"><td><span class="rb">${i+1}</span></td><td><span class="tn"><img class="av" src="${av(t)}" alt="">${esc(t.n)}</span></td><td>${t.mp||0}</td><td>${t.win||0}</td><td>${fmt(+t.place||0)}</td><td>${t.kills||0}</td><td class="tcell"><i style="width:${t.tot/mx*100}%"></i><b>${fmt(t.tot)}</b></td></tr>`).join("");
 const frag=ts.slice().sort((a,b)=>(+b.kills||0)-(+a.kills||0)).slice(0,5),mk=Math.max(1,+frag[0].kills||0);
 const fl=frag.map((t,i)=>`<div class="lr f"><span class="rk">${i+1}</span><img class="av" src="${av(t)}" alt=""><span class="nm" title="${esc(t.n)}">${esc(t.n)}</span><div class="bar"><i class="b" style="width:${(+t.kills||0)/mk*100}%"></i></div><span class="tt">${t.kills||0}</span></div>`).join("");
 el.innerHTML=`
 <div class="dhead"><div><small>Tournament dashboard</small><h1>${esc(S.title||"Untitled")}</h1></div><button class="btn p" id="goEdit" type="button">Open poster editor</button></div>
 <div class="kpis">
  <div class="kpi"><small>Teams</small><b>${ts.length}</b><span>in this tournament</span></div>
  <div class="kpi lead"><small>Leader</small><b>${fmt(ts[0].tot)}</b><span>${esc(ts[0].n)}</span></div>
  <div class="kpi"><small>Total kills</small><b>${kills}</b><span>${m}× per kill</span></div>
  <div class="kpi"><small>Avg points</small><b>${fmt(tot/ts.length)}</b><span>per team</span></div>
  <div class="kpi"><small>Matches</small><b>${played||MN()||"–"}</b><span>played</span></div>
 </div>
 <div class="dgrid">
  <section class="panel"><h2>Points breakdown</h2>
   <div class="lg"><span><s style="background:var(--acc2)"></s>Placement</span><span><s style="background:var(--acc)"></s>Kills</span></div>
   <div class="lb">${rows}</div>${ts.length>16?`<div class="hint">Showing top 16 of ${ts.length}. Full list below.</div>`:""}</section>
  <div class="dside">
   <section class="panel"><h2>Top 3</h2><div class="pod">${order.map(i=>`<div class="pc p${i+1}"><em>#${i+1}</em><img class="av big" src="${av(top3[i])}" alt=""><b>${esc(top3[i].n)}</b><strong>${fmt(top3[i].tot)}</strong></div>`).join("")}</div></section>
   <section class="panel"><h2>Highlights</h2><div class="hl">
    <div><span>Top fragger</span><b>${esc(fr.n)} · ${fr.kills||0} kills</b></div>
    <div><span>Most wins</span><b>${esc(wn.n)} · ${wn.win||0}</b></div>
    <div><span>Best placement pts</span><b>${esc(pl.n)} · ${fmt(+pl.place||0)}</b></div></div></section>
   <section class="panel"><h2>Top fraggers</h2><div class="lb">${fl}</div></section>
  </div>
 </div>
 <section class="panel"><h2>Full standings</h2><div class="tw"><table class="dt"><thead><tr><th>#</th><th>Team</th><th>MP</th><th>Win</th><th>Place</th><th>Kills</th><th>Total</th></tr></thead><tbody>${tr}</tbody></table></div></section>`;
 const g=$("goEdit");if(g)g.onclick=()=>view("edit")}
function quick(){const n=$("qName");if(document.activeElement!==n)n.value=S.title||"";
 $("qChips").innerHTML=S.teams.map((t,i)=>`<span class="chip"><img class="av" src="${av(t)}" alt=""><span>${esc(t.n||"Team "+(i+1))}</span><button type="button" data-q="${i}" aria-label="Remove team">✕</button></span>`).join("")}
function addQ(){const f=$("qTeam"),v=f.value.trim();if(!v)return;S.teams.push(Object.assign({n:v.slice(0,40),mp:0,win:0,place:0,kills:0},window.ptmNew?window.ptmNew():{}));teamList();render();f.value="";f.focus()}
$("qName").addEventListener("input",e=>{S.title=e.target.value;$("title").value=e.target.value;render()});
$("qTeam").addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();addQ()}});
$("qAdd").onclick=addQ;
$("qChips").addEventListener("click",e=>{const i=e.target.dataset.q;if(i==null)return;S.teams.splice(+i,1);teamList();render()});
let cur='';
function tsave(n){n=String(n||'').trim().slice(0,60);if(!n)return false;const m=tourMap();if(cur&&cur!==n)delete m[cur];m[n]=JSON.parse(JSON.stringify(S));try{localStorage.setItem('ptm2_t',JSON.stringify(m));cur=n;tourSel(n);if(window.xSaved)window.xSaved(n);return true}catch(e){return false}}
function toast(t){const e=$('toast');e.textContent=t;e.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove('on'),2200)}
function home(){if(window.xHome)return window.xHome();const m=tourMap(),all=Object.keys(m),q=($('hSearch').value||'').trim().toLowerCase(),ks=all.filter(k=>k.toLowerCase().includes(q));
 $('sTour').textContent=all.length;$('sTeams').textContent=all.reduce((a,k)=>a+((m[k].teams||[]).length),0);
 $('hList').innerHTML=ks.length?ks.map(k=>{const tm=(m[k].teams||[]).map(t=>String(t.n||'').trim()).filter(Boolean),n=(m[k].teams||[]).length;
  return `<div class='tc'><div class='th'><span class='tav'>${window.ptmLogo?`<img src="${window.ptmLogo(k)}" alt="">`:esc(k[0]||'?').toUpperCase()}</span><div class='ti'><b title='${esc(k)}'>${esc(k)}</b><small>${n} team${n===1?'':'s'}</small></div></div><div class='tchips'>${tm.slice(0,3).map(x=>`<span>${esc(x)}</span>`).join('')}${tm.length>3?`<span class='mo'>+${tm.length-3}</span>`:''}${tm.length?'':`<span class='mo'>No teams yet</span>`}</div><div class='ta'><button class='btn p' data-open='${esc(k)}'>Open</button><button class='btn' data-rm='${esc(k)}'>Delete</button></div></div>`}).join(''):`<div class='empty'>${all.length?'No tournaments match your search.':'No saved tournaments yet. Create your first one above.'}</div>`}
$('hSearch').addEventListener('input',home);
function openT(k){const m=tourMap();if(!m[k])return;S=Object.assign(JSON.parse(JSON.stringify(SAMPLE)),JSON.parse(JSON.stringify(m[k])));cur=k;init();if(window.xSaved)window.xSaved(k,1);view('dash')}
function createT(n,gid,th){n=String(n||'').trim().slice(0,60);if(!n)return false;
 if(tourMap()[n]){openT(n);toast('Opened existing tournament');return true}
 S=Object.assign(JSON.parse(JSON.stringify(SAMPLE)),{title:n,teams:[]});cur='';init();
 if(gid&&window.GX&&GX.games[gid]){GX.apply(gid);init()}
 if(th&&$('theme').querySelector('option[value="'+th+'"]')){const sel=$('theme');sel.value=th;sel.dispatchEvent(new Event('input',{bubbles:true}))}
 if(!tsave(n)){toast('Could not save in this browser');return false}
 toast('Tournament created');view('edit');setTimeout(()=>{const q=$('qTeam');if(q)q.focus()},80);return true}
$('vSave').onclick=()=>{const n=String(S.title||'').trim();if(!n){toast('Enter a tournament name first');return}toast(tsave(n)?'Tournament saved':'Not enough browser storage')};
$('vHome').onclick=()=>view('home');
document.querySelector('.logo').onclick=()=>view('home');
let _at;function auto(){const cn=$('curName'),G=window.GX,gi=G&&G.games[S.game]?S.game:'pubg';cn.innerHTML=(G?'<img class="cg" alt="" src="'+G.logo(gi)+'">':'')+'<span></span>';cn.lastChild.textContent=S.title||'Untitled';clearTimeout(_at);_at=setTimeout(()=>{if(!cur)return;const m=tourMap();if(m[cur]){m[cur]=JSON.parse(JSON.stringify(S));try{localStorage.setItem('ptm2_t',JSON.stringify(m))}catch(e){}}},700)}
window.dash=dash;
const _save=save;save=function(){_save.apply(this,arguments);try{dash();quick();auto()}catch(e){}};
function view(v){document.body.dataset.view=v;$("vHome").setAttribute("aria-selected",v==="home");$("vDash").setAttribute("aria-selected",v==="dash");$("vEdit").setAttribute("aria-selected",v==="edit");if(v==="home")home();
 try{sessionStorage.setItem("ptm_v",v)}catch(e){}
 if(v==="edit")requestAnimationFrame(()=>{try{fit()}catch(e){}});scrollTo(0,0)}
$("vDash").onclick=()=>view("dash");$("vEdit").onclick=()=>view("edit");
/* group editor panels into tabs */
/* Player Info page: kills, damage and survival time for every player. */
const pi=document.createElement("div");pi.className="panel";
pi.innerHTML='<h2>Player info</h2><label for="piTeam">Team</label><select id="piTeam"></select><div id="piRows"></div>';
document.querySelector(".ctrl").appendChild(pi);
const piSel=pi.querySelector("#piTeam"),piBox=pi.querySelector("#piRows");
function piFill(){const cur=Math.max(0,Math.min(+piSel.value||0,S.teams.length-1));
 piSel.innerHTML=S.teams.map((t,i)=>`<option value="${i}"${i===cur?" selected":""}>${esc(t.n||"Team "+(i+1))}</option>`).join("");
 const t=S.teams[cur];if(!t){piBox.innerHTML="<p>Add a team first.</p>";return}
 const n=Math.min(6,+t.pc||4),f=(j,k,l,v,type)=>`<label>${l}<input type="${type}" ${type==="number"?'min="0"':""} data-p="${j}" data-f="${k}" value="${esc(v||"")}"${k==="t"?' placeholder="18:30"':""}></label>`;
 piBox.innerHTML=Array.from({length:n},(_,j)=>{const q=(t.players||[])[j]||{};return `<fieldset class="pi-card"><legend>Player ${j+1}</legend>${f(j,"n","Name",q.n,"text")}${f(j,"k","Kills",q.k,"number")}${f(j,"dmg","Damage",q.dmg,"number")}${f(j,"t","Survival time",q.t,"text")}</fieldset>`}).join("")}
piSel.onchange=piFill;
piBox.addEventListener("input",e=>{const {p,f}=e.target.dataset,t=S.teams[+piSel.value];if(p==null||!t)return;const j=+p;
 t.pc=+t.pc||4;t.players=t.players||[];for(let x=0;x<=j;x++)t.players[x]=t.players[x]||{n:"",photo:""};
 t.players[j][f]=f==="k"||f==="dmg"?Math.max(0,+e.target.value||0):e.target.value;render()});
piBox.addEventListener("change",()=>teamList());
const P=[...document.querySelectorAll(".ctrl>.panel")];
/* One page per tab. Panels are matched by their heading, so adding a panel can't shift the others. */
const G=[["Design",/^(game|text|colors|columns)/i],["Scoring",/^(scoring|matches)/i],["Teams",/^teams/i],["Player Info",/^player info/i],["Save",/^(saved|backup)/i]];
const PG=P.map(p=>{const t=(p.querySelector("h2")||{}).textContent||"";const i=G.findIndex(g=>g[1].test(t.trim()));return i<0?0:i});
const bar=document.createElement("div");bar.className="tabs";bar.setAttribute("role","tablist");
const slug=i=>G[i][0].toLowerCase().replace(/ /g,"-"),fromHash=()=>G.findIndex((g,i)=>"#"+slug(i)===location.hash);
function tab(i){document.body.classList.remove("previewing");[...bar.children].forEach((b,j)=>b.setAttribute("aria-selected",j===i));document.body.dataset.tab=slug(i);
 P.forEach((p,k)=>{p.classList.toggle("hide",PG[k]!==i);if(i&&PG[k]===i)p.classList.remove("shut")});if(slug(i)==="player-info")piFill()}
function go(i){tab(i);try{history.pushState(null,"","#"+slug(i))}catch(e){}scrollTo(0,0);requestAnimationFrame(()=>{try{fit()}catch(e){}})}
G.forEach((g,i)=>{const b=document.createElement("button");b.textContent=g[0];b.type="button";b.setAttribute("role","tab");b.onclick=()=>go(i);bar.appendChild(b)});
addEventListener("popstate",()=>{const i=fromHash();if(i>=0){view("edit");tab(i)}});
/* Control Panel: heading, menu (side on PC, top on phones), then the pages. */
const ctl=document.querySelector(".ctrl"),head=document.createElement("h1");head.className="cp-title";head.textContent="Control Panel";
ctl.prepend(head,bar);const q=$("quick");if(q)bar.after(q);
[...bar.children].forEach((b,i)=>b.insertAdjacentHTML("afterbegin",'<i aria-hidden="true">'+["\u{1F3A8}","\u{1F3AF}","\u{1F465}","\u{1F4CA}","\u{1F4BE}"][i]+"</i>"));
const pv=document.createElement("button");pv.type="button";pv.className="cp-preview";pv.innerHTML='<i aria-hidden="true">\u{1F441}</i>Preview';
pv.onclick=()=>{document.body.classList.add("previewing");[...bar.children].forEach(b=>b.setAttribute("aria-selected",b===pv));scrollTo(0,0);requestAnimationFrame(()=>{try{fit()}catch(e){}})};
bar.appendChild(pv);tab(fromHash()>=0?fromHash():2);
let v="home";
view(v);dash();quick();home();
window.xDash={tsave,openT,view,home,create:createT,setCur:v=>{cur=v}};
})();
