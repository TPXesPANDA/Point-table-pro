(function(){
const C=window.LIVE||{},id=new URLSearchParams(location.search).get('live');
const el=(tag,text,css)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;if(css)e.style.cssText=css;return e};
const base=()=>C.url.replace(/\/+$/,'');
const api=async(path,opt={},token)=>{const r=await fetch(base()+path,{...opt,cache:'no-store',headers:{apikey:C.key,'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{}),...opt.headers}});
  const body=await r.text();if(!r.ok)throw new Error(body||r.status);return body?JSON.parse(body):null};
const panel='position:fixed;inset:0;z-index:99999;overflow:auto;background:#10131f;color:#fff;font:16px system-ui,sans-serif;padding:16px';

if(id){ // player view
  const box=el('div',null,panel);document.body.appendChild(box);
  let shown=false;
  const load=async()=>{
    try{
      if(!C.url||!C.key)throw new Error('not set up');
      const rows=await api('/rest/v1/standings?select=data,updated_at&id=eq.'+encodeURIComponent(id));
      if(!rows.length){box.textContent='No standings published for this link.';return}
      const d=rows[0].data,table=el('table',null,'width:100%;max-width:600px;margin:12px auto;border-collapse:collapse;text-align:center');
      [['#','Team','M','W','Place','Kills','Total'],...d.teams.map((t,i)=>[i+1,t.n,t.mp,t.win,t.place,t.kills,t.tot])].forEach((r,i)=>{
        const tr=el('tr',null,'border-bottom:1px solid #2c3146');r.forEach((v,j)=>tr.appendChild(el(i?'td':'th',v??'',`padding:8px 4px;overflow-wrap:anywhere;${j===1?'text-align:left':''}`)));table.appendChild(tr)});
      box.replaceChildren(el('h2',d.heading,'text-align:center;margin:8px 0'),el('div',d.sub,'text-align:center;opacity:.75'),table,
        el('div','Updated '+new Date(rows[0].updated_at).toLocaleString(),'text-align:center;opacity:.6'));
      shown=true;
    }catch(e){if(!shown)box.textContent='Could not load standings. Please try again shortly.'}
  };
  load();setInterval(load,30000);return;
}

const btn=el('button','Publish','position:fixed;right:12px;bottom:12px;z-index:9999;padding:8px 12px;border:0;border-radius:24px;background:#ffd21a;color:#111;font:600 13px system-ui');
if(!C.url||!C.key)return; // no database yet: don't cover the screen with an unusable button
document.body.appendChild(btn);
const place=()=>{btn.style.bottom=innerWidth<900?'calc(96px + env(safe-area-inset-bottom, 0px))':'12px'};place();addEventListener('resize',place);
let session=null;
btn.onclick=async()=>{
  if(!C.url||!C.key){alert('Add your Supabase URL and key in live-config.js first.');return}
  if(!session){signIn();return}
  try{
    const S=JSON.parse(localStorage.getItem('ptm2')),m=+S.kmult||1;
    const teams=S.teams.map(t=>({n:t.n,mp:+t.mp||0,win:+t.win||0,place:+t.place||0,kills:+t.kills||0,tot:Math.round(((+t.place||0)+(+t.kills||0)*m)*100)/100}));
    const ks=S.tb==='wins'?['win','kills']:S.tb==='place'?['place','kills']:['kills','win'];
    const own=typeof computed==='function'?computed():null;
    if(own)teams.splice(0,teams.length,...own.map(t=>({n:t.n,mp:+t.mp||0,win:+t.win||0,place:+t.place||0,kills:+t.kills||0,tot:t.tot})));
    else if(S.sort)teams.sort((a,b)=>b.tot-a.tot||b[ks[0]]-a[ks[0]]||b[ks[1]]-a[ks[1]]);
    await api('/rest/v1/standings?on_conflict=id',{method:'POST',headers:{Prefer:'resolution=merge-duplicates'},
      body:JSON.stringify({id:session.user.id,updated_at:new Date().toISOString(),data:{heading:S.heading,sub:S.sub,teams}})},session.access_token);
    prompt('Published. Share this link with players:',location.origin+location.pathname+'?live='+session.user.id);
  }catch(e){session=null;alert('Publish failed. Press the button to sign in and try again.\n'+e.message)}
};
function signIn(){
  const d=el('dialog',null,'padding:16px;border-radius:12px');
  const mail=el('input'),pass=el('input'),go=el('button','Sign in'),no=el('button','Cancel'),msg=el('p');
  mail.type='email';mail.placeholder='Email';pass.type='password';pass.placeholder='Password';
  [mail,pass].forEach(i=>i.style.cssText='display:block;margin-bottom:8px;padding:8px');
  d.append(mail,pass,go,no,msg);document.body.appendChild(d);d.showModal();
  no.onclick=()=>d.remove();
  go.onclick=async()=>{try{session=await api('/auth/v1/token?grant_type=password',{method:'POST',body:JSON.stringify({email:mail.value,password:pass.value})});d.remove();btn.click()}catch(e){msg.textContent='Sign in failed.'}};
}
})();
