const $=id=>document.getElementById(id);
let key='',active=null,starting=false,processing=false;
const note=text=>{$('status').textContent=text;};
const messages={NOT_CONFIGURED:'Распознавание пока не подключено.',UNAUTHORIZED:'Код доступа не подошёл.',LIMIT:'Лимит теста исчерпан.',AUDIO_TOO_SHORT_OR_QUIET:'Голос слишком тихий или фраза слишком короткая.',VENDOR_TIMEOUT:'iFLYTEK не ответил вовремя.',VENDOR_REJECTED:'iFLYTEK отклонил запрос. Проверьте доступ к распознаванию речи.'};
async function api(path,{body,keyOverride=key}={}){
 const headers={Authorization:'Bearer '+keyOverride};
 if(body)Object.assign(headers,{'Content-Type':'application/octet-stream','X-Panda-Consent':'yes'});
 const res=await fetch('/api/'+path,{method:body?'POST':'GET',headers,body,cache:'no-store',signal:AbortSignal.timeout(26000)});
 const data=await res.json();if(!res.ok)throw Error(messages[data.error]||'Не удалось связаться с iFLYTEK. Повтори позже.');return data;
}
$('unlock').onclick=async()=>{
 const candidate=$('code').value.trim(); if(!candidate)return;
 $('unlock').disabled=true;
 try{const s=await api('status',{keyOverride:candidate});key=candidate;$('code').value='';$('lock').hidden=true;$('chat').hidden=false;note('Доступ открыт. Осталось попыток: '+s.remaining+'.');}
 catch(err){note(err.message);}finally{$('unlock').disabled=false;}
};
function stopTracks(s){clearTimeout(s.hard);s.stream.getTracks().forEach(t=>t.stop());try{s.node.disconnect();}catch{}}
async function finish(s){
 if(s!==active||processing||!s.rec||s.rec.state!=='recording')return;
 active=null;processing=true;$('record').disabled=true;$('record').textContent='🎙 Говорить';note('Расшифровываю…');
 s.rec.stop();const blob=await s.blob;
 stopTracks(s);
 try{
  if(!$('consent').checked){note('Запись не отправлена.');return;}
  const source=await s.ctx.decodeAudioData(await blob.arrayBuffer());
  const length=Math.min(128000,Math.round(source.duration*16000));
  if(length<3200){note('Фраза слишком короткая.');return;}
  const offline=new OfflineAudioContext(1,length,16000),b=offline.createBufferSource();b.buffer=source;b.connect(offline.destination);b.start();
  const audio=(await offline.startRendering()).getChannelData(0),pcm=new ArrayBuffer(audio.length*2),v=new DataView(pcm);
  for(let i=0;i<audio.length;i++)v.setInt16(i*2,Math.round(Math.max(-1,Math.min(1,audio[i]))*32767),true);
  const field=$('draft'),before=s.initial;
  const result=await api('transcribe',{body:pcm});
  if(!result.text){note('Слова не разобрались. Можно повторить или написать.');return;}
  const current=field.value.trim();
  field.value=current&&current!==before?current+' '+result.text:result.text;
  note('Текст готов. Можно поправить перед отправкой. Осталось попыток: '+result.remaining+'.');
 }catch(err){note(err.message||'Запись не удалось обработать.');}
 finally{await s.ctx.close().catch(()=>{});starting=false;processing=false;$('record').disabled=false;}
}
$('record').onclick=async()=>{
 if(active){finish(active);return;} if(starting||processing)return;
 if(!$('consent').checked){note('Сначала отметь согласие на расшифровку.');return;}
 if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder||!window.AudioContext||!window.OfflineAudioContext){note('Открой этот тест в Chrome с доступом к микрофону.');return;}
 starting=true;let ctx,stream;
 try{
  ctx=new AudioContext();const resume=ctx.resume();stream=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true,noiseSuppression:true}});await resume;
  const node=ctx.createMediaStreamSource(stream), meter=ctx.createAnalyser();meter.fftSize=512;node.connect(meter);
  const s={ctx,stream,node,rec:new MediaRecorder(stream),initial:$('draft').value.trim()},chunks=[];
  s.blob=new Promise(r=>{s.rec.onstop=()=>r(new Blob(chunks,{type:s.rec.mimeType}));});
  s.rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
  s.rec.onerror=()=>{if(active===s){active=null;stopTracks(s);s.ctx.close().catch(()=>{});$('record').textContent='🎙 Говорить';note('Не удалось записать голос.');}};
  s.rec.start();active=s;$('record').textContent='■ Стоп';note('Говори по-китайски. После паузы запись остановится сама.');
  const data=new Float32Array(512);let last=0,hits=0;const start=performance.now();
  function meterLoop(){if(active!==s)return;meter.getFloatTimeDomainData(data);const rms=Math.sqrt(data.reduce((a,v)=>a+v*v,0)/data.length),now=performance.now();
   if(rms>.018){if(++hits>=3)last=now;}else hits=0;
   if((last&&now-last>900&&now-start>500)||(!last&&now-start>=6000)){if(!last){active=null;s.rec.stop();stopTracks(s);s.ctx.close().catch(()=>{});$('record').textContent='🎙 Говорить';note('Не услышал голос. Можно повторить или написать.');}else finish(s);return;}
   requestAnimationFrame(meterLoop);}
  s.hard=setTimeout(()=>finish(s),7600);requestAnimationFrame(meterLoop);
 }catch{stream?.getTracks().forEach(t=>t.stop());ctx?.close().catch(()=>{});note('Не удалось включить микрофон. Проверь разрешение в Chrome.');}
 finally{starting=false;}
};
$('send').onclick=()=>{const draft=$('draft'),text=draft.value.trim();if(!text)return;const el=document.createElement('p');el.className='bubble';el.textContent=text;$('messages').append(el);draft.value='';note('Сообщение добавлено в тест.');};
