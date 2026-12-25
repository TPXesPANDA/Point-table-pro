(function(){
if(new URLSearchParams(location.search).get('live'))return;
const el=(tag,text,css)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;if(css)e.style.cssText=css;return e};
const btn=el('button','?','position:fixed;left:12px;z-index:9999;width:40px;height:40px;border-radius:50%;border:0;background:#ffd21a;color:#111;font:700 20px system-ui;box-shadow:0 4px 12px #0006');
btn.setAttribute('aria-label','Help and support');
const place=()=>{btn.style.bottom=innerWidth<900?'calc(96px + env(safe-area-inset-bottom, 0px))':'12px'};place();addEventListener('resize',place);
const css=el('style',`
.hp{width:min(92vw,390px);padding:0;border:2px solid #ffd21a;border-radius:22px;background:#111526;color:#fff;font:14px/1.5 system-ui,sans-serif;overflow:hidden auto;box-shadow:0 0 40px #ffd21a55}
.hp::backdrop{background:#05070dcc;backdrop-filter:blur(4px)}
.hp[open]{animation:hpIn .35s ease-out}
@keyframes hpIn{from{transform:translateY(40px) scale(.94);opacity:0}}
.hp-top{position:relative;text-align:center;padding:22px 18px 30px;background:linear-gradient(135deg,#d7102e,#7b1fa2 60%,#2b2f8f);clip-path:polygon(0 0,100% 0,100% 82%,50% 100%,0 82%)}
.hp-ic{font-size:46px;display:inline-block;animation:hpBob 2s ease-in-out infinite}
@keyframes hpBob{50%{transform:translateY(-7px) rotate(-6deg)}}
.hp h2{color:#fff!important;margin:4px 0 0;font-size:19px;text-transform:uppercase;letter-spacing:.5px}
.hp-b{padding:6px 18px 16px;text-align:center}
.hp-c{display:flex;align-items:center;gap:12px;margin:10px 0;padding:12px 14px;border-radius:14px;color:#fff;text-decoration:none;text-align:left;transition:transform .15s}
.hp-c:hover,.hp-c:active{transform:scale(1.03)}
.hp-c b{display:block;font-size:15px}.hp-c span:first-child{font-size:26px}.hp-c span:last-child{margin-left:auto;font-size:22px}
@media (prefers-reduced-motion:reduce){.hp[open],.hp-ic{animation:none}}`);
const d=el('dialog');d.className='hp';
const div=(cls,...kids)=>{const e=el('div');e.className=cls;e.append(...kids);return e};
const card=(icon,title,hint,href,bg)=>{const a=el('a',null,'background:'+bg);a.className='hp-c';a.href=href;a.target='_blank';a.rel='noopener noreferrer';
  const t=el('div');t.append(el('b',title),el('small',hint));a.append(el('span',icon),t,el('span','›'));return a};
const icon=el('span','🎧');icon.className='hp-ic';
const close=el('button','Back to the game 🎮','margin-top:6px;padding:10px 24px;border:0;border-radius:24px;background:#ffd21a;color:#111;font:700 14px system-ui');
close.onclick=()=>d.close();
d.addEventListener('click',e=>{if(e.target===d)d.close()});
d.append(div('hp-top',icon,el('h2','Point Table Pro – Contact & Support')),
 div('hp-b',el('p','Need help with Point Table Pro? Our support team is always ready to assist you!'),
  card('📱','WhatsApp Support','Contact us on WhatsApp','https://wa.me/tanimahmed.at?s=t','linear-gradient(90deg,#0b7a6c,#22b35e)'),
  card('💬','Discord Community','Join the server','https://discord.gg/St3jECwJ','linear-gradient(90deg,#3b45c4,#7a6cf6)'),
  el('p','For technical issues, bug reports, feature requests, or general inquiries, feel free to contact us through WhatsApp or Discord.','opacity:.85'),
  close,el('p','Point Table Pro – Your Tournament, Simplified.','margin:10px 0 0;color:#ffd21a;font-weight:600')));
document.head.appendChild(css);
btn.onclick=()=>d.showModal();
document.body.append(btn,d);
})();
