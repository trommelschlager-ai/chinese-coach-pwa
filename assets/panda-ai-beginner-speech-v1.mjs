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
  const module=await import('../panda-tone-lab-v35/assets/panda-phrase-sherpa-v1.mjs?v=context-timing-v1');
  await module.loadLocalChinese();engine=module;return module;
 })().catch(e=>{preparation=null;throw e;});
 return preparation;
}
// Trim only quiet edges for short conversational responses; retain the original
// recording for acoustic tone analysis. Never invent text from the expected reply.
export function trimShortReplySilence(samples,rate,{view=false}={}){
 if(!(samples instanceof Float32Array)||!Number.isFinite(rate)||rate<8000)return samples;
 const hop=Math.round(rate*.02),frames=[];
 for(let i=0;i+hop<=samples.length;i+=hop){let e=0;for(let j=i;j<i+hop;j++)e+=samples[j]*samples[j];frames.push(Math.sqrt(e/hop));}
 if(!frames.length)return samples;
 const sorted=frames.slice().sort((a,b)=>a-b);
 const floor=sorted[Math.floor((sorted.length-1)*.2)];
 const gate=Math.max(.0018,floor*2.5);
 const first=frames.findIndex((v,i)=>v>=gate&&frames[i+1]>=gate);
 const last=frames.findLastIndex((v,i)=>v>=gate&&frames[i-1]>=gate);
 if(first<0||last<=first)return samples;
 const margin=Math.round(rate*.24),start=Math.max(0,first*hop-margin),end=Math.min(samples.length,(last+1)*hop+margin);
 if(end-start<rate*.3||samples.length-(end-start)<rate*.5)return samples;
 return view?samples.subarray(start,end):samples.slice(start,end);
}
// Normalize only the ASR copy, after rejecting genuinely silent recordings.
// Original PCM remains unchanged for tone analysis and timestamps.
export function prepareBeginnerAsrInput(samples,rate,{trimShortReply=false}={}){
 const view=trimShortReply?trimShortReplySilence(samples,rate,{view:true}):samples;
 let peak=0,energy=0;
 for(const x of view){if(!Number.isFinite(x))return null;peak=Math.max(peak,Math.abs(x));energy+=x*x;}
 if(!view.length||peak<.008||Math.sqrt(energy/view.length)<.0014)return null;
 const gain=peak<.12?Math.min(8,.35/peak):1;
 return {samples:gain===1?view:Float32Array.from(view,x=>x*gain),offset:(view.byteOffset-samples.byteOffset)/Float32Array.BYTES_PER_ELEMENT/rate,gain};
}
// Require sustained speech-like energy above the recording's quiet floor.
// This rejects silence, steady low noise and isolated clicks, not a phonetic grade.
export function hasBeginnerSpeechEvidence(samples,rate){
 if(!(samples instanceof Float32Array)||!Number.isFinite(rate)||rate<8000)return false;
 const hop=Math.round(rate*.02),frames=[];
 for(let i=0;i+hop<=samples.length;i+=hop){let energy=0;for(let j=i;j<i+hop;j++){const x=samples[j];if(!Number.isFinite(x))return false;energy+=x*x;}frames.push(Math.sqrt(energy/hop));}
 if(frames.length<5)return false;
 const sorted=frames.slice().sort((a,b)=>a-b);
 const floor=sorted[Math.floor((sorted.length-1)*.2)];
 const threshold=Math.max(.0018,floor*2.5);
 let total=0,run=0,longest=0;
 for(const rms of frames){if(rms>=threshold){total++;longest=Math.max(longest,++run);}else run=0;}
 return total>=5&&longest>=3;
}
// Let a hands-free caller distinguish ambient sound from words it tried to decode.
export function beginnerDecodedSpeechInput(samples,rate,{trimShortReply=false,requireSpeechEvidence=false,onQuiet=null}={}){
 if(requireSpeechEvidence&&!hasBeginnerSpeechEvidence(samples,rate)){
  if(typeof onQuiet==='function')onQuiet();
  return null;
 }
 return prepareBeginnerAsrInput(samples,rate,{trimShortReply});
}
export async function transcribeBeginnerReserve(blob,{trimShortReply=false,onEvidence=null,requireSpeechEvidence=false,onQuiet=null}={}){
 if(!engine||!blob?.size)return '';
 const X=window.OfflineAudioContext||window.webkitOfflineAudioContext;if(!X)throw Error('offline-audio-unavailable');
 const decoded=await new X(1,1,16000).decodeAudioData(await blob.arrayBuffer());
 if(decoded.duration<.18||decoded.duration>12)return '';
 const samples=Float32Array.from(decoded.getChannelData(0));
 const input=beginnerDecodedSpeechInput(samples,decoded.sampleRate,{trimShortReply,requireSpeechEvidence,onQuiet});
 if(!input)return '';
 const result=await engine.transcribeLocalChinese(input.samples,decoded.sampleRate);
 const text=localTranscript(result.text);
 if(text&&typeof onEvidence==='function'&&Array.isArray(result.tokens)&&Array.isArray(result.timestamps)){
  onEvidence({text,tokens:result.tokens,timestamps:result.timestamps,offset:input.offset});
 }
 return text;
}
export function recordBeginnerReserve({autoStop=false,endSilenceMs=1400,sharedStream=null,sharedContext=null,voiceFloor=.007}={}){
 let stream=null,rec=null,chunks=[],settled=false,stopTimer=0,vadTimer=0,ctx=null,input=null,stopping=false,resolve,reject;
 const result=new Promise((ok,no)=>{resolve=ok;reject=no});
 let speechSeen=false,vadChecked=false;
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
   rec.onstop=()=>settle(sharedStream&&vadChecked&&!speechSeen?null:new Blob(chunks,{type:rec.mimeType}));
   rec.start(160);stopTimer=setTimeout(stop,9000);
   if(autoStop)try{
    const C=window.AudioContext||window.webkitAudioContext;
    if(C){
     ctx=sharedContext||new C();input=ctx.createMediaStreamSource(stream);const meter=ctx.createAnalyser();
     meter.fftSize=1024;input.connect(meter);ctx.resume().catch(()=>{});
     const values=new Float32Array(meter.fftSize);let run=0,voice=false,last=0;
     vadTimer=setInterval(()=>{
      if(ctx.state!=='running')return;vadChecked=true;meter.getFloatTimeDomainData(values);let energy=0;for(const v of values)energy+=v*v;
      const now=performance.now();
      const rms=Math.sqrt(energy/values.length);
      if(rms>voiceFloor){last=now;if(++run>=2)voice=speechSeen=true;}
      else{run=0;if(voice&&now-last>endSilenceMs)stop();}
     },55);
    }
   }catch{} // The manual stop and hard limit remain available.
   return true;
  }catch{settle(null);return false;}finally{clearTimeout(timer)}
 })();
 return Object.freeze({ready,result,stop,cancel});
}

