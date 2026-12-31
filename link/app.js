/* RUBIX LINK. Two phones on the same Wi-Fi or hotspot talk straight to each other (WebRTC).
   There is no server: the two QR codes carry everything needed to connect. */
'use strict';
const $=id=>document.getElementById(id), CHUNK=64*1024;
const isIOS=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
let pc,ctrl,filech,role,nonce,myCode='',camStream,scanning=0,linked=false,peerName='Friend',lastSeen=0,wake,hadChat=false;

/* ---------- small helpers ---------- */
const store={get(k){try{return localStorage.getItem(k)}catch{return null}},set(k,v){try{localStorage.setItem(k,v)}catch{}}};
function show(id){for(const s of['home','pair','joined','chat'])$(s).hidden=s!==id}
let toastT;function toast(t){$('toast').textContent=t;$('toast').classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>$('toast').classList.remove('on'),3500)}
const icon=n=>{const s=document.createElementNS('http://www.w3.org/2000/svg','svg'),u=document.createElementNS(s.namespaceURI,'use');s.setAttribute('viewBox','0 0 24 24');u.setAttribute('href','#i-'+n);s.setAttribute('viewBox','0 0 24 24');s.append(u);return s};
const setIcon=(b,n)=>b.querySelector('use').setAttribute('href','#i-'+n);
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const size=n=>n<1024?n+' B':n<1048576?(n/1024).toFixed(0)+' KB':n<1073741824?(n/1048576).toFixed(1)+' MB':(n/1073741824).toFixed(2)+' GB';
const clock=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
const now=()=>new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});
const uid=()=>Array.from(crypto.getRandomValues(new Uint8Array(8)),b=>b.toString(16).padStart(2,'0')).join('');
const myName=()=>$('myname').value.trim().slice(0,24)||'Friend';
const mediaErr=(e,what)=>e.name==='NotAllowedError'?`Allow the ${what} for this site in your browser settings, then try again.`:e.name==='NotFoundError'?`No ${what} found on this device.`:`The ${what} could not start. Close other apps using it and try again.`;

