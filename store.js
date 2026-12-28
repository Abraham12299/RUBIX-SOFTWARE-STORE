const $=i=>document.getElementById(i),ua=navigator.userAgent;
const mine=/android/i.test(ua)?'android':/iphone|ipad|ipod/i.test(ua)||(/macintosh/i.test(ua)&&navigator.maxTouchPoints>1)?'iphone':/macintosh|mac os/i.test(ua)?'mac':/mobile/i.test(ua)?'android':'windows';
// Keeps only what matters: a visit, an app opened, a download. Nothing people type, no names.
const keep=(s,k,v)=>{try{return v===undefined?s.getItem(k):s.setItem(k,v)}catch{return null}};
const DB=(window.FBHOST||'https://firestore.googleapis.com')+'/v1/projects/'+FB.projectId+'/databases/(default)/documents';
function track(k,a=''){let v=keep(localStorage,'rs-id');if(!/^[0-9a-f]{16}$/.test(v||'')){v=[...crypto.getRandomValues(new Uint8Array(8))].map(x=>x.toString(16).padStart(2,'0')).join('');keep(localStorage,'rs-id',v)}
  const id=[...crypto.getRandomValues(new Uint8Array(12))].map(x=>x.toString(16).padStart(2,'0')).join(''),S=x=>({stringValue:x});
  fetch(DB+':commit?key='+FB.apiKey,{method:'POST',keepalive:true,headers:{'Content-Type':'application/json'},body:JSON.stringify({writes:[{update:{name:DB.slice(DB.indexOf('projects/'))+'/swevents/'+id,fields:{v:S(v),k:S(k),a:S(a),d:S(mine)}},updateTransforms:[{fieldPath:'t',setToServerValue:'REQUEST_TIME'}],currentDocument:{exists:false}}]})}).catch(()=>{})}
if(!keep(sessionStorage,'rs-seen')){keep(sessionStorage,'rs-seen','1');track('visit')}
// The hidden way in: type rubix anywhere, or tap the \u00a9 five times.
const admin=()=>location.href='admin.html';let typed='',taps=[];
addEventListener('keydown',e=>{if(e.key.length===1&&(typed=(typed+e.key.toLowerCase()).slice(-5))==='rubix')admin()});
$('c').onclick=()=>{const n=Date.now();taps=[...taps.filter(t=>n-t<2500),n];if(taps.length>4)admin()};
const SIGN={
  android:'<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M6 9a1 1 0 0 1 1 1v6a1 1 0 1 1-2 0v-6a1 1 0 0 1 1-1zm12 0a1 1 0 0 1 1 1v6a1 1 0 1 1-2 0v-6a1 1 0 0 1 1-1zM7.5 9h9v8.2a1.3 1.3 0 0 1-1.3 1.3H14v2.2a1 1 0 1 1-2 0V18.5h-1.9V20.7a1 1 0 1 1-2 0V18.5H8.8a1.3 1.3 0 0 1-1.3-1.3zM8 7.8C8.2 5.7 9.9 4.1 12 4.1s3.8 1.6 4 3.7zm2-1.9a.7.7 0 1 0 0-1.4.7.7 0 0 0 0 1.4zm4 0a.7.7 0 1 0 0-1.4.7.7 0 0 0 0 1.4z"/></svg>',
  apple:'<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M16 3.1c.1 1-.3 2-1 2.8-.7.8-1.7 1.3-2.7 1.2-.1-1 .4-2 1-2.7.7-.8 1.8-1.3 2.7-1.3zM19 17c-.5 1.2-.8 1.7-1.5 2.7-1 1.4-2.3 3.1-4 3.1-1.5 0-1.9-.9-3.9-.9s-2.5.9-3.9.9c-1.7 0-3-1.6-3.9-3C-.9 15.6-.2 9.6 3.4 9.4c1.3 0 2.2.9 3.1.9.9 0 2-1 3.6-.9.7 0 2.6.3 3.8 2-3.3 1.8-2.8 6.2.9 7.6z"/></svg>',
  windows:'<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M3 5.1 10.3 4v6.8H3zM11.2 3.9 21 2.5v8.3h-9.8zM3 11.7h7.3v6.8L3 17.4zM11.2 11.7H21v8.3l-9.8-1.4z"/></svg>',
  web:'<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 2.5 15.4 0 18M12 3c-2.5 2.6-2.5 15.4 0 18"/></svg>'};
