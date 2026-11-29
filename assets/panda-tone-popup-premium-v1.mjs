// Local, ungraded F0 comparison. No speech or audio leaves the browser.
import {toneTarget} from './panda-tone-validator-context-v01.mjs';
import {wordPitch as measuredWordPitch} from './panda-pitch-v5-fusion.mjs';
export const POPUP_PITCH_ENGINE='v5';
const median=a=>{const s=[...a].sort((x,y)=>x-y);return (s[Math.floor((s.length-1)/2)]+s[Math.floor(s.length/2)])/2;};
// Pitch tracker for short Mandarin vowels: normalized correlation, with
// first strong local peak to avoid choosing a multiple-period octave.
// No target tone or target word is used to infer the learner's curve.
export function pitchFrame(input,rate){
 const factor=Math.max(1,Math.round(rate/12000)),n=Math.floor(input.length/factor),sr=rate/factor;
 if(n<240)return null;
 const v=new Float64Array(n);let mean=0;
 for(let i=0;i<n;i++){let sum=0;for(let j=0;j<factor;j++)sum+=input[i*factor+j];v[i]=sum/factor;mean+=v[i];}mean/=n;
 const power=new Float64Array(n+1);for(let i=0;i<n;i++){v[i]-=mean;power[i+1]=power[i]+v[i]*v[i];}
 if(power[n]/n<.000015)return null;
 const lo=Math.max(2,Math.floor(sr/550)),hi=Math.min(Math.ceil(sr/65),Math.floor(n/2));
 const corr=new Float64Array(hi+1);
 for(let lag=lo;lag<=hi;lag++){let sum=0;for(let j=0;j<n-lag;j++)sum+=v[j]*v[j+lag];const den=Math.sqrt(power[n-lag]*(power[n]-power[lag]));corr[lag]=den?sum/den:0;}
 const peaks=[];for(let k=lo+1;k<hi;k++)if(corr[k]>=corr[k-1]&&corr[k]>=corr[k+1]&&corr[k]>=.65)peaks.push(k);
 if(!peaks.length)return null;
 const best=Math.max(...peaks.map(k=>corr[k]));
 const k=peaks.find(k=>corr[k]>=Math.max(.67,best*.89));
 const d=corr[k-1]-2*corr[k]+corr[k+1],offset=Math.abs(d)>1e-8?Math.max(-.5,Math.min(.5,.5*(corr[k-1]-corr[k+1])/d)):0;
 return {hz:sr/(k+offset),clarity:corr[k]};
}
export function wordPitch(buffer){
 const rate=buffer.sampleRate,samples=buffer.getChannelData(0),width=Math.round(rate*.04),hop=Math.max(1,Math.round(rate*.01));
 if(!Number.isFinite(rate)||rate<8000||samples.length/rate>12||width<320)return [];
 const windows=[];for(let i=0;i+width<=samples.length;i+=hop){let e=0;for(let j=i;j<i+width;j+=2)e+=samples[j]**2;windows.push({i,rms:Math.sqrt(e/Math.ceil(width/2))});}
 if(!windows.length)return [];
 const peak=Math.max(...windows.map(w=>w.rms));if(peak<.0015)return [];
 const sorted=windows.map(w=>w.rms).sort((a,b)=>a-b),floor=sorted[Math.floor(sorted.length*.15)];
 const gate=Math.max(.001,Math.min(peak*.16,Math.max(floor*2,peak*.035)));
 const gain=Math.max(1,Math.min(12,.08/peak)),frames=[];
 for(const w of windows){if(w.rms<gate)continue;
  const input=Float32Array.from(samples.subarray(w.i,w.i+width),v=>v*gain);
  const a=pitchFrame(input,rate);
  if(a&&a.hz>=65&&a.hz<=550)frames.push({t:(w.i+width/2)/rate,hz:a.hz});
 }
 if(frames.length<6)return [];
 const clean=frames.filter((p,i)=>{const a=frames[i-1],b=frames[i+1];if(!a||!b||p.t-a.t>.035||b.t-p.t>.035)return true;
 return !(Math.abs(12*Math.log2(p.hz/a.hz))>5&&Math.abs(12*Math.log2(p.hz/b.hz))>5&&Math.abs(12*Math.log2(a.hz/b.hz))<2);});
 const runs=[];let run=[];
 for(const p of clean){const prev=run.at(-1);if(prev&&(p.t-prev.t>.07||Math.abs(12*Math.log2(p.hz/prev.hz))>6)){if(run.length>=4)runs.push(run);run=[];}run.push(p);}if(run.length>=4)runs.push(run);
 const usable=runs.flat();if(usable.length<6||usable.at(-1).t-usable[0].t<.08)return [];
 const base=median(usable.map(p=>p.hz)),start=usable[0].t,span=usable.at(-1).t-start;
 return runs.flatMap(run=>run.map((p,i)=>({x:(p.t-start)/span,y:12*Math.log2(p.hz/base),break:i===0,t:p.t,hz:p.hz})));
}
const el=(tag,txt,cls)=>{const n=document.createElement(tag);if(txt!==undefined)n.textContent=txt;if(cls)n.className=cls;return n;};
const button=(txt,fn,cls)=>{const b=el('button',txt,cls);b.type='button';b.addEventListener('click',fn);return b;};
export function pitchRange(...series){
 const a=series.flat().map(p=>Math.abs(p.y)).filter(Number.isFinite).sort((a,b)=>a-b);
 return Math.max(3,Math.ceil(a.at(-1)||0));
}
function chart(host,points,color,range){
 host.replaceChildren();
 if(!points.length){host.append(el('p','Недостаточно чистого сигнала для графика.'));return;}
 const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 300 96');svg.setAttribute('role','img');svg.setAttribute('aria-label','Измеренная относительная высота голоса, не оценка тона');
 for(let i=-1;i<=1;i++){const y=44-i*34,l=document.createElementNS(ns,'line');l.setAttribute('x1','26');l.setAttribute('x2','294');l.setAttribute('y1',y);l.setAttribute('y2',y);l.setAttribute('stroke','#cbbd9e');l.setAttribute('stroke-dasharray','3 3');svg.append(l);
 const t=document.createElementNS(ns,'text');t.setAttribute('x','1');t.setAttribute('y',y+4);t.setAttribute('font-size','9');t.setAttribute('fill','#53675d');t.textContent=i===0?'0':(i>0?'+':'−')+range;svg.append(t);}
 // Outside-scale measurements are omitted, not clipped into false flat segments.
 const shown=points.filter(p=>Math.abs(p.y)<=range);
 const path=document.createElementNS(ns,'path');path.setAttribute('d',points.map((p,i)=>Math.abs(p.y)>range?'':(p.break||i===0||Math.abs(points[i-1].y)>range?'M':'L')+(26+p.x*268).toFixed(2)+' '+(44-p.y/range*34).toFixed(2)).join(' '));path.setAttribute('stroke',color);path.setAttribute('stroke-width','2.8');path.setAttribute('fill','none');path.setAttribute('stroke-linecap','round');svg.append(path);host.append(svg);if(shown.length!==points.length)host.append(el('small','Часть отсчётов за пределами шкалы не показана.'));
}
// Chao 1–5 pedagogical tone shapes. These are not measurements of the MP3.
const SCHEMES={1:[5,5],2:[3,5],3:[2,1,4],4:[5,1]};
export function toneScheme(tones){
 return tones.map(t=>({han:t.han,tone:t.expected??t.lexical,levels:SCHEMES[t.expected??t.lexical]??null}));
}
function teachingChart(host,tones){
 const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 300 108');svg.setAttribute('role','img');svg.setAttribute('aria-label','Учебная схема тонов: '+tones.map(t=>t.han+' '+(t.expected??t.lexical)).join(', '));
 const make=(tag,attrs,txt)=>{const n=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);if(txt!==undefined)n.textContent=txt;svg.append(n);return n;};
 for(let i=1;i<=5;i++){const y=88-(i-1)*18;make('line',{x1:24,x2:294,y1:y,y2:y,stroke:'#cbbd9e','stroke-dasharray':'3 3'});make('text',{x:5,y:y+3,fill:'#53675d','font-size':10},String(i));}
 const rows=toneScheme(tones),w=270/rows.length;
 rows.forEach((s,i)=>{const x=24+i*w;if(i)make('line',{x1:x,x2:x,y1:10,y2:90,stroke:'#ccb17b','stroke-dasharray':'3 3'});const x0=x+w*.15,x1=x+w*.85;
  if(s.levels){const coords=s.levels.map((v,j)=>[x0+(x1-x0)*j/(s.levels.length-1),88-(v-1)*18]);let d=coords.map(([a,b],j)=>(j?'L':'M')+a+' '+b).join(' ');if(s.tone===2||s.tone===4){const a=coords[0],b=coords[1];d='M'+a.join(' ')+' C'+(a[0]+(b[0]-a[0])*.45)+' '+a[1]+' '+(a[0]+(b[0]-a[0])*.55)+' '+b[1]+' '+b.join(' ');}make('path',{d,fill:'none',stroke:'#b88a35','stroke-width':3.5,'stroke-linecap':'round','stroke-linejoin':'round'});}
  else make('text',{x:x+w/2,y:51,fill:'#8b713f','font-size':12,'text-anchor':'middle'},'Без фикс. высоты');
  make('text',{x:x+w/2,y:103,fill:'#17483d','font-size':12,'text-anchor':'middle'},s.han+' · '+s.tone);
 });host.replaceChildren(svg);
}
const TONE_NAMES=['нейтральный','ровный','восходящий','низкий / нисходяще-восходящий','нисходящий'];
export function mountTonePopup({clearMedia,onPractice}){
 let active=null;
 const close=()=>{const a=active;if(!a)return;active=null;a.dispose();};
 function open(item,src,index){
  close();clearMedia();
  const opener=document.activeElement,dialog=el('dialog',undefined,'premium-tone-popup');dialog.setAttribute('aria-label','Проверка тона');dialog.dataset.pitchEngine=POPUP_PITCH_ENGINE;
  const top=el('header',undefined,'tone-pop-top'),title=el('h2','Проверка тона');
  const x=button('×',close,'tone-pop-close');x.setAttribute('aria-label','Закрыть');top.append(title,x);
  const target=el('section',undefined,'tone-pop-word');target.append(el('strong',item.zh),el('span',item.py),el('small',item.ru));
  const expected=el('div',undefined,'tone-pop-expected');
  const t=toneTarget(item.zh);const tones=t?.syllables||[...item.zh].map((han,i)=>({han,lexical:item.tones[i]}));
  for(const s of tones)expected.append(el('span',s.han+' · '+s.lexical+' · '+TONE_NAMES[s.lexical]));
  const gold=el('section',undefined,'tone-pop-chart'),green=el('section',undefined,'tone-pop-chart');
  const goldGraph=el('div'),greenGraph=el('div');gold.append(el('h3','Правильные тоны · учебная схема'),goldGraph);teachingChart(goldGraph,tones);
  green.append(el('h3','Твой голос · измеренная высота'),greenGraph);
  greenGraph.append(el('p','Произнеси слово после начала записи.'));
  const measured=el('details',undefined,'tone-pop-measured'),referenceGraph=el('div');measured.append(el('summary','Измеренный график аудиообразца'),referenceGraph);referenceGraph.append(el('p',src?'Загружаю образец…':'Нет эталонной записи.'));
  const status=el('p','Разреши микрофон.','tone-pop-status');status.setAttribute('role','status');
  const result=el('div',undefined,'tone-pop-result');result.append(el('strong','Результат'),status);
  let stream=null,rec=null,player=null,url=null,recordedType='',timer=null,epoch=0,dead=false,reference=[],learner=[],capturing=false;
  const stopTracks=()=>{stream?.getTracks().forEach(t=>t.stop());stream=null;};
  const stopPlayer=()=>{player?.pause();player=null;};
  const dispose=()=>{dead=true;epoch++;clearTimeout(timer);stopTracks();if(rec?.state==='recording'){try{rec.stop();}catch{}}stopPlayer();if(url)URL.revokeObjectURL(url);if(dialog.open)dialog.close();dialog.remove();if(opener?.isConnected)opener.focus({preventScroll:true});};
  active={dispose};
  const compare=()=>{if(reference.length)chart(referenceGraph,reference,'#b88a35',pitchRange(reference));if(learner.length)chart(greenGraph,learner,'#25805b',pitchRange(learner));};
  async function decode(data){const AC=globalThis.AudioContext||globalThis.webkitAudioContext;if(!AC)throw Error('График недоступен');const ctx=new AC();try{return measuredWordPitch(await ctx.decodeAudioData(data));}finally{await ctx.close().catch(()=>{});}}
  const listen=button('🔊 Образец',()=>play(src),'tone-pop-secondary');listen.disabled=!src;
  const replay=button('🔊 Моя запись',()=>play(url),'tone-pop-secondary');replay.disabled=true;
  const exportAudio=button('Сохранить мою запись для проверки',()=>{if(!url||capturing)return;const a=document.createElement('a');a.href=url;a.download='panda-tone-'+item.zh+(recordedType.includes('mp4')?'.m4a':recordedType.includes('ogg')?'.ogg':'.webm');document.body.append(a);a.click();a.remove();},'tone-pop-secondary');exportAudio.disabled=true;
  const again=button('🎤 Сказать',()=>start(),'tone-pop-primary');
  const confirm=button('Отметить: повторил',()=>{if(dead||!url)return;close();onPractice?.(index);},'tone-pop-secondary');confirm.hidden=true;
  const controls=el('div',undefined,'tone-pop-controls');controls.append(again,listen,replay,confirm,button('Закрыть',close,'tone-pop-secondary'));const debug=el('details',undefined,'tone-pop-measured');debug.append(el('summary','Дополнительная проверка'),measured,exportAudio);
  async function play(source){if(!source||capturing)return;stopPlayer();try{player=new Audio(source);await player.play();}catch{status.textContent='Не удалось воспроизвести запись.';}}
  async function start(){
   if(dead)return;if(capturing){if(rec?.state==='recording')rec.stop();return;}
   if(!navigator.mediaDevices?.getUserMedia||!globalThis.MediaRecorder){status.textContent='Микрофон недоступен. Можно прослушать образец.';return;}
   const current=++epoch;capturing=true;stopPlayer();again.disabled=true;listen.disabled=true;replay.disabled=true;exportAudio.disabled=true;confirm.hidden=true;learner=[];greenGraph.replaceChildren(el('p','Ожидаю голос…'));if(url){URL.revokeObjectURL(url);url=null;}status.textContent='Разреши доступ к микрофону.';
   let acquired;
   try{acquired=await navigator.mediaDevices.getUserMedia({audio:{autoGainControl:false,noiseSuppression:false,echoCancellation:false,channelCount:1}});if(dead||current!==epoch){acquired.getTracks().forEach(t=>t.stop());return;}stream=acquired;rec=new MediaRecorder(stream);const parts=[];
    rec.ondataavailable=e=>{if(e.data.size)parts.push(e.data);};
    rec.onerror=()=>{if(dead||current!==epoch)return;clearTimeout(timer);stopTracks();capturing=false;again.disabled=false;again.textContent='🎤 Сказать ещё раз';listen.disabled=!src;status.textContent='Ошибка записи. Повтори.';};
    rec.onstop=async()=>{clearTimeout(timer);stopTracks();if(dead||current!==epoch)return;capturing=false;again.disabled=false;again.textContent='🎤 Сказать ещё раз';listen.disabled=!src;
     const blob=new Blob(parts,{type:rec.mimeType});if(!blob.size){status.textContent='Пустая запись. Повтори.';return;}
     url=URL.createObjectURL(blob);recordedType=blob.type;replay.disabled=false;exportAudio.disabled=false;status.textContent='Строю график высоты…';
     try{const pts=await decode(await blob.arrayBuffer());if(dead||current!==epoch)return;learner=pts;compare();if(!pts.length)chart(greenGraph,pts,'#25805b',4);status.textContent=pts.length?'Показана измеренная высота голоса. Сравни направление линий; тоны пока не оценены.':'Недостаточно чистого сигнала. Прослушай запись или повтори.';if(Number.isInteger(index)&&index>=0&&index<6)confirm.hidden=false;}
     catch{if(!dead&&current===epoch){status.textContent='График недоступен. Запись можно прослушать; тоны не оценены.';if(Number.isInteger(index)&&index>=0&&index<6)confirm.hidden=false;}}
    };
    rec.start();again.disabled=false;again.textContent='■ Готово';status.textContent='Говори сейчас. Запись остановится автоматически.';timer=setTimeout(()=>{if(!dead&&rec?.state==='recording')rec.stop();},3500);
   }catch(e){acquired?.getTracks().forEach(t=>t.stop());if(dead||current!==epoch)return;stopTracks();capturing=false;again.disabled=false;again.textContent='🎤 Сказать ещё раз';listen.disabled=!src;status.textContent='Микрофон недоступен. Разреши доступ и повтори.';}
  }
  dialog.append(top,target,expected,gold,green,result,controls,debug,el('small','Золото: учебная схема 1–5. Зелёный: полутоны относительно середины твоего голоса. Пробелы — участки без надёжной частоты. Границы слогов ещё не определены.','tone-pop-note'));
  dialog.addEventListener('cancel',e=>{e.preventDefault();close();});dialog.addEventListener('click',e=>{if(e.target===dialog){const b=dialog.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)close();}});
  document.body.append(dialog);dialog.showModal();
  if(src)fetch(src).then(r=>{if(!r.ok)throw Error();return r.arrayBuffer();}).then(decode).then(p=>{if(dead)return;reference=p;if(p.length)compare();else chart(referenceGraph,p,'#b88a35',4);}).catch(()=>{if(!dead)referenceGraph.replaceChildren(el('p','График образца недоступен.'));});
  start();
 }
 window.addEventListener('pagehide',close);
 return {open,close,isOpen:()=>Boolean(active)};
}