/* ---------- pairing codes: shrink the connection details to fit a small QR ---------- */
const hex2b64=h=>btoa(String.fromCharCode(...h.split(':').map(x=>parseInt(x,16)))).replace(/=+$/,'').replace(/\+/g,'-').replace(/\//g,'_');
const b642hex=b=>Array.from(atob(b.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0).toString(16).padStart(2,'0').toUpperCase()).join(':');
function pack(kind,sdp){
  const g=r=>(sdp.match(r)||[])[1]||'';
  const c=[...sdp.matchAll(/^a=candidate:\S+ 1 udp \d+ (\S+) (\d+) typ host/gmi)].map(m=>[m[1],m[2]]).filter(([a])=>a!=='127.0.0.1'&&a!=='::1'&&!/^fe80/i.test(a));
  const rank=a=>/^\d+\./.test(a)?0:/\.local$/.test(a)?1:2;
  c.sort((x,y)=>rank(x[0])-rank(y[0]));
  if(!c.length)return null;
  return [kind,nonce,g(/a=ice-ufrag:(\S+)/),g(/a=ice-pwd:(\S+)/),hex2b64(g(/a=fingerprint:sha-256 (\S+)/i)),...c.slice(0,4).map(x=>x.join('!'))].join('*');
}
function unpack(raw){
  let s=String(raw).trim();const h=s.indexOf('#j=');if(h>=0)s=s.slice(h+3);
  try{s=decodeURIComponent(s)}catch{}
  const p=s.split('*');
  if(p.length<6||!/^[OA]$/.test(p[0])||!/^[\w]{4,16}$/.test(p[1])||!/^[\w+\/-]{4,256}$/.test(p[2])||!/^[\w+\/-]{22,256}$/.test(p[3])||!/^[\w-]{43}$/.test(p[4]))return null;
  const cands=p.slice(5).map(x=>x.split('!')).filter(x=>/^[0-9a-z.:-]+$/i.test(x[0])&&/^\d{1,5}$/.test(x[1]||''));
  if(!cands.length)return null;
  const sdp=['v=0','o=- 1 2 IN IP4 127.0.0.1','s=-','t=0 0','a=group:BUNDLE 0','m=application 9 UDP/DTLS/SCTP webrtc-datachannel','c=IN IP4 0.0.0.0',
    'a=ice-ufrag:'+p[2],'a=ice-pwd:'+p[3],'a=fingerprint:sha-256 '+b642hex(p[4]),'a=setup:'+(p[0]==='O'?'actpass':'active'),'a=mid:0','a=sctp-port:5000','a=max-message-size:262144',
    ...cands.map((c,i)=>`a=candidate:${i+1} 1 udp ${2122260223-i*256} ${c[0]} ${c[1]} typ host`)].join('\r\n')+'\r\n';
  return{kind:p[0],nonce:p[1],sdp};
}
function gathered(p){return new Promise(r=>{if(p.iceGatheringState==='complete')return r();const t=setTimeout(r,3000);p.addEventListener('icegatheringstatechange',()=>{if(p.iceGatheringState==='complete'){clearTimeout(t);r()}})})}

/* ---------- camera + QR ---------- */
async function openCam(){
  if(camStream&&camStream.getVideoTracks()[0]?.readyState==='live')return;
  if(!navigator.mediaDevices)throw new Error('insecure');
  camStream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment',width:{ideal:1280},height:{ideal:720}}});
  $('camv').srcObject=camStream;$('camv').play().catch(()=>{});
}
function closeCam(){scanning++;camStream?.getTracks().forEach(t=>t.stop());camStream=null;$('camv').srcObject=null}
async function scan(onCode){
  const me=++scanning,v=$('camv'),c=document.createElement('canvas'),x=c.getContext('2d',{willReadFrequently:true});
  let det=null;try{if('BarcodeDetector'in window&&(await BarcodeDetector.getSupportedFormats()).includes('qr_code'))det=new BarcodeDetector({formats:['qr_code']})}catch{}
  while(me===scanning){
    await new Promise(r=>setTimeout(r,140));
    if(me!==scanning||!v.videoWidth)continue;
    let t='';
    if(det)try{t=(await det.detect(v))[0]?.rawValue||''}catch{det=null}
    if(!t){const k=Math.min(1,720/Math.max(v.videoWidth,v.videoHeight));c.width=v.videoWidth*k;c.height=v.videoHeight*k;x.drawImage(v,0,0,c.width,c.height);t=QR.read(x.getImageData(0,0,c.width,c.height).data,c.width,c.height)?.data||''}
    if(t&&me===scanning&&await onCode(t))return;
  }
}
function drawQR(text){
  const q=QR.make(0,'L');q.addData(text);q.make();const n=q.getModuleCount();let d='';
  for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(q.isDark(y,x))d+=`M${x} ${y}h1v1h-1z`;
  $('qr').innerHTML=`<svg viewBox="-1 -1 ${n+2} ${n+2}" shape-rendering="crispEdges" role="img" aria-label="Link code"><path d="${d}"/></svg>`;
}
function stage(which){$('pair').className='screen'+(which==='cam'?' scan':which?'':' wait');$('qr').hidden=which!=='qr';$('cam').hidden=which!=='cam'}
function step(title,text,next){$('pTitle').textContent=title;$('pText').textContent=text;$('pErr').textContent='';$('pNext').hidden=!next;$('pNext').textContent=next||'';show('pair')}

/* ---------- linking ---------- */
function reset(){
  linked=false;endCall(false);closeCam();outQueue.length=0;sending=null;
  if(rx){rx.ui.fail('Not finished');rx=null}
  for(const m of pending.values())m.fail('Not sent');pending.clear();
  const old=pc;pc=ctrl=filech=null;if(old){old.onconnectionstatechange=old.ondatachannel=null;old.close()}
  $('manual').open=false;$('pasteCode').value='';
}
function newPC(){
  const p=pc=new RTCPeerConnection({iceServers:[{urls:['stun:stun.l.google.com:19302','stun:stun1.l.google.com:19302']}],bundlePolicy:'max-bundle'});
  p.onconnectionstatechange=()=>{if(p!==pc)return;
    const s=p.connectionState;
    if(s==='failed'){if(linked)drop();else pairFail('The phones could not reach each other. Check that both are on the same Wi-Fi or hotspot, then start again.')}
    else if(s==='disconnected'&&linked)$('state').textContent='Weak signal, move closer';
    else if(s==='connected'&&linked)$('state').textContent='Linked';
  };
  // Agreed channel numbers, so both sides open the same two pipes: 1 = messages, 2 = files.
  ctrl=p.createDataChannel('ctrl',{negotiated:true,id:1});filech=p.createDataChannel('file',{negotiated:true,id:2});
  filech.binaryType='arraybuffer';filech.bufferedAmountLowThreshold=1024*1024;
  let n=0;const up=()=>{if(++n===2&&p===pc)onLinked()};ctrl.onopen=filech.onopen=up;
  ctrl.onmessage=e=>onCtrl(e.data);filech.onmessage=e=>onFile(e.data);
  return p;
}
function pairFail(t){step('Not linked',t,'Start again');stage('');$('pNext').onclick=()=>{reset();show('home')};$('pErr').textContent=''}
async function needCam(){
  try{await openCam();return true}
  catch(e){$('pErr').textContent=e.message==='insecure'?'Open this app from its https:// address.':mediaErr(e,'camera')+' You can also use a text code below.';return false}
}
async function start(){
  reset();role='host';store.set('rl-name',myName());
  step('Show your code','Getting your code ready…');stage('');
  const camOk=await needCam(); // open camera first: browsers only share the local address after it is allowed
  const err=$('pErr').textContent;
  nonce=uid().slice(0,6);const p=newPC();
  await p.setLocalDescription(await p.createOffer());await gathered(p);if(p!==pc)return;
  closeCam();myCode=pack('O',p.localDescription.sdp);
  if(!myCode)return pairFail('This phone is not on a network. Join a Wi-Fi or turn on a hotspot, then start again.');
  drawQR(location.origin+location.pathname+'#j='+encodeURIComponent(myCode));
  step('Show your code','Your friend scans this with their camera. Then their phone shows a code too.','Now scan theirs');stage('qr');
  if(!camOk)$('pErr').textContent=err;
  $('pNext').onclick=scanReply;
}
function showMine(){closeCam();step('Show your code','Your friend scans this with their camera. Then their phone shows a code too.','Now scan theirs');stage('qr');$('pNext').onclick=scanReply}
async function scanReply(){step('Scan their code',"Point your camera at the code on your friend's phone.",'Show my code again');stage('cam');$('pNext').onclick=showMine;if(await needCam())scan(useAnswer)}
async function useAnswer(raw){
  const c=unpack(raw);
  if(!c||c.kind!=='A'){$('pErr').textContent=c?"That's a starting code. Scan the reply code on your friend's phone.":"That code isn't from RUBIX LINK.";return false}
  if(c.nonce!==nonce){$('pErr').textContent='That reply is for an older code. Ask your friend to scan your code again.';return false}
  try{await pc.setRemoteDescription({type:'answer',sdp:c.sdp})}catch(e){$('pErr').textContent='That code did not work. Start again on both phones.';return false}
  closeCam();step('Linking…','Keep both phones on this screen.');stage('');watchdog();return true;
}
async function join(code){
  reset();role='guest';store.set('rl-name',myName());
  step(code?'Join your friend':'Scan their code',code?'Getting your reply code ready…':"Point your camera at the code on your friend's phone.");stage(code?'':'cam');
  const ok=await needCam();
  if(code)return useOffer(code);
  if(ok)scan(useOffer);
}
async function useOffer(raw){
  const c=unpack(raw);
  if(!c||c.kind!=='O'){$('pErr').textContent=c?"That's a reply code. Your friend needs to tap Start.":"That code isn't from RUBIX LINK.";return false}
  scanning++;nonce=c.nonce;const p=newPC();
  try{await p.setRemoteDescription({type:'offer',sdp:c.sdp});await p.setLocalDescription(await p.createAnswer())}catch(e){pairFail('That code did not work. Ask your friend for a new one.');return true}
  await gathered(p);if(p!==pc)return true;
  closeCam();myCode=pack('A',p.localDescription.sdp);
  if(!myCode){pairFail('This phone is not on a network. Join the same Wi-Fi or hotspot as your friend, then try again.');return true}
  drawQR(myCode);step('Show this to your friend','They tap "Now scan theirs" and scan this code. You are linked as soon as they do.');stage('qr');return true;
}
let jT;function openChat(){clearTimeout(jT);if(!$('joined').hidden){show('chat');log.scrollTop=log.scrollHeight}}
let dogT;function watchdog(){clearTimeout(dogT);const p=pc;dogT=setTimeout(()=>{if(p===pc&&!linked)pairFail('The phones could not reach each other. Check that both are on the same Wi-Fi or hotspot, then start again.')},20000)}
async function onLinked(){
  clearTimeout(dogT);linked=true;lastSeen=Date.now();closeCam();tx({t:'hi',name:myName()});
  $('lost').hidden=true;$('state').textContent='Linked';$('joint').className='';$('jMe').textContent=$('sMe').textContent=myName();live(true);show('joined');clearTimeout(jT);jT=setTimeout(openChat,2600);
  if(!hadChat){note('Keep this page open on both phones. Closing it clears the chat, so save what you need.');hadChat=true}else note('Linked again');
  try{wake=await navigator.wakeLock?.request('screen')}catch{}
  if(role==='host'){ // set up sound and picture lines once; calls then just switch them on and off
    pc.addTransceiver('audio',{direction:'sendrecv'});pc.addTransceiver('video',{direction:'sendrecv'});
    await pc.setLocalDescription(await pc.createOffer());tx({t:'sdp',d:pc.localDescription.toJSON()});
  }
}
function live(on){for(const i of['callA','callV','attach','send','text'])$(i).disabled=!on}
function drop(){
  if(!linked)return;openChat();$('joint').className='open';linked=false;endCall(false);live(false);$('state').textContent='Not linked';$('lost').hidden=false;$('sheet').hidden=true;stopRec(false);
  if(rx){rx.ui.fail('Not finished');rx=null}for(const m of pending.values())m.fail('Not sent');pending.clear();outQueue.length=0;sending=null;
}
setInterval(()=>{if(!linked)return;tx({t:'ping'});if(Date.now()-lastSeen>20000)drop()},3000);
addEventListener('pagehide',()=>tx({t:'bye'}));
document.addEventListener('visibilitychange',async()=>{if(!document.hidden&&linked){lastSeen=Date.now();try{wake=await navigator.wakeLock?.request('screen')}catch{}}});
function tx(o){if(ctrl?.readyState==='open')try{ctrl.send(JSON.stringify(o));return true}catch{}return false}

/* ---------- messages in ---------- */
async function onCtrl(raw){
  lastSeen=Date.now();let m;try{m=JSON.parse(raw)}catch{return}
  switch(m.t){
    case'hi':peerName=String(m.name||'Friend').slice(0,24);$('peer').textContent=$('jThem').textContent=$('sThem').textContent=peerName;break;
    case'bye':drop();break;
    case'txt':addText(String(m.x).slice(0,20000),false);navigator.vibrate?.(60);tx({t:'ok',id:m.id});break;
    case'ok':pending.get(m.id)?.done();pending.delete(m.id);break;
    case'stop':cancelOut(m.id,false);break;
    case'sdp':{const p=pc;await p.setRemoteDescription(m.d);
      if(m.d.type==='offer'){p.getTransceivers().forEach(t=>t.direction='sendrecv');await p.setLocalDescription(await p.createAnswer());tx({t:'sdp',d:p.localDescription.toJSON()})}break}
    case'ring':case'yes':case'no':case'end':case'cam':onCall(m);break;
  }
}

/* ---------- chat log ---------- */
const pending=new Map(),log=$('log');
function put(e){const near=log.scrollHeight-log.scrollTop-log.clientHeight<160;log.append(e);if(near||e.classList.contains('me'))log.scrollTop=log.scrollHeight}
function note(t){put(el('div','note',t))}
function addText(x,me){const b=el('div','m'+(me?' me':''),x),s=el('small','',now());b.append(s);put(b);return{done(){s.textContent=now()+', delivered'},fail(t){s.textContent=t}}}
function sendText(){const x=$('text').value.trim();if(!x||!linked)return;const id=uid();if(!tx({t:'txt',id,x}))return toast('Not sent. The link dropped.');pending.set(id,addText(x,true));$('text').value='';grow()}

function fileBubble(f,me,onStop){
  const b=el('div','m'+(me?' me':'')),row=el('div','f'),d=el('div'),info=el('span','',size(f.size)),bar=el('div','prog'),fill=el('i'),s=el('small','',now()),stop=el('button','act','Cancel');
  d.append(el('b','',f.name),info);row.append(icon(f.voice?'mic':'file'),d);bar.append(fill);stop.onclick=onStop;b.append(row,bar,stop,s);put(b);let last=0,t0=Date.now();
  return{
    prog(n){const t=Date.now();if(t-last<150)return;last=t;fill.style.width=n/f.size*100+'%';const sp=n/((t-t0)/1000||1);info.textContent=`${size(n)} of ${size(f.size)}, ${size(Math.round(sp))}/s`},
    begin(){t0=Date.now()},
    done(blob){
      if(!b.isConnected)return;bar.remove();stop.remove();info.textContent=size(f.size);
      const kind=(f.type||'').split('/')[0],near=log.scrollHeight-log.scrollTop-log.clientHeight<260;
      if(!b.querySelector('img,video,audio')&&['image','video','audio'].includes(kind)){
        const url=URL.createObjectURL(blob),m=el(kind==='image'?'img':kind);m.onerror=()=>{m.remove();b.classList.remove('media');row.hidden=false};
        if(kind==='image'){m.alt=f.name;m.onclick=()=>{$('view').querySelector('img').src=url;$('view').hidden=false}}else{m.controls=true;m.playsInline=true;m.preload='metadata'}
        m.onload=m.onloadedmetadata=()=>{if(near)log.scrollTop=log.scrollHeight};
        m.src=url;row.hidden=true;if(kind!=='audio')b.classList.add('media');else if(!f.voice)row.hidden=false;b.prepend(m);
      }
      if(!me&&!f.voice&&!b.querySelector('.save')){const sv=el('button','act save','Save');sv.prepend(icon('save'));sv.onclick=()=>save(blob,f);s.before(sv)}
      s.textContent=now()+(me?', delivered':'');if(near)log.scrollTop=log.scrollHeight;
    },
    fail(t){bar.remove();stop.remove();s.textContent=t}
  };
}
async function save(blob,f){
  if(isIOS){const file=new File([blob],f.name,{type:f.type||'application/octet-stream'});if(navigator.canShare?.({files:[file]}))try{return await navigator.share({files:[file]})}catch(e){if(e.name==='AbortError')return}}
  const a=el('a'),u=URL.createObjectURL(blob);a.href=u;a.download=f.name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);
}

