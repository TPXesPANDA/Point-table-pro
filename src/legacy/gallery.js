/* Home: live theme previews. Renders every theme with sample teams, shows them as cards, tap one to start with it. */
(function(){
const $=id=>document.getElementById(id);
const home=$('home'),sel=$('theme');
if(!home||!sel||typeof render!=='function'||typeof SAMPLE==='undefined')return;
const E=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const TEAMS=[['MR',4,2,42,70],['CMF',4,2,51,60],['AIRB',4,0,26,77],['SAVAVK',4,0,32,69],['DLT',4,2,46,50],['INM',4,1,25,66],['KHV7',4,1,24,61],['ZCGSM',4,0,24,57],['TSB',4,1,24,52],['40K',4,0,22,47],['CSG',4,2,31,29],['TLB',4,0,9,43]];
const tweak=(S,v)=>{
 if(v==='pm'){S.heading='Overall rankings day 3';S.title='2026 PMGC / Grand Finals'}
 if(v==='gf'){S.heading='Grand Finals';S.sub='Overall ranking'}
 if(v==='slot2'){S.heading='Semi final';S.sub='Group B'}
 if(v==='ff_ws'){S.heading="Today's standings";S.sub='K.O | Phase 1 | Week 1 | Day 2';S.foot='Must follow @yourchannel for more'}
 if(v==='ff_bkk'){S.heading='Global Finals 2026';S.sub='Teams Preview';S.title='2026 Bangkok';S.foot='Event November 6th – 28th, 2026 in Bangkok, Thailand';S.foot2='Follow for quick updates'}
 if(v==='ff_gf'){S.heading="Today's standings";S.sub='Grand finals';S.brand='FFWS';S.title='GF2026'}
 if(v==='slot'){S.heading='Scrims';S.title='Daily';S.sub='Slot list'}
};
const css=()=>[...document.querySelectorAll('link[rel=stylesheet],style')].map(e=>e.outerHTML).join('');
let sig='',pending='',busy=false;

function snap(v){
 const p=$('poster');
 p.removeAttribute('style');['rows','cap','w'].forEach(k=>delete p.dataset[k]);
 S=Object.assign(JSON.parse(JSON.stringify(SAMPLE)),{theme:v,title:'Weekend Scrims',slots:0,sort:true,matches:0,
  teams:TEAMS.map((t,i)=>{const o={n:t[0],mp:t[1],win:t[2],place:t[3],kills:t[4]},P=window.PTM_IMG&&window.PTM_IMG.players;if(P&&P.length){o.photo=P[i%P.length].src;o.pn=P[i%P.length].n+' '+(i+1);o.det='PMGO:'+(i+1)+'ST, PMWC:'+(i+2)+'ND, TITLES:'+Math.max(0,3-i)}return o}),hero:(window.PTM_IMG&&window.PTM_IMG.group)||'',players:'Alpha, Bravo, Charlie, Delta',smash:'Win By Smash'});
 tweak(S,v);Object.assign(S,PRESETS[v]||{});
 render();
 const w=+p.dataset.w||800;
 const style=(p.getAttribute('style')||'').replace(/transform[^;]*;?/g,'');
 const doc='<!DOCTYPE html><html data-theme="'+(document.documentElement.dataset.theme||'dark')+'"><head><meta charset="utf-8">'+css()+'<style>html,body{margin:0;background:#15151a;overflow:hidden}#poster{transform:none!important;margin:0!important}</style></head><body><div id="poster" data-w="'+(p.dataset.w||'')+'" data-rows="'+(p.dataset.rows||'')+'" data-cap="'+(p.dataset.cap||'')+'" style="'+E(style)+'">'+p.innerHTML+'</div></body></html>';
 return{w,doc};
}

function build(){
 if(busy)return;
 const opts=[...sel.options].filter(o=>o.value!=='custom');
 const P0=window.PTM_SITE||{},s=opts.map(o=>o.value+'|'+o.textContent).join('~')+'#'+Object.keys(P0).map(k=>k+':'+P0[k].version).join(',');
 if(s===sig)return;
 busy=true;sig=s;
 const keep=S;let cards=[];
 try{
  cards=opts.map(o=>{const r=snap(o.value);return{v:o.value,name:o.textContent.replace(/\s*\(.*?\)\s*/g,'').trim(),w:r.w,doc:r.doc}});
 }catch(e){console.warn('theme previews failed',e)}
 S=keep;
 try{init()}catch(e){}
 busy=false;
 paint(cards);
}

function paint(cards){
 let g=$('xGal');
 if(!g){g=document.createElement('section');g.id='xGal';g.className='hs';
  g.innerHTML='<div class="hhead"><h2>Poster themes</h2><small class="mo">Tap a theme to preview it</small></div><div class="xgal" id="xGalList"></div>';
  const cols=home.querySelector('.hcols');cols?cols.after(g):home.appendChild(g)}
 const L=$('xGalList');L.innerHTML='';
 cards.forEach((c,i)=>{
  const b=document.createElement('button');b.style.setProperty('--i',Math.min(i,10));b.type='button';b.className='xg';b.dataset.v=c.v;b.setAttribute('aria-label','Preview theme '+c.name);
  b.innerHTML='<div class="pv"><iframe tabindex="-1" aria-hidden="true" title="" loading="lazy" style="width:'+c.w+'px;height:'+Math.round(c.w*1.25)+'px;transform:scale('+(240/c.w)+')"></iframe></div><b>'+E(c.name)+'</b><small>Tap to preview</small>';
  b.querySelector('iframe').srcdoc=c.doc;
  b.onclick=()=>{window.PTM_VIEW?window.PTM_VIEW(c.v):pick(c.v,c.name)};
  L.appendChild(b)});
 const sm=g.querySelector('.hhead small');if(sm)sm.textContent=cards.length+' themes \u00B7 tap any to preview';
}

function toast(t){const e=$('toast');if(e){e.textContent=t;e.classList.add('on');setTimeout(()=>e.classList.remove('on'),2400)}}
function apply(v){sel.value=v;sel.dispatchEvent(new Event('input',{bubbles:true}))}
function pick(v,name){if(window.PTM_NEW)window.PTM_NEW({theme:v,themeName:name})}
window.PTM_PICK=pick;

window.PTM_GALLERY=()=>setTimeout(build,0); // called when official themes load or change
setTimeout(build,350);
$('vHome').addEventListener('click',()=>setTimeout(build,50));
})();
