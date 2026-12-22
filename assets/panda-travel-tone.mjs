import {createCallToneCapture} from './panda-ai-call-tone-capture-v1.mjs?v=isolated-tone-v1';
import {callVoicePitchSvg} from './panda-call-pitch-path.mjs?v=isolated-tone-v1';
import {quContour} from './panda-travel-qu-contour.mjs';
const q=s=>document.querySelector(s);
const sample=q('[data-sample]'),record=q('[data-record]'),label=record.querySelector('span'),status=q('[data-status]');
const audio=new Audio(new URL('./panda-travel-qu-sample.wav',import.meta.url));
audio.preload='auto';
let opening=false,timer;
const hint='Послушай и произнеси только 去.';
function draw(voice=[]){
 const extent=Math.max(3.5,...[...quContour,...voice].map(([,v])=>Number.isFinite(v)?Math.abs(v):0));
 const options={minExtent:extent,smooth:true,explicitBreaks:true};
 q('[data-guide]').setAttribute('d',callVoicePitchSvg(quContour,options));
 q('[data-voice]').setAttribute('d',callVoicePitchSvg(voice,options));
}
draw();
const capture=createCallToneCapture({singleSyllable:true,onChange(result){
 const active=result.status==='recording',processing=result.status==='processing';
 const measured=result.status==='measured'&&result.pitch?.length;
 draw(measured?result.pitch:[]);
 label.textContent=active?'Готово':processing?'Строю…':'Произнести';
 sample.disabled=opening||active||processing;
 record.disabled=opening||processing;
 status.textContent=active?'Говори сейчас: qù.':processing?'Строю линию голоса…':measured?'Сравни движение линий. Запись не оценивается.':result.status==='unavailable'?(result.reason==='capture-unavailable'?'Не удалось открыть микрофон. Проверь разрешение.':'Не удалось построить линию. Попробуй ещё раз.'):hint;
}});
sample.addEventListener('click',async()=>{
 audio.currentTime=0;
 try{await audio.play()}catch{status.textContent='Не удалось воспроизвести образец. Попробуй ещё раз.';}
});
const stop=()=>{clearTimeout(timer);if(capture.hasCapture())capture.finish('去',0,true,true);};
record.addEventListener('click',async()=>{
 if(capture.hasCapture()){stop();return;}
 audio.pause();
 opening=true;record.disabled=true;sample.disabled=true;
 const active=await capture.begin();
 opening=false;
 record.disabled=false;sample.disabled=active;
 if(active)timer=setTimeout(stop,2200);
});
window.addEventListener('pagehide',()=>{clearTimeout(timer);audio.pause();capture.reset();});

