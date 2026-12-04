import {callToneTarget} from './panda-ai-call-tone-targets-v1.mjs?v=12';
export const isKnownTonePhrase=text=>!!callToneTarget(text);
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
async function decodeChinese(samples,sampleRate,grammar=null){
 const m=await loadLocalChinese();
 return new Promise((resolve,reject)=>{
  const rec=new m.KaldiRecognizer(sampleRate,grammar?JSON.stringify(grammar):undefined);let done=false,finalizing=false;
  const finish=(error,result)=>{if(done)return;done=true;clearTimeout(timer);try{rec.remove()}catch{};error?reject(error):resolve(result)};
  const timer=setTimeout(()=>finish(Error('asr-timeout')),10000);
  rec.on('error',()=>finish(Error('asr-recognition-error')));
  rec.on('result',msg=>{const r=msg.result||{};const words=Array.isArray(r.result)?r.result:[];const confidence=words.length&&words.every(w=>Number.isFinite(w.conf))?Math.min(...words.map(w=>w.conf)):null;finish(null,{text:String(r.text||'').replace(/\s+/gu,''),confidence})});
  rec.on('partialresult',()=>{if(!done&&!finalizing){finalizing=true;try{rec.retrieveFinalResult()}catch(e){finish(e)}}});
  try{rec.setWords(true);rec.acceptWaveformFloat(samples,sampleRate)}catch(e){finish(e)}
 });
}
// A contextual result is only a suggestion when it disagrees with free ASR.
// [unk] prevents an intentionally closed list from forcing every sound to a word.
const key=s=>String(s??'').replace(/[\p{P}\s]/gu,'');
const segmented={
 '你好':['你 好','你好'],'您好':['您 好','您好'],
 '我很好':['我 很 好','我 很好'],'我是学生':['我 是 学生','我 是 学 生'],
 '早上好':['早上 好','早 上 好'],'中午好':['中午 好','中 午 好'],
 '下午好':['下午 好','下 午 好'],'晚上好':['晚上 好','晚 上 好'],
 '很好':['很 好','很好'],'我也很好':['我 也 很 好','我 也 很好'],
 '我不好':['我 不 好','我 不好'],'我还好':['我 还 好','我 还好'],
 '我不是学生':['我 不 是 学生','我 不是 学生']
};
Object.assign(segmented,{"你好呀":["你 好 呀","你好 呀"],"你好朋友":["你好 朋友","你 好 朋友"],"你好我叫小明":["你好 我 叫 小明","你 好 我 叫 小 明"],"你好很高兴认识你":["你好 很 高兴 认识 你","你 好 很 高兴 认识 你"],"我很好谢谢":["我 很 好 谢谢","我 很好 谢谢"],"我今天很好":["我 今天 很 好","我 今天 很好"],"我很好你呢":["我 很 好 你 呢","我 很好 你 呢"],"我今天很好谢谢你":["我 今天 很 好 谢谢 你","我 今天 很好 谢谢 你"],"早上好呀":["早上 好 呀"],"早上好朋友":["早上 好 朋友"],"早上好很高兴见到你":["早上 好 很 高兴 见到 你","早上 好 很 高兴 见 到 你"],"中午好呀":["中午 好 呀"],"中午好朋友":["中午 好 朋友"],"中午好很高兴见到你":["中午 好 很 高兴 见到 你","中午 好 很 高兴 见 到 你"],"下午好呀":["下午 好 呀"],"下午好朋友":["下午 好 朋友"],"下午好很高兴见到你":["下午 好 很 高兴 见到 你","下午 好 很 高兴 见 到 你"],"晚上好呀":["晚上 好 呀"],"晚上好朋友":["晚上 好 朋友"],"晚上好很高兴见到你":["晚上 好 很 高兴 见到 你","晚上 好 很 高兴 见 到 你"]});
export function toneGrammar(allowed){return [...new Set([...allowed.flatMap(s=>segmented[key(s)]||[]),'[unk]'])]}
export function chooseContextCandidate(primary,secondary,allowed){
 const candidate=key(secondary?.text),original=key(primary?.text);
 if(!candidate||candidate===original||!allowed.some(s=>key(s)===candidate)||!Number.isFinite(secondary?.confidence)||secondary.confidence<.60)return null;
 return {text:candidate,confidence:secondary.confidence};
}
export function prepareLocalASR(samples,rate){
 let peak=0;for(const x of samples)peak=Math.max(peak,Math.abs(x));
 const gain=peak>=.001&&peak<.12?Math.min(12,.12/peak):1;
 const pad=Math.round(rate*.25),out=new Float32Array(samples.length+2*pad);
 for(let i=0;i<samples.length;i++)out[pad+i]=samples[i]*gain;
 return out;
}
// A clearly recognized known phrase needs its own tone graph even if it is
// the wrong answer to this question. Do not spend a second full ASR pass
// trying to reinterpret that phrase as the expected answer.
export function needsContextRetry(primary,allowed,knownPhrase=()=>false){
 if(!allowed.length||allowed.some(s=>key(s)===key(primary?.text)))return false;
 if(key(primary?.text)&&Number.isFinite(primary?.confidence)&&primary.confidence>=.65&&knownPhrase(primary.text))return false;
 return toneGrammar(allowed).length>1;
}
export async function transcribeLocalChinese(samples,sampleRate,{allowed=[],knownPhrase=()=>false}={}){
 const pcm=prepareLocalASR(samples,sampleRate);
 const started=performance.now();await loadLocalChinese();
 const modelWaitMs=Math.round(performance.now()-started);
 const primaryStart=performance.now();
 const primary=await decodeChinese(pcm,sampleRate);
 const primaryMs=Math.round(performance.now()-primaryStart);
 const timing={modelWaitMs,primaryMs,retryMs:0,passes:1};
 if(!needsContextRetry(primary,allowed,knownPhrase))return {...primary,timing};
 const grammar=toneGrammar(allowed);
 const retryStart=performance.now();
 try{
  const secondary=await decodeChinese(pcm,sampleRate,grammar);
  const candidate=chooseContextCandidate(primary,secondary,allowed);
  return {...primary,...(candidate?{candidate}:{}),timing:{...timing,retryMs:Math.round(performance.now()-retryStart),passes:2}};
 }catch{return {...primary,timing:{...timing,retryMs:Math.round(performance.now()-retryStart),passes:2}}}
}
export function disposeLocalChinese(){try{model?.terminate()}catch{}model=null;modelPromise=null}
