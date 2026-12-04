// Explicit local ASR experiment. Same-origin model files, never upload speech.
let modelPromise=null,model=null;
const folder=new URL('./panda-tone-local-asr/',import.meta.url);
export function loadLocalChinese(){
 if(modelPromise)return modelPromise;
 modelPromise=(async()=>{
  if(!globalThis.Vosk){await new Promise((resolve,reject)=>{const s=document.createElement('script');s.src=new URL('vosk.js',folder).href;const t=setTimeout(()=>{s.remove();reject(Error('asr-script-timeout'))},30000);s.onload=()=>{clearTimeout(t);resolve()};s.onerror=()=>{clearTimeout(t);s.remove();reject(Error('asr-script-unavailable'))};document.head.append(s)})}
  if(!globalThis.Vosk?.Model)throw Error('asr-library-unavailable');
  model=new globalThis.Vosk.Model(new URL('model.tar.gz',folder).href,-1);
  await new Promise((resolve,reject)=>{const t=setTimeout(()=>reject(Error('asr-model-timeout')),120000);model.on('load',e=>{clearTimeout(t);e.result?resolve():reject(Error('asr-model-load'))});model.on('error',()=>{clearTimeout(t);reject(Error('asr-model-error'))})});
  return model;
 })().catch(e=>{try{model?.terminate()}catch{}model=null;modelPromise=null;throw e});
 return modelPromise;
}
export async function transcribeLocalChinese(samples,sampleRate){
 const m=await loadLocalChinese();
 return new Promise((resolve,reject)=>{
  const rec=new m.KaldiRecognizer(sampleRate);let done=false,finalizing=false;
  const finish=(error,result)=>{if(done)return;done=true;clearTimeout(timer);try{rec.remove()}catch{};error?reject(error):resolve(result)};
  const timer=setTimeout(()=>finish(Error('asr-timeout')),15000);
  rec.on('error',()=>finish(Error('asr-recognition-error')));
  rec.on('result',msg=>{const r=msg.result||{};const words=Array.isArray(r.result)?r.result:[];const confidence=words.length&&words.every(w=>Number.isFinite(w.conf))?Math.min(...words.map(w=>w.conf)):null;finish(null,{text:String(r.text||'').replace(/\s+/gu,''),confidence})});
  rec.on('partialresult',()=>{if(!done&&!finalizing){finalizing=true;try{rec.retrieveFinalResult()}catch(e){finish(e)}}});
  try{rec.setWords(true);rec.acceptWaveformFloat(samples,sampleRate)}catch(e){finish(e)}
 });
}
export function disposeLocalChinese(){try{model?.terminate()}catch{}model=null;modelPromise=null}