/* ---------- files out: one at a time, in 64 KB pieces ---------- */
const outQueue=[];let sending=null;
function queueFiles(list){
  for(const f of list){if(!f.size){toast(`${f.name} is empty, so it was not sent.`);continue}
    const id=uid(),j={id,f,stop:false};j.ui=fileBubble(f,true,()=>cancelOut(id,true));outQueue.push(j)}
  pump();
}
function cancelOut(id,mine){
  const i=outQueue.findIndex(j=>j.id===id);const t=mine?'Cancelled':`${peerName} cancelled this`;
  if(i>=0){outQueue.splice(i,1)[0].ui.fail(t);return}
  if(sending?.id===id){sending.stop=true;sending.ui.fail(t)}
}
async function pump(){
  if(sending||!linked)return;const j=outQueue.shift();if(!j)return;sending=j;const ch=filech,f=j.f;
  try{
    j.ui.begin();ch.send(JSON.stringify({id:j.id,name:f.name.slice(0,200),size:f.size,type:f.type,voice:!!f.voice}));
    let sent=0;
    while(sent<f.size&&!j.stop){
      const block=await f.slice(sent,sent+CHUNK*16).arrayBuffer(); // read 1 MB at a time so big videos don't fill memory
      for(let o=0;o<block.byteLength&&!j.stop;o+=CHUNK){
        if(ch.bufferedAmount>4*1024*1024)await new Promise((r,x)=>{ch.addEventListener('bufferedamountlow',r,{once:true});ch.addEventListener('close',()=>x(new Error('closed')),{once:true})});
        if(ch.readyState!=='open')throw new Error('closed');
        ch.send(block.slice(o,o+CHUNK));
      }
      sent+=block.byteLength;if(!j.stop)j.ui.prog(Math.max(0,sent-ch.bufferedAmount));
    }
    if(j.stop)ch.send('{"cancel":true}');
    else{pending.set(j.id,{done:()=>j.ui.done(f),fail:t=>j.ui.fail(t)});ch.send('{"end":true}')}
  }catch(e){j.ui.fail(linked?'This file could not be read':'Not sent');if(linked&&ch.readyState==='open')ch.send('{"cancel":true}')}
  if(sending===j)sending=null;pump();
}