function sign(kind,d){
  if(kind==='file')return d==='windows'?['windows','Windows app · .exe']:['android','Android app · .apk'];
  return d==='iphone'?['apple','iPhone · add to Home Screen']:['web','Opens in your browser'];
}
const signHTML=(kind,d)=>{const[i,t]=sign(kind,d);return `<span class="plat">${SIGN[i]}<span>${t}</span></span>`};
const LOCK='<span class="soon"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>Locked</span>';
// What the admin set: locks and news. The last known copy is used until the newest arrives.
let shop={};try{shop=JSON.parse(keep(localStorage,'rs-shop'))||{}}catch{}
const macURL=a=>{const o=a.on&&(a.on.iphone||a.on.windows||a.on.android);return (o&&o.open)||((shop.locks||{})[a.id]||{}).url||null};
const shown=a=>{const v=shop.vis||{};if(a.id in v)return !!v[a.id];if((shop.approved||[]).includes(a.id))return true;return !a.approve;};
const state=(a,d)=>{const l=(shop.locks||{})[a.id],locked=l?l.locked:!!a.locked;if(locked)return null;
  if(d==='mac'){const u=macURL(a);return u?{open:u,web:true}:{none:a.id==='relay'?'RUBIX RELAY runs on Android and Windows, not Mac yet. Use RUBIX LINK.':'Not on Mac yet. Use it in the browser on another device.'}}
  return a.on?a.on[d]:l&&/^https:\/\//.test(l.url||'')?{open:l.url}:null};
const link=(a,o,kind,cls)=>`<a class="${cls}" data-id="${a.id}" href="${kind==='file'?o.file:o.open}"${kind==='file'?' download':''} aria-label="${kind==='file'?'Download':'Open'} ${a.name}">${kind==='file'?'Download':a.id==='shop'?'Shop online':a.shots?'Open '+a.name:'Open'}</a>`;
const buttons=(a,o)=>{const k=o.file&&!o.web?'file':'open',two=o.file&&o.open;const k2=k==='file'?'open':'file';return `<div class="go">${link(a,o,k,'get')}${two?link(a,o,k2,'also').replace(/>Open[^<]*</,'>Use it in the browser<').replace(/>Download</,'>Download the app<'):''}</div><div class="signs">${signHTML(k,dev())}${two?signHTML(k2,dev()):''}</div>`};
function draw(d){
  const mn=$('macnote');if(mn){mn.hidden=d!=='mac';if(d==='mac')mn.innerHTML='<b>Mac can\'t install these apps.</b> They run in your browser instead. In Chrome or Edge you can keep one in your Dock: open it, then the ⋮ menu \u2192 Install \u2014 or just use it in the browser each time.'}
  const open=new Set([...document.querySelectorAll('details[open]')].map(x=>x.dataset.id));
  $('apps').innerHTML=APPS.filter(a=>a.shots&&shown(a)).sort((a,b)=>!!(state(a,d)||{}).none-!!(state(b,d)||{}).none).map(a=>{const o=state(a,d);
    const get=!o?LOCK:o.none?`<p class="none">${o.none}</p>`:`${buttons(a,o)}${o.small?`<p class="small">${o.small}</p>`:''}${o.steps?`<details data-id="${a.id}"${open.has(a.id)?' open':''}><summary>${o.how}</summary><ol>${o.steps.map(s=>`<li>${s}</li>`).join('')}</ol></details>`:''}`;
    return `<article class="${a.color}" id="${a.id}"><div class="words"><div class="name"><img src="${a.icon}" alt="" width="60" height="60"><h2>${a.name}</h2>${a.tag?` <span class="beta">${a.tag}</span>`:''}</div><p class="line">${a.line}</p>${!o||o.none?'':`<p class="note">${a.note}</p>`}${get}</div>
<div class="shots">${a.shots.map((s,i)=>`<img src="${s}" alt="${a.name} screen ${i+1}" width="540" height="1169">`).join('')}</div></article>`}).join('');
  $('more').innerHTML=[...new Set(APPS.map(a=>a.group).filter(Boolean))].map(g=>{const l=APPS.filter(a=>a.group===g&&shown(a));if(!l.length)return '';return `<h3>${g}</h3><div class="tiles ${{4:'four',5:'five'}[l.length]||''}">${l.map(a=>{const o=state(a,d);
    return `<article class="tile" id="${a.id}"><img class="pic" src="${a.shot}" alt="" width="420" height="560" loading="lazy"><div class="in"><h4>${a.name}</h4><p>${a.line}${a.tag?` <b>${a.tag}.</b>`:''}</p>${a.uses?`<ul>${a.uses.map(u=>`<li>${u}</li>`).join('')}</ul>`:''}${o?buttons(a,o)+(o.small?`<p class="small">${o.small}</p>`:''):LOCK}</div></article>`}).join('')}</div>`}).join('');
}
const dev=()=>document.querySelector('input[name=d]:checked').value;
function filter(){const q=($('q')?.value||'').trim().toLowerCase();
  document.querySelectorAll('#apps > article').forEach(a=>{a.style.display=(!q||a.textContent.toLowerCase().includes(q))?'':'none';});
  document.querySelectorAll('#more > .tiles').forEach(box=>{let any=false;box.querySelectorAll('article.tile').forEach(t=>{const m=!q||t.textContent.toLowerCase().includes(q);t.style.display=m?'':'none';if(m)any=true;});const h=box.previousElementSibling;if(h&&h.tagName==='H3')h.style.display=any?'':'none';});
  const anyApp=[...document.querySelectorAll('#apps > article,#more article.tile')].some(a=>a.style.display!=='none');const nq=$('noq');if(nq)nq.hidden=!(q&&!anyApp);}
const _draw=draw;draw=function(d){_draw(d);filter();};
if($('q'))$('q').addEventListener('input',filter);
document.querySelector(`input[value=${mine}]`).checked=true;draw(mine);
document.querySelectorAll('input[name=d]').forEach(i=>i.onchange=()=>draw(i.value));
// News: announcements, giveaways and discounts from the admin page. Text only, and old ones hide themselves.
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),day=d=>new Date(d+'T12:00').toLocaleDateString('en-GB',{day:'numeric',month:'long'});
function news(){const now=new Date().toLocaleDateString('en-CA'),l=(shop.news||[]).filter(n=>!n.until||n.until>=now).slice(0,6);$('news').hidden=!l.length;
  $('news').innerHTML=l.map(n=>`<article class="post ${n.kind==='Giveaway'?'coral':n.kind==='Discount'?'blue':'ink'}"><p class="kind">${esc(n.kind)}</p><h3>${esc(n.title)}</h3>${n.text?`<p>${esc(n.text)}</p>`:''}${n.code?`<p>Use code <b class="promo">${esc(n.code)}</b></p>`:''}${n.until?`<p class="till">Ends ${day(n.until)}</p>`:''}${/^https:\/\//.test(n.link||'')?`<a href="${esc(n.link)}">${esc(n.button||'See more')}</a>`:''}</article>`).join('')}
