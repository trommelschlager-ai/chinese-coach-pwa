import {recordBeginnerReserve,prepareBeginnerReserve,transcribeBeginnerReserve} from './panda-ai-beginner-speech-v1.mjs?v=adaptive-noise-v1';
import {pitchPaths} from './panda-call-pitch-path.mjs?v=1';
const norm=s=>String(s??'').normalize('NFKC').replace(/[\p{P}\s]/gu,'');
const GUIDE={1:[3,3,3,3,3],2:[-3,-2,0,2,3],3:[0,-1,-2,-3,-3],4:[3,2,0,-2,-3]};
const SURFACE={'起床':[3,2],'洗脸':[2,3],'刷牙':[1,2],'吃早饭':[1,3,4],'去上班':[4,4,1],'睡觉':[4,4]};
const guideFor=(tone,i,len)=>tone===3&&i===len-1?[1,-2,-3,-1,2]:GUIDE[tone];
const svg=(d,color)=>'<svg viewBox="0 0 100 32" aria-hidden="true" style="display:block;width:100%;height:21px"><path stroke="'+color+'" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" fill="none" d="'+d+'"/></svg>';
const fullGraph=r=>r?.syllables?.length>0&&r.syllables.every(s=>s.shape?.filter(Number.isFinite).length>=4||s.trace?.filter(p=>Number.isFinite(p[1])).length>=3);
function graph(root,word,result,aligned){
 if(!root)return;root.style.display='block';
 if(!result||result.status!=='measured'){root.textContent='Не удалось измерить голос. Повтори.';return;}
 if(aligned&&fullGraph(result)){
  root.innerHTML='<div style="font-size:11px;color:#28703b">Образец / твой голос</div><div style="display:grid;grid-template-columns:repeat('+result.syllables.length+',minmax(0,1fr));gap:4px">'+result.syllables.map((s,i)=>{
   const guide=guideFor(s.expected,i,result.syllables.length);
   const [green,blue]=pitchPaths(guide,s.shape||s.trace);
   // pitchPaths uses shared scale and two baselines; shift learner row back into the second SVG.
   return '<div style="min-width:0;font-size:13px;color:#684b85">'+s.han+svg(green,'#29864a')+'<svg viewBox="0 32 100 32" aria-hidden="true" style="display:block;width:100%;height:21px">'+(blue?'<path stroke="#287cca" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="none" d="'+blue+'"/>':'<text x="50" y="49" text-anchor="middle" fill="#765f89" font-size="12">нет сигнала</text>')+'</svg></div>';
  }).join('')+'</div><small style="font-size:10px">Границы слогов приблизительные</small>';
 }else if(result.pitch?.length){const [,blue]=pitchPaths([],result.pitch);const model=SURFACE[word]||[];const ref='<div style="display:grid;grid-template-columns:repeat('+model.length+',minmax(0,1fr));gap:4px">'+model.map((t,i)=>'<div style="font-size:12px;color:#28703b">'+word[i]+svg(pitchPaths(guideFor(t,i,model.length),[])[0],'#29864a')+'</div>').join('')+'</div>';root.innerHTML=ref+'<small style="font-size:11px;color:#287cca">Твой голос · слоги не удалось разделить</small><svg viewBox="0 32 100 32" aria-hidden="true" style="display:block;width:100%;height:49px"><path stroke="#287cca" stroke-width="2" stroke-linecap="round" fill="none" d="'+blue+'"/></svg>';}
 else root.textContent='Недостаточно данных для графика. Повтори.';
}
function within(p,ms){let timer;return Promise.race([p,new Promise(resolve=>timer=setTimeout(()=>resolve(null),ms))]).finally(()=>clearTimeout(timer))}
export function beginWordTone({word,root,onStatus,onRecognized,isCurrent}){
 let cancelled=false,finished=false,worker=null,resolveAnalysis=null;
 const active=()=>!cancelled&&isCurrent();
 const emit=(s,style='')=>{if(active())onStatus(s,style)};
 const recording=recordBeginnerReserve({autoStop:true,endSilenceMs:1000});
 const model=within(prepareBeginnerReserve().then(()=>true,()=>false),30000);
 async function analyze(blob){
  const X=window.OfflineAudioContext||window.webkitOfflineAudioContext;
  if(!X||!blob?.size)return null;
  const decoded=await new X(1,1,16000).decodeAudioData(await blob.arrayBuffer());
  if(!active())return null;
  const samples=Float32Array.from(decoded.getChannelData(0));
  worker=new Worker(new URL('./panda-go-hsk2-word-tone-worker-v1.mjs?v=2',import.meta.url),{type:'module'});
  const pending=new Promise(resolve=>{resolveAnalysis=resolve;worker.onmessage=e=>resolve(e.data);worker.onerror=()=>resolve(null);worker.postMessage({word,sampleRate:decoded.sampleRate,samples},[samples.buffer])});
  try{return await within(pending,5000)}finally{worker?.terminate();worker=null;resolveAnalysis=null;}
 }
 const done=(async()=>{
  try{
   if(!await recording.ready){emit('Микрофон недоступен. Можно выполнить самостоятельно.','bad');return;}
   if(!active()){recording.cancel();return;}
   emit('Говори…');
   const blob=await recording.result;if(!active())return;
   if(!blob?.size){emit('Запись пустая. Повтори.','bad');return;}
   emit('Строю график голоса…');
   const pitch=await analyze(blob).catch(()=>null);if(!active())return;
   graph(root,word,pitch,false);
   emit(pitch?.status==='measured'?'График готов. Распознаю слово…':'Голос не измерен. Проверяю слово…');
   const loaded=await model;if(!active())return;
   const heard=loaded?await within(transcribeBeginnerReserve(blob).catch(()=>''),12000):'';
   if(!active())return;
   const matched=norm(heard)===word;
   if(matched){graph(root,word,pitch,true);onRecognized();emit(pitch?.status==='measured'?(fullGraph(pitch)?'Слово распознано. Сравни линии.':'Слово распознано. График частичный.'):'Слово распознано, графика нет.',fullGraph(pitch)?'good':'');}
   else emit(heard?'Распознано: '+heard+'. Попробуй ещё раз.':'Слово не распознано. График без оценки.','bad');
  }catch{emit('Не удалось обработать запись. Повтори.','bad');}
  finally{finished=true;}
 })();
 return {done,stop:()=>recording.stop(),cancel:()=>{cancelled=true;recording.cancel();resolveAnalysis?.(null);worker?.terminate();worker=null;},isFinished:()=>finished};
}
