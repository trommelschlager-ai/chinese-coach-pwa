import * as base from './panda-iflytek-accuracy-transport-dec13.mjs?v=1';
import {createTurnTiming} from './panda-call-timing-v1.mjs?v=1';
const trace=createTurnTiming();
export const checkCloudPilot=base.checkCloudPilot;
export function recordCloudPcm(options){
 const id=trace.capture(),recording=base.recordCloudPcm(options);
 const result=recording.result.then(pcm=>{if(pcm)trace.recorded(id);else trace.clear(id);return pcm;});
 return {...recording,result,cancel:()=>{trace.clear(id);recording.cancel();}};
}
export async function cloudPilotTranscript(pcm,key,signal){
 const id=trace.request();
 try{
  const text=await base.cloudPilotTranscript(pcm,key,signal);
  if(text&&!signal?.aborted)trace.recognized(id);else trace.clear(id);
  return text;
 }catch(error){trace.clear(id);throw error;}
}
const format=ms=>(ms/1000).toLocaleString('ru-RU',{minimumFractionDigits:1,maximumFractionDigits:1})+' с';
window.addEventListener('panda-ai-classic-voice-playing',()=>{
 const t=trace.played();
 if(!t)return;
 const menu=document.querySelector('#pg-classic-call .pgc-options');
 if(!menu)return;
 let timing=menu.querySelector('[data-panda-call-timing]');
 if(!timing){
  timing=document.createElement('p');timing.dataset.pandaCallTiming='';
  timing.style.cssText='font-size:13px;line-height:1.4';
  const footer=menu.querySelector('footer');
  if(footer)footer.before(timing);else menu.append(timing);
 }
 timing.textContent='Последний ответ после записи: '+format(t.totalMs)+'. Подготовка: '+format(t.prepareMs)+' · распознавание: '+format(t.recognitionMs)+' · до звука Панды: '+format(t.replyMs)+'.';
});
