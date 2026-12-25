/* Custom themes: add your own HTML + CSS (+ optional JS), save them, switch between them, export / import as .json */
(function(){
const $=id=>document.getElementById(id),E=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const KEY='ptm_xthemes',load=()=>{try{return JSON.parse(localStorage.getItem(KEY)||'{}')||{}}catch(e){return{}}};
const store=o=>{try{localStorage.setItem(KEY,JSON.stringify(o));return true}catch(e){return false}};
const say=t=>{const e=$('toast');if(e){e.textContent=t;e.classList.add('on');setTimeout(()=>e.classList.remove('on'),2400)}};
const EX={name:'Example scoreboard',width:800,
html:`<div class="xtheme">
  <header><small>{{brand}}</small><h1>{{title}}</h1><p>{{heading}} · {{sub}}</p></header>
  <ol>
  {{#teams}}<li><b>{{rank2}}</b><span class="n">{{photo}}{{logo}}{{name}}</span><em>{{kills}} kills</em><strong>{{total}}</strong></li>{{/teams}}
  </ol>
  <footer>{{foot}}</footer>
</div>`,
css:`.xtheme{background:{{c_bg}};padding:28px;color:{{c_txt}}}
.xtheme header{text-align:center;margin-bottom:18px}
.xtheme h1{margin:4px 0;font-size:54px;letter-spacing:2px;color:{{c_head}}}
.xtheme small,.xtheme p,.xtheme footer{opacity:.8;margin:0;text-align:center}
.xtheme ol{list-style:none;margin:0;padding:0;display:grid;gap:8px}
.xtheme li{display:grid;grid-template-columns:54px 1fr 110px 90px;align-items:center;background:{{c_row}};border-radius:10px;overflow:hidden;font-size:26px}
.xtheme li b{background:{{c_rank}};padding:10px 0;text-align:center}
.xtheme .n{padding:0 14px;display:flex;align-items:center;gap:10px}
.xtheme .n img{width:34px;height:34px;object-fit:contain}
.xtheme em{font-style:normal;font-size:18px;opacity:.8}
.xtheme li strong{background:{{c_tot}};padding:10px 0;text-align:center}
.xtheme footer{margin-top:16px;font-size:16px}`,
js:`// Optional. Leave empty to use the HTML template above.
// Receives data = {title, heading, sub, brand, foot, teams:[{rank,name,logo_url,photo_url,pn,mp,win,place,kills,total,players:[{n,photo}]}], colors, font}
// and h(text) which makes text safe. Return an HTML string.
`};
const EXP={name:'Player cards',width:900,
html:`<div class="xtheme xp">
  <header><small>{{brand}}</small><h1>{{title}}</h1><p>{{heading}} \u00B7 {{sub}}</p></header>
  <div class="pg">
  {{#allplayers}}<div class="pc"><div class="pf">{{photo}}</div><b>{{pn}}</b><span>{{team}}</span></div>{{/allplayers}}
  </div>
  <footer>{{foot}}</footer>
</div>`,
css:`.xp{background:{{c_bg}};padding:30px;color:{{c_txt}}}
.xp header{text-align:center;margin-bottom:22px}
.xp h1{margin:4px 0;font-size:52px;color:{{c_head}}}
.xp small,.xp p,.xp footer{opacity:.8;margin:0;text-align:center;display:block}
.xp .pg{display:grid;grid-template-columns:repeat(3,1fr);gap:14px}
.xp .pc{background:{{c_row}};border-radius:14px;overflow:hidden;text-align:center;padding-bottom:12px}
.xp .pf{aspect-ratio:1/1;background:{{c_rank}};display:flex;align-items:flex-end;justify-content:center;overflow:hidden}
.xp .pf img{width:100%;height:100%;object-fit:cover}
.xp .pc b{display:block;font-size:26px;margin-top:10px}
.xp .pc span{font-size:16px;opacity:.75}
.xp footer{margin-top:18px;font-size:16px}`,js:''};
const trim=s=>String(s||'').replace(/^\s+|\s+$/g,'');
const hasCode=t=>!!trim((t.js||'').replace(/^\s*\/\/.*$/gm,''));
/* ---- dropdown entries ---- */
function sync(){const sel=$('theme');if(!sel)return;let g=$('xOG');if(g)g.remove();const T=load(),ks=Object.keys(T);if(!ks.length)return;
 g=document.createElement('optgroup');g.id='xOG';g.label='My themes';ks.forEach(k=>{const o=document.createElement('option');o.value='x:'+k;o.textContent=T[k].name||'My theme';g.appendChild(o)});sel.appendChild(g)}
sync();
/* ---- official themes (added by admins, no code change) ---- */
const SK='pt_site_themes';
window.PTM_SITE=(()=>{try{return JSON.parse(localStorage.getItem(SK)||'{}')||{}}catch(e){return{}}})();
function siteSync(){const sel=$('theme');if(!sel)return;let g=$('xSG');if(g)g.remove();const T=window.PTM_SITE||{},ks=Object.keys(T).sort((a,b)=>((T[a].sort||0)-(T[b].sort||0))||String(T[a].name).localeCompare(String(T[b].name)));if(!ks.length)return;
 g=document.createElement('optgroup');g.id='xSG';g.label='Official themes';ks.forEach(k=>{const o=document.createElement('option');o.value='s:'+k;o.textContent=(T[k].name||'Theme')+(T[k].premium?' \u2605':'');g.appendChild(o)});sel.appendChild(g);
 if(typeof S!=='undefined'&&String(S.theme).startsWith('s:'))sel.value=S.theme}
siteSync();
window.ptmSiteSync=function(rows){const o={};(rows||[]).forEach(r=>{o[r.id]={name:r.name,width:r.width,html:r.html,css:r.css,js:r.js,premium:!!r.premium,sort:r.sort||0,version:r.version||1}});
 const before=JSON.stringify(window.PTM_SITE||{}),after=JSON.stringify(o);if(before===after)return;
 window.PTM_SITE=o;try{localStorage.setItem(SK,after)}catch(e){}
 siteSync();
 const cur=String(S.theme);
 if(cur.startsWith('s:')){if(!o[cur.slice(2)]){S.theme='classic';Object.assign(S,PRESETS.classic)}init()}
 if(window.PTM_GALLERY)window.PTM_GALLERY()};
/* ---- rendering ---- */
const fill=(t,v)=>String(t).replace(/\{\{(\w+)\}\}/g,(m,k)=>k in v?v[k]:'');
window.xTheme=function(ts,f){if(window.ptmResolve)ts=ptmResolve(ts);const id=String(S.theme).slice(2),t=(String(S.theme).startsWith('s:')?(window.PTM_SITE||{}):load())[id],P=$('poster');
 if(!t){P.innerHTML='<div class="xerr">This theme is not available. Pick another theme.</div>';return}
 P.dataset.w=String(Math.max(300,Math.min(2400,+t.width||800)));
 const col={c_bg:S.c_bg,c_head:S.c_head,c_row:S.c_row,c_rank:S.c_rank,c_tot:S.c_tot,c_txt:S.c_txt};
 const rows=ts.map((x,i)=>{const u=tsrc(x);const pl=(x.players||[]).slice(0,Math.min(6,+x.pc||0)).filter(q=>q&&(q.n||q.photo)),p0=pl[0]||{};return{rank:i+1,rank2:pad(i+1),name:E(x.n||''),logo:u?`<img class="tli" src="${u}" alt="">`:'',logo_url:u,pn:E(x.pn||p0.n||''),photo:(x.photo||p0.photo)?`<img class="tph" src="${x.photo||p0.photo}" alt="">`:'',photo_url:x.photo||p0.photo||'',pcount:pl.length,plist:pl.map((q,j)=>({n:E(q.n||''),pn:E(q.n||''),photo:q.photo?`<img class="tph" src="${q.photo}" alt="">`:'',photo_url:q.photo||'',idx:j+1})),flag:x.flag?`<img class="tfl" src="${x.flag}" alt="">`:'',flag_url:x.flag||'',mp:x.mp,win:x.win,place:x.place,kills:x.kills,total:x.tot}});
 const flat=[],flatRaw=[];
 rows.forEach((r,ri)=>{const x=ts[ri];
  const L=r.plist&&r.plist.length?r.plist:((r.pn||r.photo_url)?[{n:r.pn,pn:r.pn,photo:r.photo,photo_url:r.photo_url}]:[]);
  L.forEach(q=>{const i=flat.length+1;flat.push({...q,name:q.n,idx:i,idx2:pad(i),team:r.name,team_logo:r.logo,team_logo_url:r.logo_url,rank:r.rank,rank2:r.rank2,kills:r.kills,total:r.total,flag:r.flag,flag_url:r.flag_url})});
  const pl=(x.players||[]).slice(0,Math.min(6,+x.pc||0)).filter(q=>q&&(q.n||q.photo)),R=pl.length?pl:((x.pn||x.photo)?[{n:x.pn||'',photo:x.photo||''}]:[]);
  R.forEach(q=>{flatRaw.push({n:q.n||'',photo:q.photo||'',idx:flatRaw.length+1,team:x.n||'',team_logo:tsrc(x),rank:ri+1,kills:x.kills,total:x.tot})})});
 const g={title:E(S.title||''),heading:E(S.heading||''),sub:E(S.sub||''),brand:E(S.brand||''),foot:E(S.foot||''),foot2:E(S.foot2||''),info1:E(S.info1||''),info2:E(S.info2||''),info3:E(S.info3||''),font:f,slots:+S.slots||0,...col};
 let html='';
 try{
  if(hasCode(t)){html=new Function('data','h',t.js)({title:S.title,heading:S.heading,sub:S.sub,brand:S.brand,foot:S.foot,foot2:S.foot2,info1:S.info1,info2:S.info2,info3:S.info3,banner:S.banner,players:S.players,smash:S.smash,hero:S.hero,logo:S.logo,logo2:S.logo2,allplayers:flatRaw,teams:rows.map(r=>({...r,name:ts[r.rank-1].n,players:(ts[r.rank-1].players||[]).slice(0,Math.min(6,+ts[r.rank-1].pc||0)).map(q=>({n:(q&&q.n)||'',photo:(q&&q.photo)||''})),pn:ts[r.rank-1].pn||((ts[r.rank-1].players||[])[0]||{}).n||'',det:ts[r.rank-1].det||''})),colors:col,font:f,slots:+S.slots||0},E);if(typeof html!=='string')html=''}
  if(!html)html=fill(String(t.html||'').replace(/\{\{#allplayers\}\}([\s\S]*?)\{\{\/allplayers\}\}/g,(m,b)=>flat.map(q=>fill(b,q)).join('')).replace(/\{\{#teams\}\}([\s\S]*?)\{\{\/teams\}\}/g,(m,b)=>rows.map(r=>fill(b.replace(/\{\{#players\}\}([\s\S]*?)\{\{\/players\}\}/g,(m2,pb)=>(r.plist||[]).map(q=>fill(pb,q)).join('')),r)).join('')),g);
  P.innerHTML=`<style>${fill(t.css||'',g)}</style><div style="font-family:${f}">${html}</div>`;
  st('');
 }catch(e){P.innerHTML=`<div class="xerr">Theme error: ${E(e.message)}</div>`;st('Error: '+e.message,1)}};
/* ---- studio ---- */
const ov=document.createElement('div');ov.id='xStudio';ov.hidden=true;
ov.innerHTML=`<div class="xsd" role="dialog" aria-label="Theme studio"><div class="xsh"><h2>Custom themes</h2><button class="btn" id="xsX" type="button">Close</button></div>
<p class="sub">Build your own poster look with HTML and CSS (JavaScript is optional). Themes are saved in this browser and appear in the Theme list under “My themes”. Use <code>{{#teams}}…{{/teams}}</code> for the team rows. Start your CSS selectors with <code>.xtheme</code>.</p>
<div class="xrow"><select id="xPick" aria-label="Saved themes"></select><input id="xName" placeholder="Theme name" maxlength="40"><input id="xW" type="number" min="300" max="2400" value="800" aria-label="Poster width in px" title="Poster width in px"></div>
<label for="xHtml">HTML template</label><textarea id="xHtml" spellcheck="false" rows="9"></textarea>
<label for="xCss">CSS</label><textarea id="xCss" spellcheck="false" rows="9"></textarea>
<label for="xJs">JavaScript (optional)</label><textarea id="xJs" spellcheck="false" rows="5"></textarea>
<p class="sub" id="xHelpT">Placeholders: <code>{{title}} {{heading}} {{sub}} {{brand}} {{foot}} {{foot2}} {{info1}} {{c_bg}} {{c_head}} {{c_row}} {{c_rank}} {{c_tot}} {{c_txt}} {{font}}</code>. Inside the team block: <code>{{rank}} {{rank2}} {{name}} {{logo}} {{logo_url}} {{photo}} {{photo_url}} {{pn}} {{flag}} {{mp}} {{win}} {{place}} {{kills}} {{total}}</code>. Default logos and photos fill in on their own. For each player of a team, use <code>{{#players}}{{pn}} {{photo}}{{/players}}</code> inside the team block. To show only players (no points), put <code>{{#allplayers}}…{{/allplayers}}</code> anywhere in the HTML: one entry per player across all teams, with <code>{{pn}} {{photo}} {{photo_url}} {{team}} {{team_logo}} {{idx}} {{idx2}} {{rank}} {{kills}} {{total}}</code>. A team with only a Player name and photo counts as one player.</p>
<p class="xwarn" id="xWarn" hidden>Imported theme loaded for review. Custom JavaScript runs inside this page, so read the code and only save themes you trust.</p>
<p class="sub" id="xSt" role="status"></p>
<div class="xbtns"><button class="btn p" id="xSave" type="button">Save and use</button><button class="btn" id="xNew" type="button">New from example</button><button class="btn" id="xNewP" type="button">Player cards example</button><button class="btn" id="xExp" type="button">Export</button><button class="btn" id="xImp" type="button">Import</button><button class="btn" id="xDel" type="button">Delete</button><input type="file" id="xFile" accept=".json,application/json" hidden></div></div>`;
document.body.appendChild(ov);
function st(t,bad){const e=$('xSt');if(e){e.textContent=t;e.style.color=bad?'#d6102a':''}}
let cur='';
function fillForm(id){cur=id;const T=load(),t=id&&T[id]?T[id]:EX;$('xName').value=id?t.name:'';$('xW').value=t.width||800;$('xHtml').value=t.html;$('xCss').value=t.css;$('xJs').value=t.js||'';
 const p=$('xPick');p.innerHTML='<option value="">+ New theme</option>'+Object.keys(T).map(k=>`<option value="${E(k)}"${k===id?' selected':''}>${E(T[k].name)}</option>`).join('');$('xDel').disabled=!id;$('xWarn').hidden=true}
function open(){fillForm(/^x:/.test(S.theme)?String(S.theme).slice(2):'');ov.hidden=false;$('xName').focus()}
const btn=document.createElement('button');btn.type='button';btn.className='btn full';btn.id='xThemeBtn';btn.textContent='＋ Add or edit custom HTML theme';
const ts=$('theme');ts.parentNode.insertBefore(btn,ts.nextSibling);btn.onclick=open;
$('xsX').onclick=()=>{ov.hidden=true};ov.addEventListener('click',e=>{if(e.target===ov)ov.hidden=true});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!ov.hidden)ov.hidden=true});
$('xPick').onchange=e=>fillForm(e.target.value);
$('xNewP').onclick=()=>{fillForm('');$('xName').value=EXP.name;$('xW').value=EXP.width;$('xHtml').value=EXP.html;$('xCss').value=EXP.css;$('xJs').value='';st('Loaded the player cards example. It only needs player names and photos.')};
$('xNew').onclick=()=>{fillForm('');st('Loaded the example. Change it and press Save and use.')};
$('xSave').onclick=()=>{const T=load(),name=trim($('xName').value).slice(0,40)||'My theme',id=cur||Date.now().toString(36);
 T[id]={name,width:+$('xW').value||800,html:$('xHtml').value,css:$('xCss').value,js:$('xJs').value};
 if(!store(T)){st('Not enough browser storage to save this theme.',1);return}
 sync();cur=id;fillForm(id);S.theme='x:'+id;init();if(!$('poster').querySelector('.xerr'))st('Saved and applied.');say('Theme saved: '+name)};
let arm=0;$('xDel').onclick=function(){if(!cur)return;if(!arm){arm=setTimeout(()=>{arm=0;this.textContent='Delete'},3000);this.textContent='Click again to confirm';return}
 clearTimeout(arm);arm=0;this.textContent='Delete';const T=load();delete T[cur];store(T);if(S.theme==='x:'+cur){S.theme='classic';Object.assign(S,PRESETS.classic)}sync();init();fillForm('');st('Theme deleted.')};
$('xExp').onclick=()=>{const n=trim($('xName').value)||'theme';dlBlob(n.replace(/[^\w-]+/g,'-').toLowerCase()+'.ptm-theme.json','application/json',JSON.stringify({format:'ptm-theme',v:1,name:n,width:+$('xW').value||800,html:$('xHtml').value,css:$('xCss').value,js:$('xJs').value},null,1));st('Theme file downloaded.')};
$('xImp').onclick=()=>$('xFile').click();
$('xFile').onchange=e=>{const f=e.target.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{try{const d=JSON.parse(r.result);if(d.format!=='ptm-theme'||typeof d.html!=='string')throw 0;cur='';$('xName').value=String(d.name||'Imported theme').slice(0,40);$('xW').value=+d.width||800;$('xHtml').value=d.html;$('xCss').value=String(d.css||'');$('xJs').value=String(d.js||'');$('xWarn').hidden=false;$('xPick').value='';$('xDel').disabled=true;st('Review the code, then press Save and use.')}catch(x){st('That file is not a Point Table theme.',1)}e.target.value=''};r.readAsText(f)};
})();