/* ---------- files in ---------- */
let rx=null;
function onFile(d){
  lastSeen=Date.now();
  if(typeof d==='string'){
    let m;try{m=JSON.parse(d)}catch{return}
    if(m.end){if(!rx)return;const r=rx;rx=null;if(r.skip)return;
      if(r.got!==r.f.size)return r.ui.fail('This file arrived damaged. Ask for it again.');
      r.ui.done(new Blob([...r.blobs,...r.parts],{type:r.f.type}));tx({t:'ok',id:r.id})}
    else if(m.cancel){if(rx&&!rx.skip)rx.ui.fail('Cancelled');rx=null}
    else{const f={name:String(m.name||'file').replace(/[\\/\u0000-\u001f]/g,'_').slice(0,200),size:Number(m.size)||0,type:/^[\w.+-]+\/[\w.+-]+(;.*)?$/.test(m.type)?m.type:'',voice:!!m.voice};
      const r=rx={id:String(m.id),f,got:0,parts:[],blobs:[],pend:0,skip:false};
      r.ui=fileBubble(f,false,()=>{r.skip=true;r.parts=[];r.blobs=[];tx({t:'stop',id:r.id});r.ui.fail('Cancelled')});navigator.vibrate?.(80);}
    return;
  }
  if(!rx||rx.skip)return;
  rx.parts.push(d);rx.got+=d.byteLength;rx.pend+=d.byteLength;
  if(rx.got>rx.f.size){rx.skip=true;rx.ui.fail('This file arrived damaged. Ask for it again.');return}
  if(rx.pend>8*1024*1024){rx.blobs.push(new Blob(rx.parts));rx.parts=[];rx.pend=0} // let the browser move it off memory
  rx.ui.prog(rx.got);
}

