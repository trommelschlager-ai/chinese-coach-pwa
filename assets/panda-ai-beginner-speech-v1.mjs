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
 if(first.confidence!==null&&first.confidence>=.75)return null;
 const suggested=slips.get(key.toLowerCase());
 // A real ASR alternative may rescue a short greeting, but never infer one
 // from arbitrary speech. The caller must ask the learner to confirm it.
 const alt=items.slice(1,5).find(a=>isBeginnerGreeting(a.text)&&
  (a.confidence===null||a.confidence>=.34)&&(!suggested||strip(a.text)===suggested));
 if(alt&&!/^(?:不|没|無|无|别|別)/u.test(key))return {text:strip(alt.text),original:first.text,confidence:alt.confidence,recovered:true,exactGreeting:false};
 if(!suggested)return null;
 return {text:suggested,original:first.text,confidence:null,recovered:true,exactGreeting:false};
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
// Bounded digital gain for analysis only. Do not treat silence as speech.
export function prepareQuietRecognition(samples){
 let energy=0,peak=0;
 for(const x of samples){if(!Number.isFinite(x))return null;energy+=x*x;peak=Math.max(peak,Math.abs(x))}
 const rms=Math.sqrt(energy/Math.max(1,samples.length));
 if(rms<.00012||peak<.0006)return null;
 const gain=Math.max(1,Math.min(48,.65/peak,.035/rms));
 return gain===1?samples:Float32Array.from(samples,x=>x*gain);
}
// Quiet-room VAD with a conservative adaptive background floor.
export function createQuietVoiceGate(){
 let floor=.0005,run=0,voice=false,last=0;
 return (rms,now,endSilenceMs)=>{
  const threshold=Math.max(.0012,Math.min(.012,floor*3));
  if(rms>threshold){last=now;if(++run>=2)voice=true;}
  else{run=0;floor=.95*floor+.05*Math.min(rms,.004);}
  return voice&&now-last>endSilenceMs;
 };
}
export async function transcribeBeginnerReserve(blob){
 if(!engine||!blob?.size)return '';
 const X=window.OfflineAudioContext||window.webkitOfflineAudioContext;if(!X)throw Error('offline-audio-unavailable');
 const decoded=await new X(1,1,16000).decodeAudioData(await blob.arrayBuffer());
 if(decoded.duration<.18||decoded.duration>12)return '';
 const samples=prepareQuietRecognition(Float32Array.from(decoded.getChannelData(0)));
 if(!samples)return '';
 const result=await engine.transcribeLocalChinese(samples,decoded.sampleRate);
 return localTranscript(result.text);
}
export function recordBeginnerReserve({autoStop=false,endSilenceMs=1400}={}){
 let stream=null,rec=null,chunks=[],settled=false,stopTimer=0,vadTimer=0,ctx=null,stopping=false,resolve,reject;
 const result=new Promise((ok,no)=>{resolve=ok;reject=no});
 const release=()=>{clearTimeout(stopTimer);clearInterval(vadTimer);ctx?.close().catch(()=>{});stream?.getTracks().forEach(t=>t.stop());};
 const settle=(value,error)=>{if(settled)return;settled=true;chunks=[];release();if(error)reject(error);else resolve(value)};
 const stop=()=>{if(settled||stopping)return;stopping=true;clearTimeout(stopTimer);clearInterval(vadTimer);
  if(!rec){settle(null);return;}
  if(rec.state==='inactive'){settle(null);return;}
  try{rec.stop();stopTimer=setTimeout(()=>settle(null,Error('recorder-stop-timeout')),1800)}catch(e){settle(null,e)}
 };
 const cancel=()=>{settle(null);try{if(rec&&rec.state!=='inactive')rec.stop()}catch{}};
 const ready=(async()=>{
  const p=navigator.mediaDevices.getUserMedia({audio:{echoCancellation:{ideal:true},noiseSuppression:{ideal:false},autoGainControl:{ideal:true},channelCount:{ideal:1}}});
  p.then(x=>{if(settled)x.getTracks().forEach(t=>t.stop())}).catch(()=>{});
  let timer=0;
  try{
   stream=await Promise.race([p,new Promise((_,no)=>{timer=setTimeout(()=>no(Error('mic-timeout')),6500)})]);
   if(settled){release();return false;}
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
     const values=new Float32Array(meter.fftSize);const gate=createQuietVoiceGate();
     vadTimer=setInterval(()=>{
      meter.getFloatTimeDomainData(values);let energy=0;for(const v of values)energy+=v*v;
      const now=performance.now();
      if(gate(Math.sqrt(energy/values.length),now,endSilenceMs))stop();
     },55);
    }
   }catch{} // The manual stop and hard limit remain available.
   return true;
  }catch{settle(null);return false;}finally{clearTimeout(timer)}
 })();
 return Object.freeze({ready,result,stop,cancel});
}

 // One automatic listen per submitted turn; silence and failed recognition
 // cannot create a new turn. The first microphone use is always manual.
export function createHandsFreeCallGate(delay=600){
 let armed=false,seen=0,readySince=null;
 return Object.freeze({
  arm(turn){armed=true;seen=turn;readySince=null;},
  disarm(){armed=false;readySince=null;},
  isArmed:()=>armed,
  next({turn,ready,now}){
   if(!armed||turn===seen||!ready){readySince=null;return false;}
   if(readySince===null)readySince=now;
   if(now-readySince<delay)return false;
   seen=turn;readySince=null;return true;
  }
 });
}

 // Family size is a constrained answer, not permission to invent a number.
export function familySizeSpeechCandidate(result,question){
 if(strip(question)!=='你家有几口人')return null;
 const items=Array.from(result||[]).map(a=>({text:String(a?.transcript||'').trim(),confidence:typeof a?.confidence==='number'&&a.confidence>0?a.confidence:null})).filter(a=>a.text);
 const valid=text=>/^(?:我?家(?:有)?|有)?[一二两三四五六七八九十]{1,3}(?:口|个)人$/u.test(strip(text));
 const first=items[0];
 if(!first||valid(first.text)||first.confidence>=.85)return null;
 const alt=items.slice(1,5).find(a=>valid(a.text)&&(a.confidence===null||a.confidence>=.34));
 return alt?{...alt,original:first.text,recovered:true}:null;
}
