import {createSemanticPilot} from './panda-unified-pilot-adapter-v1.mjs';
import {pilotLearnerMetadata} from './panda-unified-pilot-metadata-v1.mjs';
import {correctPandaGrammarV2} from './panda-grammar-hsk12-v2.mjs';
import {lookupApprovedPandaVoice} from './panda-approved-voice-registry-v516.mjs';
import {createStudyStore} from './panda-premium-study-v1.mjs';
import {startLife,lifeTurn,submitLife} from './panda-life-premium-v1.mjs';
import {analyseMirrorBuffers,mirrorCurve,waveform} from './panda-mirror-premium-v1.mjs';
import {analyseRecordedBuffer} from './panda-tone-recording-analysis-v465.mjs';
import {estimatePitch,analyseContour} from './panda-tone-analytics-v457.mjs';
import {mountValidatorDiagnostic} from './panda-tone-validator-pilot-v01.mjs';
import {createPremiumMotion} from './panda-premium-motion-v1.mjs';

export function mountPilot({workspace,app,words,clips,normalize,getState,completed,clearMedia,popupMode=false}){
 const ownerKey='panda-premium-pilot-local-owner-v1';
 let store=null,previousStep=null,life=null,recording=null,stream=null,player=null,url=null,epoch=0,finished=false;
 let selectedMirror=null;
 const motion=createPremiumMotion();
 const conversation=createSemanticPilot({enabled:true,livingConversation:true,allowTextOnly:true,
   correctGrammar:correctPandaGrammarV2,metadata:pilotLearnerMetadata,lookupExact:lookupApprovedPandaVoice});
 const opening={hanzi:'你有什么爱好？',pinyin:'Nǐ yǒu shénme àihào?',ru:'Какие у тебя увлечения?'};
 let history=[];
 function freeConversation(p){
   if(!history.length){conversation.reset();conversation.observePanda(opening);history=[opening];}
   const box=node('details');box.append(node('summary','Panda AI · беседа о себе'));
   const log=node('div');log.setAttribute('aria-live','polite');
   function show(line){
     log.append(node('p',[line.hanzi,line.pinyin,line.ru].filter(Boolean).join(' · ')));
     if(line.learner)return;
     const audio=lookupApprovedPandaVoice(line.hanzi);
     if(audio?.src && !audio.start && !audio.end)log.append(btn('Прослушать ответ',()=>play(audio.src)));
   }
   history.forEach(show);
   const field=node('input');field.maxLength=160;field.placeholder='Ответь по-китайски';field.setAttribute('aria-label',field.placeholder);
   const send=btn('Ответить',()=>{
     const raw=field.value.trim();if(!raw)return;
     const reply=conversation.plan(raw,{mode:'free-chat',allowMemoryWrite:false});
     const correction=reply?.spoken?.correction||correctPandaGrammarV2(raw)?.spoken?.correction;
     const answer=reply?.line;
     if(!answer&&!correction){status('Панда пока не поняла ответ. Попробуй начать с 我喜欢…');return;}
     const turn=[{hanzi:raw,learner:true}];
     if(correction)turn.push({hanzi:correction.hanzi,pinyin:correction.pinyin,ru:correction.why});
     if(answer){turn.push(answer);conversation.observePanda(answer);}
     history.push(...turn);turn.forEach(show);field.value='';status('');
   });
   field.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing)send.click();});
   box.append(log,field,send);p.append(box);
 }
 function node(tag,text){const el=document.createElement(tag);if(text!==undefined)el.textContent=text;return el;}
 function btn(label,fn){const b=node('button',label);b.type='button';b.className='soft';b.addEventListener('click',()=>{motion.press(b);Promise.resolve().then(fn).catch(e=>{status(e.message||'Не удалось выполнить действие.');});});return b;}
 function status(text){const el=workspace.querySelector('[data-premium-status]');if(el)el.textContent=text;}
 function getStore(){try{const id=localStorage.getItem(ownerKey);return id?createStudyStore(localStorage,id):null;}catch{return null;}}
 store=getStore();
 function consent(){if(!store){const id=crypto.randomUUID();localStorage.setItem(ownerKey,id);store=createStudyStore(localStorage,id);}render();}
 function stopPlayback(){player?.pause();player=null;}
 function isRecording(){return Boolean(recording && recording.state!=='inactive');}
 function stopMedia(){epoch++;if(recording&&recording.state!=='inactive'){try{recording.stop();}catch{}}recording=null;stream?.getTracks().forEach(t=>t.stop());stream=null;player?.pause();player=null;if(url){URL.revokeObjectURL(url);url=null;}}
 async function play(src){if(isRecording())throw Error('Сначала останови запись.');if(!src)throw Error('Запись недоступна');clearMedia();stopPlayback();player=new Audio(src);await player.play();}
 function panel(title){const p=node('section');p.className='panel';p.dataset.premiumPilot='';p.append(node('h2',title));return p;}
 function addStatus(p){const s=node('p','');s.dataset.premiumStatus='';s.setAttribute('role','status');p.append(s);}
 function render(){
  stopMedia();const step=getState().step;workspace.querySelectorAll('[data-premium-pilot]').forEach(n=>n.remove());
  if(previousStep!==null&&previousStep!==step&&step!==1&&step!==8)motion.step(workspace.firstElementChild);
  previousStep=step;
  if(step===8){if(completed()&&!finished){finished=true;motion.complete(workspace.querySelector('.finish-portrait'),{confirmed:true});}return;}
  if(![3,6,7].includes(step)||(popupMode&&step===6))return;
  const p=panel(step===6?'Практика произношения':'Учебный дневник');
  addStatus(p);
  if(step!==6){
   if(!store){p.append(node('p','По желанию: сохранять ошибки и подтверждённые рассказы в этом браузере. Это локальный тестовый профиль, не аккаунт.'),btn('Включить локальную память',consent));}
   else {const settings=node('details');settings.append(node('summary','Настройки локальной памяти'),btn('Удалить локальную память и рассказы',()=>{store.clear();localStorage.removeItem(ownerKey);store=null;render();}));p.append(settings);}
  }
  if(step===3&&getState().quizTest===null&&store)memory(p);
  if(step===7&&store&&getState().storyConfirmed)story(p);
  if(step===6){
   const reference=zh=>zh==='麻'?'./assets/hsk1-tone-clean-v202/ma2.mp3':clips.get(normalize(zh))||clips.get(zh);
   const practice=mirror(p,reference);
   const remembered=selectedMirror;
   const diagnostic=mountValidatorDiagnostic(p,{listenReference:zh=>practice.listen(zh),onTarget:target=>{selectedMirror=target.zh;practice.select(target);}});
   const select=diagnostic.querySelector('select');
   if(remembered && [...select.options].some(o=>o.value===remembered)){select.value=remembered;select.dispatchEvent(new Event('change'));}
   diagnostic.querySelector('summary').textContent='PANDA TONE VALIDATOR · выбрать слово или фразу';
   p.append(node('p','Тоны в карточках — словарные. Для связной речи возможны изменения; автоматическая оценка пока недоступна.'));
  }
  if(step===7){freeConversation(p);if(completed())lifePanel(p);}
  if(step===6) workspace.insertBefore(p,workspace.querySelector('.pg-standard-list'));else workspace.append(p);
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
  p.append(node('h3','PANDA STORY BOOK'),node('p','Сохраняются только явно подтверждённые фразы. Сохрани подтверждённый рассказ в дневнике.'));
  const rows=Array.from(workspace.querySelectorAll('.about-personal-line')).map(n=>({zh:n.querySelector('strong')?.textContent||'',py:n.querySelector('.py')?.textContent||'',ru:n.querySelector('.ru')?.textContent||''}));
  if(rows.length){
   p.append(btn('Сохранить рассказ в дневник',()=>{store.saveStory({lessonId:'hsk2-1',title:'О себе',confirmed:true,now:Date.now(),lines:rows});render();status('Рассказ сохранён.');}));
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
  const reset=()=>{clearTimeout(timeout);timeout=null;stopMedia();start.disabled=false;stop.disabled=true;listen.disabled=!target||!reference(target.zh);replay.disabled=true;graph.replaceChildren();graph.hidden=true;};
  function select(t){target=t;reset();heading.textContent='PANDA MIRROR · '+t.zh;hint.textContent='1. Образец → 2. Записать → 3. Остановить. Результат появится под кнопками.';status('');}
  async function listenTarget(zh){if(start.disabled)throw Error('Сначала останови запись.');await play(reference(zh));}
  const listen=btn('🔊 Образец',()=>listenTarget(target.zh));
  const stop=btn('■ Остановить',()=>{if(recording?.state==='recording')recording.stop();});stop.disabled=true;
  const start=btn('🎙 Записать',async()=>{
   if(!target||!navigator.mediaDevices?.getUserMedia||!globalThis.MediaRecorder)throw Error('Запись не поддерживается.');
   const selected=target,single=selected.syllables.length===1,src=reference(selected.zh),current=++epoch;
   clearMedia();player?.pause();if(url){URL.revokeObjectURL(url);url=null;}start.disabled=true;listen.disabled=true;replay.disabled=true;graph.replaceChildren();graph.hidden=true;status('Разреши доступ к микрофону.');
   let acquired;try{acquired=await navigator.mediaDevices.getUserMedia({audio:true});if(current!==epoch){acquired.getTracks().forEach(t=>t.stop());return;}stream=acquired;recording=new MediaRecorder(stream);}catch(e){acquired?.getTracks().forEach(t=>t.stop());if(current!==epoch)return;recording=null;stream=null;start.disabled=false;listen.disabled=!src;stop.disabled=true;status(e.name==='NotAllowedError'?'Нет разрешения на микрофон. Разреши доступ и повтори.':'Микрофон недоступен. Попробуй ещё раз.');return;}
   const rec=recording,parts=[];rec.ondataavailable=e=>{if(e.data.size)parts.push(e.data);};
   rec.onerror=()=>{if(current!==epoch)return;reset();status('Ошибка записи. Попробуй ещё раз.');};
   rec.onstop=async()=>{acquired.getTracks().forEach(t=>t.stop());if(current!==epoch)return;clearTimeout(timeout);timeout=null;recording=null;stream=null;start.disabled=false;listen.disabled=!src;stop.disabled=true;
    const blob=new Blob(parts,{type:rec.mimeType});if(!blob.size){status('Запись пустая.');return;}
    if(url)URL.revokeObjectURL(url);url=URL.createObjectURL(blob);replay.disabled=false;
    graph.hidden=false;graph.append(node('h4','Результат записи'),node('p',selected.zh+' · '+selected.syllables.map(s=>s.pinyin).join(' ')),node('p','Запись сохранена для прослушивания. Правильность тонов: не оценивалась.'));status('Запись готова. Результат — под кнопками.');
    const AudioCtx=globalThis.AudioContext||globalThis.webkitAudioContext;if(!AudioCtx){graph.append(node('p','График недоступен в этом браузере. Сравни записи на слух.'));return;}
    const ctx=new AudioCtx();try{
     const learner=await ctx.decodeAudioData(await blob.arrayBuffer());if(current!==epoch)return;
     const mine=waveform(learner);let ref=null;
     if(src){try{const response=await fetch(src);if(response.ok)ref=await ctx.decodeAudioData(await response.arrayBuffer());}catch{}}
     if(current!==epoch)return;
     if(ref)drawWave(waveform(ref),ref.duration,'Образец','#b88a35',graph);
     drawWave(mine,learner.duration,'Твоя запись','#25805b',graph);
     graph.append(node('p','Графики показывают громкость звука, а не правильность тонов. Сравни звучание кнопками выше.'));
     if(Math.max(0,...mine)<0.008){graph.append(node('p','Сигнал очень тихий. Проверь микрофон и повтори.'));return;}
     if(!single){graph.append(node('p','Для фразы ещё нет надёжного выравнивания слогов. Баллы за тоны не начисляются.'));return;}
     const curve=mirrorCurve(analyseRecordedBuffer(learner,{estimatePitch,analyseContour}));
     if(!curve.available){graph.append(node('p','Недостаточно устойчивого сигнала для графика высоты.'));return;}
     const pitch=node('div');pitch.className='mirror-tone-graph';graph.append(pitch);
     if(ref){const result=analyseMirrorBuffers(ref,learner,{singleSyllable:true});if(result.available){draw(result,pitch);return;}}
     draw({reference:null,learner:curve},pitch);
    }catch(e){if(current===epoch)graph.append(node('p','Не удалось построить график. Запись можно прослушать.'));}finally{await ctx.close().catch(()=>{});}
   };
   try{rec.start();}catch(e){if(current===epoch)reset();throw e;}
   stop.disabled=false;status('Идёт запись…');timeout=setTimeout(()=>{if(rec.state==='recording')rec.stop();},single?3000:10000);
  });
  const replay=btn('🔊 Моя запись',()=>play(url));replay.disabled=true;const graph=node('div'),controls=node('div');graph.className='premium-mirror-result';graph.hidden=true;graph.setAttribute('aria-live','polite');controls.className='premium-mirror-controls';controls.append(listen,start,stop,replay);p.append(controls,graph);
  return {select,listen:listenTarget};
 }
 function drawWave(points,duration,label,color,host){
  const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 300 56');svg.setAttribute('role','img');svg.setAttribute('aria-label',label+' — огибающая громкости');
  const max=Math.max(.02,...points);const path=document.createElementNS(ns,'polyline');path.setAttribute('points',points.map((v,i)=>(i*298/Math.max(1,points.length-1)+1)+','+(52-v/max*48)).join(' '));path.setAttribute('fill','none');path.setAttribute('stroke',color);path.setAttribute('stroke-width','2');svg.append(path);host.append(node('p',label+' · '+duration.toFixed(1)+' с'),svg);
 }
 function draw(result,host){
  const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 300 140');svg.setAttribute('width','100%');svg.setAttribute('role','img');svg.setAttribute('aria-label',result.reference?'Высота голоса: золотая линия — образец, зелёная — ученик':'Измеренная относительная высота голоса ученика');
  const max=Math.max(2,...[...(result.reference?.points||[]),...result.learner.points].map(p=>Math.abs(p.semitones)));
  for(const [curve,color] of [[result.reference,'#b88a35'],[result.learner,'#25805b']]){if(!curve?.available)continue;const path=document.createElementNS(ns,'polyline');path.setAttribute('points',curve.points.map(p=>(10+p.x*280)+','+(70-p.semitones/max*58)).join(' '));path.setAttribute('fill','none');path.setAttribute('stroke',color);path.setAttribute('stroke-width','3');svg.append(path);}
  host.append(svg,node('p',result.reference?'Золотой — образец; зелёный — ученик.':'Зелёный — измеренная высота голоса, не эталон тона.'));
 }
 window.addEventListener('pagehide',()=>{stopMedia();motion.reset();});
 window.addEventListener('pageshow',e=>{if(e.persisted)render();});
 function selectTarget(text){
  const p=workspace.querySelector('[data-premium-pilot]');const select=p?.querySelector('[data-panda-validator] select');
  const value=normalize(text);if(!select||![...select.options].some(o=>o.value===value))return false;
  clearMedia();select.value=value;select.dispatchEvent(new Event('change'));p.scrollIntoView({block:'start'});return true;
 }
 return {render,selectTarget,stopPlayback,isRecording,quizResult(type,index,correct){if(!store)return;try{store.record({lessonId:'hsk2-1',wordId:'w-'+index,correct,now:Date.now()});}catch(e){status('Память недоступна: '+e.message);}}};
}
