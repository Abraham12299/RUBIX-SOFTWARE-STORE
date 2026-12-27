// The store's admin page. Google sign-in, and only emails in the ONLINE STORE's admins list get in: the Firestore rules check it.
const $=i=>document.getElementById(i),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),name=id=>APPS.find(a=>a.id===id)?.name||id,DEV={android:'Android',iphone:'iPhone',mac:'Mac',windows:'Windows'},KEEP=300;
const ago=t=>{const m=Math.max(0,Math.round((Date.now()-t)/6e4));return m<1?'just now':m<60?m+' min ago':m<1440?Math.round(m/60)+' h ago':Math.round(m/1440)+(Math.round(m/1440)===1?' day ago':' days ago')};
firebase.initializeApp(FB);const auth=firebase.auth(),db=firebase.firestore(),F=firebase.firestore.FieldValue;if(window.EMU){auth.useEmulator('http://127.0.0.1:9099');db.useEmulator('127.0.0.1',8080)}
const PUB=db.doc('swstore/public'),PRI=db.doc('swstore/private');let days=7,pub={},pri=null;
const iso=d=>new Date(d).toISOString().slice(0,10),show=w=>['login','setup','panel'].forEach(x=>$(x).hidden=x!==w),say=t=>$('msg').textContent=t;
const read=async r=>{const s=await r.get();return s.exists?JSON.parse(s.data().json):null},save=(r,v)=>r.set({json:JSON.stringify(v)});
const shut=a=>pub.locks?.[a.id]?pub.locks[a.id].locked:!!a.locked;
/* Keeps the newest 300 actions. Older ones become small daily totals, so little is stored. */
async function tidy(last){for(let n=0;last&&n<20;n++){const old=await db.collection('swevents').orderBy('t','desc').startAfter(last).limit(100).get();if(old.empty)return;
  await db.runTransaction(async x=>{const got=(await Promise.all(old.docs.map(d=>x.get(d.ref)))).filter(d=>d.exists),by={};got.forEach(d=>{const e=d.data(),k=iso(e.t.toDate()),b=by[k]=by[k]||{c:{},v:new Set()};const f=e.k+'_'+e.a;b.c[f]=(b.c[f]||0)+1;b.v.add(e.v.slice(0,8))});
    for(const k in by)x.set(db.doc('swdays/'+k),{c:Object.fromEntries(Object.entries(by[k].c).map(([f,n])=>[f,F.increment(n)])),v:F.arrayUnion(...by[k].v)},{merge:true});got.forEach(d=>x.delete(d.ref))})}}
