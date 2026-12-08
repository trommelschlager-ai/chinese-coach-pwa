// Explicit local ASR experiment. Same-origin model files, never upload speech.
let modelPromise=null,model=null;
const folder=new URL('https://raw.githubusercontent.com/trommelschlager-ai/chinese-coach-pwa/e4dcdd9af7b690b85a991961773daa5f56628e1d/',import.meta.url);
async function checkedScript(name,hash){
 const response=await fetch(new URL(name,folder),{mode:'cors',credentials:'omit'});
 if(!response.ok)throw Error('asr-script-download');
 const bytes=await response.arrayBuffer();
 const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');
 if(digest!==hash)throw Error('asr-script-checksum');
 return URL.createObjectURL(new Blob([bytes],{type:'text/javascript'}));
}
export function loadLocalChinese(){
 if(modelPromise)return modelPromise;
 modelPromise=(async()=>{
  if(!globalThis.Vosk){
   const src=await checkedScript('vosk.js','29504515526e974f4cb053cf08811c4de5fb2a74007c0a5a957db50eaa8d5d0c');
   try{await new Promise((resolve,reject)=>{
    const s=document.createElement('script'),t=setTimeout(()=>{s.remove();reject(Error('asr-script-timeout'))},30000);
    s.src=src;s.onload=()=>{clearTimeout(t);s.remove();resolve()};s.onerror=()=>{clearTimeout(t);s.remove();reject(Error('asr-script-unavailable'))};document.head.append(s);
   })}finally{URL.revokeObjectURL(src)}
  }
  if(!globalThis.Vosk?.Model)throw Error('asr-library-unavailable');
  model=new globalThis.Vosk.Model(new URL('model.tar.gz',folder).href,-1);
  await new Promise((resolve,reject)=>{const t=setTimeout(()=>reject(Error('asr-model-timeout')),120000);model.on('load',e=>{clearTimeout(t);e.result?resolve():reject(Error('asr-model-load'))});model.on('error',()=>{clearTimeout(t);reject(Error('asr-model-error'))})});
  return model;
 })().catch(e=>{try{model?.terminate()}catch{}model=null;modelPromise=null;throw e});
 return modelPromise;
}
// Optional research metadata; word timestamps are not syllable alignment.
export function readASRWordTimes(words,{offset=0,duration=Infinity}={}){
 const out=[];let end=0;
 for(const w of words||[]){
  if(typeof w?.word!=='string'||!w.word.trim()||!Number.isFinite(w.start)||!Number.isFinite(w.end)||w.end<=w.start)return [];
  const start=Math.max(0,w.start-offset),stop=Math.min(duration,w.end-offset);
  if(!Number.isFinite(start)||!Number.isFinite(stop)||start<end-.001||stop<=start)return [];
  out.push({word:w.word,start,end:stop,confidence:Number.isFinite(w.conf)?w.conf:null});end=stop;
 }
 return out;
}
async function decodeChinese(samples,sampleRate,grammar=null,timeoutMs=10000,includeWordTimings=false){
 const m=await loadLocalChinese();
 return new Promise((resolve,reject)=>{
  const rec=new m.KaldiRecognizer(sampleRate,grammar?JSON.stringify(grammar):undefined);let done=false,finalizing=false;
  const finish=(error,result)=>{if(done)return;done=true;clearTimeout(timer);try{rec.remove()}catch{};error?reject(error):resolve(result)};
  const timer=setTimeout(()=>finish(Error('asr-timeout')),timeoutMs);
  rec.on('error',()=>finish(Error('asr-recognition-error')));
  rec.on('result',msg=>{const r=msg.result||{};const words=Array.isArray(r.result)?r.result:[];const confidence=words.length&&words.every(w=>Number.isFinite(w.conf))?Math.min(...words.map(w=>w.conf)):null;finish(null,{text:String(r.text||'').replace(/\s+/gu,''),confidence,...(includeWordTimings?{wordTimings:readASRWordTimes(words,{offset:Math.round(sampleRate*.25)/sampleRate,duration:(samples.length-2*Math.round(sampleRate*.25))/sampleRate})}:{})})});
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
// V33: when a fixed exercise has exactly one approved reply and free ASR
// preserves a distinctive multi-character ending, offer an explicit suggestion.
// This is not a second recognition result, never an automatic acceptance.
export function suggestFixedReplyFromSuffix(primary,allowed){
 const unique=[...new Set(allowed.map(key).filter(Boolean))];
 if(unique.length!==1)return null;
 const original=key(primary?.text),target=unique[0];
 if(target!=='我是学生'||original===target||!original.endsWith('学生')||original.length<2||original.length>4)return null;
 if(/不|没|非|不是|你|他|她|它|谁|吗|么|呢|哪|什么|问/u.test(original))return null;
 // Only exact suffix plus a plausible ASR fragment; no unrelated prefix.
 if(!['学生','是学生','我学生','只学生','指学生'].includes(original))return null;
 return {text:target,confidence:null,source:'fixed-reply-suffix'};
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
export async function transcribeLocalChinese(samples,sampleRate,{allowed=[],knownPhrase=()=>false,streamedPrimary=null,includeWordTimings=false}={}){
 const pcm=prepareLocalASR(samples,sampleRate);
 const started=performance.now();await loadLocalChinese();
 const modelWaitMs=Math.round(performance.now()-started);
 const primaryStart=performance.now();
 const attempt=streamedPrimary?await streamedPrimary:null;
 // A broken/quiet PCM tap falls back to the original normalized recording.
 const streamed=attempt&&attempt.audioSeconds>=samples.length/sampleRate*.70&&attempt.peak>=.012?attempt:null;
 // A slow streaming tail must not consume the independent fallback budget.
 const primary=streamed||await decodeChinese(pcm,sampleRate,null,10000,includeWordTimings);
 const primaryMs=Math.round(performance.now()-primaryStart);
 const timing=streamed?.timing||{modelWaitMs,primaryMs,retryMs:0,passes:1,streaming:false};
 if(!needsContextRetry(primary,allowed,knownPhrase))return {...primary,timing};
 const grammar=toneGrammar(allowed);
 const retryStart=performance.now();
 try{
  const secondary=await decodeChinese(pcm,sampleRate,grammar,6000);
  const candidate=chooseContextCandidate(primary,secondary,allowed)||suggestFixedReplyFromSuffix(primary,allowed);
  return {...primary,...(candidate?{candidate}:{}),timing:{...timing,retryMs:Math.round(performance.now()-retryStart),passes:2}};
 }catch{const candidate=suggestFixedReplyFromSuffix(primary,allowed);return {...primary,...(candidate?{candidate}:{}),timing:{...timing,retryMs:Math.round(performance.now()-retryStart),passes:2}}}
}

// Stream the free recognizer during microphone capture. Vosk emits one
// result/partialresult per waveform message; finalize only after all acks.
// V27: normalize streaming ASR only. Preserve raw PCM for pitch and diagnostics.
// Running peak prevents loudness pumping during pauses. Silence stays silent.
export function createStreamingASRGain(){
 let peak=0;
 return samples=>{
  let blockPeak=0;for(const x of samples){if(!Number.isFinite(x))return Float32Array.from(samples);blockPeak=Math.max(blockPeak,Math.abs(x));}
  if(blockPeak>=.003)peak=Math.max(peak,blockPeak);
  const gain=peak>=.003&&peak<.12?Math.min(12,.12/peak):1;
  return Float32Array.from(samples,v=>v*gain);
 };
}
export function createLocalChineseStream(){
 const normalize=createStreamingASRGain();
 const started=performance.now();let rec=null,rate=null,queue=[],pending=0,ended=false,done=false,finalizing=false,frames=0,firstSentAt=null,stopAt=null,modelWaitMs=0,timer=0,peak=0;
 const parts=[];let resolve;
 const result=new Promise(r=>{resolve=r});
 const settle=value=>{if(done)return;done=true;clearTimeout(timer);queue=[];try{rec?.remove()}catch{}rec=null;resolve(value)};
 const append=r=>{const text=String(r?.text||'').replace(/\s+/gu,'');if(!text)return;const words=Array.isArray(r.result)?r.result:[];parts.push({text,confidence:words.length&&words.every(w=>Number.isFinite(w.conf))?Math.min(...words.map(w=>w.conf)):null})};
 const finalize=()=>{if(done||!ended||!rec||pending||queue.length||finalizing)return;finalizing=true;try{rec.retrieveFinalResult()}catch{settle(null)}};
 const ack=(r,isResult)=>{if(done)return;if(isResult)append(r);if(finalizing){const text=parts.map(p=>p.text).join('');const confidence=parts.length&&parts.every(p=>Number.isFinite(p.confidence))?Math.min(...parts.map(p=>p.confidence)):null;settle(text?{text,confidence,audioSeconds:frames/rate,peak,timing:{modelWaitMs,primaryMs:Math.round(performance.now()-(firstSentAt??started)),retryMs:0,passes:1,streaming:true,tailMs:Math.round(performance.now()-(stopAt??performance.now()))}}:null);return}pending=Math.max(0,pending-1);drain();finalize()};
 const send=s=>{if(done||!rec)return;try{firstSentAt??=performance.now();pending++;rec.acceptWaveformFloat(s,rate)}catch{settle(null)}};
 // V28: one outstanding waveform message. Coalesce queued PCM rather
 // than accumulating independent worker messages on slower phones.
 // No frames are discarded, and finalization waits for the entire queue.
 function drain(){
  if(done||!rec||pending||!queue.length)return;
  const blocks=queue;queue=[];
  if(blocks.length===1){send(blocks[0]);return}
  const merged=new Float32Array(blocks.reduce((n,b)=>n+b.length,0));
  let offset=0;for(const b of blocks){merged.set(b,offset);offset+=b.length}
  send(merged);
 }
 let loading=false;
 function push(samples,sampleRate){
  if(done||ended||!(samples instanceof Float32Array)||!samples.length)return;
  if(!Number.isFinite(sampleRate)||sampleRate<8000||sampleRate>48000||(rate!==null&&rate!==sampleRate)){settle(null);return;}
  rate=sampleRate;frames+=samples.length;for(const x of samples)peak=Math.max(peak,Math.abs(x));const copy=normalize(samples);
  queue.push(copy);if(rec){drain();return}
  if(!loading){loading=true;const waitAt=performance.now();loadLocalChinese().then(m=>{if(done)return;modelWaitMs=Math.round(performance.now()-waitAt);try{rec=new m.KaldiRecognizer(rate);rec.on('error',()=>settle(null));rec.on('result',msg=>ack(msg.result,true));rec.on('partialresult',msg=>ack(msg.result,false));rec.setWords(true);drain();finalize()}catch{settle(null)}}).catch(()=>settle(null));}
 }
 return {push,finish(){if(!ended){ended=true;stopAt=performance.now();if(frames<rate*.12||!loading){settle(null)}else if(!done){timer=setTimeout(()=>settle(null),8000);finalize()}}return result},cancel:()=>settle(null)};
}

export function disposeLocalChinese(){try{model?.terminate()}catch{}model=null;modelPromise=null}