/* ---------- voice notes: sent as WAV because every Android and iPhone can play it ---------- */
let rec=null;
async function startRec(){
  if(call)return toast('Voice notes are off during a call.');
  if(rec)return;const r=rec={chunks:[]};
  try{r.stream=await navigator.mediaDevices.getUserMedia({audio:true})}catch(e){rec=null;return toast(mediaErr(e,'microphone'))}
  if(rec!==r){r.stream.getTracks().forEach(t=>t.stop());return}
  r.mr=new MediaRecorder(r.stream);r.mr.ondataavailable=e=>e.data.size&&r.chunks.push(e.data);
  r.mr.onstop=()=>finishRec(r);r.mr.start();r.t0=Date.now();
  $('composer').hidden=true;$('sheet').hidden=true;$('rec').hidden=false;$('recT').textContent='0:00';
  r.timer=setInterval(()=>{const s=(Date.now()-r.t0)/1000;$('recT').textContent=clock(s);if(s>=600)stopRec(true)},250);
}
function stopRec(ok){const r=rec;if(!r)return;rec=null;r.ok=ok;clearInterval(r.timer);$('rec').hidden=true;$('composer').hidden=false;if(r.mr&&r.mr.state!=='inactive')r.mr.stop()}
async function finishRec(r){
  r.stream.getTracks().forEach(t=>t.stop());if(!r.ok||!r.chunks.length)return;
  const raw=new Blob(r.chunks,{type:r.mr.mimeType});let file;
  try{
    const ac=new(window.AudioContext||window.webkitAudioContext)();const a=await ac.decodeAudioData(await raw.arrayBuffer());ac.close();
    const rate=24000,oc=new OfflineAudioContext(1,Math.max(1,Math.ceil(a.duration*rate)),rate),s=oc.createBufferSource();s.buffer=a;s.connect(oc.destination);s.start();
    const pcm=(await oc.startRendering()).getChannelData(0),b=new DataView(new ArrayBuffer(44+pcm.length*2)),w=(o,t)=>[...t].forEach((c,i)=>b.setUint8(o+i,c.charCodeAt(0)));
    w(0,'RIFF');b.setUint32(4,36+pcm.length*2,true);w(8,'WAVEfmt ');b.setUint32(16,16,true);b.setUint16(20,1,true);b.setUint16(22,1,true);b.setUint32(24,rate,true);b.setUint32(28,rate*2,true);b.setUint16(32,2,true);b.setUint16(34,16,true);w(36,'data');b.setUint32(40,pcm.length*2,true);
    for(let i=0;i<pcm.length;i++)b.setInt16(44+i*2,Math.max(-1,Math.min(1,pcm[i]))*32767,true);
    file=new File([b.buffer],'Voice note.wav',{type:'audio/wav'});
  }catch{file=new File([raw],'Voice note',{type:raw.type})}
  file.voice=true;if(linked)queueFiles([file]);
}

