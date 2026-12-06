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
async function decode(pcm,rate){
 if(!ready||pcm.length<rate*.25)return null;
 let sum=0;for(const x of pcm)sum+=x*x;
 if(Math.sqrt(sum/pcm.length)<.0025)return null;
 const first=await vosk.transcribeLocalChinese(Float32Array.from(pcm),rate,{allowed:[],knownPhrase:()=>false});
 const second=await sherpa.transcribeLocalChinese(Float32Array.from(pcm),rate);
 const a=normalized(first.text),b=normalized(second.text);
 return a&&a===b&&/^[\p{Script=Han}]+$/u.test(a)?a:null;
}
export function recognizeBoth(pcm,rate){
 const task=chain.then(()=>decode(pcm,rate));
 chain=task.catch(()=>{});
 return task;
}
