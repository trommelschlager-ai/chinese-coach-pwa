import {learnerStrokes,sentenceContour,sentencePath,pausedSyllablePaths,voicedTime} from './panda-grammar-39-phrase-tone.mjs?v=6';
import {createLocalCapture,audioWav,peakDb} from './panda-grammar-16-pcm.mjs?v=2';
import {singleContour,plotPath,referencePath} from './panda-grammar-16-tone.mjs?v=2';
import {dialogues} from './panda-grammar-50-dialog-data.mjs?v=intro1';
import {mountDialogue} from './panda-grammar-50-dialog.mjs?v=tap39';
import {lessons} from './panda-grammar-50-data.mjs?v=intro1';
const $=id=>document.getElementById(id);
const groups=['Знакомство и первые фразы','Время, даты и повседневные дела','Желания, советы и приглашения','Действия, опыт и результат','Покупки, сравнения и связки'];
const steps=['Разбор','Практика','Пропись','Разговор','Произношение'];
const qs=new URLSearchParams(location.search), index=38, item=Number.isInteger(index)?lessons[index]:null;
const recorded=$('recorded');
const intro=item?.n===1, rainTone=item?.n===39, maxStep=intro?5:4;
const introRef='M12.0 31.0 L23.4 32.7 L34.7 33.1 L46.1 33.4 L57.5 33.8 L68.8 34.5 L80.2 35.3 L91.6 36.5 L102.9 37.6 L114.3 38.8 L125.7 41.3 L137.1 43.4 L148.4 46.7 L159.8 49.2 L171.2 53.2 L182.5 55.5 L193.9 59.5 L205.3 60.2 L216.6 60.1 L228.0 55.8';
let exampleAudio;
function playExample(file,dir){
 exampleAudio?.pause();recorded.pause();stopToneModel?.();
 const current=exampleAudio=new Audio('./assets/'+dir+'/'+file+'.mp3');
 current.play().catch(error=>{if(exampleAudio===current&&error?.name!=='AbortError')log('Запись не загрузилась. Фраза доступна текстом.');});
}
function exampleButton(file,label='Слушать пример',dir='panda-intro-audio'){
 return button(label,()=>playExample(file,dir));
}
function ruleAudioCard(data,file){
 const card=button('',()=>playExample(file,'panda-grammar-39-audio'));
 card.className='answer rule-audio-card';
 card.setAttribute('aria-label','Прослушать: '+data.join(' '));
 const han=make('span',data[0],'han');han.lang='zh-CN';
 const py=make('span',data[1]);py.lang='zh-Latn';
 const arrow=make('span','→','rule-audio-arrow');arrow.setAttribute('aria-hidden','true');
 card.append(han,py,make('span',data[2]),arrow);
 return card;
}
let step=0,unmountDialog,localVoiceCleanup,writer,writeSeq=0,recording,stream,owned,timer,stopToneModel,localMic,voiceSeq=0;
const norm=s=>s.replace(/[\p{P}\s]/gu,'');
function make(tag,text,css){const node=document.createElement(tag);if(text)node.textContent=text;if(css)node.className=css;return node;}
function button(label,action){const node=make('button',label);node.type='button';node.onclick=action;return node;}
function log(s){$('stage-status').textContent=s;$('stage-status').hidden=!s;}
function phrase(data){
 const card=make('article',null,'answer'),char=make('p',data[0],'han');char.lang='zh-CN';
 card.append(char,make('p',data[1]),make('p',data[2]));
 return card;
}
function catalog(q=''){
 const key=q.trim().toLowerCase().replace(/ё/g,'е');
 $('modules').replaceChildren();
 for(const [g,group] of groups.entries()){
  const subset=lessons.slice(g*10,g*10+10).filter(l=>[l.pattern,l.title,l.rule].join(' ').toLowerCase().replace(/ё/g,'е').includes(key));
  if(!subset.length)continue;
  const details=make('details',null,'group');details.open=!!key||g===0;
  details.append(make('summary',group+' · '+subset.length));
  for(const l of subset){
   const a=make('a',null,'list-row');a.href='?n='+l.n;
   a.append(make('span',String(l.n).padStart(2,'0')),make('span',l.title),make('b',l.pattern));details.append(a);
  }
  $('modules').append(details);
 }
 if(!$('modules').children.length)$('modules').append(make('p','Нет уроков по этому запросу.'));
}
const filmSyllables=[['diàn',4],['yǐng',3],['yào',4],['kāi',1],['shǐ',3],['le',0]];
function filmTones(cards=false){
 const row=make('div',null,cards?'film-tones film-tone-cards':'film-tones');
 row.setAttribute('role','group');
 row.setAttribute('aria-label','Схема тонов по слогам');
 const paths=['M8 9h8','M3 4H21','M3 14L21 4','M3 7Q9 21 14 13L21 6','M3 4L21 15'];
 const glyphs=[...'电影要开始了'];
 const curves=['M9 9h6','M3 5H21','M3 14Q14 14 21 4','M3 8Q10 18 21 12','M3 3L21 14'];
 for(const [idx,[pinyin,tone]] of filmSyllables.entries()){
  const tile=cards?button('',()=>playExample('film','panda-grammar-39-audio')):make('span');
  tile.className='film-tone';
  const label=tone?tone+'-й тон':'нейтр.';
  if(cards){
   tile.dataset.tone=tone;
   tile.setAttribute('aria-label',glyphs[idx]+' '+pinyin+' · '+(tone?label:'нейтральный тон')+' · послушать всю фразу');
  }
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 24 18');
  svg.setAttribute('role','img');
  svg.setAttribute('aria-label',tone?tone+'-й тон':'нейтральный тон');
  if(!tone)svg.classList.add('neutral');
  const line=document.createElementNS(svg.namespaceURI,'path');
  line.setAttribute('d',(cards?curves:paths)[tone]);
  if(cards){
   const guide=document.createElementNS(svg.namespaceURI,'path');
   guide.setAttribute('class','film-tone-guide');guide.setAttribute('d','M3 16H21');
   svg.append(guide);
   const glyph=make('strong',glyphs[idx],'film-tone-hanzi');glyph.lang='zh-CN';
   tile.append(glyph,make('span',pinyin));
  }
  svg.append(line);if(cards)tile.append(svg,make('small',label));else tile.append(svg,make('span',pinyin));row.append(tile);
 }
 return row;
}
function practice(){
 const box=$('content');
 box.append(make('h2','Скажи по-китайски'),make('p',item.task));
 const example=phrase(item.answer);example.hidden=true;
 const toggle=button('Показать ответ',()=>{
  example.hidden=!example.hidden;if(rainTone&&example.hidden)exampleAudio?.pause();toggle.textContent=example.hidden?'Показать ответ':'Скрыть ответ';
 });
 const controls=make('div',null,'moves');
 if(rainTone)example.append(filmTones(),exampleButton('film','Слушать ответ','panda-grammar-39-audio'));
 if(intro){
  example.append(exampleButton('woshilaoshi','Слушать ответ'));
  const hint=make('p','我 ___ 老师','han');hint.hidden=true;
  const small=button('Подсказка',()=>{hint.hidden=false;small.disabled=true;});
  controls.append(small,toggle);box.append(controls,hint,example);
 }else{controls.append(toggle);box.append(controls,example);}
}
function stopVoice(){
 localVoiceCleanup?.();localVoiceCleanup=null;
 exampleAudio?.pause();stopToneModel?.();localMic?.close();localMic=null;voiceSeq++;clearTimeout(timer);
 if(recording?.state==='recording')recording.stop();
 stream?.getTracks().forEach(t=>t.stop());stream=null;recording=null;
 recorded.pause();recorded.removeAttribute('src');recorded.load();
 if(owned)URL.revokeObjectURL(owned);owned=null;
}
async function decodeSyllable(blob){
 const Offline=window.OfflineAudioContext||window.webkitOfflineAudioContext;
 if(Offline)try{return await new Offline(1,16000,16000).decodeAudioData(await blob.arrayBuffer());}catch{}
 const Context=window.AudioContext||window.webkitAudioContext;
 if(!Context)throw Error('Audio decoder unavailable');
 const context=new Context();
 try{return await context.decodeAudioData(await blob.arrayBuffer());}
 finally{await context.close().catch(()=>{});}
}
function tonePanel(recordSyllable){
 const panel=make('section',null,'syllable-pilot');
 const symbol=intro?'是':'打';
 const py=intro?'shì':'dǎ';
 const recordLabel='Записать '+py;
 panel.setAttribute('aria-label','Сравнение высоты голоса на слоге '+symbol);
 const top=make('div',null,'syllable-top');
 const title=make('strong',symbol+' · '+py);title.lang='zh-CN';
 const model=new Audio(intro?'./assets/panda-intro-audio/shi.mp3':'./assets/panda-grammar-16-dadianhua.mp3');model.preload='none';
 const hear=button(intro?'Слушать 是':'Образец 打电话',()=>{exampleAudio?.pause();recorded.pause();model.currentTime=0;model.play().catch(()=>log('Образец не загрузился.'));});
 top.append(title,hear);
 const svg=(tag,attrs)=>{const el=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);return el;};
 const graph=svg('svg',{viewBox:'0 0 240 80',role:'img','aria-label':'Сравнение движения высоты голоса'});
 const voice=svg('path',{class:'syllable-voice'});
 graph.append(svg('path',{class:'syllable-grid',d:'M12 20H228 M12 40H228 M12 60H228'}),svg('path',{class:'syllable-ref',d:intro?introRef:referencePath}),voice);
 const foot=make('div',null,'syllable-foot');
 const legend=make('span',null,'syllable-legend');legend.append(make('b','Образец','ref-label'),make('b','Твой голос','voice-label'));
 const record=button(recordLabel,recordSyllable);
 foot.append(legend,record);panel.append(top,graph,foot);
 return {panel,hear,record,recordLabel,py,stop:()=>model.pause(),paint:p=>voice.setAttribute('d',plotPath(p))};
}
function fullPhrasePanel(){
 const panel=make('section',null,'syllable-pilot phrase-pitch');
 panel.setAttribute('aria-label','График высоты голоса всей фразы');
 const legend=make('div',null,'syllable-legend');
 legend.append(make('b','Твой голос','voice-label'));
 const svg=(tag,attrs)=>{const el=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);return el;};
 const graph=svg('svg',{viewBox:'0 47 240 47',role:'img','aria-label':'Движение высоты голоса ученика'});
 const voice=svg('path',{class:'syllable-voice'});
 graph.append(svg('path',{class:'syllable-grid',d:'M12 58H228 M12 70H228 M12 82H228'}),voice);
 panel.append(legend,graph,make('p','Разрывы линии показывают, где высоту голоса не удалось измерить.','pitch-note'));
 return {panel,paint:p=>voice.setAttribute('d',sentencePath(p,70))};
}
function learnerSyllableRow(){
 const group=make('section',null,'learner-tone-result');group.hidden=true;
 const heading=make('p','','voice-label');group.append(heading);
 const row=make('div',null,'learner-tone-row');group.append(row);
 const cells=[...'电影要开始了'].map((glyph,index)=>{
  const tile=make('div',null,'learner-tone-tile');
  tile.dataset.tone=filmSyllables[index][1];
  tile.setAttribute('role','img');row.append(tile);
  const create=tag=>document.createElementNS('http://www.w3.org/2000/svg',tag);
  const svg=create('svg');svg.setAttribute('viewBox','0 0 24 18');
  svg.setAttribute('aria-hidden','true');
  const path=create('path');path.setAttribute('class','syllable-voice');
  const guide=create('path');guide.setAttribute('d','M3 16H21');guide.setAttribute('class','voice-guide');
  svg.append(guide,path);tile.append(svg);
  const missing=make('span','—');missing.hidden=true;tile.append(missing);
  return {tile,svg,path,missing,glyph};
 });
 return {group,paint(paths,approximate){
  heading.textContent=approximate?'Твой голос · границы слогов примерные':'Твой голос · по слогам';
  group.hidden=!paths;
  cells.forEach(({tile,svg,path,missing,glyph},i)=>{
   const d=paths?.[i]||'';
   tile.setAttribute('aria-label',glyph+(d?' · высота голоса':' · высота не измерилась'));
   path.setAttribute('d',d);svg.style.display=d?'':'none';missing.hidden=!!d;
  });
 }};
}
function renderSpeak(){
 const box=$('content'),pilot=intro||item.n===16;
 const prompt=rainTone?make('article',null,'answer compact-tone-answer'):phrase(item.answer);
 if(item.n===16){
  const han=prompt.querySelector('.han');
  const focus=button('打',()=>doRecord(true));focus.className='syllable-focus';
  focus.setAttribute('aria-label','Записать слог dǎ');
  han.replaceChildren('我给爸爸',focus,'电话。');
 }
 if(intro)box.append(make('h2','Четвёртый тон'),make('p','Послушай, как голос идёт вниз на 是. Затем повтори один слог.','speak-task'));
 else if(rainTone){prompt.append(filmTones(true),make('p',item.answer[2],'tone-translation'));box.append(make('h2','Послушай и повтори'),make('p','Нажми на фразу, затем произнеси её.','speak-task'),prompt);}
 else box.append(make('h2','Скажи вслух'),make('p',item.task,'speak-task'),prompt);
 const line=make('div',null,'moves');
 const replay=button('Прослушать себя',()=>{exampleAudio?.pause();stopToneModel?.();recorded.currentTime=0;recorded.play().catch(()=>log('Запись не воспроизводится.'));});replay.disabled=true;
 const download=rainTone?make('a','Скачать запись','local-voice-download'):null;
 if(download)download.hidden=true;
 let diagnosticUrl=null;
 const phraseGraph=rainTone?fullPhrasePanel():null;
 const learnerRow=rainTone?learnerSyllableRow():null;
 if(phraseGraph)prompt.append(learnerRow.group,phraseGraph.panel);
 const record=button('Записать себя',()=>doRecord(false));
 const spaced=rainTone?button('Записать по слогам',()=>doRecord(false,true)):null;
 const diagnosticTools=rainTone?make('details',null,'tone-diagnostics'):null;
 if(diagnosticTools){diagnosticTools.append(make('summary','Дополнительно'),download,spaced);}
 const tone=pilot?tonePanel(()=>doRecord(true)):null;
 stopToneModel=tone?.stop;
 let busy=false;
 function controls(mode,waiting=false){
  record.disabled=mode==='single'||mode==='spaced'||waiting;
  if(spaced){spaced.disabled=waiting||mode==='phrase';spaced.textContent=mode==='spaced'&&!waiting?'Стоп':'Записать по слогам';}
  for(const tile of prompt.querySelectorAll('button.film-tone'))tile.disabled=!!mode;
  record.textContent=mode==='phrase'&&!waiting?'Остановить запись':'Записать себя';
  if(tone){tone.record.disabled=mode==='phrase'||waiting;tone.record.textContent=mode==='single'&&!waiting?'Стоп':tone.recordLabel;tone.hear.disabled=!!mode;}
 }
 async function doRecord(single,separated=false){
  const mode=single?'single':separated?'spaced':'phrase';
  if(recording?.state==='recording'){controls(mode,true);recording.stop();return;}
  if(busy)return;
  if(download){download.hidden=true;download.removeAttribute('href');}
  busy=true;stopVoice();tone?.paint(null);phraseGraph?.paint(null);learnerRow?.paint(null);replay.disabled=true;const token=voiceSeq;
  controls(mode,true);log('Включаю микрофон…');
  if(single||rainTone){
   const Context=window.AudioContext||window.webkitAudioContext;
   if(Context&&window.AudioWorkletNode)try{
    localMic=createLocalCapture(new Context(),window.AudioWorkletNode,rainTone?12:4);
   }catch{}
  }
  const capture=localMic;
  try{
   const mic=await navigator.mediaDevices.getUserMedia({audio:single?{noiseSuppression:false,autoGainControl:false,echoCancellation:false}:true});
   if(token!==voiceSeq){mic.getTracks().forEach(t=>t.stop());return;}
   stream=mic;
   if(capture)try{await capture.bind(mic);}catch{if(!rainTone)throw Error('PCM unavailable');capture.close();if(localMic===capture)localMic=null;}
   if(token!==voiceSeq){capture?.close();mic.getTracks().forEach(t=>t.stop());return;}
   const rec=new MediaRecorder(mic),parts=[];recording=rec;
   rec.ondataavailable=e=>{if(e.data.size)parts.push(e.data)};
   rec.onstop=async()=>{
    const direct=capture?.take();if(localMic===capture)localMic=null;
    mic.getTracks().forEach(t=>t.stop());if(token!==voiceSeq)return;
    clearTimeout(timer);recording=null;stream=null;
    if(!parts.length&&!direct){busy=false;controls(null);log('Микрофон не прислал звук. Проверь, что ему разрешена запись.');return;}
    const encoded=parts.length?new Blob(parts,{type:parts[0].type}):null;
    if(!single&&rainTone){
     if(encoded||direct){owned=URL.createObjectURL(encoded||audioWav(direct));recorded.src=owned;replay.disabled=false;}
     let contour=direct?sentenceContour(direct):null, fromEncoded=!contour&&!!encoded;
     if(encoded)try{
      const fromFile=sentenceContour(await decodeSyllable(encoded));
      const hasDirectSlots=pausedSyllablePaths(contour);
      const hasFileSlots=pausedSyllablePaths(fromFile);
      if(fromFile&&(!contour||(!hasDirectSlots&&hasFileSlots)||(!hasDirectSlots&&voicedTime(fromFile)>voicedTime(contour)+.02))){contour=fromFile;fromEncoded=true;}
     }catch{}
     if(token!==voiceSeq)return;
     const diagnostic=fromEncoded?encoded:direct?audioWav(direct):encoded;
     if(diagnostic){
      diagnosticUrl=URL.createObjectURL(diagnostic);
      localVoiceCleanup=()=>{URL.revokeObjectURL(diagnosticUrl);diagnosticUrl=null;};
      const ext=diagnostic.type.includes('wav')?'wav':diagnostic.type.includes('mp4')?'m4a':diagnostic.type.includes('ogg')?'ogg':'webm';
      download.href=diagnosticUrl;download.download='panda-lesson39-voice.'+ext;download.hidden=false;
     }
     const paused=!!pausedSyllablePaths(contour);
     const strokes=learnerStrokes(contour,paused);
     const paths=strokes?.some(Boolean)?strokes:null;
     learnerRow.paint(paths,!paused);
     phraseGraph.paint(paths?null:contour);
     busy=false;controls(null);
     if(paths)log(paths.every(Boolean)?'':'Прочерк означает, что высоту голоса не удалось измерить.');
     else if(separated)log('Не выделились шесть слогов. Попробуй оставить между ними паузы чуть длиннее.');
     else log(contour?'':'Запись сохранилась, но высоту голоса не удалось выделить. Можешь прослушать или повторить.');
     return;
    }
    if(!single){
     owned=URL.createObjectURL(encoded);recorded.src=owned;replay.disabled=false;
     busy=false;controls(null);
     log(pilot?'Фраза записана. Для графика нажми «Записать dǎ».':'Запись готова. Можешь прослушать себя.');return;
    }
    let decoded=null, contour=direct?singleContour(direct):null;
    if(!contour&&encoded)try{decoded=await decodeSyllable(encoded);contour=singleContour(decoded);}catch{}
    if(token!==voiceSeq)return;
    const measured=contour?(decoded||direct):(direct&&(!decoded||peakDb(direct)>=peakDb(decoded))?direct:decoded);
    const replayBlob=measured?audioWav(measured):encoded;
    if(replayBlob){owned=URL.createObjectURL(replayBlob);recorded.src=owned;replay.disabled=false;}
    busy=false;controls(null);tone.paint(contour);
    log(!measured?'Запись есть, но браузер не смог прочитать звук для графика.':
     contour?'Синяя линия показывает твой голос.':
     peakDb(measured)<-48?'Микрофон записал почти тишину. Послушай запись.':
     'Звук записан, но высота голоса не выделилась. Можно прослушать запись.');
   };
   rec.onerror=()=>{if(token===voiceSeq){stopVoice();busy=false;controls(null);log('Не удалось записать голос.');}};
   rec.start();controls(mode);log(single?'Скажи только '+tone.py+'.':separated?'Скажи: diàn · yǐng · yào · kāi · shǐ · le. Делай паузы.':'Идёт запись…');
   timer=setTimeout(()=>{if(token===voiceSeq&&rec.state==='recording')rec.stop()},single?2600:10000);
  }catch{
   if(token!==voiceSeq)return;stopVoice();busy=false;controls(null);log('Микрофон недоступен. Можно повторить без записи.');
  }
 }
 if(!intro)line.append(record);line.append(replay);if(intro&&tone)box.append(tone.panel,line);else box.append(line);
 if(rainTone){record.classList.add('primary');box.append(make('p','Для точного разделения слогов делай паузы по полсекунды.','tone-hint'),diagnosticTools);}
 if(tone){if(!intro)box.append(tone.panel);box.append(make('p',intro||rainTone?'Сравнение высоты, не оценка. Запись остаётся на устройстве.':'Запись остаётся на устройстве.','subtitle'));}
 else if(!phraseGraph)box.append(make('p','Автоматической оценки тонов нет. Запись остаётся на устройстве.','subtitle'));
}
function clearWriter(){writeSeq++;writer?.cancelQuiz();writer?.pauseAnimation();writer=null;}
function handwriting(){
 const box=$('content'),chars=make('div');chars.id='write-chars';
 const board=make('div');board.id='hanzi-board';
 box.append(make('h2','Напиши пальцем'),make('p',item.answer[0]+' · '+item.answer[1],'subtitle'),chars,board);
 const nav=make('div',null,'moves');
 nav.append(button('Показать черты',()=>{writer?.cancelQuiz();writer?.animateCharacter();log('Посмотри порядок черт.');}),button('Писать',()=>{
  if(!writer)return;
  writer.quiz({showHintAfterMisses:2,onMistake:()=>log('Попробуй ещё раз: порядок и направление важны.'),onComplete:()=>log('Готово! Можно выбрать следующий знак.')});
  log('Веди пальцем по чертам.');
 }));box.append(nav);
 const select=(ch,i)=>{
  clearWriter();const run=writeSeq;board.replaceChildren();log('');
  [...chars.children].forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
  const side=Math.floor(board.clientWidth)||120;
  if(!window.HanziWriter){log('Не удалось загрузить тренажёр письма.');return;}
  writer=window.HanziWriter.create(board,ch,{width:side,height:side,padding:8,showCharacter:false,
   strokeColor:'#204779',outlineColor:'#c6daef',drawingColor:'#1267cc',acceptBackwardsStrokes:false,
   charDataLoader:(k,done,fail)=>fetch('./assets/hanzi-data/'+encodeURIComponent(k)+'.json')
    .then(r=>{if(!r.ok)throw Error('missing');return r.json()})
    .then(data=>{if(run===writeSeq)done(data)})
    .catch(e=>{if(run===writeSeq){fail?.(e);log('Не загрузились черты.');}})
  });
 };
 item.hanzi.forEach((ch,i)=>chars.append(button(ch,()=>select(ch,i))));
 select(item.hanzi[0],0);
}
function transfer(){
 const box=$('content');
 box.append(make('h2','Новая фраза'),make('p','Скажи по-китайски: «Он студент».'));
 const answer=phrase(['他是学生。','Tā shì xuésheng.','Он студент.']);answer.hidden=true;
 const controls=make('div',null,'moves');
 controls.append(button('Сверить ответ',()=>{answer.hidden=false;}));box.append(controls,answer);
}
function draw(){
 unmountDialog?.();unmountDialog=null;stopVoice();stopToneModel=null;clearWriter();log('');
 const content=$('content');content.replaceChildren();
 $('lesson').dataset.stage=step;$('lesson').classList.toggle('tone16',(intro||item.n===16)&&step===4);
 $('step-name').textContent=String(item.n).padStart(2,'0')+' / 50 · '+(step+1)+' / '+(maxStep+1)+' · '+(steps[step]??'Закрепление');
 $('prev').textContent=step?'Назад':'К списку';
 $('next').textContent=['К заданию →','К прописи →',intro?'К разговору':'К разговору →','К произношению →',intro?'К закреплению':'К грамматике →','К списку'][step];
 if(step===0){const model=phrase(item.example);
  if(item.n===39){
   const note=make('section',null,'rule-dialog-example');
   note.append(make('h3','Пример из разговора'),ruleAudioCard(item.answer,'film'));
   content.append(make('h2','Как работает правило'),make('p',item.rule,'rule-copy'),ruleAudioCard(item.example,'rain'),note);
  }else{if(intro)model.append(exampleButton('woshixuesheng'));content.append(make('h2','Как работает правило'),make('p',item.rule,'rule-copy'),model);}}
 if(step===1)practice();if(step===2)handwriting();if(step===3)unmountDialog=mountDialogue(content,item,dialogues[index],{openRule:item.n===39?()=>{step=0;draw();}:null});if(step===4)renderSpeak();if(step===5)transfer();
 window.scrollTo(0,0);
}
const sceneLabels=["УНИВЕРСИТЕТ","ЧАЙНЫЙ САД","КНИЖНЫЙ МАГАЗИН","МОРОЗНОЕ УТРО","АНТИКВАРНАЯ ЛАВКА","БИБЛИОТЕКА","НА ПРИЧАЛЕ","ДОМАШНИЙ ДВОР","ЗА СТОЙКОЙ","У РЕСТОРАНА","НА ПЛАТФОРМЕ","НА СПОРТПЛОЩАДКЕ","ВЕСЕННИЙ КАЛЕНДАРЬ","В ОФИСЕ","УТРО ДОМА","ЗВОНОК ДОМОЙ","РАБОЧИЙ ДЕНЬ","У КИНОТЕАТРА","ПОСЛЕ РАБОТЫ","ЗА ОБЕДОМ","В БАССЕЙНЕ","НА ОСТАНОВКЕ","В ПРИМЕРОЧНОЙ","МАГАЗИН ПЛАСТИНОК","У КОФЕЙНОЙ ТЕЛЕЖКИ","ПЛАН НА ВЫХОДНЫЕ","В СТУДИИ ЙОГИ","В КАФЕ","НА НАБЕРЕЖНОЙ","КАФЕ НА ТЕРРАСЕ","ПО ДОРОГЕ НА РАБОТУ","ПОСЛЕ УЖИНА","ПОСЛЕ СЕАНСА","ДОМА В ДОЖДЬ","ШАНХАЙ","ОТКРЫТОЕ ОКНО","В НАУШНИКАХ","СТУДИЯ КАЛЛИГРАФИИ","ПЕРЕД ЛИВНЕМ","В УГОЛКЕ ДЛЯ ЧТЕНИЯ","В КОФЕЙНЕ","ТОРГОВАЯ ГАЛЕРЕЯ","ВЕЧЕРНИЙ РЫНОК","У РЫНОЧНОЙ ЛАВКИ","МАГАЗИН ТКАНЕЙ","ЧАЙНАЯ ЛАВКА","ЗАЛ ПРИБЫТИЯ","ЛИВЕНЬ У РЕКИ","ВЕТРЕНАЯ УЛИЦА","У ПОРОГА"];
function coverData(l){
 if(l.n===35)return ['panda-travel-shanghai-cover-v1.webp','ШАНХАЙ','53% 50%',false];
 if(l.n===43)return ['panda-grammar-market-scene.webp','ВЕЧЕРНИЙ РЫНОК','55% 49%',false];
 return ['panda-grammar-covers/lesson-'+String(l.n).padStart(2,'0')+'.webp',sceneLabels[l.n-1],'50% 48%',true];
}
function opening(){
 const [photo,scene,pos,field]=coverData(item);
 const cover=$('course-cover');cover.classList.toggle('cover-field',field);
 const img=$('cover-img');img.src='./assets/'+photo;img.style.objectPosition=pos;if(field)cover.style.setProperty('--scene-art','url(\"'+img.src+'\")');
 $('cover-scene').textContent=scene+' · '+String(item.n).padStart(2,'0')+' / 50';
 $('cover-title').textContent=item.n===35?'Поездки':item.title;
 $('cover-pattern').textContent=item.n===35?'过':item.pattern;
 $('cover-goal').textContent=item.n===35?'Расскажи, где ты уже бывал':item.task;
 cover.hidden=false;
 $('cover-start').onclick=()=>{
  cover.hidden=true;$('lesson').hidden=false;draw();
  const heading=$('lesson-name');heading.tabIndex=-1;heading.focus({preventScroll:true});
 };
}
if(item){
 $('lesson').dataset.lesson=String(item.n);
 $('catalog').hidden=true;
 $('back').href='../panda-go-grammar.html';$('back').textContent='‹ Грамматика';
 $('head-num').textContent='/ '+String(item.n).padStart(2,'0');$('lesson-name').textContent=item.title;
 $('pattern').textContent=item.pattern;
 $('prev').onclick=()=>step?(step--,draw()):location.assign('../panda-go-grammar.html');
 $('next').onclick=()=>step<maxStep?(step++,draw()):location.assign('../panda-go-grammar.html');
 window.addEventListener('pagehide',()=>{unmountDialog?.();stopVoice();clearWriter()});
 opening();
}else{
 if(qs.has('n'))history.replaceState(null,'',location.pathname);
 $('filter').oninput=e=>catalog(e.target.value);catalog();
}