/* ---------- calls ---------- */
let call=null,ringT,actx; // call={video,state:'out'|'in'|'on',stream,facing}
function tone(on){
  clearInterval(ringT);if(!on)return;
  const beep=()=>{try{actx=actx||new(window.AudioContext||window.webkitAudioContext)();actx.resume();const o=actx.createOscillator(),g=actx.createGain(),t=actx.currentTime;o.frequency.setValueAtTime(520,t);o.frequency.setValueAtTime(660,t+.2);g.gain.setValueAtTime(.12,t);g.gain.exponentialRampToValueAtTime(.001,t+.6);o.connect(g).connect(actx.destination);o.start(t);o.stop(t+.6)}catch{}if(call?.state==='in')navigator.vibrate?.(300)};
  beep();ringT=setInterval(beep,2000);
}
const lineOf=k=>pc?.getTransceivers().find(t=>t.receiver.track.kind===k);
function callUI(t){
  $('call').hidden=false;$('cName').textContent=peerName;$('face').textContent=[...peerName][0].toUpperCase();if(t)$('cState').textContent=t;
  $('cIn').hidden=call.state!=='in';$('cOn').hidden=call.state==='in';
  const v=call.stream?.getVideoTracks()[0],a=call.stream?.getAudioTracks()[0];
  $('call').classList.toggle('lv',!!v);$('call').classList.toggle('rv',!!call.theirCam&&call.state==='on');$('local').classList.toggle('mir',call.facing==='user');
  $('cCam').classList.toggle('off',!v);setIcon($('cCam'),v?'video':'novideo');$('cFlip').hidden=!v;
  $('cMic').classList.toggle('off',!!a&&!a.enabled);setIcon($('cMic'),a&&!a.enabled?'nomic':'mic');
}
async function getMedia(c){
  c.facing='user';
  c.stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true},video:c.video?{facingMode:'user',width:{ideal:1280},height:{ideal:720}}:false});
  if(call!==c){c.stream.getTracks().forEach(t=>t.stop());return false}
  $('local').srcObject=c.stream;return true;
}
async function goLive(){
  tone(false);call.state='on';call.t0=Date.now();const c=call;
  $('remote').srcObject=new MediaStream(pc.getReceivers().map(r=>r.track));$('remote').play().catch(()=>{});
  await lineOf('audio')?.sender.replaceTrack(c.stream.getAudioTracks()[0]||null);await sendCam();
  callUI('0:00');c.timer=setInterval(()=>$('cState').textContent=clock((Date.now()-c.t0)/1000),500);
}
async function sendCam(){
  const v=call?.stream.getVideoTracks()[0]||null,s=lineOf('video')?.sender;if(!s)return;await s.replaceTrack(v);
  if(v)try{const p=s.getParameters();if(p.encodings?.length){p.encodings[0].maxBitrate=4000000;await s.setParameters(p)}}catch{}
  tx({t:'cam',on:!!v});
}
async function dial(video){
  if(call||!linked)return;stopRec(false);const c=call={video,state:'out'};callUI('Starting…');
  try{if(!await getMedia(c))return}catch(e){endCall(false);return toast(mediaErr(e,video?'camera and microphone':'microphone'))}
  tx({t:'ring',video});callUI('Ringing…');tone(true);
  c.out=setTimeout(()=>{if(call===c&&c.state==='out'){endCall(true);toast(`${peerName} did not answer.`)}},45000);
}
async function answer(){
  const c=call;if(c?.state!=='in'||c.busy)return;c.busy=true;tone(false);$('cState').textContent='Connecting…';
  try{if(!await getMedia(c))return}catch(e){tx({t:'no'});endCall(false);return toast(mediaErr(e,c.video?'camera and microphone':'microphone'))}
  tx({t:'yes'});goLive();
}
function onCall(m){
  if(m.t==='ring'){
    if(call){if(call.state==='out'&&role==='guest'){endCall(false)}else if(call.state==='out')return;else return tx({t:'no'})} // both dialled at once: the host's call wins
    stopRec(false);call={video:!!m.video,state:'in'};callUI(m.video?'Video call':'Voice call');tone(true)}
  else if(!call)return;
  else if(m.t==='yes'&&call.state==='out')goLive();
  else if(m.t==='no'){endCall(false);toast(`${peerName} can't talk right now.`)}
  else if(m.t==='end')endCall(false);
  else if(m.t==='cam'){call.theirCam=!!m.on;callUI()}
}
function endCall(tell){
  const c=call;if(!c)return;call=null;tone(false);clearInterval(c.timer);clearTimeout(c.out);if(tell)tx({t:'end'});
  c.stream?.getTracks().forEach(t=>t.stop());pc?.getSenders().forEach(s=>s.replaceTrack(null).catch(()=>{}));
  $('remote').srcObject=$('local').srcObject=null;$('call').hidden=true;$('call').className='';
  note(c.t0?`${c.video?'Video':'Voice'} call, ${clock((Date.now()-c.t0)/1000)}`:c.state==='in'?'Missed call':'Call not answered');
}
async function newCam(facing){
  const c=call;c.stream.getVideoTracks().forEach(t=>{t.stop();c.stream.removeTrack(t)}); // phones allow one camera at a time
  if(facing){const s=await navigator.mediaDevices.getUserMedia({video:{facingMode:facing,width:{ideal:1280},height:{ideal:720}}});if(call!==c)return s.getTracks().forEach(t=>t.stop());c.stream.addTrack(s.getVideoTracks()[0]);c.facing=facing}
  $('local').srcObject=c.stream;if(c.state==='on')await sendCam();callUI();
}
let camBusy=false;async function camDo(f){if(!call?.stream||camBusy)return;camBusy=true;try{await newCam(f)}catch(e){toast(mediaErr(e,'camera'));if(call){if(call.state==='on')sendCam();callUI()}}camBusy=false}

