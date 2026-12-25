/* Theme viewer: tap a poster theme to open it large in a popup. Browse every theme with the arrows, the chips or the keyboard. */
(function(){
const $=id=>document.getElementById(id);
const E=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let items=[],idx=0,dir=1,closing=false;

function collect(){
 items=[...document.querySelectorAll('#xGalList .xg')].map(b=>{
  const f=b.querySelector('iframe');
  return{v:b.dataset.v,name:(b.querySelector('b')||{}).textContent||b.dataset.v,w:parseFloat(f.style.width)||800,doc:f.srcdoc};
 });
}

function make(){
 if($('tvModal'))return;
 const d=document.createElement('div');d.id='tvModal';d.hidden=true;
 d.innerHTML='<div class="tv-box" role="dialog" aria-modal="true" aria-label="Theme preview">'
 +'<div class="tv-top"><div><b id="tvName"></b><small id="tvCount"></small></div><button type="button" class="tv-x" id="tvClose" aria-label="Close preview">\u2715</button></div>'
 +'<div class="tv-stage"><button type="button" class="tv-nav" id="tvPrev" aria-label="Previous theme">\u2039</button><div class="tv-frame" id="tvFrame"></div><button type="button" class="tv-nav" id="tvNext" aria-label="Next theme">\u203A</button></div>'
 +'<div class="tv-strip" id="tvStrip"></div>'
 +'<div class="tv-bar"><span class="tv-hint">\u2190 \u2192 browse \u00B7 Esc close</span><button type="button" class="tv-use" id="tvUse">Use this theme</button></div></div>';
 document.body.appendChild(d);
 d.addEventListener('click',e=>{if(e.target===d)close()});
 $('tvClose').onclick=close;
 $('tvPrev').onclick=()=>go(-1);
 $('tvNext').onclick=()=>go(1);
 $('tvUse').onclick=()=>{const it=items[idx];if(!it)return;close();if(window.PTM_PICK)window.PTM_PICK(it.v,it.name)};
 window.addEventListener('keydown',e=>{
  if(d.hidden)return;
  if(e.key==='Escape'){e.preventDefault();close()}
  else if(e.key==='ArrowLeft'){e.preventDefault();go(-1)}
  else if(e.key==='ArrowRight'){e.preventDefault();go(1)}
 },true);
 window.addEventListener('resize',()=>{if(!d.hidden)fit()});
}

function fit(){
 const it=items[idx],fr=$('tvFrame');if(!it||!fr)return;
 const st=fr.parentNode.getBoundingClientRect();
 const availW=Math.max(160,st.width-104),availH=Math.max(200,window.innerHeight-250);
 const h=Math.round(it.w*1.25),k=Math.min(availW/it.w,availH/h,1.2);
 fr.style.width=Math.round(it.w*k)+'px';fr.style.height=Math.round(h*k)+'px';
 const f=fr.firstChild;if(f){f.style.width=it.w+'px';f.style.height=h+'px';f.style.transform='scale('+k+')'}
}

function show(){
 const it=items[idx];if(!it)return;
 $('tvName').textContent=it.name;
 $('tvCount').textContent=' \u00B7 '+(idx+1)+' of '+items.length;
 const fr=$('tvFrame');fr.classList.remove('in','l','r');void fr.offsetWidth;fr.classList.add('in',dir>0?'r':'l');fr.innerHTML='<iframe title="'+E(it.name)+' preview" tabindex="-1"></iframe>';
 fr.firstChild.srcdoc=it.doc;
 const s=$('tvStrip');
 s.innerHTML=items.map((t,i)=>'<button type="button" class="tv-chip'+(i===idx?' on':'')+'" data-i="'+i+'">'+E(t.name)+'</button>').join('');
 s.querySelectorAll('.tv-chip').forEach(b=>b.onclick=()=>{const j=+b.dataset.i;dir=j>=idx?1:-1;idx=j;show()});
 const on=s.querySelector('.on');if(on&&on.scrollIntoView)on.scrollIntoView({block:'nearest',inline:'center'});
 fit();
}

function go(n){if(!items.length)return;dir=n;idx=(idx+n+items.length)%items.length;show()}
function close(){
 const d=$('tvModal');if(!d||d.hidden||closing)return;
 closing=true;d.classList.add('out');
 setTimeout(()=>{d.hidden=true;d.classList.remove('out');document.body.style.overflow='';closing=false},180);
}

window.PTM_VIEW=function(v){
 make();collect();
 const i=items.findIndex(x=>x.v===v);if(i<0)return;
 idx=i;dir=1;$('tvModal').classList.remove('out');$('tvModal').hidden=false;document.body.style.overflow='hidden';show();
 const u=$('tvUse');if(u)u.focus();
};
})();