news();
fetch(DB+'/swstore/public?key='+FB.apiKey).then(r=>r.ok?r.json():null).then(x=>{const t=x?.fields?.json?.stringValue;if(!t)return;const n=JSON.parse(t);if(t!==JSON.stringify(shop)){shop=n;keep(localStorage,'rs-shop',t);draw(dev());news()}}).catch(()=>{});
// Donations: the band at the bottom, and a reminder after each download.
const give=()=>DONATE.map((x,i)=>`<li><div><b>${x.to}</b><span class="num">${x.number}</span>${x.name?`<span>${x.name}</span>`:''}</div><button type="button" class="copy" data-n="${i}" aria-label="Copy the ${x.to} number">Copy</button></li>`).join('');
document.querySelectorAll('.accounts').forEach(u=>u.innerHTML=give());
document.addEventListener('click',async e=>{const c=e.target.closest('.copy');if(!c)return;const n=DONATE[c.dataset.n].number.replace(/\s/g,'');try{await navigator.clipboard.writeText(n);c.textContent='Copied'}catch{c.textContent=n}setTimeout(()=>c.textContent='Copy',2600)});
document.querySelector('main').onclick=e=>{const g=e.target.closest('.get,.also');if(!g)return;const file=g.hasAttribute('download');track(file?'download':'open',g.dataset.id);if(!file)return;
  const a=APPS.find(x=>x.id===g.dataset.id);$('tName').textContent=a.name+' is downloading';$('tSteps').innerHTML=['Open the file when it has finished downloading.',...a.on[dev()].steps.slice(1)].map(s=>`<li>${s}</li>`).join('');setTimeout(()=>$('thanks').showModal(),350)};
$('thanks').onclick=e=>{if(e.target===$('thanks'))$('thanks').close()};
let t;const say=m=>{$('toast').textContent=m;$('toast').className='on';clearTimeout(t);t=setTimeout(()=>$('toast').className='',2600)};
$('share').onclick=async()=>{const url=location.origin+location.pathname;
  if(navigator.share)try{return await navigator.share({title:'RUBIX SOFTWARE STORE',url})}catch(e){if(e.name==='AbortError')return}
  try{await navigator.clipboard.writeText(url);say('Link copied')}catch{say(url)}};