/* ---------- buttons ---------- */
function grow(){const t=$('text');t.style.height='auto';t.style.height=t.scrollHeight+3+'px';const has=!!t.value.trim();setIcon($('send'),has?'send':'mic');$('send').setAttribute('aria-label',has?'Send':'Record a voice note')}
$('text').oninput=grow;
$('text').onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();sendText()}};
$('composer').onsubmit=e=>{e.preventDefault();$('text').value.trim()?sendText():startRec()};
$('recX').onclick=()=>stopRec(false);$('recSend').onclick=()=>stopRec(true);
$('attach').onclick=()=>{const h=$('sheet').hidden=!$('sheet').hidden;$('attach').setAttribute('aria-expanded',String(!h));log.scrollTop=log.scrollHeight};
document.querySelectorAll('[data-pick]').forEach(b=>b.onclick=()=>{$('sheet').hidden=true;$('attach').setAttribute('aria-expanded','false');$({media:'fMedia',camera:'fCamera',file:'fFile'}[b.dataset.pick]).click()});
for(const i of['fMedia','fCamera','fFile'])$(i).onchange=e=>{if(linked)queueFiles([...e.target.files]);else toast('Not sent. The link dropped.');e.target.value=''};
$('callA').onclick=()=>dial(false);$('callV').onclick=()=>dial(true);
$('cYes').onclick=answer;$('cNo').onclick=()=>{tx({t:'no'});endCall(false)};$('cEnd').onclick=()=>endCall(true);
$('cMic').onclick=()=>{const a=call?.stream?.getAudioTracks()[0];if(a){a.enabled=!a.enabled;callUI()}};
$('cCam').onclick=()=>camDo(call?.stream?.getVideoTracks().length?null:'user');$('cFlip').onclick=()=>camDo(call?.facing==='user'?'environment':'user');
$('vX').onclick=()=>$('view').hidden=true;
$('bStart').onclick=start;$('bJoin').onclick=()=>{const c=invite;invite=null;join(c)};
$('pBack').onclick=()=>{reset();show(hadChat?'chat':'home');if(hadChat){live(false);$('lost').hidden=false;$('state').textContent='Not linked'}};
$('relink').onclick=()=>{show('home')};$('jGo').onclick=openChat;
$('leave').onclick=()=>{if(!confirm('Leave this chat? Messages and files you have not saved will be cleared.'))return;tx({t:'bye'});setTimeout(()=>{reset();log.replaceChildren();hadChat=false;show('home')},100)};
$('copyCode').onclick=async()=>{if(!myCode)return toast('Your code is not ready yet.');try{await navigator.clipboard.writeText(myCode);toast('Code copied')}catch{$('pasteCode').value=myCode;$('pasteCode').select();toast('Copy the selected text')}};
$('usePaste').onclick=()=>{const v=$('pasteCode').value;if(!v.trim())return;role==='host'?useAnswer(v):useOffer(v);$('pasteCode').value=''};

/* ---------- start-up ---------- */
$('myname').value=store.get('rl-name')||'';
let invite=location.hash.startsWith('#j=')?location.hash:null;
function invited(){$('joinT').textContent='Join your friend';$('joinP').textContent='Your phone will ask to use the camera';document.querySelector('.halves').classList.add('one');history.replaceState(null,'',location.pathname)}
if(invite)invited();
addEventListener('hashchange',()=>{if(location.hash.startsWith('#j=')&&!linked){invite=location.hash;reset();show('home');invited()}});
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').then(()=>navigator.serviceWorker.ready).then(()=>{$('offline').textContent='Saved. This page now opens without internet too.'}).catch(()=>{$('offline').textContent='Offline use is not available in this browser.'});
else $('offline').textContent='Offline use is not available in this browser.';
