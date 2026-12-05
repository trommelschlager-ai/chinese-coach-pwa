import {callToneTarget} from './panda-ai-call-tone-targets-v1.mjs?v=17';
export const isKnownTonePhrase=text=>!!callToneTarget(text);
export const engine='sherpa-zipformer-zh-14m';
let worker=null,readyPromise=null,serial=0,active=null,rejectWarm=null;
const fail=code=>{
 const error=Error(code);
 const current=active;active=null;
 if(current){clearTimeout(current.timer);current.reject(error);}
 const reject=rejectWarm;rejectWarm=null;reject?.(error);
 worker?.terminate();worker=null;readyPromise=null;
};
// Warm model once per page; loading is separately timed, not part of a warm decode.
export function loadLocalChinese(){
 if(readyPromise)return readyPromise;
 let resolveWarm;
 const promise=new Promise((resolve,reject)=>{resolveWarm=resolve;rejectWarm=reject;});
 readyPromise=promise;
 try{
  const w=new Worker(new URL('./panda-sherpa-worker-v34.js',import.meta.url));
  worker=w;
  const timer=setTimeout(()=>{if(worker===w)fail('asr-sherpa-load-timeout');},120000);
  promise.then(()=>clearTimeout(timer),()=>clearTimeout(timer));
  w.onerror=()=>{if(worker===w)fail('asr-sherpa-worker');};
  w.onmessage=({data})=>{
   if(worker!==w)return;
   if(data?.type==='ready'){rejectWarm=null;resolveWarm(w);return;}
   if(data?.type==='fatal'){fail(data.code||'asr-sherpa-fatal');return;}
   if(!active||data?.id!==active.id)return;
   const pending=active;active=null;clearTimeout(pending.timer);
   if(data.type==='result')pending.resolve(data);
   else pending.reject(Error(data.code||'asr-sherpa-decode'));
  };
 }catch{fail('asr-sherpa-worker');}
 return promise;
}
export async function transcribeLocalChinese(samples,sampleRate){
 if(!(samples instanceof Float32Array)||!Number.isFinite(sampleRate)||sampleRate<8000||sampleRate>48000||samples.length<sampleRate*.12||samples.length>sampleRate*18)throw Error('asr-sherpa-input');
 const started=performance.now();const w=await loadLocalChinese();
 const modelWaitMs=Math.round(performance.now()-started);
 if(active)throw Error('asr-sherpa-busy');
 const id=++serial,t=performance.now(),copy=Float32Array.from(samples);
 const result=await new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>{if(active?.id===id)fail('asr-sherpa-timeout');},5000);
  active={id,timer,resolve,reject};
  try{w.postMessage({type:'decode',id,samples:copy,sampleRate},[copy.buffer]);}
  catch{fail('asr-sherpa-worker');}
 });
 // Sherpa confidence is not calibrated here. Keep the text as recognized;
 // no contextual rewrite, no fake confidence or tone grade.
 return {text:result.text,confidence:null,timing:{engine,modelWaitMs,primaryMs:Math.round(performance.now()-t),inferenceMs:result.decodeMs,retryMs:0,passes:1,streaming:false}};
}
export function disposeLocalChinese(){fail('asr-sherpa-cancelled');}