async function load(){let ev;try{[pub,pri,ev]=await Promise.all([read(PUB).then(x=>x||{}),read(PRI),db.collection('swevents').orderBy('t','desc').limit(KEEP).get()])}catch(e){show('login');$('google').textContent='Use another account';
    $('err').textContent=e.code==='permission-denied'?`${auth.currentUser?.email||'This account'} is not a store admin, or the store rules are not in Firebase yet.`:'Could not load. Check your internet and try again.';return}
  if(!pri)return show('setup');
  if(ev.size===KEEP)await tidy(ev.docs[KEEP-1]).catch(e=>console.warn(e));
  const from=iso(Date.now()-(days-1)*864e5),old=await db.collection('swdays').where(firebase.firestore.FieldPath.documentId(),'>=',from).get(),c={},who=new Set(),E=ev.docs.map(d=>{const e=d.data();return{...e,at:e.t.toMillis(),v:e.v.slice(0,8)}});
  old.forEach(d=>{const x=d.data();for(const k in x.c)c[k]=(c[k]||0)+x.c[k];x.v.forEach(v=>who.add(v))});E.filter(e=>iso(e.at)>=from).forEach(e=>{const k=e.k+'_'+e.a;c[k]=(c[k]||0)+1;who.add(e.v)});
  show('panel');const t=k=>Object.entries(c).reduce((n,[f,x])=>n+(f.startsWith(k+'_')?x:0),0);
  $('nums').innerHTML=[['visitors',who.size],['apps opened',t('open')],['downloads',t('download')]].map(([l,n])=>`<div><b>${n.toLocaleString()}</b>${l}</div>`).join('');
  const R=APPS.map(a=>({a,o:c['open_'+a.id]||0,d:c['download_'+a.id]||0})),max=Math.max(1,...R.flatMap(r=>[r.o,r.d]));
  $('byapp').innerHTML=R.sort((x,y)=>y.o+y.d-x.o-x.d).map(({a,o,d})=>`<div class="r"><b>${a.name}</b><div class="bars">${a.id==='relay'?'':`<span><i style="width:${o/max*70}%"></i>${o} opened</span>`}${a.on?`<span><i class="d" style="width:${d/max*70}%"></i>${d} downloaded</span>`:''}</div><div class="acts"><button type="button" class="lock" role="switch" data-id="${a.id}" aria-checked="${!shut(a)}" aria-label="${a.name} open in the store"><i></i>${shut(a)?'Locked':'Open'}</button>${pri.code?.[a.id]?`<a href="https://github.com/${esc(pri.code[a.id])}" target="_blank" rel="noopener">See the code</a>`:''}</div></div>`).join('');
  $('posts').innerHTML=(pub.news||[]).map(n=>`<div class="p"><div><b>${esc(n.title)}</b><small>${esc(n.kind)}${n.until?(n.until<iso(Date.now())?', ended ':', until ')+esc(n.until):''}</small></div><button type="button" class="del" data-id="${esc(n.id)}">Remove</button></div>`).join('')||'<p>Nothing posted.</p>';
  const P=new Map();E.forEach(e=>{const p=P.get(e.v)||{d:e.d,at:e.at,n:0};if(e.k==='visit')p.n++;P.set(e.v,p)});
  $('people').innerHTML=[...P].slice(0,20).map(([v,p])=>`<div class="p"><div><b>Visitor ${esc(v.slice(0,4).toUpperCase())}</b><small>${esc(DEV[p.d])}, ${p.n} recent ${p.n===1?'visit':'visits'}</small></div><span>${ago(p.at)}</span></div>`).join('')||'<p>No visitors yet.</p>';
  $('log').innerHTML=E.slice(0,20).map(e=>`<div class="p"><div><b>${e.k==='visit'?'Visited the store':(e.k==='open'?'Opened ':'Downloaded ')+esc(name(e.a))}</b><small>Visitor ${esc(e.v.slice(0,4).toUpperCase())}, ${esc(DEV[e.d])}</small></div><span>${ago(e.at)}</span></div>`).join('')||'<p>Nothing yet.</p>'}
/* Every change reads the newest copy first, so two admins do not undo each other. */
const change=fn=>db.runTransaction(async x=>{const s=await x.get(PUB),v=s.exists?JSON.parse(s.data().json):{};fn(v);x.set(PUB,{json:JSON.stringify(v)})});
const act=async(fn,done)=>{say('');try{await change(fn);await load();say(done);return true}catch(e){say('That did not save. Check your internet and try again.');return false}};
$('byapp').onclick=async e=>{const b=e.target.closest('.lock');if(!b)return;const id=b.dataset.id,locked=b.getAttribute('aria-checked')==='true';b.disabled=true;await act(v=>{v.locks=v.locks||{};v.locks[id]=locked?{locked}:{locked,...(pri.url?.[id]?{url:pri.url[id]}:{})}},name(id)+(locked?' is locked now.':' is open now.'));b.disabled=false};
$('post').onsubmit=async e=>{e.preventDefault();const g=i=>$(i).value.trim(),n={id:Date.now().toString(36),kind:g('nKind'),title:g('nTitle'),text:g('nText'),code:g('nCode'),link:g('nLink'),until:g('nUntil')};for(const k in n)if(!n[k])delete n[k];if(await act(v=>{v.news=[n,...(v.news||[])].slice(0,20)},'Posted. It is on the store now.'))$('post').reset()};
$('posts').onclick=e=>{const b=e.target.closest('.del');if(b)act(v=>{v.news=(v.news||[]).filter(n=>n.id!==b.dataset.id)},'Removed from the store.')};
$('setup').onsubmit=async e=>{e.preventDefault();try{const v=JSON.parse($('sText').value);if(!v.url||!v.code)throw 0;await save(PRI,v);$('sText').value='';load()}catch(x){$('sErr').textContent=x.code?'That did not save. Check your internet and try again.':'That is not the setup text. Copy all of it and paste again.'}};
$('google').onclick=async()=>{const p=new firebase.auth.GoogleAuthProvider();p.setCustomParameters({prompt:'select_account'});try{await auth.signInWithPopup(p)}catch(e){if(/popup-blocked|not-supported/.test(e.code))return auth.signInWithRedirect(p);if(!/popup-closed|cancelled/.test(e.code))$('err').textContent='Sign-in did not work. Check your internet and try again.'}};
document.querySelectorAll('[name=r]').forEach(i=>i.onchange=()=>{days=+i.value;load()});$('bye').onclick=()=>auth.signOut();
auth.onAuthStateChanged(u=>u?load():show('login'));
