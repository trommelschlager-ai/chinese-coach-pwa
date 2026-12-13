const strip=s=>String(s??'').normalize('NFKC').replace(/[\p{P}\s]/gu,'').replace(/妳/g,'你');
const greetings=new Set(['你好','您好','你好啊','你好呀','您好啊','您好呀','早上好','早上好呀','早上好啊','早安','中午好','下午好','晚上好','晚上好呀','晚上好啊','哈喽','嗨']);
const slips=new Map([['泥好','你好'],['拟好','你好'],['妮好','你好'],['你号','你好'],['你豪','你好'],['nihao','你好'],['ninhao','您好']]);
export const isBeginnerGreeting=text=>greetings.has(strip(text));
export function beginnerSpeechCandidate(result, greetingContext){
 const items=Array.from(result||[]).map(a=>({text:String(a?.transcript||'').trim(),confidence:typeof a?.confidence==='number'&&a.confidence>0?a.confidence:null})).filter(a=>a.text);
 if(!items.length||!greetingContext)return null;
 const first=items[0],key=strip(first.text);
 if(isBeginnerGreeting(key))return {text:key,original:first.text,confidence:first.confidence,recovered:false,exactGreeting:true};
 // Never replace a genuinely different phrase or a negation with an expected greeting.
 const suggested=slips.get(key.toLowerCase());
 if(!suggested||first.confidence!==null&&first.confidence>=.85)return null;
 const alt=items.find(a=>strip(a.text)===suggested);
 return {text:suggested,original:first.text,confidence:alt?.confidence??null,recovered:true,exactGreeting:false};
}
export function localTranscript(text){
 const raw=String(text??'').trim();
 return raw.length<=160&&/[\u3400-\u9fff]/u.test(raw)&&!/^(嗯|啊|哈|哦|呃|喂|唔){1,2}[\p{P}\s]*$/u.test(raw)?raw:'';
}
let engine=null,preparation=null,reserveStream=null,reserveStreamPromise=null,reserveStreamEpoch=0;
const reserveAudio={audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}};
async function getReserveStream(){
 if(reserveStream?.getAudioTracks().some(t=>t.readyState==='live'))return reserveStream;
 if(reserveStream)reserveStream.getTracks().forEach(t=>t.stop());
 reserveStream=null;
 if(reserveStreamPromise)return reserveStreamPromise;
 const epoch=reserveStreamEpoch;
 const pending=navigator.mediaDevices.getUserMedia(reserveAudio).then(stream=>{
  if(epoch!==reserveStreamEpoch){stream.getTracks().forEach(t=>t.stop());throw Error('reserve-mic-released');}
  reserveStream=stream;
  return stream;
 }).finally(()=>{if(reserveStreamEpoch===epoch&&reserveStreamPromise===pending)reserveStreamPromise=null;});
 reserveStreamPromise=pending;
 return pending;
}
export function releaseBeginnerReserveMicrophone(){
 reserveStreamEpoch++;
 const stream=reserveStream;
 reserveStream=null;
 reserveStreamPromise=null;
 stream?.getTracks().forEach(t=>t.stop());
}
export async function prepareBeginnerReserve(){
 if(engine)return engine;
 if(!preparation)preparation=(async()=>{
  const module=await import('../panda-tone-lab-v35/assets/panda-phrase-sherpa-v1.mjs?v=2');
  await module.loadLocalChinese();engine=module;return module;
 })().catch(e=>{preparation=null;throw e;});
 return preparation;
}
export async function transcribeBeginnerReserve(blob){
 if(!engine||!blob?.size)return '';
 const X=window.OfflineAudioContext||window.webkitOfflineAudioContext;if(!X)throw Error('offline-audio-unavailable');
 const decoded=await new X(1,1,16000).decodeAudioData(await blob.arrayBuffer());
 if(decoded.duration<.18||decoded.duration>12)return '';
 const samples=Float32Array.from(decoded.getChannelData(0));let energy=0,peak=0;
 for(const x of samples){energy+=x*x;peak=Math.max(peak,Math.abs(x))}
 // Reject digital silence and severely attenuated noise, not low-confidence pronunciation.
 if(Math.sqrt(energy/samples.length)<.0014||peak<.008)return '';
 const result=await engine.transcribeLocalChinese(samples,decoded.sampleRate);
 return localTranscript(result.text);
}
export function recordBeginnerReserve({autoStop=false,endSilenceMs=1400}={}){
 let stream=null,rec=null,chunks=[],settled=false,stopTimer=0,vadTimer=0,ctx=null,stopping=false,resolve,reject;
 const result=new Promise((ok,no)=>{resolve=ok;reject=no});
 const release=()=>{clearTimeout(stopTimer);clearInterval(vadTimer);ctx?.close().catch(()=>{});stream?.getAudioTracks().forEach(t=>{if(t.readyState==='live')t.enabled=false;});};
 const settle=(value,error)=>{if(settled)return;settled=true;chunks=[];release();if(error)reject(error);else resolve(value)};
 const stop=()=>{if(settled||stopping)return;stopping=true;clearTimeout(stopTimer);clearInterval(vadTimer);
  if(!rec){settle(null);return;}
  if(rec.state==='inactive'){settle(null);return;}
  try{rec.stop();stopTimer=setTimeout(()=>settle(null,Error('recorder-stop-timeout')),1800)}catch(e){settle(null,e)}
 };
 const cancel=()=>{settle(null);try{if(rec&&rec.state!=='inactive')rec.stop()}catch{}};
 const ready=(async()=>{
  let timer=0;
  try{
   const p=getReserveStream();
   p.then(x=>{if(settled)x.getAudioTracks().forEach(t=>{if(t.readyState==='live')t.enabled=false;});}).catch(()=>{});
   stream=await Promise.race([p,new Promise((_,no)=>{timer=setTimeout(()=>no(Error('mic-timeout')),6500)})]);
   if(settled){release();return false;}
   stream.getAudioTracks().forEach(t=>{if(t.readyState==='live')t.enabled=true;});
   rec=new MediaRecorder(stream);
   rec.ondataavailable=e=>{if(!settled&&e.data?.size)chunks.push(e.data)};
   rec.onerror=()=>settle(null,Error('recorder-error'));
   rec.onstop=()=>settle(new Blob(chunks,{type:rec.mimeType}));
   rec.start(160);stopTimer=setTimeout(stop,9000);
   if(autoStop)try{
    const C=window.AudioContext||window.webkitAudioContext;
    if(C){
     ctx=new C();const input=ctx.createMediaStreamSource(stream),meter=ctx.createAnalyser();
     meter.fftSize=1024;input.connect(meter);ctx.resume().catch(()=>{});
     const values=new Float32Array(meter.fftSize);let run=0,voice=false,last=0;
     vadTimer=setInterval(()=>{
      meter.getFloatTimeDomainData(values);let energy=0;for(const v of values)energy+=v*v;
      const now=performance.now();
      if(Math.sqrt(energy/values.length)>.007){last=now;if(++run>=2)voice=true;}
      else{run=0;if(voice&&now-last>endSilenceMs)stop();}
     },55);
    }
   }catch{} // The manual stop and hard limit remain available.
   return true;
  }catch{settle(null);return false;}finally{clearTimeout(timer)}
 })();
 return Object.freeze({ready,result,stop,cancel});
}
