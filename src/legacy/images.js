/* Images: generated team logos, sample player photos, home banner. Needs assets.js (window.PTM_IMG). */
(function(){
const $=id=>document.getElementById(id);
const IMG=window.PTM_IMG||{group:'',players:[]};
const cache={};
/* ---- team logo made from the team name: shield / hex / round / diamond badge with initials ---- */
function hash(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
function initials(n){
 const w=String(n).replace(/[^\p{L}\p{N} ]/gu,' ').trim().split(/\s+/).filter(Boolean);
 if(!w.length)return '?';
 if(w.length===1)return w[0].slice(0,w[0].length<=3?w[0].length:2).toUpperCase();
 return w.slice(0,3).map(x=>x[0]).join('').toUpperCase()}
window.ptmLogo=function(name){
 name=String(name||'').trim();if(!name)return '';
 if(cache[name])return cache[name];
 let url='';
 try{
  const h=hash(name.toLowerCase()),hue=h%360,shape=(h>>>9)%4,S=160,c=document.createElement('canvas');c.width=c.height=S;
  const x=c.getContext('2d'),a='hsl('+hue+',78%,56%)',b='hsl('+((hue+40)%360)+',80%,32%)',g=x.createLinearGradient(0,0,S,S);g.addColorStop(0,a);g.addColorStop(1,b);
  const path=()=>{x.beginPath();
   if(shape===0){x.moveTo(24,16);x.lineTo(136,16);x.lineTo(136,82);x.quadraticCurveTo(136,128,80,148);x.quadraticCurveTo(24,128,24,82);x.closePath()}
   else if(shape===1){for(let i=0;i<6;i++){const t=Math.PI/3*i-Math.PI/2;x[i?'lineTo':'moveTo'](80+66*Math.cos(t),80+66*Math.sin(t))}x.closePath()}
   else if(shape===2){x.arc(80,80,66,0,Math.PI*2)}
   else{x.moveTo(80,10);x.lineTo(150,80);x.lineTo(80,150);x.lineTo(10,80);x.closePath()}};
  path();x.fillStyle=g;x.fill();x.lineWidth=7;x.strokeStyle='rgba(255,255,255,.92)';x.stroke();
  x.save();x.translate(80,80);x.scale(.8,.8);x.translate(-80,-80);path();x.lineWidth=2.5;x.strokeStyle='rgba(255,255,255,.35)';x.stroke();x.restore();
  const t=initials(name);x.fillStyle='#fff';x.textAlign='center';x.textBaseline='middle';
  const fs=t.length>=3?46:t.length===2?58:70;x.font=fs+"px Anton,'Bebas Neue',Impact,'Arial Narrow',sans-serif";
  x.shadowColor='rgba(0,0,0,.45)';x.shadowBlur=6;x.shadowOffsetY=3;x.fillText(t,80,shape===0?74:82);
  url=c.toDataURL('image/png');
 }catch(e){url=''}
 return cache[name]=url};

/* ---- sample player photos + hero photo ---- */
const msg=t=>{const e=$('toast');if(e){e.textContent=t;e.classList.add('on');clearTimeout(msg.t);msg.t=setTimeout(()=>e.classList.remove('on'),2200)}};
const P=IMG.players||[];
if($('phFill'))$('phFill').onclick=()=>{
 if(!S.teams.length){msg('Add some teams first');return}
 if(!P.length){msg('Sample photos are not available');return}
 let n=0;S.teams.forEach((t,i)=>{if(!t.photo){t.photo=P[i%P.length].src;if(!t.pn)t.pn=P[i%P.length].n;n++}
  const c=Math.min(6,+t.pc||0);if(c){ensure(t);for(let j=0;j<c;j++){const q=t.players[j];if(!q.photo){q.photo=P[(i+j)%P.length].src;if(!q.n)q.n=P[(i+j)%P.length].n;n++}}}});
 teamList();render();msg(n?('Added '+n+' sample photo'+(n===1?'':'s')+'. Upload your own to replace them.'):'Every team already has a photo')};
if($('phClr'))$('phClr').onclick=()=>{S.teams.forEach(t=>{t.photo='none';const c=Math.min(6,+t.pc||0);if(c){ensure(t);for(let j=0;j<c;j++)t.players[j].photo='none'}});teamList();render()};
if($('heroFill'))$('heroFill').onclick=()=>{if(!IMG.group){msg('Sample photo is not available');return}S.hero=IMG.group;if($('heroPh'))$('heroPh').value='';render();msg('Sample players photo added')};


/* ---- players per team (max 6): count, name and photo for each player ---- */
/* default photo: a plain player silhouette. Same text every time, so a saved photo can be recognised as 'default'. */
const SIL='data:image/svg+xml;utf8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="400" height="500" viewBox="0 0 400 500"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9fb0c8"/><stop offset="1" stop-color="#55657f"/></linearGradient></defs><circle cx="200" cy="150" r="82" fill="url(#g)"/><path d="M40 500C40 360 110 290 200 290S360 360 360 500Z" fill="url(#g)"/></svg>');
/* Default photo. It is saved as a short marker (def:0 to def:6) instead of the picture, so saving stays small.
   A marker is turned into the real picture (the character photos, one after another) when it is shown.
   'none' means "no photo on purpose" and is never filled in again. */
let nd=0;const nextDef=()=>'def:'+((nd++)%Math.max(1,P.length));
const defOn=()=>typeof S!=='undefined'&&!!S&&S.defPh!==false;
const empty=p=>!p||p==='';
/* The person's own default photos for Free Fire, kept on this device only. */
const ffList=()=>{try{return JSON.parse(localStorage.getItem('pt_ffdef'))||[]}catch(e){return []}};
(function(){const c=$('defPh');if(!c)return;const box=document.createElement('div');
 box.innerHTML='<label for="ffDef">My Free Fire default photos (pick several)</label><input type="file" id="ffDef" accept="image/*" multiple>';
 c.closest('.chk').after(box);
 box.querySelector('input').onchange=e=>{const fs=[...e.target.files].slice(0,7),out=[];let left=fs.length;
  fs.forEach((f,i)=>shrink(f,420,d=>{out[i]=d;if(--left)return;try{localStorage.setItem('pt_ffdef',JSON.stringify(out))}catch(x){msg('Those photos are too large to save. Try fewer.');return}render();msg('Free Fire default photos saved')}))};
})();
window.ptmIsDef=p=>/^def:\d+$/.test(p||'');
window.ptmPh=p=>{if(p==='none')return '';const m=/^def:(\d+)$/.exec(p||'');if(!m)return p||'';if(typeof S!=='undefined'&&S&&/^(ff|freefire|free_fire)$/.test(S.game)){const L=ffList();if(L.length)return L[+m[1]%L.length]}const q=P[+m[1]%Math.max(1,P.length)];return q?q.src:SIL};
window.ptmResolve=ts=>ts.map(t=>Object.assign({},t,{photo:ptmPh(t.photo),players:Array.isArray(t.players)?t.players.map(q=>q&&typeof q==='object'?Object.assign({},q,{photo:ptmPh(q.photo)}):q):t.players}));
function ensure(t){if(!Array.isArray(t.players))t.players=[];for(let j=0;j<6;j++)if(!t.players[j]||typeof t.players[j]!=='object')t.players[j]={n:'',photo:''}}
/* Runs on every render: a team or player with no photo gets a default one, in every theme (old, new and custom). */
window.ptmAuto=function(){if(!defOn()||!S||!Array.isArray(S.teams))return;let ch=false;
 S.teams.forEach(t=>{if(!t)return;if(empty(t.photo)){t.photo=nextDef();ch=true}
  const c=Math.min(6,+t.pc||0);if(c){ensure(t);for(let j=0;j<c;j++)if(empty(t.players[j].photo)){t.players[j].photo=nextDef();ch=true}}});
 if(ch&&typeof teamList==='function')teamList()};
window.ptmNew=function(){const n=Math.max(0,Math.min(6,+(($('qPc')||{}).value)||0));if(!n)return{};const o={pc:n,players:[]};for(let j=0;j<6;j++)o.players.push({n:'',photo:''});return o};
function shrink(file,max,cb){const r=new FileReader();r.onload=()=>{const im=new Image();im.onload=()=>{let d=r.result;try{const w=im.naturalWidth,h=im.naturalHeight;if(!w||!h)throw 0;const m=Math.min(1,max/Math.max(w,h)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(w*m));c.height=Math.max(1,Math.round(h*m));c.getContext('2d').drawImage(im,0,0,c.width,c.height);d=c.toDataURL('image/webp',.88);if(d.indexOf('data:image/webp')!==0)d=c.toDataURL('image/png')}catch(x){}cb(d)};im.onerror=()=>msg('Could not read that image. Try a PNG or JPG.');im.src=r.result};r.readAsDataURL(file)}
const TL=$('teams');
if(TL){
 TL.addEventListener('change',e=>{const el=e.target;
  if(el.dataset.pc!=null){const t=S.teams[el.dataset.pc];if(!t)return;t.pc=Math.max(0,Math.min(6,+el.value||0));ensure(t);teamList();render();return}
  if(el.dataset.dp!=null){const t=S.teams[el.dataset.dp];if(!t)return;t.photo=el.checked?nextDef():(ptmIsDef(t.photo)||empty(t.photo)?'none':t.photo);teamList();render();return}
  if(el.dataset.pdp!=null){const k=el.dataset.pdp.split(':').map(Number),t=S.teams[k[0]];if(!t)return;ensure(t);const q=t.players[k[1]];q.photo=el.checked?nextDef():(ptmIsDef(q.photo)||empty(q.photo)?'none':q.photo);teamList();render();return}
  if(el.dataset.ppf!=null){const k=el.dataset.ppf.split(':').map(Number),f=el.files[0],t=S.teams[k[0]];if(!f||!t)return;shrink(f,420,d=>{ensure(t);t.players[k[1]].photo=d;teamList();render()})}});
 TL.addEventListener('input',e=>{const el=e.target;if(el.dataset.pl==null)return;const k=el.dataset.pl.split(':').map(Number),t=S.teams[k[0]];if(!t)return;ensure(t);t.players[k[1]].n=el.value;render()});
 TL.addEventListener('click',e=>{const b=e.target.closest('[data-ppb]');if(!b)return;const f=TL.querySelector('input[data-ppf="'+b.dataset.ppb+'"]');if(f)f.click()});
}

/* ---- 'Use default photo' option: one switch in Quick start, one in Teams, kept in step ---- */
function syncDef(){const v=defOn();['defPh','qDefPh'].forEach(id=>{const e=$(id);if(e)e.checked=v})}
window.ptmSyncDef=syncDef;
if($('qDefPh'))$('qDefPh').addEventListener('change',e=>{S.defPh=e.target.checked;syncDef();render()});
if($('defPh'))$('defPh').addEventListener('change',()=>setTimeout(syncDef,0));
if($('phDef'))$('phDef').onclick=()=>{
 if(!S.teams.length){msg('Add some teams first');return}
 let n=0;S.teams.forEach(t=>{if(empty(t.photo)||t.photo==='none'){t.photo=nextDef();n++}const c=Math.min(6,+t.pc||0);if(c){ensure(t);for(let j=0;j<c;j++)if(empty(t.players[j].photo)||t.players[j].photo==='none'){t.players[j].photo=nextDef();n++}}});
 teamList();render();msg(n?('Default photo added to '+n+(n===1?' player':' players')):'Every player already has a photo')};

/* ---- home banner: character cutouts ---- */
const art=$('hArt');
if(art&&IMG.group){art.innerHTML='<img src="'+IMG.group+'" alt="">'}
})();
