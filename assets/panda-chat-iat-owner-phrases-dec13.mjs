// Opt-in in the isolated personal-phrases chat only. The owner code stays in memory, never in a URL or storage.
const endpoint='https://panda-chat-iat-pilot.anton-tuchinn.workers.dev';
const messages={NOT_CONFIGURED:'iFLYTEK пока недоступен.',UNAUTHORIZED:'Код владельца не подошёл.',LIMIT:'Лимит теста исчерпан. Можно воспользоваться микрофоном браузера.',AUDIO_TOO_SHORT_OR_QUIET:'Фраза слишком короткая или тихая.',VENDOR_TIMEOUT:'iFLYTEK не ответил вовремя.',VENDOR_REJECTED:'iFLYTEK отклонил запись.'};
const $=id=>document.getElementById(id);
const params=new URLSearchParams(location.search);
if(location.pathname.endsWith('/panda-chat-phrases/panda-voice-pilot.html')&&params.get('iat')==='1'&&[...params.keys()].every(k=>['iat','v'].includes(k))&&$('mic')&&$('message'))activate();
function activate(){
 const mic=$('mic'), dialog=document.createElement('dialog');
 const activeMic=()=>$('pg346-mic')||mic;
 const activeDraft=()=>$('pg346-input')||$('message');
 dialog.id='panda-chat-dictation';dialog.setAttribute('aria-labelledby','panda-iat-title');
 dialog.innerHTML='<form><h2 id="panda-iat-title">Диктовка iFLYTEK</h2><label for="panda-iat-code">Код владельца Panda</label><input id="panda-iat-code" type="password" autocomplete="off" maxlength="200"><label class="panda-iat-check"><input type="checkbox" id="panda-iat-consent"> Разрешаю отправлять мои записи в iFLYTEK для расшифровки.</label><p id="panda-iat-login-status" role="status"></p><button type="submit">Подключить</button><button type="button" id="panda-iat-close">Закрыть</button></form>';
 const css=document.createElement('style');
 css.textContent='#panda-chat-dictation{width:min(92vw,420px);color:#402643;background:#fff6fb;border:1px solid #dfbad5;border-radius:20px;padding:19px;z-index:99999}#panda-chat-dictation::backdrop{background:#25152999}#panda-chat-dictation form{display:grid;gap:10px}#panda-chat-dictation h2,#panda-chat-dictation p{margin:0}#panda-iat-code,#panda-chat-dictation button{padding:9px;border-radius:10px;border:1px solid #d6aed0;font:inherit}#panda-chat-dictation button[type=submit]{background:#a92889;color:white}#panda-chat-dictation .panda-iat-check{display:flex;gap:8px;align-items:flex-start}#panda-iat-notice{position:fixed;left:50%;bottom:max(76px,calc(env(safe-area-inset-bottom) + 66px));transform:translateX(-50%);max-width:calc(100% - 24px);width:max-content;background:#352039;color:#fff;border-radius:12px;padding:8px 12px;margin:0;text-align:center;font:14px/1.35 system-ui;pointer-events:none;z-index:9000}#panda-iat-notice[hidden]{display:none}';
 document.head.append(css);document.body.append(dialog);
 const notice=document.createElement('p');notice.id='panda-iat-notice';notice.setAttribute('role','status');notice.hidden=true;document.body.append(notice);
 let key='',active=null,busy=false,connecting=false,noticeTimer,passBrowserOnce=false;
 const note=(value,sticky=false)=>{clearTimeout(noticeTimer);notice.textContent=value;notice.hidden=false;if(!sticky)noticeTimer=setTimeout(()=>{notice.hidden=true;},5500)};
 function retry(){
  if(globalThis.PandaApprovedBridge337?.shortRetry?.()===true){clearTimeout(noticeTimer);notice.hidden=true;}
  else note('Не расслышала. Повтори, пожалуйста.');
 }
 const loginMsg=$('panda-iat-login-status');
 const close=$('panda-iat-close');
 close.addEventListener('click',()=>dialog.close());
 dialog.addEventListener('close',()=>{$('panda-iat-code').value='';});
 // Normal browser mic remains available without changing its event handlers.
 const browserBtn=document.createElement('button');browserBtn.type='button';browserBtn.textContent='Использовать микрофон браузера';
 browserBtn.addEventListener('click',()=>{if(busy||connecting)return;key='';dialog.close();passBrowserOnce=true;activeMic().click();});
 close.after(browserBtn);
 async function api(route,{body,access=key}={}){
  const headers={Authorization:'Bearer '+access};
  if(body)Object.assign(headers,{'Content-Type':'application/octet-stream','X-Panda-Consent':'yes'});
  const r=await fetch(endpoint+'/api/'+route,{method:body?'POST':'GET',headers,body,credentials:'omit',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(26000)});
  const out=await r.json();
  if(!r.ok)throw Error(messages[out.error]||'Не удалось связаться с iFLYTEK.');
  return out;
 }
 dialog.querySelector('form').addEventListener('submit',async e=>{
  e.preventDefault();if(connecting)return;
  const access=$('panda-iat-code').value.trim();if(!access){loginMsg.textContent='Введи код владельца.';return;}
  if(!$('panda-iat-consent').checked){loginMsg.textContent='Сначала отметь согласие на расшифровку.';return;}
  connecting=true;loginMsg.textContent='Проверяю доступ…';
  try{
   const status=await api('status',{access});if(!dialog.open)return;
   key=access;dialog.close();note('iFLYTEK подключён. Нажми микрофон, чтобы говорить. Попыток: '+status.remaining+'.');
  }catch(e){if(dialog.open)loginMsg.textContent=e.message;}
  finally{connecting=false;}
 });
 function cleanup(s){clearTimeout(s.hard);s.stream.getTracks().forEach(t=>t.stop());try{s.node.disconnect()}catch{}}
 function setMic(on){const button=activeMic();button.setAttribute('aria-pressed',String(on));button.setAttribute('aria-label',on?'Остановить диктовку':'Ответить Панде голосом');}
 async function finish(s,{discard=false}={}){
  if(active!==s||busy)return;
  active=null;busy=true;setMic(false);clearTimeout(s.hard);
  if(s.rec.state==='recording')s.rec.stop();
  if(!discard)note('Расшифровываю…',true);
  try{
   const blob=await Promise.race([s.blob,new Promise((_,rej)=>setTimeout(()=>rej(Error('Запись не завершилась.')),2500))]);
   cleanup(s);if(discard){retry();return;}
   const source=await s.ctx.decodeAudioData(await blob.arrayBuffer());
   const samples=Math.min(128000,Math.round(source.duration*16000));if(samples<3200){retry();return;}
   const off=new OfflineAudioContext(1,samples,16000),src=off.createBufferSource();src.buffer=source;src.connect(off.destination);src.start();
   const a=(await off.startRendering()).getChannelData(0),pcm=new ArrayBuffer(a.length*2),v=new DataView(pcm);
   for(let i=0;i<a.length;i++)v.setInt16(i*2,Math.round(Math.max(-1,Math.min(1,a[i]))*32767),true);
   const {text}=await api('transcribe',{body:pcm});
   if(!key)return;
   if(typeof text!=='string'||!text.trim()){retry();return;}
   const draft=activeDraft();
   if(draft!==s.draft||draft.value!==s.initial||s.initial.trim()){note('Поле уже изменилось. Текст не перезаписан.');return;}
   draft.value=text.trim().slice(0,draft.maxLength>0?draft.maxLength:160);
   if(draft.id==='pg346-input'&&$('pg346')){
    $('pg346').dataset.composerOpen='true';
    $('pg346-send')?.setAttribute('aria-label','Отправить сообщение');
   }
   draft.dispatchEvent(new Event('input',{bubbles:true}));
   const send=$('pg346-send');
   if(draft.id==='pg346-input'&&send&&!send.disabled&&/\p{Script=Han}/u.test(draft.value)){
    // Use the visible composer's normal submit flow; never save to personal memory automatically.
    send.click();
    if(!draft.value){clearTimeout(noticeTimer);notice.hidden=true;return;}
   }
   note('Текст готов. Проверь его и отправь Панде.');
  }catch(e){note(e.message||'Не удалось расшифровать запись.');}
  finally{cleanup(s);await s.ctx.close().catch(()=>{});busy=false;}
 }
 async function record(){
  if(busy)return;if(active){finish(active);return;}
  if(!key){loginMsg.textContent='';if(!dialog.open)dialog.showModal();return;}
  if(!navigator.mediaDevices?.getUserMedia||!globalThis.MediaRecorder||!globalThis.AudioContext||!globalThis.OfflineAudioContext){note('Для диктовки открой чат в Chrome.');return;}
  busy=true;let stream,ctx;note('Подключаю микрофон…',true);
  try{
   ctx=new AudioContext();await Promise.all([ctx.resume(),navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true,noiseSuppression:true}}).then(s=>{stream=s;})]);
   const node=ctx.createMediaStreamSource(stream),meter=ctx.createAnalyser();meter.fftSize=512;node.connect(meter);
   const draft=activeDraft();
   const s={stream,ctx,node,rec:new MediaRecorder(stream),draft,initial:draft.value},chunks=[];
   s.blob=new Promise(resolve=>{s.rec.onstop=()=>resolve(new Blob(chunks,{type:s.rec.mimeType}));});
   s.rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
   s.rec.onerror=()=>{if(active!==s)return;active=null;cleanup(s);ctx.close().catch(()=>{});setMic(false);note('Запись не получилась. Можно написать ответ.');};
   s.rec.start();active=s;setMic(true);note('Говори по-китайски. После паузы запись остановится.',true);
   const data=new Float32Array(512),start=performance.now();let last=0,hits=0;
   function loop(){if(active!==s)return;meter.getFloatTimeDomainData(data);const now=performance.now(),rms=Math.sqrt(data.reduce((n,x)=>n+x*x,0)/data.length);
    if(rms>.018){if(++hits>=3)last=now;}else hits=0;
    if(last&&now-last>900&&now-start>500){finish(s);return;}
    if(!last&&now-start>6000){finish(s,{discard:true});return;}
    requestAnimationFrame(loop);
   }
   s.hard=setTimeout(()=>finish(s,{discard:!last}),7600);requestAnimationFrame(loop);
  }catch{stream?.getTracks().forEach(t=>t.stop());ctx?.close().catch(()=>{});setMic(false);note('Не удалось включить микрофон. Проверь разрешение в Chrome.');}
  finally{busy=false;}
 }
 // Capture the actual chat button before its default browser-recognizer handler.
 document.addEventListener('click',e=>{
  const button=e.target.closest?.('#pg346-mic,#mic');
  if(!button||button!==activeMic())return;
  if(passBrowserOnce){passBrowserOnce=false;return;}
  e.preventDefault();e.stopImmediatePropagation();record();
 },true);
 window.addEventListener('pagehide',()=>{key='';if(active){const s=active;active=null;try{s.rec.stop()}catch{}cleanup(s);s.ctx.close().catch(()=>{});}});
}


