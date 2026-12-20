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
let engine=null,preparation=null;
export async function prepareBeginnerReserve(){
 if(engine)return engine;
 if(!preparation)preparation=(async()=>{
  const module=await import('../panda-tone-lab-v35/assets/panda-phrase-sherpa-v1.mjs?v=2');
  await module.loadLocalChinese();engine=module;return module;
 })().catch(e=>{preparation=null;throw e;});
 return preparation;
}
// Long waits before speaking must not dilute a quiet phrase below the RMS gate.
// Keep the original recording for tone analysis. Preserve interior pauses.
export function prepareQuietSpeech(samples,rate){
 const step=Math.round(rate*.02);
 let first=-1,last=0,active=0,peak=0,total=0;
 for(let start=0;start<samples.length;start+=step){
  const end=Math.min(samples.length,start+step);
  let energy=0;
  for(let i=start;i<end;i++){
   const x=samples[i];
   if(!Number.isFinite(x))return null;
   energy+=x*x;
   peak=Math.max(peak,Math.abs(x));
  }
  total+=energy;
  if(energy>(end-start)*.0025**2){
   if(first<0)first=start;
   last=end;active++;
  }
 }
 if(peak<.008)return null;
 const quiet=total<samples.length*.0014**2;
 if(quiet&&active<5)return null;
 if(!quiet&&peak>=.05)return samples;
 if(active<5)return samples;
 const clip=samples.slice(Math.max(0,first-Math.round(rate*.32)),last+Math.round(rate*.42));
 if(quiet&&total<clip.length*.0014**2)return null;
 const gain=Math.min(6,Math.max(1,.08/peak));
 for(let i=0;i<clip.length;i++)clip[i]*=gain;
 return clip;
}

export async function transcribeBeginnerReserve(blob,review=null,{recheckEmpty=false}={}){
 if(!engine||!blob?.size)return '';
 const X=window.OfflineAudioContext||window.webkitOfflineAudioContext;if(!X)throw Error('offline-audio-unavailable');
 const decoded=await new X(1,1,16000).decodeAudioData(await blob.arrayBuffer());
 if(decoded.duration<.18||decoded.duration>12)return '';
 const samples=prepareQuietSpeech(decoded.getChannelData(0),decoded.sampleRate);
 if(!samples)return '';
 const result=await engine.transcribeLocalChinese(samples,decoded.sampleRate);
 const first=localTranscript(result.text);
 if(!review||(!first&&!recheckEmpty))return first;
 return review(first,async()=>{
  // Preserve every sample and the original speed. Only vary the silence at the edges.
  const padded=new Float32Array(samples.length+Math.round(decoded.sampleRate*.51));
  padded.set(samples,Math.round(decoded.sampleRate*.16));
  const second=await engine.transcribeLocalChinese(padded,decoded.sampleRate);
  return localTranscript(second.text);
 });
}
// One reading per 55 ms. Require a contrast with a stable background
// before raising the threshold. A continuous first vowel is not silence.
export function createSpeechGate(floor,endSilenceMs){
 let last=0,run=0,peak=0,baseline=null,voice=false;
 const recent=[];
 return {
  update(rms,now){
   peak=Math.max(peak,rms);
   recent.push(rms);
   if(recent.length>8)recent.shift();
   if(recent.length===8){
    const low=Math.min(...recent),high=Math.max(...recent);
    if(high<=low*1.5+.0003&&high<.025){
     const candidate=(high+low)/2;
     if(baseline===null||candidate<baseline)baseline=candidate;
    }
   }
   const adaptive=baseline!==null&&peak>baseline*2;
   const threshold=adaptive?Math.max(floor,baseline*1.65):floor;
   if(rms>threshold){
    last=now;
    if(++run>=2)voice=true;
   }else{
    run=0;
    if(voice&&now-last>endSilenceMs)return true;
   }
   return false;
  },
  hasSpeech:()=>voice
 };
}

export function recordBeginnerReserve({autoStop=false,endSilenceMs=1400,sharedStream=null,sharedContext=null,voiceFloor=.007}={}){
 let stream=null,rec=null,chunks=[],settled=false,stopTimer=0,vadTimer=0,ctx=null,input=null,stopping=false,resolve,reject;
 const result=new Promise((ok,no)=>{resolve=ok;reject=no});
 let speechSeen=false,weakFrames=0,vadChecked=false,timedOut=false;
 const release=()=>{clearTimeout(stopTimer);clearInterval(vadTimer);try{input?.disconnect();}catch{}if(ctx&&!sharedContext)ctx.close().catch(()=>{});if(!sharedStream)stream?.getTracks().forEach(t=>t.stop());};
 const settle=(value,error)=>{if(settled)return;settled=true;chunks=[];release();if(error)reject(error);else resolve(value)};
 const stop=()=>{if(settled||stopping)return;stopping=true;clearTimeout(stopTimer);clearInterval(vadTimer);
  if(!rec){settle(null);return;}
  if(rec.state==='inactive'){settle(null);return;}
  try{rec.stop();stopTimer=setTimeout(()=>settle(null,Error('recorder-stop-timeout')),1800)}catch(e){settle(null,e)}
 };
 const cancel=()=>{settle(null);try{if(rec&&rec.state!=='inactive')rec.stop()}catch{}};
 const ready=(async()=>{
  const p=sharedStream?Promise.resolve(sharedStream):navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}});
  if(!sharedStream)p.then(x=>{if(settled)x.getTracks().forEach(t=>t.stop())}).catch(()=>{});
  let timer=0;
  try{
   stream=await Promise.race([p,new Promise((_,no)=>{timer=setTimeout(()=>no(Error('mic-timeout')),6500)})]);
   if(settled){release();return false;}
   rec=new MediaRecorder(stream);
   rec.ondataavailable=e=>{if(!settled&&e.data?.size)chunks.push(e.data)};
   rec.onerror=()=>settle(null,Error('recorder-error'));
   rec.onstop=()=>settle(sharedStream&&timedOut&&vadChecked&&!speechSeen&&weakFrames<3?null:new Blob(chunks,{type:rec.mimeType}));
   rec.start(160);stopTimer=setTimeout(()=>{timedOut=true;stop()},9000);
   if(autoStop)try{
    const C=window.AudioContext||window.webkitAudioContext;
    if(C){
     ctx=sharedContext||new C();input=ctx.createMediaStreamSource(stream);const meter=ctx.createAnalyser();
     meter.fftSize=1024;input.connect(meter);ctx.resume().catch(()=>{});
     const values=new Float32Array(meter.fftSize);
     const gate=createSpeechGate(voiceFloor,endSilenceMs);
     vadTimer=setInterval(()=>{
      if(ctx.state!=='running')return;vadChecked=true;meter.getFloatTimeDomainData(values);let energy=0;for(const v of values)energy+=v*v;
      const now=performance.now();
      const rms=Math.sqrt(energy/values.length);
      if(sharedStream&&rms>.0018)weakFrames++;
      const done=gate.update(rms,now);
      speechSeen=gate.hasSpeech();
      if(done)stop();
     },55);
    }
   }catch{} // The manual stop and hard limit remain available.
   return true;
  }catch{settle(null);return false;}finally{clearTimeout(timer)}
 })();
 return Object.freeze({ready,result,stop,cancel});
}

