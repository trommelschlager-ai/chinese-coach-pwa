import {focusStreetComposer} from './panda-street-keyboard-dock-v1.mjs';
import {offerPandaMicRecovery} from './panda-call-mic-recovery-v1.mjs';
import {callToneTarget,callToneGuide} from './panda-ai-call-tone-targets-v1.mjs?v=2';

const key=s=>String(s??'').normalize('NFKC').replace(/[\p{P}\s]/gu,'');
const reviewed=new Map([
 ['还行吧',[['hái',2],['xíng',2],['ba',0]]],['还行',[['hái',2],['xíng',2]]],
 ['我有点忙',[['wǒ',3,null],['yǒu',3,2],['diǎn',3],['máng',2]]],
 ['我有点累',[['wǒ',3,null],['yǒu',3,2],['diǎn',3],['lèi',4]]],
 ['有点忙',[['yǒu',3,2],['diǎn',3],['máng',2]]],['有点累',[['yǒu',3,2],['diǎn',3],['lèi',4]]],
 ['不错',[['bù',4,2],['cuò',4]]],['你呢',[['nǐ',3],['ne',0]]],
 ['我在上班',[['wǒ',3],['zài',4],['shàng',4],['bān',1]]],
 ['工作很忙',[['gōng',1],['zuò',4],['hěn',3],['máng',2]]],
 ['我没睡好',[['wǒ',3],['méi',2],['shuì',4],['hǎo',3]]],
 ['没什么好事',[['méi',2],['shén',2],['me',0],['hǎo',3],['shì',4]]],
 ['我想休息一下',[['wǒ',3,2],['xiǎng',3],['xiū',1],['xi',0],['yī',1,2],['xià',4]]]
]);
function targetFor(text,fallback=false){
 const zh=key(text),r=reviewed.get(zh);
 if(r)return {zh,syllables:Array.from(zh,(han,i)=>({han,py:r[i][0],lexical:r[i][1],expected:r[i].length>2?r[i][2]:r[i][1]}))};
 return callToneTarget(zh,{fallback});
}
const autoByPrompt=new Map(Object.entries({
 '最近怎么样':'还行吧 还行 我有点忙 我有点累 有点忙 有点累 我很忙 我很累 不错 还不错 很好 我很好 马马虎虎 还凑合 老样子 一般',
 '你在忙什么呢':'我在上班 我在工作 在上班 在工作 工作很忙 我最近在加班 我加班',
 '为什么有点累':'我没睡好 没睡好 我昨天没睡好 我昨晚没睡好 工作很忙',
 '最近有什么好事吗':'没什么好事 没什么 没啥事 没啥事儿 没有好事',
 '最近工作怎么样':'还行 还行吧 工作很忙 我在上班',
 '你想休息一下吗':'我想休息一下 想休息 我不想休息 不想休息'
}).map(([q,a])=>[q,new Set(a.split(' '))]));
const autoCommon=new Set(['你呢','再见','拜拜']);
let binding=null,native=null,nativeTimer=0,localTask=null,worker=null,workerTimer=0,version=0,localMode='off',moduleTask=null,offer=false,scale=null;
let primer='';
const module=()=>moduleTask??=(import('./panda-ai-beginner-speech-v1.mjs?v=2').catch(e=>{moduleTask=null;throw e;}));
const el=(tag,cls='',txt='')=>{const x=document.createElement(tag);if(cls)x.className=cls;if(txt)x.textContent=txt;return x;};
const canTalk=()=>binding?.active();
const say=text=>binding?.status(text);
const q=selector=>binding?.root.querySelector(selector);
const clearTimer=()=>{clearTimeout(nativeTimer);nativeTimer=0;};
function micState(on,label=on?'Стоп':'Говорить'){
 const b=q('[data-call-mic]');if(!b)return;
 b.setAttribute('aria-pressed',String(on));b.setAttribute('aria-label',label);
 if(b.querySelector('span'))b.querySelector('span').textContent=label;
}
function stopNative(){
 clearTimer();const s=native;native=null;
 if(s){s.rec.onresult=s.rec.onerror=s.rec.onend=s.rec.onspeechend=s.rec.onnomatch=null;try{s.rec.abort()}catch{}}
 micState(false);
}
function stopTask(){
 const t=localTask;localTask=null;t?.capture?.cancel();
 micState(false);
}
function cleanWorker(){if(worker){worker.terminate();worker=null;}clearTimeout(workerTimer);}
function clearScale(){version++;cleanWorker();scale=null;primer='';paint();}
function reset(){stopNative();stopTask();clearScale();offer=false;localMode=localMode==='loading'?'off':localMode;paint();}
function fail(message,recover=true){
 if(!canTalk())return;
 offer=localMode!=='on';say(message);paint();
 if(recover&&/\/street-hsk2-lesson1-preview\/(?:index\.html)?$/.test(location.pathname))offerPandaMicRecovery('street');
}
function reference(text,extra={}){
 const zh=key(text);const target=targetFor(zh);
 scale={phrase:zh,syllables:target?.syllables||[],...extra};paint();
}
function result(text,certainty=null,blob=null,final=true){
 if(!canTalk())return;
 const value=String(text||'').trim().slice(0,120),normalized=key(value);
 if(!/[\u3400-\u9fff]/u.test(normalized)){fail('Слышно неразборчиво. Попробуй ещё раз или напиши ответ.');return;}
 offer=false;primer=value;reference(value);
 if(blob)analyze(blob,value);
 const allowed=autoCommon.has(normalized)||autoByPrompt.get(key(binding.prompt()))?.has(normalized);
 // No guesses, no substitution, no progression on interim or an explicit low-confidence result.
 if(final&&allowed&&(certainty===null||certainty>=.55)&&binding.reply(value,true))return;
 const input=binding.compose();
 if(input)input.value=value;
 say(final?'Панда услышала: '+value+' Проверь текст и нажми «Отправить».':'Проверь, что услышала панда, и нажми «Отправить».');
}
function startNative(){
 if(native){native.stop?.();return;}
 const R=window.SpeechRecognition||window.webkitSpeechRecognition;
 if(!R){fail('В этом браузере нет распознавания. Можно включить распознавание на устройстве.');return;}
 binding.stopPanda();clearScale();offer=false;paint();
 try{
  const rec=new R(),s={rec,interim:'',settled:false};
  native=s;rec.lang='zh-CN';rec.interimResults=true;rec.maxAlternatives=3;
  const valid=()=>native===s&&canTalk();
  function end(message,recover=false){
   if(!valid()||s.settled)return;
   const pending=s.interim;stopNative();
   if(pending)result(pending,null,null,false);else fail(message,recover);
  }
  rec.onresult=e=>{
   if(!valid())return;
   const first=e.results?.[e.resultIndex??0],best=first?.[0];if(!best?.transcript)return;
   if(first.isFinal===false){s.interim=best.transcript;say('Слышу: '+s.interim);return;}
   s.settled=true;stopNative();
   result(best.transcript,Number.isFinite(best.confidence)&&best.confidence>0?best.confidence:null);
  };
  const noSpeech='Не услышал ответ. Нажми «Говорить», чтобы попробовать снова.';
  function waitForFinal(delay,message){
   if(!valid())return;
   clearTimer();nativeTimer=setTimeout(()=>end(message),delay);
  }
  s.stop=()=>{
   if(!valid()||s.stopping)return;
   s.stopping=true;say('Разбираю ответ…');waitForFinal(2200,noSpeech);
   try{rec.stop()}catch{end('Не удалось завершить запись. Попробуй ещё раз.')}
  };
  rec.onnomatch=()=>end(noSpeech);
  rec.onerror=e=>end(e.error==='no-speech'?noSpeech:(e.error==='not-allowed'||e.error==='service-not-allowed')?'Нет доступа к микрофону. Разреши его в Chrome или напиши ответ.':'Распознавание недоступно. Попробуй ещё раз или напиши ответ.',!['no-speech','not-allowed','service-not-allowed'].includes(e.error));
  rec.onend=()=>waitForFinal(2000,noSpeech);
  rec.start();
  if(valid()){micState(true);say('Слушаю. Скажи ответ по-китайски.');nativeTimer=setTimeout(s.stop,11500);}
 }catch{stopNative();fail('Микрофон не запустился. Проверь разрешение в Chrome.');}
}
async function toggleLocal(){
 if(localMode==='loading'||!canTalk()||localTask||native)return;
 if(localMode==='on'){localMode='off';say('Обычное распознавание включено.');paint();return;}
 localMode='loading';paint();say('Загружаю бесплатное распознавание для устройства…');
 const token=version;
 try{await (await module()).prepareBeginnerReserve();
  if(token!==version||!canTalk())return;
  localMode='on';offer=false;say('Распознавание на устройстве включено. Скажи фразу и нажми «Стоп».');
 }catch{if(token!==version||!canTalk())return;localMode='error';offer=true;say('Не удалось загрузить модель. Можно повторить или написать.');}
 paint();
}
async function startLocal(toneOnly=false){
 if(localTask){localTask.capture?.stop();return;}
 stopNative();binding.stopPanda();
 const selected=primer;clearScale();
 if(toneOnly){if(!selected)return;primer=selected;reference(selected,{recording:true});}
 offer=false;paint();
 const task={capture:null};localTask=task;
 try{
  const m=await module();if(localTask!==task||!canTalk())return;
  task.capture=m.recordBeginnerReserve();
  const ready=await task.capture.ready;
  if(localTask!==task||!canTalk())return;
  if(!ready){localTask=null;micState(false);if(toneOnly)reference(selected);fail('Не удалось открыть микрофон. Проверь разрешение в браузере.');return;}
  micState(true);
  say(toneOnly?'Повтори «'+selected+'» и нажми «Стоп».':'Слушаю на устройстве. После фразы нажми «Стоп».');
  let timer=0;if(toneOnly)timer=setTimeout(()=>task.capture.stop(),5500);
  let blob;try{blob=await task.capture.result;}finally{clearTimeout(timer);}
  if(localTask!==task||!canTalk())return;
  micState(false);
  if(toneOnly){localTask=null;analyze(blob,selected);say('Запись принята.');return;}
  say('Разбираю запись на устройстве…');
  const text=await m.transcribeBeginnerReserve(blob);
  if(localTask!==task||!canTalk())return;
  localTask=null;
  if(!text){fail('Не удалось разобрать слова. Можно попробовать снова или написать ответ.');return;}
  result(text,null,blob);
 }catch{
  if(localTask!==task)return;
  stopTask();if(toneOnly)reference(selected);fail('Не удалось обработать запись. Можно написать ответ.');
 }
}
async function analyze(blob,text){
 const token=++version;
 cleanWorker();reference(text,{processing:true});
 try{
  const Context=window.OfflineAudioContext||window.webkitOfflineAudioContext;
  if(!blob?.size||!Context)throw Error('empty');
  const decoded=await new Context(1,1,16000).decodeAudioData(await blob.arrayBuffer());
  if(token!==version||!canTalk())return;
  if(decoded.duration<.18||decoded.duration>12)throw Error('unsupported');
  const samples=Float32Array.from(decoded.getChannelData(0));
  const w=new Worker(new URL('./panda-street-call-tone-worker-v1.mjs?v=1',import.meta.url),{type:'module'});
  worker=w;
  function complete(data){
   if(token!==version||worker!==w)return;
   cleanWorker();if(!canTalk())return;
   reference(text,{actual:data?.status==='measured'?data:null,unavailable:data?.status!=='measured'});
  }
  w.onmessage=e=>complete(e.data);w.onerror=()=>complete(null);workerTimer=setTimeout(()=>complete(null),16000);
  w.postMessage({text,sampleRate:decoded.sampleRate,samples,reviewedTarget:targetFor(text,true)},[samples.buffer]);
 }catch{if(token===version&&canTalk())reference(text,{unavailable:true});}
}
function spark(values,width=46,height=18,dash=false){
 const xmlns='http://www.w3.org/2000/svg',svg=document.createElementNS(xmlns,'svg');svg.setAttribute('viewBox','0 0 '+width+' '+height);svg.setAttribute('aria-hidden','true');
 const points=Array.isArray(values)?values:[];if(points.length<2)return svg;
 let path='',prior=false;
 points.forEach((v,i)=>{const pair=Array.isArray(v),y=pair?v[1]:v;if(!Number.isFinite(y)){prior=false;return;}
  const x=pair?v[0]:i/(points.length-1);path+=(prior?' L':' M')+(2+clamp01(x)*(width-4)).toFixed(1)+' '+(height/2-Math.max(-1,Math.min(1,y/(pair?10:4)))*(height/2-2)).toFixed(1);prior=true;
 });
 const line=document.createElementNS(xmlns,'path');line.setAttribute('d',path);line.setAttribute('fill','none');line.setAttribute('stroke',dash?'#b9bdcb':'#ffc565');line.setAttribute('stroke-width',dash?'1.15':'1.8');if(dash)line.setAttribute('stroke-dasharray','2.3 2');svg.append(line);return svg;
}
const clamp01=n=>Math.max(0,Math.min(1,n));
function paint(){
 const panel=q('.street-tone-panel');
 if(panel){
  panel.hidden=!scale;panel.replaceChildren();
  if(scale){
   const {actual,unavailable,processing,recording,syllables,phrase}=scale;
   const row=el('div','street-tone-head');
   let title=actual?'Твой голос · '+phrase:syllables.length?'Тоны образца · '+phrase:'Шкала тонов · '+phrase;
   if(recording)title='Записываю голос…';else if(processing)title='Строю график голоса…';
   row.append(el('strong','',title));
   if(!processing&&!recording&&primer){
    const again=el('button','street-tone-repeat','Записать тоны');again.type='button';again.dataset.callToneRecord='';row.append(again);
   }
   panel.append(row);
   if(actual?.pitch?.length)panel.append(spark(actual.pitch,240,23));
   if(syllables.length&&syllables.length<=8&&!processing&&!recording){
    const cells=el('div','street-tone-cells');cells.style.setProperty('--tone-count',String(syllables.length));
    const measured=actual?.syllables?.length===syllables.length?actual.syllables:null;
    syllables.forEach((s,i)=>{
     const cell=el('span','street-tone-cell');
     const t=s.expected===null?'контекст':s.expected===0?'0':s.lexical!==s.expected?s.lexical+' → '+s.expected:String(s.expected);
     cell.append(el('b','',s.han+' '+s.py),el('small','',t),spark(measured?.[i]?.shape||callToneGuide(s,i,syllables.length),46,16,!measured));
     cells.append(cell);
    });
    panel.append(cells);
   }
   if(!processing&&!recording)panel.append(el('small','street-tone-note',actual?(actual.pitch?.length?'Сплошная линия: голос. Пунктир: образец, не оценка.':'Линия голоса по слогам приблизительная. Без оценки.'):unavailable?'Не удалось выделить голос. Можно записать ещё раз.':'Образец, не оценка твоего голоса.'));
  }
 }
 for(const button of binding?.root.querySelectorAll('[data-call-local]')||[]){
  button.disabled=localMode==='loading';
  button.textContent=localMode==='on'?'Вернуться к браузерному вводу':localMode==='loading'?'Загружаю…':'Распознать на устройстве (~38 МБ)';
  if(button.classList.contains('street-call-local-quick'))button.hidden=!offer||localMode==='on';
 }
}
window.PandaStreetSpeech=Object.freeze({
 connect(options){binding=options;paint();},
 mic(){if(!canTalk()||localMode==='loading')return;if(localMode==='on'||localTask)startLocal();else startNative();},
 tones(){if(canTalk()&&primer&&!localTask&&!native&&localMode!=='loading')startLocal(true);},
 toggleLocal,paint,reset
});

// Street HSK2 lesson 1 keeps its own scenario and form. Prepare its existing
// composer in capture phase before the lesson focuses the textarea.
document.addEventListener('click',event=>{
 const button=event.target.closest?.('button[data-call-write]');
 const app=button?.closest('.app[data-lesson="street1"][data-call-phase="active"]');
 const field=app?.querySelector('#street-call-answer');
 if(field)focusStreetComposer(app,field);
},{capture:true});
