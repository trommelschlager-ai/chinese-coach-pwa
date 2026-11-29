import {createStudyStore} from './panda-premium-study-v1.mjs';
import {startLife,lifeTurn,submitLife} from './panda-life-premium-v1.mjs';
import {analyseMirrorBuffers,mirrorCurve,waveform} from './panda-mirror-premium-v1.mjs';
import {analyseRecordedBuffer} from './panda-tone-recording-analysis-v465.mjs';
import {estimatePitch,analyseContour} from './panda-tone-analytics-v457.mjs';
import {mountValidatorDiagnostic} from './panda-tone-validator-pilot-v01.mjs';
import {createPremiumMotion} from './panda-premium-motion-v1.mjs';

export function mountPilot({workspace,app,words,clips,normalize,getState,completed,clearMedia}){
 const ownerKey='panda-premium-pilot-local-owner-v1';
 let store=null,previousStep=null,life=null,recording=null,stream=null,player=null,url=null,epoch=0,finished=false;
 const motion=createPremiumMotion();
 function node(tag,text){const el=document.createElement(tag);if(text!==undefined)el.textContent=text;return el;}
 function btn(label,fn){const b=node('button',label);b.type='button';b.className='soft';b.addEventListener('click',()=>{motion.press(b);Promise.resolve().then(fn).catch(e=>{status(e.message||'Не удалось выполнить действие.');});});return b;}
 function status(text){const el=workspace.querySelector('[data-premium-status]');if(el)el.textContent=text;}
 function getStore(){try{const id=localStorage.getItem(ownerKey);return id?createStudyStore(localStorage,id):null;}catch{return null;}}
 store=getStore();
 function consent(){if(!store){const id=crypto.randomUUID();localStorage.setItem(ownerKey,id);store=createStudyStore(localStorage,id);}render();}
 function stopMedia(){epoch++;if(recording&&recording.state!=='inactive'){try{recording.stop();}catch{}}recording=null;stream?.getTracks().forEach(t=>t.stop());stream=null;player?.pause();player=null;if(url){URL.revokeObjectURL(url);url=null;}}
 async function play(src){if(!src)throw Error('Запись недоступна');clearMedia();player?.pause();player=new Audio(src);await player.play();}
 function panel(title){const p=node('section');p.className='panel';p.dataset.premiumPilot='';p.append(node('h2',title));return p;}
 function addStatus(p){const s=node('p','');s.dataset.premiumStatus='';s.setAttribute('role','status');p.append(s);}
 function render(){
  stopMedia();const step=getState().step;workspace.querySelectorAll('[data-premium-pilot]').forEach(n=>n.remove());
  if(previousStep!==null&&previousStep!==step&&step!==1&&step!==8)motion.step(workspace.firstElementChild);
  previousStep=step;
  if(step===8){if(completed()&&!finished){finished=true;motion.complete(workspace.querySelector('.final-hero'),{confirmed:true});}return;}
  if(![2,3,5,6,7].includes(step))return;
  const p=panel('PANDA PREMIUM · тест функций');
  addStatus(p);
  const settings=step===6?node('details'):p;if(step===6)settings.append(node('summary','Локальная память · настройки'));
  if(!store){settings.append(node('p','По желанию: сохранять ошибки и подтверждённые рассказы в этом браузере. Это локальный тестовый профиль, не аккаунт.'),btn('Включить локальную память',consent));}
  else {settings.append(btn('Удалить локальную память и рассказы',()=>{store.clear();localStorage.removeItem(ownerKey);store=null;render();}));}
  if(step===3&&getState().quizTest===null&&store)memory(p);
  if(step===5&&store)story(p);
  if(step===6){
   const maClips=new Map([['妈','ma1'],['麻','ma2'],['马','ma3'],['骂','ma4']]);
   const reference=zh=>maClips.has(zh)?'./assets/lesson1-xiaoxiao-v260/'+maClips.get(zh)+'.mp3':clips.get(normalize(zh))||clips.get(zh);
   const practice=mirror(p,reference);
   mountValidatorDiagnostic(p,{listenReference:zh=>practice.listen(zh),onTarget:target=>practice.select(target)});
   p.append(settings);
  }
  if(step===7&&completed())lifePanel(p);
  workspace.append(p);
 }
 function memory(p){
  p.append(node('h3','PANDA MEMORY'));
  const due=store.due(Date.now()).filter(c=>c.lessonId==='hsk2-1');
  p.append(node('p','К повторению: '+due.length));
  if(!due.length)return;
  const c=due[0],idx=Number(c.wordId.split('-')[1]),w=words[idx];if(!w)return;
  p.append(node('strong',w.zh+' · '+w.py));
  for(const item of words)p.append(btn(item.ru,()=>{const correct=item===w;store.record({lessonId:c.lessonId,wordId:c.wordId,correct,now:Date.now()});if(correct)render();else status('Пока неверно. Попробуй ещё раз.');}));
 }
 function story(p){
  p.append(node('h3','PANDA STORY BOOK'),node('p','Сохраняются только явно подтверждённые фразы. Проверь перевод и убери примеры, которые не относятся к тебе.'));
  const rows=Array.from(workspace.querySelectorAll('.about-personal-line')).map(n=>({zh:n.querySelector('strong')?.textContent||'',py:n.querySelector('.py')?.textContent||''}));
  if(rows.length){
   const fields=rows.map((r,i)=>{const label=node('label',r.zh+' · '+r.py);const input=node('input');input.type='text';input.placeholder='Точный перевод на русский';input.maxLength=500;label.append(input);p.append(label);return input;});
   p.append(btn('Подтверждаю рассказ · сохранить',()=>{if(!window.confirm('Все шесть фраз действительно о тебе? Сохранить их локально?'))return;store.saveStory({lessonId:'hsk2-1',title:'О себе',confirmed:true,now:Date.now(),lines:rows.map((r,i)=>({...r,ru:fields[i].value}))});render();status('Рассказ сохранён.');}));
  }
  for(const book of store.stories()){p.append(node('h3',book.title));for(const l of book.lines)p.append(node('p',l.zh+' · '+l.py+' · '+l.ru));p.append(btn('Удалить рассказ',()=>{store.deleteStory(book.lessonId);render();}));}
 }
 function lifePanel(p){
  p.append(node('h3','PANDA LIFE · Знакомство'));
  if(!life||life.done){if(life?.done)p.append(node('p','Сценарий пройден: 3 вопроса.'));p.append(btn('Начать разговор',()=>{life=startLife('introduction',[1]);render();}));return;}
  const t=lifeTurn(life);p.append(node('p',t.prompt.zh+' · '+t.prompt.py+' · '+t.prompt.ru),btn('🔊 Вопрос',()=>play(t.prompt.audio)));
  const input=node('input');input.placeholder='Ответ по-китайски';p.append(input,btn('Отправить ответ',()=>{const result=submitLife(life,{text:input.value,method:'typed'});if(result.status==='accepted'){life=result.state;render();}else status(result.message);}));
  for(const a of t.answers)p.append(btn(a.zh+' · '+a.py,()=>{life=submitLife(life,{text:a.zh,method:'choice'}).state;render();}));
 }
 function mirror(p,reference){
  const heading=node('h3','PANDA MIRROR · запись'),hint=node('p','');
  p.append(heading,hint);
  let target=null,timeout=null;
  const reset=()=>{clearTimeout(timeout);timeout=null;stopMedia();start.disabled=false;stop.disabled=true;listen.disabled=!target||!reference(target.zh);replay.disabled=true;drawEmpty(graph);};
  function select(t){target=t;reset();heading.textContent='PANDA MIRROR · '+t.zh+' · '+t.syllables.map(s=>s.pinyin).join(' ');hint.textContent=(t.syllables.length===1?'Произнеси один слог. График показывает только движение высоты.':'Произнеси фразу целиком. Запись можно прослушать; границы слогов и оценка тонов пока недоступны.')+(!reference(t.zh)?' Аудиообразец пока не подключён.':['妈','麻','马','骂'].includes(t.zh)?' Запись Xiaoxiao для прослушивания; проверка носителем ещё не подтверждена.':'');status('');}
  async function listenTarget(zh){if(start.disabled)throw Error('Сначала останови запись.');await play(reference(zh));}
  const listen=btn('🔊 Образец',()=>listenTarget(target.zh));
  const stop=btn('■ Остановить',()=>{if(recording?.state==='recording')recording.stop();});stop.disabled=true;
  const start=btn('🎙 Записать',async()=>{
   if(!target||!navigator.mediaDevices?.getUserMedia||!globalThis.MediaRecorder)throw Error('Запись не поддерживается.');
   const selected=target,single=selected.syllables.length===1,src=reference(selected.zh),current=++epoch;
   clearMedia();player?.pause();if(url){URL.revokeObjectURL(url);url=null;}start.disabled=true;listen.disabled=true;replay.disabled=true;drawEmpty(graph);status('Разреши доступ к микрофону.');
   let acquired;try{acquired=await navigator.mediaDevices.getUserMedia({audio:true});if(current!==epoch){acquired.getTracks().forEach(t=>t.stop());return;}stream=acquired;recording=new MediaRecorder(stream);}catch(e){acquired?.getTracks().forEach(t=>t.stop());if(current!==epoch)return;recording=null;stream=null;start.disabled=false;listen.disabled=!src;stop.disabled=true;status(e.name==='NotAllowedError'?'Нет разрешения на микрофон. Разреши доступ и повтори.':'Микрофон недоступен. Попробуй ещё раз.');return;}
   const rec=recording,parts=[];rec.ondataavailable=e=>{if(e.data.size)parts.push(e.data);};
   rec.onerror=()=>{if(current!==epoch)return;reset();status('Ошибка записи. Попробуй ещё раз.');};
   rec.onstop=async()=>{acquired.getTracks().forEach(t=>t.stop());if(current!==epoch)return;clearTimeout(timeout);timeout=null;recording=null;stream=null;start.disabled=false;listen.disabled=!src;stop.disabled=true;
    const blob=new Blob(parts,{type:rec.mimeType});if(!blob.size){status('Запись пустая.');return;}
    if(url)URL.revokeObjectURL(url);url=URL.createObjectURL(blob);replay.disabled=false;
    if(!single){status('Запись готова. Прослушай её; автоматическая оценка фразы отключена.');return;}
    const AudioCtx=globalThis.AudioContext||globalThis.webkitAudioContext;if(!AudioCtx){status('Анализ аудио недоступен.');return;}
    const ctx=new AudioCtx();try{
     const learner=await ctx.decodeAudioData(await blob.arrayBuffer());if(current!==epoch)return;
     const analysis=analyseRecordedBuffer(learner,{estimatePitch,analyseContour});
     const curve=mirrorCurve(analysis);
     if(!curve.available){drawEmpty(graph);drawWaveform(waveform(learner),graph);const messages={'no-audible-signal':'Голос не выделен. Проверь микрофон и говори ближе.','multiple-voice-regions':'Обнаружено несколько участков звука. Произнеси слог один раз.','too-few-pitch-frames':'Слишком мало измерений высоты. Произнеси слог немного дольше.','unstable-pitch':'Высота измеряется нестабильно. Попробуй в тишине.','single-syllable-duration':'Не удалось выделить один слог нужной длительности.','pitch-discontinuity':'В измерении высоты есть разрывы. Попробуй ещё раз.'};status((messages[curve.reason]||'Высоту надёжно измерить не удалось.')+' Это не ошибка тона. Прослушай свою запись.');return;}
     if(src){try{const response=await fetch(src);if(response.ok){const ref=await ctx.decodeAudioData(await response.arrayBuffer());if(current!==epoch)return;const result=analyseMirrorBuffers(ref,learner,{singleSyllable:true});if(result.available){draw(result,graph);status(result.message);return;}}}catch{}}
     if(current!==epoch)return;
     draw({reference:null,learner:curve},graph);status('График измеренной высоты голоса. Это не оценка правильности тона.');
    }catch(e){if(current===epoch)status(e.message||'Анализ недоступен.');}finally{await ctx.close().catch(()=>{});}
   };
   try{rec.start();}catch(e){if(current===epoch)reset();throw e;}
   stop.disabled=false;status('Идёт запись…');timeout=setTimeout(()=>{if(rec.state==='recording')rec.stop();},single?3000:10000);
  });
  const replay=btn('🔊 Моя запись',()=>play(url));replay.disabled=true;const graph=node('div');graph.dataset.mirrorGraph='';const controls=node('div');controls.style.cssText='display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px';for(const b of [listen,start,stop,replay]){b.style.cssText='width:100%;min-width:0;margin:0';controls.append(b);}p.append(graph,controls);drawEmpty(graph);
  return {select,listen:listenTarget};
 }
 function gridSvg(label){const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 300 140');svg.setAttribute('width','100%');svg.setAttribute('role','img');svg.setAttribute('aria-label',label);for(const y of [12,41,70,99,128]){const line=document.createElementNS(ns,'line');for(const [k,v] of Object.entries({x1:10,x2:290,y1:y,y2:y,stroke:'#80988b','stroke-opacity':'.35','stroke-dasharray':'4 4'}))line.setAttribute(k,v);svg.append(line);}return svg;}
 function drawEmpty(host){host.replaceChildren(gridSvg('Пустая шкала высоты голоса'),node('p','Высота голоса · после записи'));}
 function drawWaveform(points,host){const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 300 45');svg.setAttribute('width','100%');svg.setAttribute('role','img');svg.setAttribute('aria-label','Амплитуда записи, не высота тона');points.forEach((v,i)=>{const l=document.createElementNS(ns,'line'),x=10+i*280/Math.max(1,points.length-1);for(const [k,val] of Object.entries({x1:x,x2:x,y1:22-v*20,y2:22+v*20,stroke:'#25805b','stroke-width':2}))l.setAttribute(k,val);svg.append(l);});host.append(svg,node('p','Громкость записи (не тон).'));}
 function draw(result,host){
  const ns='http://www.w3.org/2000/svg',svg=gridSvg(result.reference?'Высота голоса: золотая линия — образец, зелёная — ученик':'Измеренная относительная высота голоса ученика');
  const max=Math.max(2,...[...(result.reference?.points||[]),...result.learner.points].map(p=>Math.abs(p.semitones)));
  for(const [curve,color] of [[result.reference,'#b88a35'],[result.learner,'#25805b']]){if(!curve?.available)continue;const path=document.createElementNS(ns,'polyline');path.setAttribute('points',curve.points.map(p=>(10+p.x*280)+','+(70-p.semitones/max*58)).join(' '));path.setAttribute('fill','none');path.setAttribute('stroke',color);path.setAttribute('stroke-width','3');svg.append(path);}
  host.replaceChildren(svg,node('p',result.reference?'Золотой — образец; зелёный — ученик.':'Зелёный — измеренная высота голоса, не эталон тона.'));
  if(result.reference?.trimmedFrames||result.learner?.trimmedFrames)host.append(node('p','Показан устойчивый участок: ненадёжные края записи исключены.'));
 }
 window.addEventListener('pagehide',()=>{stopMedia();motion.reset();});
 window.addEventListener('pageshow',e=>{if(e.persisted)render();});
 return {render,quizResult(type,index,correct){if(!store)return;try{store.record({lessonId:'hsk2-1',wordId:'w-'+index,correct,now:Date.now()});}catch(e){status('Память недоступна: '+e.message);}}};
}
