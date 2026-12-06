import * as sherpa from './panda-phrase-sherpa-v1.mjs?v=2';
import * as vosk from './panda-phrase-vosk-v1.mjs?v=2';
let chain=Promise.resolve(),ready=false;
const normalized=s=>String(s||'').normalize('NFKC').replace(/[\p{P}\p{Z}\s]/gu,'');
export async function prepareEngines(status){
 if(ready)return;
 status('Загружаем первую модель (Vosk)…');
 try{
  await vosk.loadLocalChinese();
  status('Загружаем вторую модель (Sherpa)…');
  await sherpa.loadLocalChinese();
  ready=true;
 }catch(error){vosk.disposeLocalChinese();sherpa.disposeLocalChinese();throw error}
}
async function timed(engine,call){
 const start=performance.now();
 try {
  const value=await call();
  const text=String(value?.text||'').trim();
  return {engine,text,ms:Math.round(performance.now()-start),status:text?'ok':'empty'};
 }catch{
  return {engine,text:'',ms:Math.round(performance.now()-start),status:'error'};
 }
}
async function decode(pcm,rate){
 if(!ready||pcm.length<rate*.25)return {text:null,rows:[],reason:'no-signal'};
 let sum=0;for(const x of pcm)sum+=x*x;
 if(Math.sqrt(sum/pcm.length)<.0025)return {text:null,rows:[],reason:'no-signal'};
 // Sequential on purpose: avoid competing model decodes on Android.
 const first=await timed('Vosk',()=>vosk.transcribeLocalChinese(Float32Array.from(pcm),rate,{allowed:[],knownPhrase:()=>false}));
 const second=await timed('Sherpa',()=>sherpa.transcribeLocalChinese(Float32Array.from(pcm),rate));
 const rows=[first,second],a=normalized(first.text),b=normalized(second.text);
 const text=a&&a===b&&/^[\p{Script=Han}]+$/u.test(a)?a:null;
 return {text,rows,reason:text?'agreement':rows.some(r=>r.status==='error')?'engine-error':rows.some(r=>r.status==='empty')?'empty':'disagreement'};
}
export function recognizeBoth(pcm,rate){
 const task=chain.then(()=>decode(pcm,rate));
 chain=task.catch(()=>{});
 return task;
}
