import {createGrammarExplanation} from './panda-grammar-russian-explanation-v1.mjs?v=2';
import {openPandaGrammarCoach} from './panda-ai-grammar-coach-v1.mjs?v=grammar-market-v1';
import {movementThreshold,toneAdvice} from './panda-call-tone-advice.mjs';
import {pitchPaths,callVoicePitchSvg} from './panda-call-pitch-path.mjs?v=syllable-tone-v2';
import {courseHintsFor} from './panda-go-call-hints-v1.mjs?v=hsk1-tone-bank-dec16';
import {resolveLessonCall,lessonCallQuestions,acceptsLessonReply,isLessonCallQuestion} from './panda-ai-lesson-call-v1.mjs?v=adaptive-noise-v1';
import {callToneTarget,callToneGuide} from './panda-ai-call-tone-targets-v1.mjs?v=syllable-tone-v2';
// Explicit classic call pilot. Existing Panda Brain and ASR remain the source of truth.
import {classicHintsFor,guidedHsk1HintsFor} from './panda-ai-classic-hints-v2.mjs?v=blue-tone-fragments-dec16';
import {createCallRinger} from './panda-ai-call-ringer-v1.mjs?v=2';
import {applyApprovedCallLayout,focusCallComposer} from './panda-ai-call-reference-v3.mjs?v=travel-tones-v3';
const params=new URLSearchParams(location.search);
const route=resolveLessonCall(location.search);
const scene=params.get('scene');
const recipientLesson=scene==='family'&&params.get('lessonFlow')==='family';
const sceneTitle=scene==='market'?'На рынке':scene==='family'?(recipientLesson?'Семья: кому ты звонишь?':'Знакомство: семья'):scene==='travel'?'Разговор о поездках':null;
const hsk2=route?.level===2;
const hsk1=route?.level===1;
const guidedHsk1Questions=hsk1&&route.kind==='guided'?lessonCallQuestions(route):[];
const acceptedGuidedHints=question=>guidedHsk1HintsFor(question.hanzi).filter(item=>acceptsLessonReply(question,item.zh));
const guidedHsk1Replies=guidedHsk1Questions.flatMap(acceptedGuidedHints);
const replyKey=value=>String(value??'').normalize('NFKC').replace(/[\p{P}\s]/gu,'');
const tonePilot=!!route&&params.get('tone')!=='0';
const incomingPauseMs=1750;
if(route)mount();
function selectLessonVoiceEvidence(result,heard,learnerGuide,promptGuide){
 const heardKey=replyKey(heard);
 const sample=heardKey?learnerGuide:promptGuide;
 const exact=!!(heardKey&&sample&&result.status==='measured'&&!result.provisional&&replyKey(result.phrase)===heardKey&&replyKey(sample.zh)===heardKey&&result.syllables?.length===sample.syllables.length);
 const syllables=sample?.syllables.map((s,i)=>{
  const measured=result.syllables?.[i];
  if(!exact||measured?.han!==s.han)return null;
  if(Array.isArray(measured.trace)&&measured.trace.filter(p=>Array.isArray(p)&&Number.isFinite(p[0])&&Number.isFinite(p[1])).length>=3&&Array.isArray(measured.shape)&&measured.shape.length===5&&Number.isFinite(measured.shape[0])&&Number.isFinite(measured.shape[4])&&measured.shape.filter(Number.isFinite).length>=4)return {...measured,displayTrace:measured.trace};
  if(Array.isArray(measured.trace)&&measured.trace.filter(p=>Array.isArray(p)&&Number.isFinite(p[0])&&Number.isFinite(p[1])).length>=3)return {...measured,shape:measured.trace,displayTrace:measured.trace,traceOnly:true,grade:'uncertain'};
  return null;
 })||[];
 return {sample,syllables};
}
async function mount(){
 const art='./assets/panda-ai-call-art-20261203/';
 const fullTravel=scene==='travel'&&params.get('lessonFlow')==='travel';
 const fullScenario=(scene==='family'||scene==='market')&&params.get('lessonFlow')===scene;
 const back=fullScenario?'./panda-grammar-'+scene+'.html?step=practice':fullTravel?'./panda-grammar-travel.html?step=practice':sceneTitle?'./panda-grammar-lessons.html':route.back;
 const embedded=params.get('embed')==='go-lesson-step'&&window.parent!==window;
 const manualEntry=embedded&&hsk2&&(params.get('from')==='hsk2-about-me'||params.get('entry')==='hsk2-sequential')&&params.get('start')==='manual';
 const root=document.createElement('section');root.id='pg-classic-call';root.dataset.phase='incoming';root.dataset.tonePilot=String(tonePilot);
 if(hsk1)root.setAttribute('data-course-tone-layout','');
 if(tonePilot)root.setAttribute('data-first-lesson-tone-pilot','');
 root.setAttribute('aria-label','Разговорный звонок Panda AI');
 root.innerHTML=`
 <div class="pgc-screen"><div class="pgc-ground" aria-hidden="true"></div>
 <header class="pgc-header"><button type="button" class="pgc-back" aria-label="Вернуться в урок">←</button><div><strong>PANDA AI</strong><small>Разговорный тренажёр китайского</small></div><button type="button" class="pgc-settings" aria-label="Настройки">⚙</button></header>
 <div class="pgc-incoming"><img class="pgc-hero" src="${art}incoming-hero.webp" alt="Розовая панда в наушниках"><div class="pgc-incoming-symbol" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M7 3H4a2 2 0 0 0-2 2c1 9 8 16 17 17a2 2 0 0 0 2-2v-3l-5-3-2 2a13 13 0 0 1-6-6l2-2-3-5Z"/></svg></div><h1>Panda AI звонит…</h1><p>Входящий звонок</p><p class="pgc-ready" role="status">Подключаю тренажёр…</p><button class="pgc-enable-ring" type="button" hidden disabled aria-hidden="true"></button><p class="pgc-ring-status" role="status" hidden></p>
 <div class="pgc-calls"><button type="button" class="pgc-round pgc-decline"><img src="${art}decline.webp" alt=""><span>Отклонить</span></button><button type="button" class="pgc-round pgc-answer" disabled><img src="${art}answer.webp" alt=""><span>Ответить</span></button></div></div>
 <div class="pgc-active" hidden>
 <div class="pgc-badges"><b>${recipientLesson?'PANDA GO':'HSK'+(hsk2?2:1)}</b><span>${recipientLesson?'Семья · 给':'Урок '+route.lesson+' · '+route.title}</span></div>
 <div class="pgc-timer"><span aria-hidden="true">🎙</span><time>00:00</time></div><div class="pgc-phase" role="status">Панда готова</div>
 <img class="pgc-hero" src="${art}incoming-hero.webp" alt="Та же панда, что на экране входящего звонка">
 <div class="pgc-question" aria-live="polite" aria-atomic="true"><strong lang="zh-CN" class="pgc-zh"></strong><span class="pgc-py"></span><span class="pgc-ru"></span><small class="pgc-missing" hidden>Для этой фразы пока нет MP3</small></div>
 <div class="pgc-actions" role="group" aria-label="Помощь в разговоре"><button type="button" class="pgc-pinyin-toggle" aria-pressed="true" aria-label="Пиньинь"><i aria-hidden="true">ā</i><span>Пиньинь</span></button><button type="button" class="pgc-translation-toggle" aria-pressed="true" aria-label="Перевод"><i aria-hidden="true">文</i><span>Перевод</span></button><button type="button" class="pgc-repeat" aria-label="Повторить"><i aria-hidden="true">↻</i><span>Повторить</span></button><button type="button" class="pgc-hint" aria-label="Подсказка и примеры" aria-haspopup="dialog"><i aria-hidden="true">💡</i><span>Подсказка</span></button><button type="button" class="pgc-speed" aria-label="Скорость 1×"><i aria-hidden="true">◴</i><span>Скорость 1×</span></button></div>
 <div class="pgc-calls"><button type="button" class="pgc-round pgc-speak"><img src="${art}speak.webp" alt=""><span>Говорить</span></button><button type="button" class="pgc-round pgc-speaker" aria-label="Выключить громкую связь" aria-pressed="true"><span class="pgc-speaker-disk" aria-hidden="true">🔊</span><span>Динамик</span></button><button type="button" class="pgc-round pgc-hangup"><img src="${art}hangup.webp" alt=""><span>Завершить</span></button></div>
 <details class="pgc-text"><summary>Ответить текстом / помощь</summary><form><input maxlength="160" lang="zh-CN" aria-label="Ответ по-китайски" placeholder="Напиши по-китайски…"><button type="submit">Отправить</button></form><p class="pgc-voice-transcript" aria-live="polite"></p><p class="pgc-status" role="status"></p><p class="pgc-feedback"></p></details><p class="pgc-own-line" hidden aria-live="polite" style="margin:3px 0;overflow-wrap:anywhere;color:#ffe1a0"></p><div class="pgc-tone-summary" hidden aria-live="polite"></div>
 </div>
 <p class="pgc-art-warning" hidden>Тестовый экран: графика ещё не импортирована.</p>
 <img class="pgc-wave" src="${art}wave.webp" alt="">
 </div>
 <dialog class="pgc-options"><h2>Настройки разговора</h2><label><input type="checkbox" class="pgc-ring-enabled" checked> Мелодия звонка</label><label><input type="checkbox" class="pgc-vibrate-enabled" checked> Вибрация</label><button type="button" class="pgc-output-select" hidden>Выбрать аудиовыход устройства</button><p>Пиньинь и перевод включаются отдельно кнопками под репликой.</p><label class="pgc-tone-setting" ${tonePilot?'':'hidden'}><input type="checkbox" class="pgc-tone-enabled" checked> Показывать график голоса</label><p>Контуры голоса измеряются локально. Оценка правильности тонов пока не подтверждена.</p><button type="button" class="pgc-close">Готово</button></dialog>
 <style>#pg-classic-call .pgc-hint-sample{width:100%;min-width:0;display:grid;gap:5px;text-align:left;padding:3px;border:0;border-radius:10px;background:transparent;color:inherit;font:inherit}#pg-classic-call button.pgc-hint-sample{cursor:pointer;min-height:44px}#pg-classic-call button.pgc-hint-sample:active{background:#ffe39222}#pg-classic-call button.pgc-hint-sample:focus-visible{outline:2px solid #ffe392}#pg-classic-call .pgc-hint-unavailable{opacity:.75}</style><dialog class="pgc-hints" aria-label="Подсказка и примеры"><div class="pgc-sheet-grip" aria-hidden="true"></div><h2>💡 Подсказки и примеры</h2><p class="pgc-hint-body"></p><div class="pgc-hint-switches"><label><input type="checkbox" class="pgc-hint-py" checked> Пиньинь</label><label><input type="checkbox" class="pgc-hint-ru" checked> Перевод</label></div><div class="pgc-hint-levels" role="group" aria-label="Сложность примеров"><button type="button" data-level="all" aria-pressed="true">Все</button><button type="button" data-level="Простой" aria-pressed="false">Простые</button><button type="button" data-level="more" aria-pressed="false">Сложнее</button></div><div class="pgc-examples" tabindex="0" aria-label="Примеры от простого к сложному"></div><p class="pgc-hint-status" role="status"></p><div class="pgc-hint-footer"><button type="button" class="pgc-hint-write">Написать свой ответ</button><button type="button" class="pgc-close">Готов говорить</button></div></dialog>`;
 const compact=document.createElement('style');compact.textContent='#pg-classic-call[data-course-tone-layout] .pgc-tone-student-row .pgc-tone-cell{display:block;padding-block:1px} #pg-classic-call[data-course-tone-layout] .pgc-tone-student-row .pgc-tone-cell svg{height:14px;display:block;width:100%} #pg-classic-call[data-course-tone-layout] .pgc-tone-student-row .pgc-tone-cell [hidden]{display:none!important}';compact.textContent+=' #pg-classic-call[data-course-tone-layout] .pgc-tone-summary .pgc-simple-tone-cell{grid-template-rows:auto auto 27px!important;padding:2px 3px!important} #pg-classic-call[data-course-tone-layout] .pgc-tone-summary .pgc-simple-tone-cell svg{height:27px!important;width:100%;display:block} #pg-classic-call[data-course-tone-layout] .pgc-tone-summary .pgc-simple-tone-voice{font-size:11px;color:#80dfdf;min-height:24px!important} #pg-classic-call .pgc-tone-detail .pgc-simple-tone-cell svg{height:40px;width:100%}';compact.textContent+=' #pg-classic-call[data-first-lesson-tone-pilot] .pgc-tone-compare-hanzi{font-size:clamp(23px,6vw,30px);line-height:1.15} #pg-classic-call[data-first-lesson-tone-pilot] .pgc-tone-compare-pinyin{font-size:11px;white-space:normal;overflow-wrap:anywhere} #pg-classic-call[data-first-lesson-tone-pilot] .pgc-tone-compare-card svg{height:64px} #pg-classic-call[data-first-lesson-tone-pilot] .pgc-tone-compare-card path{stroke-width:3.6} #pg-classic-call[data-first-lesson-tone-pilot] .pgc-tone-compare-grid{stroke-width:.8!important}';compact.textContent+=' #pg-classic-call .pgc-tone-syllable-audio{min-height:24px;width:100%;border:0;background:transparent;color:#aef0ca;font-size:12px} #pg-classic-call .pgc-tone-detail .pgc-tone-compare-card svg{height:84px!important}';document.head.append(compact);
 if(!document.getElementById('panda-call-css')){const css=document.createElement('link');css.rel='stylesheet';css.href='./assets/panda-ai-call-pilot-v1.css?v=write-action-dec16';document.head.append(css);}
 const q=s=>root.querySelector(s),bridge=()=>window.PandaApprovedBridge337;
 let ringStarted=false,ringSound='pending',ringVibration='pending',acceptTimer=0,accepted=false;
 const showRingStatus=()=>{
  root.dataset.ringSound=ringSound;root.dataset.ringVibration=ringVibration;
  if(root.dataset.phase!=='incoming'){q('.pgc-ring-status').textContent='';return}
  q('.pgc-ring-status').classList.toggle('pgc-ring-ok',ringStarted&&ringSound==='running'&&ringVibration!=='blocked');
  q('.pgc-ring-status').textContent=ringStarted?[
   ringSound==='running'?'Мелодия включена':ringSound==='blocked'?'Браузер блокирует звук':ringSound==='off'?'Мелодия выключена':'',
   ringVibration==='accepted'?'Вибрация запрошена':ringVibration==='blocked'?'Вибрация недоступна на этом устройстве':ringVibration==='off'?'Вибрация выключена':''
  ].filter(Boolean).join(' · '):'Коснись кнопки, чтобы браузер разрешил звук и вибрацию.';
 };
 const ringer=createCallRinger({
  soundEnabled:()=>q('.pgc-ring-enabled').checked,
  vibrationEnabled:()=>q('.pgc-vibrate-enabled').checked,
  onBlocked:blocked=>{ringSound=!q('.pgc-ring-enabled').checked?'off':blocked?'blocked':'running';showRingStatus()},
  onVibration:ok=>{ringVibration=ok===null?'off':ok?'accepted':'blocked';showRingStatus()},
  onStop:()=>{root.dataset.ringing='false'}
 });
 function beginRinging(){
  if(manualEntry)return;
  ringStarted=true;root.dataset.ringing='true';ringSound='pending';ringVibration='pending';
  q('.pgc-enable-ring').hidden=true;ringer.start();root.dataset.ringing='true';showRingStatus();refresh();
 }
 const signal=action=>parent.postMessage({type:'panda-go-lesson-call',action},location.origin);
 const ret=action=>{clearTimeout(acceptTimer);acceptTimer=0;ringer.stop();bridge()?.callPilot?.hangup();if(embedded)signal(action);else location.assign(back)};
 root.querySelectorAll('img').forEach(img=>img.addEventListener('error',()=>{img.hidden=true;q('.pgc-art-warning').hidden=false;}));
 document.body.append(root);document.documentElement.dataset.classicCall='true';
 if(sceneTitle){
  root.dataset.grammarScene=scene;
  const sceneStyle=document.createElement('style');
  sceneStyle.textContent=`
   #pg-classic-call[data-grammar-scene] .pgc-incoming .pgc-incoming-symbol{display:none}
   #pg-classic-call[data-grammar-scene] .pgc-incoming h1{display:grid!important;place-content:center;background:#111d2c!important;color:#fff3db!important;font-size:clamp(16px,4.4vw,26px)!important;line-height:1.1!important;text-align:center;text-wrap:balance}
   #pg-classic-call[data-grammar-scene] .pgc-incoming>p:first-of-type{display:grid!important;place-content:center;background:#111d2c!important;color:#e1c188!important;font-size:clamp(11px,3.1vw,15px)!important;text-align:center;white-space:nowrap}
   #pg-classic-call[data-grammar-scene] .pgc-incoming .pgc-round{display:grid!important;place-content:center;border:1px solid #c4a068!important;border-radius:20px!important;background:#18283c!important;color:#fff3db!important;font-size:clamp(11px,3.2vw,17px)!important}
   #pg-classic-call[data-grammar-scene] .pgc-incoming .pgc-answer{background:#1a4e38!important;border-color:#7fb28e!important}
   #pg-classic-call[data-grammar-scene] .pgc-incoming .pgc-round>span{visibility:visible!important;font-size:inherit!important;line-height:1.15!important;text-align:center;width:auto!important;position:static!important}
   #pg-classic-call[data-grammar-scene] .pgc-incoming .pgc-round>img{display:none!important}
  `;
  if(scene==='travel')sceneStyle.textContent+=`
   #pg-classic-call[data-grammar-scene="travel"][data-phase="active"] .pgc-unified-response{
    justify-content:flex-start!important;overflow:clip!important;overscroll-behavior:none;touch-action:manipulation;
   }
   #pg-classic-call[data-grammar-scene="travel"][data-phase="active"] .pgc-active .pgc-full-sky{background-image:none!important;background-color:#0b141f}
   #pg-classic-call[data-grammar-scene="travel"][data-phase="active"] .pgc-hero .pgc-native-portrait{object-fit:contain!important}
   #pg-classic-call[data-grammar-scene="travel"] .pgc-unified-response > :is(.pgc-status,.pgc-feedback,.pgc-own-line,.pgc-voice-transcript){margin:0!important;font-size:11px!important;line-height:1.16!important}
   #pg-classic-call[data-grammar-scene="travel"] .pgc-unified-response > :is(.pgc-status,.pgc-feedback,.pgc-own-line,.pgc-voice-transcript):not([hidden]):not(:empty){display:-webkit-box!important;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}
   #pg-classic-call[data-grammar-scene="travel"] .pgc-unified-response .pgc-tone-compare-card svg{height:48px}
   #pg-classic-call[data-grammar-scene="travel"] .pgc-unified-response .pgc-tone-separate .pgc-phrase-pitch svg{height:24px}
   #pg-classic-call[data-grammar-scene="travel"] .pgc-unified-response .pgc-tone-inline-note{font-size:9px;line-height:1.12;margin:1px 0}
   #pg-classic-call[data-grammar-scene="travel"] .pgc-unified-response .pgc-grammar-explanation{margin:0}
   #pg-classic-call[data-grammar-scene="travel"] .pgc-response-toolbar .pgc-grammar-explanation{flex:1}
   #pg-classic-call[data-grammar-scene="travel"] .pgc-call-tool-pane .pgc-voice-draft-actions{position:static!important;inset:auto!important;width:100%!important;margin:4px 0;padding:0;background:transparent}
   #pg-classic-call[data-grammar-scene="travel"] .pgc-call-tool-pane .pgc-voice-draft-actions button{min-height:44px}

   #pg-classic-call[data-grammar-scene="travel"] .pgc-unified-response .pgc-grammar-explanation summary{padding:4px 8px}
   #pg-classic-call[data-grammar-scene="travel"] .pgc-unified-response > .pgc-tone-summary{order:5!important}
   #pg-classic-call[data-grammar-scene="travel"] .pgc-travel-tone-row{display:grid;grid-template-columns:74px minmax(0,1fr);align-items:center;min-height:42px;gap:5px;margin:2px 0;background:#15253a;border:1px solid #31506d;border-radius:7px;padding:2px 4px;text-align:left}
   #pg-classic-call[data-grammar-scene="travel"] .pgc-travel-tone-label{font-size:12px;font-weight:750;color:#dfeeff;line-height:1.12}
   #pg-classic-call[data-grammar-scene="travel"] .pgc-travel-guide{display:flex;justify-content:stretch;gap:2px}
   #pg-classic-call[data-grammar-scene="travel"] .pgc-travel-guide span{flex:1;min-width:0;text-align:center;font-size:13px;line-height:1;color:#c5f5df}
   #pg-classic-call[data-grammar-scene="travel"] .pgc-travel-guide svg{display:block;width:100%;height:25px}
   #pg-classic-call[data-grammar-scene="travel"] .pgc-travel-tone-row .pgc-phrase-pitch {margin:0!important}
   #pg-classic-call[data-grammar-scene="travel"] .pgc-travel-tone-row .pgc-phrase-pitch svg{display:block;width:100%;height:35px}
   #pg-classic-call[data-grammar-scene="travel"] .pgc-travel-tone-row [data-voice-message]{font-size:11px;color:#b3d8fb;line-height:1.1}

   #pg-classic-call .pgc-travel-explanation{box-sizing:border-box;width:min(90vw,380px);margin:auto;padding:16px;border:1px solid #b99a5e;border-radius:16px;background:#101e32;color:#fff;font:15px/1.4 system-ui}
   #pg-classic-call .pgc-travel-explanation::backdrop{background:#020912b8}
   #pg-classic-call .pgc-travel-explanation button{min-height:38px;padding:4px 12px;border-radius:8px;background:#253951;color:#fff3dc;border:1px solid #a58353}
  `;
  root.append(sceneStyle);
  q('.pgc-incoming h1').textContent=sceneTitle;
  q('.pgc-incoming > p').textContent='Разговорный урок Panda AI';
  q('.pgc-answer').setAttribute('aria-label','Начать разговор');
  q('.pgc-answer span').textContent='Начать разговор';
  q('.pgc-decline').setAttribute('aria-label','К урокам');
  q('.pgc-decline span').textContent='К урокам';
  q('.pgc-back').setAttribute('aria-label','К урокам');
  root.querySelector('.pgc-tone-enabled').checked=tonePilot;
 }

 if(manualEntry){
  root.dataset.phase='active';
  root.dataset.manualReady='true';
  q('.pgc-incoming').hidden=true;
  q('.pgc-active').hidden=false;
  q('.pgc-speak').disabled=true;
  q('.pgc-phase').textContent='Разговор ещё не начался';
  q('.pgc-ru').textContent='Нажми «Говорить», чтобы начать';
  q('.pgc-status').textContent='';
 }
 applyApprovedCallLayout(root);
 q('.pgc-back').onclick=()=>ret('back');q('.pgc-decline').onclick=()=>ret(embedded&&!manualEntry&&params.get('from')!=='hsk2-about-me'?'back':'skip');q('.pgc-hangup').onclick=()=>ret('hangup');
 if(embedded&&!manualEntry&&params.get('from')!=='hsk2-about-me'){
  const goBack=document.createElement('button');
  goBack.type='button';goBack.className='pgc-go-back';goBack.textContent='← К уроку';
  goBack.style.cssText='position:absolute;top:max(8px,env(safe-area-inset-top));left:10px;z-index:12;min-height:40px;padding:4px 12px;border:1px solid #b89458;border-radius:20px;background:#141a26;color:#fff3d9;font:600 13px system-ui;';
  goBack.onclick=()=>ret('back');q('.pgc-incoming').append(goBack);
  const skip=document.createElement('button');
  skip.type='button';skip.className='pgc-go-skip';skip.textContent='Пропустить и продолжить';
  skip.style.cssText='position:absolute;bottom:max(8px,env(safe-area-inset-bottom));left:50%;transform:translateX(-50%);z-index:12;min-height:40px;min-width:190px;padding:4px 10px;border:0;border-radius:12px;background:#141a26;color:#fff3d9;font:600 13px system-ui;';
  skip.onclick=()=>ret('skip');q('.pgc-incoming').append(skip);
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!root.querySelector('dialog[open]'))ret('back')});
 }
 if(embedded)signal('ready');
 if(hsk1){
  const html=document.documentElement,cover=document.getElementById('call-start-cover');
  const publish=()=>{
   if(root.dataset.referenceArt==='ready'){
    html.classList.add('panda-call-presented');watch.disconnect();
   }else if(root.dataset.referenceArt==='error'&&cover){
    cover.querySelector('p').textContent='Не удалось загрузить оформление. Можно вернуться в урок и открыть звонок заново.';
    const backButton=document.createElement('button');backButton.textContent='К уроку';backButton.onclick=()=>ret('back');cover.append(backButton);watch.disconnect();
   }
  };
  const watch=new MutationObserver(publish);watch.observe(root,{attributes:true,attributeFilter:['data-reference-art']});publish();
 }
 const options=q('.pgc-options'),hints=q('.pgc-hints');
 const tonePanel=q('.pgc-tone-summary');let toneKey='',expandedToneId=null;
 const draftRow=document.createElement('div');draftRow.className='pgc-voice-draft-actions';draftRow.hidden=true;
 const confirmVoice=document.createElement('button'),editVoice=document.createElement('button');
 for(const button of [confirmVoice,editVoice])button.type='button';
 confirmVoice.className='pgc-voice-confirm';editVoice.textContent='Изменить';
 draftRow.append(confirmVoice,editVoice);
 const responseTools=q('.pgc-response-toolbar')||q('.pgc-active');
 const standardCourse=location.pathname.endsWith('/panda-voice-pilot.html');
 const writeMain=standardCourse?document.createElement('button'):null;
 if(writeMain){
  writeMain.type='button';writeMain.className='pgc-text-main';writeMain.textContent='Ответить текстом';
  writeMain.setAttribute('aria-controls','pgc-call-composer');writeMain.disabled=true;
  q('.pgc-text').id='pgc-call-composer';
  q('.pgc-speak').after(writeMain);
  writeMain.onclick=()=>{
   const p=bridge()?.callPilot;
   if(p?.canRestartLesson?.()){
    pauseListening();closeComposer();
    if(p.restartLesson?.()){
     const input=q('.pgc-text input'),echo=q('.pgc-own-line');
     input.value='';echo.textContent='';echo.hidden=true;
    }
    refresh();return;
   }
   if(p?.speechDraft?.()?.kind==='travel'){pauseListening();editVoice.click();refresh();return;}
   pauseListening();focusCallComposer(q('.pgc-text'));refresh();
  };
 }

 if(standardCourse)root.dataset.fixedToneDock='true';
 responseTools.append(draftRow);
 const handsFreeButton=document.createElement('button');handsFreeButton.type='button';handsFreeButton.className='pgc-hands-free';handsFreeButton.hidden=true;handsFreeButton.setAttribute('aria-pressed','false');
 if(standardCourse)responseTools.append(handsFreeButton);
 const grammarButton=document.createElement('button'),referenceButton=document.createElement('button');
 grammarButton.className='pgc-grammar-menu';grammarButton.textContent='На рынке';
 referenceButton.className='pgc-grammar-menu pgc-grammar-reference';referenceButton.textContent='Справочник';
 const grammarExit=document.createElement('button');
 grammarExit.type='button';grammarExit.className='pgc-tone-guide-note';grammarExit.textContent=sceneTitle?'К урокам':'Вернуться к звонку';grammarExit.hidden=true;
 grammarExit.onclick=()=>{pauseListening();if(sceneTitle){ret('back');return;}bridge()?.exitGrammarDialogue();refresh();};
 q('.pgc-status').after(grammarExit);
 const narration=createGrammarExplanation({beforePlay:()=>{pauseListening();bridge()?.callPilot?.pause();closeComposer();}});
 const narrationStyle=document.createElement('style');
 narrationStyle.textContent=`
  #pg-classic-call .pgc-grammar-explanation[hidden]{display:none!important}
  #pg-classic-call .pgc-grammar-explanation{order:-3;margin:4px 1px;background:#172639;color:#f7ead5;border:1px solid #6c5b42;border-radius:10px;text-align:left;font:13px/1.35 system-ui;min-width:0}
  #pg-classic-call .pgc-grammar-explanation summary{cursor:pointer;padding:7px 9px;color:#f9d99e;font-weight:650}
  #pg-classic-call .pgc-grammar-explanation-body{padding:0 9px 8px}
  #pg-classic-call .pgc-grammar-explanation-body p{margin:4px 0 6px}
  #pg-classic-call .pgc-grammar-example{display:grid;gap:1px}
  #pg-classic-call .pgc-grammar-example span{color:#e3eaf5}
  #pg-classic-call .pgc-grammar-explanation-body button{display:block;min-height:34px;border:1px solid #a58353;border-radius:8px;padding:4px 8px;background:#253951;color:#fff3dc;font:inherit}
  #pg-classic-call .pgc-grammar-explanation-body small{display:block;color:#ffc997}
 `;
 root.append(narrationStyle);grammarExit.before(narration.details);
 if(scene==='travel'){
  const dialog=document.createElement('dialog');dialog.className='pgc-travel-explanation';dialog.setAttribute('aria-label','Объяснение по-русски');
  const copy=document.createElement('div'),close=document.createElement('button');close.type='button';close.textContent='Закрыть';close.onclick=()=>dialog.close();dialog.append(copy,close);root.append(dialog);
  const trigger=narration.details.querySelector('summary');trigger.setAttribute('aria-haspopup','dialog');
  trigger.addEventListener('click',event=>{
   if(!dialog.showModal)return;
   event.preventDefault();pauseListening();closeComposer();
   copy.replaceChildren(...Array.from(narration.details.querySelectorAll('.pgc-grammar-explanation-body > p'),p=>p.cloneNode(true)));
   if(!dialog.open)dialog.showModal();
  });
 }

 root.addEventListener('click',event=>{
  if(event.target.closest?.('button, summary')&&!narration.details.contains(event.target))narration.stop();
 },true);
 root.addEventListener('submit',narration.stop,true);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)narration.stop();});
 window.addEventListener('pagehide',narration.stop,{once:true});

 const prepareGrammarMenu=()=>{
  const b=bridge(),p=b?.callPilot;
  if(!p?.snapshot().connected||p.intro?.()==='greeting'||p.intro?.()==='transition')return null;
  pauseListening();p.pause?.();closeComposer();
  const openOptions=q('.pgc-options'),pane=q('.pgc-call-tool-pane'),menu=q('.pgc-settings');
  if(openOptions.open)openOptions.close();
  if(pane){pane.hidden=true;menu.setAttribute('aria-expanded','false');}
  return b;
 };
 grammarButton.type=referenceButton.type='button';
 referenceButton.setAttribute('aria-haspopup','dialog');
 grammarButton.onclick=()=>{const b=prepareGrammarMenu();if(b?.startGrammarDialogue('both'))refresh();};
 referenceButton.onclick=()=>{if(prepareGrammarMenu()){openPandaGrammarCoach({id:'reference-catalog'},q('.pgc-settings'));refresh();}};
 let handsFree=false,hasMicChoice=false,pendingListen=false,micTurn=0,listenTimer=0;
 function paintHandsFree(){
  handsFreeButton.hidden=!hasMicChoice;
  handsFreeButton.setAttribute('aria-pressed',String(handsFree));
  handsFreeButton.textContent=handsFree?'Микрофон включён':'Включить микрофон';
  handsFreeButton.setAttribute('aria-label',handsFree?'Поставить автопрослушивание на паузу':'Включить автопрослушивание');
 }
 function pauseListening(){
  clearTimeout(listenTimer);listenTimer=0;pendingListen=false;
  if(!handsFree)return;
  handsFree=false;paintHandsFree();bridge()?.callPilot?.cancelMic?.();
 }
 handsFreeButton.onclick=()=>{
  if(handsFree){pauseListening();refresh();return;}
  startHeldMic();
 };
 async function startHeldMic(){
  const p=bridge()?.callPilot;
  if(!p?.canHoldMic?.()||!accepted||handsFree)return;
  hasMicChoice=true;handsFree=true;paintHandsFree();
  const ready=bridge().mic(true);refresh();
  if(!await ready){if(handsFree&&!p.holdingMic?.()){handsFree=false;pendingListen=false;paintHandsFree();}refresh();return;}
  if(handsFree&&!bridge()?.snapshot().active)pendingListen=true;
  refresh();
 }
 function canRearm(){
  const b=bridge(),p=b?.callPilot,s=p?.snapshot();
  return !!(handsFree&&pendingListen&&accepted&&root.isConnected&&s?.connected&&!s.done&&!s.voiceBusy&&
   !document.hidden&&!p.voiceHelp?.()&&p.micReady?.()&&!b.snapshot().active&&!p.localProcessing?.()&&p.tone?.()?.status!=='recording'&&
   (!p.intro?.()||p.intro() === 'answer')&&!q('.pgc-text').open&&
   !document.querySelector('dialog[open]')&&(q('.pgc-call-tool-pane')?.hidden!==false));
 }
 function rearmWhenReady(p){
  if(!standardCourse)return;
  const turn=p.voiceTurn?.()??0;
  if(turn!==micTurn){micTurn=turn;if(handsFree)pendingListen=true;}
  if(!canRearm()){clearTimeout(listenTimer);listenTimer=0;return;}
  if(listenTimer)return;
  listenTimer=setTimeout(()=>{
   listenTimer=0;
   if(!canRearm())return;
   pendingListen=false;
   if(!bridge()?.callPilot?.autoMic?.()){handsFree=false;paintHandsFree();}
  },450);
 }
 const helpRow=document.createElement('div');helpRow.className='pgc-speaking-help';helpRow.hidden=true;
 const makeHelp=(text,cls)=>{const b=document.createElement('button');b.type='button';b.className=cls;b.textContent=text;helpRow.append(b);return b;};
 const retryVoice=makeHelp('Повторить','pgc-retry-voice'),writeVoice=makeHelp('Ответить текстом','pgc-write-voice'),finishVoice=makeHelp('Закончить фразу','pgc-finish-voice');
 if(standardCourse){
  q('.pgc-status').after(helpRow);
  retryVoice.onclick=()=>{bridge()?.callPilot?.retryVoice?.();refresh();};
  writeVoice.onclick=()=>{pauseListening();focusCallComposer(q('.pgc-text'));refresh();};
  finishVoice.onclick=()=>{bridge()?.callPilot?.finishVoice?.();refresh();};
 }
 const skipIntro=document.createElement('button');skipIntro.type='button';skipIntro.className='pgc-skip-intro';skipIntro.textContent='К заданию';skipIntro.hidden=true;
 if(standardCourse){responseTools.append(skipIntro);skipIntro.onclick=()=>{closeComposer();if(handsFree){bridge()?.callPilot?.retryVoice?.();pendingListen=true;}bridge()?.callPilot?.skipIntro?.();refresh();};}
 
 const draftCss=document.createElement('style');draftCss.textContent=`
 .pgc-voice-draft-actions[hidden],.pgc-skip-intro[hidden],.pgc-hands-free[hidden],.pgc-speaking-help[hidden],.pgc-speaking-help button[hidden]{display:none!important}
 #pg-classic-call .pgc-speaking-help{display:flex;flex-wrap:wrap;gap:4px;justify-content:center;flex:none;pointer-events:auto}
 #pg-classic-call .pgc-tone-separate .pgc-phrase-pitch{position:static!important;margin:1px 0;max-height:24px}
 #pg-classic-call .pgc-tone-separate svg{height:23px!important}
 #pg-classic-call .pgc-tone-summary:has(.pgc-tone-separate) .pgc-tone-compare-card svg{height:23px!important}
 #pg-classic-call .pgc-tone-summary:has(.pgc-tone-separate) .pgc-tone-inline-legend{display:none}
 #pg-classic-call .pgc-tone-separate .pgc-tone-inline-voice{display:block;font-size:10px;line-height:1.15}
 #pg-classic-call[data-fixed-tone-dock] .pgc-ref-response.pgc-unified-response{overflow-anchor:none!important}
 #pg-classic-call[data-fixed-tone-dock] .pgc-response-toolbar{order:-3;min-height:37px;max-height:37px}
 #pg-classic-call[data-fixed-tone-dock] .pgc-ref-response.pgc-unified-response .pgc-tone-summary{order:-2;flex:none}
 #pg-classic-call[data-fixed-tone-dock] .pgc-unified-response > .pgc-voice-transcript{order:-2;flex:none;white-space:normal;overflow-wrap:anywhere}
 #pg-classic-call[data-fixed-tone-dock] .pgc-ref-response.pgc-unified-response .pgc-tone-label{display:block!important;line-height:15px;min-height:15px;max-height:15px;white-space:nowrap!important;overflow:hidden!important;text-overflow:ellipsis!important}
 #pg-classic-call[data-fixed-tone-dock] .pgc-tone-summary .pgc-tone-inline-legend{display:flex!important;min-height:12px;max-height:12px;overflow:hidden}
 #pg-classic-call[data-fixed-tone-dock] .pgc-tone-summary .pgc-tone-compare-card svg{height:48px!important}
 #pg-classic-call .pgc-tone-compare-card[role=button]{cursor:zoom-in;touch-action:manipulation}
 #pg-classic-call .pgc-tone-compare-card[role=button]:focus-visible{outline:2px solid #ffe09b;outline-offset:-2px}
 #pg-classic-call .pgc-tone-compare-card path{vector-effect:non-scaling-stroke}
 #pg-classic-call .pgc-tone-compare-card path.pgc-tone-compare-voice{stroke:#61c4ff;stroke-width:3.2}
 #pg-classic-call .pgc-tone-compare-card path.pgc-tone-compare-guide{stroke-width:3.2}
 #pg-classic-call dialog.pgc-tone-detail{width:min(90vw,380px);margin:auto;max-height:85dvh;overflow:auto;background:#101e32;color:#fff;border:1px solid #b99a5e;border-radius:16px;padding:16px}
 #pg-classic-call dialog.pgc-tone-detail::backdrop{background:#020912b8}
 #pg-classic-call .pgc-tone-detail header{display:flex;align-items:center;justify-content:space-between;gap:10px}
 #pg-classic-call .pgc-tone-detail header button{width:auto!important;max-width:none!important;flex:0 0 auto;padding-inline:12px}
 #pg-classic-call .pgc-tone-zoom{margin-top:14px;text-align:center}
 #pg-classic-call .pgc-tone-zoom .pgc-tone-compare-card svg{height:auto!important;width:100%}
 #pg-classic-call .pgc-tone-zoom .pgc-tone-compare-hanzi{font-size:30px;line-height:1.3}
 #pg-classic-call .pgc-tone-zoom .pgc-tone-compare-pinyin{font-size:16px;line-height:1.4}
 #pg-classic-call .pgc-tone-zoom p{font-size:14px;line-height:1.4;margin:10px 0 0;color:#cbdcf0}
 #pg-classic-call .pgc-speaking-help button{border:1px solid #b18950;border-radius:14px;min-height:34px;padding:4px 9px;font:650 12px system-ui;color:#fff1cf;background:#1c2634}
 #pg-classic-call .pgc-hands-free{pointer-events:auto;position:relative;z-index:9;align-self:center;border:1px solid #b98c51;border-radius:15px;padding:6px 9px;background:#17202b;color:#ffe0a4;font:650 12px system-ui;white-space:nowrap}
 #pg-classic-call .pgc-hands-free[aria-pressed=true]{border-color:#87bc8b;color:#cef2ce}
 #pg-classic-call .pgc-active>.pgc-hands-free{position:absolute;right:9px;top:53px}
 #pg-classic-call .pgc-skip-intro{pointer-events:auto;position:relative;z-index:9;align-self:center;margin-left:auto;border:1px solid #b98c51;border-radius:15px;padding:6px 12px;background:#17202b;color:#ffe0a4;font:650 12px system-ui}
 .pgc-voice-draft-actions{position:absolute;z-index:10;left:3%;right:3%;bottom:var(--pgc-draft-bottom,110px);pointer-events:auto;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:5px;padding:5px;background:#0a1421;border-radius:13px}
 .pgc-voice-draft-actions button{pointer-events:auto;border:1px solid #ddad5f;border-radius:9px;background:#243044;color:#ffdd97;min-height:38px;padding:5px 8px;font:650 13px/1.23 system-ui,sans-serif;cursor:pointer;overflow-wrap:anywhere}
 .pgc-voice-draft-actions .pgc-voice-confirm{background:#61471f;box-shadow:inset 0 0 9px #cb975852}
 .pgc-voice-draft-actions button:focus-visible{outline:2px solid #fff1c7;outline-offset:2px}
 #pg-classic-call[data-course-tone-layout] .pgc-active:has(.pgc-tone-summary:not([hidden])) .pgc-voice-draft-actions{left:max(54px,14%);top:var(--pgc-draft-top);bottom:auto;padding:2px}
 #pg-classic-call[data-course-tone-layout] .pgc-active:has(.pgc-voice-draft-actions:not([hidden])) .pgc-ref-response:has(.pgc-tone-summary:not([hidden]) :is(.pgc-tone-row,.pgc-phrase-pitch)){top:max(var(--pgc-tone-top),var(--pgc-draft-end,0px))!important;padding-top:0}
 #pg-classic-call[data-course-tone-layout] .pgc-active:has(.pgc-voice-draft-actions:not([hidden])) .pgc-status{display:none}`;
 draftCss.textContent+=`
 #pg-classic-call[data-first-lesson-tone-pilot] .pgc-ref-response.pgc-unified-response{box-sizing:border-box;width:auto!important;left:10px!important;right:10px!important;padding:4px!important;border:1px solid #b9843a;border-radius:12px;background:#0a1421;display:flex;flex-direction:column;gap:3px;justify-content:flex-start;overscroll-behavior:contain}
 #pg-classic-call .pgc-response-toolbar{display:flex;align-items:center;gap:5px;flex:none;min-height:37px;order:-1;pointer-events:auto}
 #pg-classic-call[data-first-lesson-tone-pilot] .pgc-response-toolbar .pgc-settings{position:relative!important;inset:auto!important;flex:0 0 37px;width:37px!important;height:35px!important}
 #pg-classic-call[data-first-lesson-tone-pilot] .pgc-response-toolbar .pgc-voice-draft-actions{position:static!important;min-width:0;flex:1;padding:0;background:transparent}
 #pg-classic-call .pgc-response-toolbar .pgc-voice-draft-actions button{min-height:36px;border-color:#ddad5f}
 #pg-classic-call .pgc-response-toolbar .pgc-voice-confirm{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
 #pg-classic-call[data-first-lesson-tone-pilot] .pgc-unified-response .pgc-tone-summary{width:100%!important;margin:0!important;padding:2px!important;border:0!important;background:transparent!important}
 #pg-classic-call[data-first-lesson-tone-pilot] .pgc-unified-response:has(.pgc-voice-draft-actions:not([hidden])) .pgc-voice-transcript{display:none!important}
 #pg-classic-call[data-grammar-scene="travel"] .pgc-unified-response:has(.pgc-voice-draft-actions:not([hidden])) .pgc-voice-transcript:not(:empty){display:block!important}
 #pg-classic-call .pgc-unified-response > :is(.pgc-status,.pgc-feedback,.pgc-voice-transcript):empty{display:none!important}
 `;
 document.head.append(draftCss);
 function closeTravelTools(){
  if(scene!=='travel')return;
  const pane=q('.pgc-call-tool-pane'),menu=q('.pgc-settings');
  if(pane&&!pane.hidden){pane.hidden=true;menu.setAttribute('aria-expanded','false');}
 }

 confirmVoice.onclick=()=>{
  const b=bridge(),value=b?.callPilot?.speechDraft?.()?.text;
  if(!value||b.snapshot().active)return;
  closeTravelTools();closeComposer();draftRow.hidden=true;b.send(value);refresh();
 };
 editVoice.onclick=()=>{
  const draft=bridge()?.callPilot?.speechDraft?.(),details=q('.pgc-text'),input=details.querySelector('input');
  if(!draft?.text)return;
  closeTravelTools();input.value=draft.text;details.dataset.voiceDraft='true';
  details.querySelector('button[type=submit]').textContent='Подтвердить';
  input.setAttribute('aria-label','Проверь распознанный текст');focusCallComposer(details);
 };
 const toneDialog=document.createElement('dialog');toneDialog.className='pgc-tone-detail';toneDialog.setAttribute('aria-label','Графики тонов');root.append(toneDialog);
 const toneHeading=document.createElement('header'),toneTitle=document.createElement('strong'),toneClose=document.createElement('button');
 toneTitle.textContent='🐼 Panda Tone AI';toneClose.type='button';toneClose.textContent='Закрыть';toneClose.onclick=()=>toneDialog.close();toneHeading.append(toneTitle,toneClose);
 const toneDetailBody=document.createElement('div');toneDetailBody.className='pgc-tone-detail-body';toneDialog.append(toneHeading,toneDetailBody);
 const el=(tag,cls,txt)=>{const a=document.createElement(tag);if(cls)a.className=cls;if(txt!=null)a.textContent=txt;return a;};
 const openTone=()=>{if(!toneDialog.open)toneDialog.showModal()};
 const reasons={'unsupported-phrase':'фраза вне пилота','uncertain-text':'текст распознан неуверенно','unsupported-device':'устройство не поддерживает запись','capture-unavailable':'нет доступа к записи','microphone-conflict':'возможен конфликт микрофона; используй отдельный тест','recognition-only':'распознавание без отдельной записи звука','capture-error':'ошибка записи','empty-recording':'нет записи','capture-timeout':'запись не завершилась','capture-too-long':'запись слишком длинная','decode-or-worker':'не удалось декодировать запись','worker-error':'ошибка модуля анализа','worker-timeout':'анализ не завершился','bridge-unavailable':'модуль не подключён','text-only':'введён текст, не голос','cancelled':'запись отменена','insufficient-signal':'не обнаружена речь','insufficient-pitch':'не удалось выделить высоту голоса','insufficient-boundary-evidence':'не удалось разделить слоги','unsupported-input':'неподдерживаемая запись'};
 q('.pgc-tone-enabled').onchange=e=>{bridge()?.callPilot?.setToneEnabled(e.target.checked);toneKey='';renderTone(bridge()?.callPilot?.tone?.());};
 // Compact classroom diagrams, not measured pitch or pronunciation scores.
 function simpleToneCurve(s){
  const paths={1:'M12 12 H88',2:'M12 37 Q47 35 88 9',3:'M12 13 Q40 58 59 38 Q75 23 88 9',4:'M12 9 L88 39',0:'M34 25 H66'};
  const cell=el('span','pgc-tone-cell pgc-simple-tone-cell');
  cell.append(el('b','',s.han+' '+s.py),el('small','pgc-tone-number',s.expected===null?'контекст':s.expected===0?'нейтр.':s.lexical!==s.expected?s.lexical+' → '+s.expected:String(s.expected)));
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 100 48');svg.setAttribute('aria-hidden','true');
  if(paths[s.expected]&&s.expected!==null){
   const line=document.createElementNS(svg.namespaceURI,'path');line.setAttribute('d',paths[s.expected]);line.setAttribute('fill','none');line.setAttribute('stroke','#50d890');line.setAttribute('stroke-width','3.4');line.setAttribute('stroke-linecap','round');line.setAttribute('stroke-linejoin','round');svg.append(line);
  }
  cell.append(svg);return cell;
 }
 function makeCurve(s,large=false){
  const cell=el('span','pgc-tone-cell');cell.append(el('b','',s.han+' '+s.py),el('small','pgc-tone-number',s.expected===null?'контекст':s.expected===0?'нейтр.':s.lexical!==s.expected?s.lexical+' → '+s.expected:String(s.expected)));
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 100 48');svg.setAttribute('aria-label',(s.shape?.some(Number.isFinite)?'Учебная форма и измеренный контур ':'Учебный образец, без измерения голоса: ')+s.han);
  svg.setAttribute('viewBox','0 0 100 63');
  const [guidePath,voicePath]=pitchPaths(s.expected===0||s.expected===null?null:s.guide,s.trace,{minExtent:5});
  const addPath=(d,color)=>{if(!d)return;const path=document.createElementNS(svg.namespaceURI,'path');path.setAttribute('d',d);path.setAttribute('fill','none');path.setAttribute('stroke',color);path.setAttribute('stroke-width','3.4');path.setAttribute('stroke-linecap','round');path.setAttribute('stroke-linejoin','round');svg.append(path);};
  addPath(guidePath,'#50d890');addPath(voicePath,s.grade==='error'?'#ff515c':'#54aaff');cell.append(svg);
  if(large)cell.append(el('small','pgc-tone-verdict',s.shape?.some(Number.isFinite)?'Контур измерен':'Нет данных'));
  return cell;
 }
 function renderPitch(points,color='#63e3e1'){
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 200 44');svg.setAttribute('preserveAspectRatio','none');
  svg.setAttribute('role','img');svg.setAttribute('aria-label','Высота голоса во времени, без разметки по слогам');
  const d=callVoicePitchSvg(points);
  const bands=document.createElementNS(svg.namespaceURI,'path');bands.setAttribute('d','M0 5H200M0 22H200M0 39H200');bands.setAttribute('stroke','#435064');svg.append(bands);
  const path=document.createElementNS(svg.namespaceURI,'path');path.setAttribute('d',d);path.setAttribute('fill','none');path.setAttribute('stroke',color);path.setAttribute('stroke-width','1.65');path.setAttribute('stroke-linecap','round');svg.append(path);
  const wrap=el('div','pgc-phrase-pitch');wrap.append(svg);return wrap;
 }
 function comparisonTarget(text){
  if(!text)return null;
  const exact=callToneTarget(text);
  if(exact)return exact;
  const item=guidedHsk1Replies.find(item=>replyKey(item.zh)===replyKey(text));
  return item?.syllables?.length?{zh:item.zh,syllables:item.syllables.map(x=>({...x,lexical:x.expected}))}:null;
 }
 let lastVerifiedGuide=null;
 function renderFirstLessonToneComparison(result,prompt,heard,active){
  if(bridge()?.snapshot().grammarPractice?.id==='hsk1-have'&&!callToneTarget(heard))lastVerifiedGuide=null;
  const examples=guidedHsk1HintsFor(prompt||'');
  const hint=examples[0]||classicHintsFor(prompt||'').find(item=>item.syllables?.length||callToneTarget(item.zh));
  const fallback=/^你好吗/.test(replyKey(prompt))?'我很好':/^你是学生吗/.test(replyKey(prompt))?'我是学生':'';
  const seed=scene==='travel'?'我去过上海':hint?.zh||fallback||prompt;
  const built=comparisonTarget(seed)||(hint?.syllables?.length?{zh:hint.zh,syllables:hint.syllables.map(x=>({...x,lexical:x.expected}))}:null);
  const measured=result.status==='measured';
  if(built)lastVerifiedGuide=built;
  const selected=!!replyKey(heard)&&comparisonTarget(heard);
  const {sample,syllables}=selectLessonVoiceEvidence(result,heard,selected||null,built||lastVerifiedGuide);
  const heardCount=syllables.filter(Boolean).length;
  const matching=heardCount>0&&heardCount===syllables.length;
  const hasFragments=syllables.some(x=>x?.traceOnly);
  const rawPitch=measured&&!active&&!result.provisional&&Array.isArray(result.pitch)?result.pitch.filter(p=>Array.isArray(p)&&Number.isFinite(p[0])&&(p[1]===null||Number.isFinite(p[1]))):[];
  const separate=rawPitch.filter(([,y])=>Number.isFinite(y)).length>=3&&!matching;
  const appendSeparate=()=>{
   if(!separate)return;
   const section=el('div','pgc-tone-separate');
   section.append(el('small','pgc-tone-inline-voice','Твой голос · общая линия. Слоги не сопоставлены.'),renderPitch(rawPitch));
   toneDetailBody.append(section);
   const details=el('button','pgc-tone-guide-note','Голос без разметки · детали');details.type='button';details.onclick=openTone;tonePanel.append(details);
  };
  const hasToneError=syllables.some(x=>x?.grade==='error');
  const key=JSON.stringify([result,sample?.zh,active,heard,prompt,matching]);
  if(key===toneKey)return;
  toneKey=key;tonePanel.replaceChildren();toneDetailBody.replaceChildren();tonePanel.dataset.guideOnly='false';
  const show=result.status!=='off'&&(!!sample||measured||!!heard);
  tonePanel.hidden=!show;if(!show)return;
  if(!sample){tonePanel.append(el('small','pgc-tone-label',heard?'Для твоего ответа пока нет проверенного образца тонов.':'Для этой фразы пока нет проверенного образца.'));appendSeparate();return;}
  const label=selected?'Последний ответ':built?'Тоны образца':'Образец из предыдущей реплики';
  tonePanel.append(el('strong','pgc-tone-label',label+' · '+sample.zh));
  const legend=el('div','pgc-tone-inline-legend');
  legend.append(el('span','pgc-tone-inline-guide','Учебный эталон'),el('span','pgc-tone-inline-voice','Твой голос'));
  if(hasToneError)legend.append(el('span','pgc-tone-inline-error','Ошибка тона'));
  const full=el('button','pgc-tone-guide-note','Увеличить');full.type='button';full.onclick=openTone;
  tonePanel.append(legend,full);
  const row=el('div','pgc-tone-compare-row');row.style.setProperty('--tone-count',String(Math.min(6,sample.syllables.length)));
  const svgNS='http://www.w3.org/2000/svg';
  const draw=(svg,d,color)=>{
   if(!d)return;const path=document.createElementNS(svgNS,'path');path.setAttribute('d',d);path.setAttribute('class',color);svg.append(path);
  };
  const commonExtent=Math.max(5,...syllables.flatMap(s=>(s?.displayTrace||s?.shape||[]).map(v=>Array.isArray(v)?v[1]:v)).filter(Number.isFinite).map(Math.abs));
  sample.syllables.forEach((s,i)=>{
   const card=el('div','pgc-tone-compare-card');
   const toneLabel=s.expected===0?'нейтр.':s.expected===null?(s.lexical===null?'':s.lexical+' · контекст'):s.lexical!==s.expected?s.lexical+' → '+s.expected:String(s.expected);
   card.append(el('b','pgc-tone-compare-hanzi',s.han));card.append(el('small','pgc-tone-compare-pinyin',[s.py,toneLabel].filter(Boolean).join(' · ')));
   const svg=document.createElementNS(svgNS,'svg');svg.setAttribute('viewBox','0 0 100 63');svg.setAttribute('preserveAspectRatio','none');svg.setAttribute('role','img');
   const voice=syllables[i];
   const accessible=voice?.grade==='error'?'Ошибка тона, образец зелёный, произношение красное':voice?.traceOnly?'Фрагмент измеренного голоса без оценки':voice?'Образец и произношение ученика показаны в одной карточке':'Учебный образец зелёный; голос для этого слога не измерен';
   svg.setAttribute('aria-label',accessible);
   const grid=document.createElementNS(svgNS,'path');grid.setAttribute('d','M4 16H96 M4 47H96');grid.setAttribute('class','pgc-tone-compare-grid');svg.append(grid);
   const guideTone=s.expected===null?s.lexical:s.expected;
   const guide=guideTone===0?[null,0,0,null,null]:callToneGuide({...s,expected:guideTone},i,sample.syllables.length);
   const [green,blue]=pitchPaths(guideTone===0||s.expected===null?null:guide,voice?.displayTrace||voice?.shape,{minExtent:commonExtent});
   draw(svg,green,'pgc-tone-compare-guide');
   if(blue){
    const error=voice.grade==='error';
    draw(svg,blue,error?'pgc-tone-compare-error':'pgc-tone-compare-voice');
    if(error)card.dataset.toneError='true';
    card.tabIndex=0;card.setAttribute('role','button');
    card.setAttribute('aria-label','Увеличить график '+s.han+' '+s.py);
    card.onclick=()=>{
     const zoom=el('div','pgc-tone-zoom'),copy=card.cloneNode(true);
     for(const attr of ['role','tabindex','aria-label'])copy.removeAttribute(attr);
     zoom.append(copy,legend.cloneNode(true),el('p','',voice.grade==='error'?toneAdvice(voice,s.expected,i===sample.syllables.length-1,movementThreshold(syllables))||'Проверь тон.':'Измеренные участки голоса. Границы примерные; оценка не подтверждена.'));
     toneDetailBody.hidden=true;toneDialog.append(zoom);
     toneDialog.addEventListener('close',()=>{zoom.remove();toneDetailBody.hidden=false},{once:true});
     openTone();
    };
    card.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();card.click()}};
   }
   const pilot=bridge()?.callPilot;
   if(pilot?.hintAudio(s.han)){
    const play=el('button','pgc-tone-syllable-audio','▶');play.type='button';play.setAttribute('aria-label','Послушать '+s.han);
    play.onclick=e=>{e.stopPropagation();const p=bridge()?.callPilot;if(p&&!p.snapshot().voiceBusy&&!bridge()?.snapshot().active)p.playHint(s.han)};
    if(blue){card.removeAttribute('role');card.tabIndex=-1;card.removeAttribute('aria-label');card.onkeydown=null;}
    card.append(svg,play);
   }else card.append(svg);
   row.append(card);
  });
  tonePanel.append(row);
  const expanded=row.cloneNode(true);expanded.style.setProperty('--tone-count',String(Math.min(3,sample.syllables.length)));
  for(const c of expanded.querySelectorAll('.pgc-tone-compare-card')){c.removeAttribute('role');c.removeAttribute('tabindex');c.removeAttribute('aria-label');}
  for(const b of expanded.querySelectorAll('button'))b.remove();
  toneDetailBody.append(el('p','pgc-tone-phrase',sample.zh),expanded);
  const status=active?'Слушаю твою фразу…':result.status==='processing'?'Строю линию голоса…':heardCount&&!matching?'Синий график: '+heardCount+' из '+syllables.length+' слогов. Остальные не удалось измерить.':hasFragments?'Показаны измеренные фрагменты · без оценки':matching?'Синяя линия — твой голос. Границы слогов примерные.':['unavailable','measured'].includes(result.status)?'Не удалось построить линию голоса для этой записи':'После записи появится синяя линия. При ненадёжном измерении ошибки нет.';
  tonePanel.append(el('small','pgc-tone-inline-note',status));if(separate)appendSeparate();

 }
 function renderTone(result,busy,heard='',prompt='',active=false){
  if(!tonePilot||bridge()?.callPilot?.clarification?.()){tonePanel.hidden=true;toneKey='';return;}
  result=!q('.pgc-tone-enabled').checked?{status:'off'}:result??{status:'unavailable',reason:'bridge-unavailable'};
  root.dataset.toneStatus=result.status;
  // Travel uses the same per-syllable tracks; no whole-phrase comparison.
  if(!result.manual){renderFirstLessonToneComparison(result,prompt,heard,active);return;}
  const heardKey=replyKey(heard);
  const reviewedReply=heardKey?guidedHsk1Replies.find(item=>replyKey(item.zh)===heardKey):null;
  const target=heard?(callToneTarget(heard)??(reviewedReply&&{zh:reviewedReply.zh,syllables:reviewedReply.syllables.map(s=>({...s,lexical:s.expected}))})):null;
  const guideOnly=!!target&&result.status!=='off'&&result.status!=='recording'&&!result.syllables?.some(s=>s.shape?.some(Number.isFinite));
  const pendingVoice=!!busy||!!bridge()?.snapshot()?.active||['recording','processing'].includes(result.status);
  const key=JSON.stringify([result,target?.zh||'']);
  if(key===toneKey){const btn=tonePanel.querySelector('.pgc-tone-record-again');if(btn)btn.disabled=pendingVoice;return;}
  toneKey=key;tonePanel.replaceChildren();toneDetailBody.replaceChildren();tonePanel.dataset.guideOnly=String(guideOnly);
  tonePanel.hidden=!guideOnly&&(!['measured','unavailable'].includes(result.status)||(result.status==='unavailable'&&!result.manual&&['bridge-unavailable','text-only','cancelled','recognition-only'].includes(result.reason)));
  const footer=tonePanel.closest('.pgc-ref-response');
  if(footer&&!tonePanel.hidden&&scene!=='travel')requestAnimationFrame(()=>{footer.scrollTop=footer.scrollHeight;});
  const stateText=({idle:'ожидаю голосовой ответ',recording:'говори сейчас…',processing:'анализ…',measured:'контуры готовы',off:'выключено'}[result.status]||reasons[result.reason]||'нет надёжного сигнала');
  const label=el('span','pgc-tone-label','Panda Tone AI · '+stateText);tonePanel.append(label);
  if(guideOnly){
   label.textContent='Тоны образца · '+target.zh;
   const heads=el('div','pgc-tone-guide-head');heads.append(label);
   const again=el('button','pgc-tone-record-again','Записать тоны');again.type='button';again.disabled=pendingVoice;again.hidden=!!reviewedReply&&!callToneTarget(heard);
   again.onclick=()=>{const p=bridge()?.callPilot;if(!p||p.snapshot().voiceBusy||bridge()?.snapshot().active)return;closeComposer();p.recordTone?.(target.zh,true);};
   heads.append(again);tonePanel.append(heads);
   const guide=el('div','pgc-tone-row');guide.dataset.toneCount=String(target.syllables.length);
   target.syllables.forEach((value,i)=>{
    const guideShape=callToneGuide(value,i,target.syllables.length);
    guide.append(makeCurve({...value,guide:guideShape,shape:null}));
   });
   tonePanel.append(guide);
   const legend=el('button','pgc-tone-guide-note',result.pitch?.length?'┄ Учебный образец · голос отдельно':'┄ Учебный образец · без оценки голоса');legend.type='button';legend.onclick=openTone;tonePanel.append(legend);
   toneDetailBody.append(el('p','pgc-tone-phrase',target.zh),el('p','pgc-tone-info',result.pitch?.length?'Есть общая линия голоса, но её не удалось надёжно разделить по слогам.':'По слогам показан учебный образец. Отдельная запись не меняет ответ в уроке.'));
   if(result.pitch?.length)toneDetailBody.append(renderPitch(result.pitch),el('p','pgc-tone-info','Твой голос · общая линия'));
   return;
  }
  if(result.status==='measured'){
   label.textContent=result.phrase||'Твой голос';
   if(result.referenceOnly)label.append(el('small','pgc-tone-asr',heard&&result.phrase===callToneTarget(heard)?.zh?' · контур приблизительный':' · текст не подтверждён'));
  }else if(result.status==='unavailable'){
   label.textContent='Не удалось построить график · '+stateText;
  }
  if(result.status==='measured'&&result.pitch?.length&&!result.syllables?.some(s=>s.trace?.length)){
   tonePanel.append(renderPitch(result.pitch),el('p','pgc-tone-legend-line','Твой голос · без разбора по слогам'));
   toneDetailBody.append(renderPitch(result.pitch));
  }
  const addTest=parent=>{const test=el('button','pgc-tone-sample','Отдельный тест: 你好');test.type='button';test.onclick=()=>{const p=bridge()?.callPilot;if(!p||p.snapshot().voiceBusy||bridge()?.snapshot().active){label.textContent='Panda Tone AI · дождись окончания реплики';return;}if(toneDialog.open)toneDialog.close();closeComposer();p.recordTone?.('你好');};parent.append(test)};
  if(result.status==='unavailable'){
   const actions=el('div','pgc-tone-actions');addTest(actions);if(result.status==='unavailable'){const details=el('button','pgc-tone-sample','Детали');details.type='button';details.onclick=openTone;actions.append(details)}tonePanel.append(actions);
  }
  if(result.syllables?.length){
   const row=el('div','pgc-tone-row');row.dataset.toneCount=String(result.syllables.length);for(const s of result.syllables)row.append(makeCurve(s));if(result.status==='measured'){tonePanel.append(row,el('p','pgc-tone-legend-line','┄ Учебный образец · ━ Твой голос'));row.tabIndex=0;row.setAttribute('role','button');row.setAttribute('aria-label','Увеличить графики тонов');row.onclick=openTone;row.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openTone()}}}
   toneDetailBody.append(el('p','pgc-tone-phrase',result.phrase||''));
   const largeRow=el('div','pgc-tone-row');for(const s of result.syllables)largeRow.append(makeCurve(s,true));toneDetailBody.append(largeRow);
   toneDetailBody.append(el('p','pgc-tone-legend','┄ Учебная форма · ━ Твой голос'));
  }
  toneDetailBody.append(el('p','pgc-tone-info',result.status==='measured'?'Оценки правильности тона нет. Границы слогов, если показаны, приблизительные.':stateText));
  if(result.signal){toneDetailBody.append(el('p','pgc-tone-info','Запись: '+result.signal.duration+' с · пик '+result.signal.peakDb+' дБFS · RMS '+result.signal.rmsDb+' дБFS · голосовых кадров: '+(result.voicedFrames??0)+' · усиление ×'+Number(result.signal.gain??1).toFixed(1)));if(result.status==='unavailable')toneDetailBody.append(el('p','pgc-tone-info','Повтори отдельно без записи экрана; при возможности открой в Chrome. График ученика отсутствует, если высота голоса не выделена.'));}
  if(result.referenceOnly)toneDetailBody.append(el('p','pgc-tone-info','Содержание записи не проверено. Результат не влияет на диалог.'));
  if(result.phrase&&bridge()?.callPilot?.hintAudio(result.phrase)){const sample=el('button','pgc-tone-sample','▶ Образец фразы');sample.type='button';sample.onclick=()=>{const p=bridge()?.callPilot;if(p&&!p.snapshot().voiceBusy&&!bridge()?.snapshot().active)p.playHint(result.phrase)};toneDetailBody.append(sample)}
  if(tonePilot)addTest(toneDetailBody);
  if((result.status==='measured'||result.status==='unavailable')&&result.manual&&expandedToneId!==result.id){expandedToneId=result.id;openTone();}
 }

 if(tonePilot){const test=el('button','pgc-tone-menu-test','Тест тонов: 你好');test.type='button';options.querySelector('.pgc-close').before(test);test.onclick=()=>{const p=bridge()?.callPilot;if(!p||p.snapshot().voiceBusy||bridge()?.snapshot().active)return;options.close();closeComposer();p.recordTone?.('你好')};}
 const reserveButton=route?el('button','pgc-speech-reserve-toggle','Загрузить резерв речи (~38 МБ)'):null;
 const inlineReserve=route?el('button','pgc-inline-reserve','Распознать на устройстве (~38 МБ)'):null;
 if(inlineReserve){
  inlineReserve.type='button';inlineReserve.hidden=true;
  inlineReserve.style.cssText='align-self:center;max-width:100%;margin:2px 0;padding:5px 10px;border:1px solid #e8c675;border-radius:20px;background:#142e27;color:#fff4cd;font:600 11px/1.2 system-ui;cursor:pointer;pointer-events:auto;';
  inlineReserve.onclick=async()=>{const p=bridge()?.callPilot;if(!p)return;if(await p.toggleReserve?.()==='on'&&root.dataset.phase==='active')bridge()?.note('Распознавание на устройстве включено. Нажми «Говорить», затем «Стоп».');};
  // This node is moved to the visible response panel after the reference layout mounts.
 }
 const reserveNote=route?el('p','pgc-speech-reserve-note','Если браузер не разобрал фразу, резерв распознаёт запись на устройстве. После записи проверь услышанный текст. График голоса строится по той же записи, если её удалось разобрать.'):null;
 if(reserveButton){reserveButton.type='button';options.querySelector('.pgc-close').before(reserveNote,reserveButton);reserveButton.onclick=()=>bridge()?.callPilot?.toggleReserve?.();}
 const bindTextToggle=(selector,line)=>{const button=q(selector),target=q(line);button.onclick=()=>{const show=button.getAttribute('aria-pressed')!=='true';button.setAttribute('aria-pressed',String(show));target.classList.toggle('pgc-text-concealed',!show);target.setAttribute('aria-hidden',String(!show));};};
 bindTextToggle('.pgc-pinyin-toggle','.pgc-py');bindTextToggle('.pgc-translation-toggle','.pgc-ru');
 q('.pgc-settings').onclick=()=>options.showModal();
  for(const selector of ['.pgc-ring-enabled','.pgc-vibrate-enabled'])q(selector).onchange=()=>{if(root.dataset.phase==='incoming'&&ringStarted)beginRinging()};
 // Automatically attempt the ringtone and vibration without an extra button.
 // A fresh external tab may deny autoplay or vibration. Never gate answering
 // on those permissions; an ordinary tap on the incoming artwork can retry.
 queueMicrotask(()=>{if(!sceneTitle&&!document.hidden&&root.dataset.phase==='incoming')beginRinging()});
 let activationRetried=false;
 const retryRing=e=>{
  if(sceneTitle||activationRetried||!e.isTrusted||document.hidden||root.dataset.phase!=='incoming'||e.target?.closest?.('button, a, input, dialog'))return;
  if(ringSound==='blocked'||ringVibration==='blocked'||!ringStarted){activationRetried=true;beginRinging()}
 };
 root.addEventListener('click',retryRing);
 for(const d of [options,hints])d.querySelector('.pgc-close').onclick=()=>d.close();
 const outputButton=q('.pgc-output-select');
 outputButton.hidden=!bridge()?.callPilot?.canSelectAudioOutput?.();
 outputButton.onclick=async()=>{try{const selected=await bridge()?.callPilot?.selectAudioOutput?.();q('.pgc-ring-status').textContent=selected?'Аудиовыход изменён.':''}catch{q('.pgc-ring-status').textContent='Браузер не разрешил выбрать аудиовыход.'}};
 let started=0,rate=1,last='',draftSeen=0,readySince=Date.now(),timer=0;
 function refresh(){
  const b=bridge(),pilot=b?.callPilot;
  if(!pilot){
   if(Date.now()-readySince>15000)q(manualEntry?'.pgc-ru':'.pgc-ready').textContent='Тренажёр не загрузился. Вернись в урок и попробуй снова.';
   return;
  }
  q('.pgc-ready').textContent='';q('.pgc-answer').disabled=false;
  if(!started){if(manualEntry)q('.pgc-speak').disabled=false;return;}
  if(!accepted){q('.pgc-phase').textContent='Соединяемся…';return;}
  const intro=pilot.intro?.(),introSpeaking=intro==='greeting'||intro==='transition';
  const grid=q('.pgc-call-tool-grid'),optionsClose=q('.pgc-options .pgc-close');
  for(const button of [grammarButton,referenceButton]){
   if(grid&&button.parentElement!==grid)grid.append(button);
   if(!grid&&!button.isConnected)optionsClose.before(button);
  }
  grammarButton.disabled=!b.grammarDialogueAvailable('both')||b.snapshot().grammarPractice?.id==='both';
  referenceButton.disabled=!!introSpeaking;

  if(handsFree&&!pilot.holdingMic?.()){handsFree=false;pendingListen=false;paintHandsFree();}
  if(handsFree&&pilot.snapshot().done)pauseListening();
  skipIntro.hidden=!intro;
  if(standardCourse){
   const toolbar=q('.pgc-response-toolbar');
   if(toolbar&&handsFreeButton.parentElement!==toolbar)toolbar.append(handsFreeButton,skipIntro);
   const status=q('.pgc-status');
   if(helpRow.parentElement!==status.parentElement)status.after(helpRow);
  }
  const hasIssue=!!pilot.voiceHelp?.(),canFinish=!!pilot.canFinishVoice?.();
  helpRow.hidden=!(hasIssue||canFinish);
  retryVoice.hidden=writeVoice.hidden=!hasIssue;finishVoice.hidden=hasIssue||!canFinish;
  q('.pgc-hint').disabled=!!introSpeaking;
  if(reserveButton){
   const state=pilot.reserve?.()||'off';
   reserveButton.textContent=({on:'Вернуться к обычному распознаванию',loading:'Загружаю резерв…',error:'Повторить загрузку резерва (~38 МБ)'})[state]||'Включить резерв речи (~38 МБ при первой загрузке)';
   reserveButton.disabled=state==='loading'||b.snapshot().active;
   reserveNote.textContent=state==='on'?'Резерв включён. Нажми «Говорить», скажи фразу и нажми «Стоп». Распознавание идёт на устройстве. График голоса строится по той же записи, если её удалось разобрать.':'Резерв помогает, если браузер не разобрал реплику. Загрузка начинается только по кнопке. После записи можно проверить услышанный текст.';
  }
  const snap=b.snapshot(),cs=pilot.snapshot();
  if(grammarExit.parentElement!==q('.pgc-status').parentElement)q('.pgc-status').after(grammarExit);
  const narrationToolbar=scene==='travel'&&q('.pgc-response-toolbar');
  if(narrationToolbar){if(narration.details.parentElement!==narrationToolbar)narrationToolbar.append(narration.details);}
  else if(narration.details.parentElement!==grammarExit.parentElement)grammarExit.before(narration.details);
  narration.setTopic(snap.grammarPractice?.id);
  grammarExit.hidden=scene==='travel'||!snap.grammarPractice;
  if(writeMain){
   const replay=!!pilot.canRestartLesson?.();
   const label=replay?'Пройти заново':'Ответить текстом';
   if(writeMain.textContent!==label)writeMain.textContent=label;
   if(writeMain.getAttribute('aria-label')!==label)writeMain.setAttribute('aria-label',label);
   if(replay)writeMain.removeAttribute('aria-controls');
   else if(!writeMain.hasAttribute('aria-controls'))writeMain.setAttribute('aria-controls','pgc-call-composer');
   writeMain.disabled=!accepted||introSpeaking||(cs.done&&!replay);
  }
  if(inlineReserve){
   const status=q('.pgc-ref-response .pgc-status');
   if(status&&inlineReserve.parentElement!==status.parentElement)status.after(inlineReserve);
   const state=pilot.reserve?.();
   inlineReserve.hidden=!pilot.offerReserve?.()||snap.active;
   inlineReserve.disabled=state==='loading';
   inlineReserve.textContent=state==='loading'?'Загружаю распознавание…':state==='error'?'Повторить загрузку (~38 МБ)':'Распознать на устройстве (~38 МБ)';
  }
  const line=cs.voiceLine||snap.current||{};if(snap.active&&q('.pgc-text').open)closeComposer();
  if(snap.grammarPractice?.id==='both'&&!snap.grammarPractice.finished&&!pilot.speechLast?.()){
   tonePanel.hidden=true;toneKey='';
  }else renderTone(pilot.tone?.(),cs.voiceBusy,pilot.speechLast?.()||'',snap.grammarPractice?.id==='both'?'又好看又舒服':line.hanzi||line.panda||'',snap.active);
  q('.pgc-zh').textContent=line.hanzi||line.panda||'';q('.pgc-py').textContent=line.pinyin||'';q('.pgc-ru').textContent=line.ru||'';
  q('.pgc-missing').hidden=!!snap.audioAvailable||!!cs.voiceLine||!!cs.dynamicVoice;
  const elapsed=Math.max(0,Math.floor((Date.now()-started)/1000));
  q('time').textContent=String(Math.floor(elapsed/60)).padStart(2,'0')+':'+String(elapsed%60).padStart(2,'0');
  if(root.dataset.pandaListening!==String(snap.active))root.dataset.pandaListening=String(snap.active);
  const micStarting=snap.active&&pilot.localStarting?.();
  const speaking=cs.voiceBusy;if(root.dataset.pandaSpeaking!==String(speaking))root.dataset.pandaSpeaking=String(speaking);
  q('.pgc-phase').textContent=speaking?(document.documentElement.dataset.callVoice==='preparing'?'Готовим озвучку…':'Панда говорит…'):micStarting?'Подключаю микрофон…':snap.active?'Панда слушает…':cs.done?'Диалог завершён':'Твой ответ';
  const micOn=!snap.grammarPractice&&handsFree&&pilot.holdingMic?.();
  q('.pgc-speak').disabled=!micOn&&(!!introSpeaking||speaking||micStarting||cs.done||pilot.localProcessing?.()||(!snap.active&&pilot.tone?.()?.status==='recording'));
  q('.pgc-speak').classList.toggle('recording',!!micOn||snap.active);
  q('.pgc-speak span').textContent=micOn||snap.active?'Стоп':'Говорить';q('.pgc-speak').setAttribute('aria-label',micOn?'Выключить микрофон':snap.active?'Остановить запись':'Говорить');
  q('.pgc-repeat').disabled=(!snap.audioAvailable&&!cs.dynamicVoice)||cs.voiceBusy;
  q('.pgc-speed span').textContent='Скорость '+String(rate)+'×';q('.pgc-speed').setAttribute('aria-label','Скорость '+rate+'×');
  const voice=q('.pgc-voice-transcript'),heard=pilot.speechLast?.()||'';
  const heardLine=pilot.clarification?.()||(heard?'Панда услышала: '+heard:'');
  if(voice.textContent!==heardLine)voice.textContent=heardLine;
  const localNotice=!pilot.holdingMic?.()&&!pilot.voiceHelp?.()&&pilot.localVoiceFromTap?.()&&!snap.active&&!cs.voiceBusy?'Запись для тонов и распознавания обрабатывается на телефоне.':'', statusText=scene==='travel'&&pilot.speechDraft?.()?.kind==='travel'?'Не уверена. Повтори или проверь текст в меню.':localNotice|| (tonePilot?(snap.status||'').replace(/Тоны (?:произношения |по тексту )?не оценивались\.?/g,'').trim():snap.status||'');if(q('.pgc-status').textContent!==statusText)q('.pgc-status').textContent=statusText;if(q('.pgc-feedback').textContent!==(snap.feedback||''))q('.pgc-feedback').textContent=snap.feedback||'';
  const draft=pilot.speechDraft?.(),details=q('.pgc-text');
  const toolbar=q('.pgc-response-toolbar'),travelTools=scene==='travel'&&q('.pgc-call-tool-pane');
  if(travelTools){if(draftRow.parentElement!==travelTools)travelTools.insertBefore(draftRow,travelTools.querySelector('.pgc-call-tool-grid'));}
  else if(toolbar&&draftRow.parentElement!==toolbar)toolbar.append(draftRow);
  const travelDraft=draft?.kind==='travel';
  draftRow.hidden=(standardCourse&&!travelDraft)||!draft?.text||snap.active;
  confirmVoice.hidden=!!(travelDraft&&!draft?.allowConfirm);
  editVoice.textContent=travelDraft?'Исправить текст':'Изменить';
  if(draft?.text&&draft.id!==draftSeen&&!snap.active){
   draftSeen=draft.id;confirmVoice.textContent='Подтвердить '+draft.text;

  }
  if(!draftRow.hidden&&!travelTools&&!draftRow.closest('.pgc-response-toolbar')){
   const active=q('.pgc-active'),stage=active.getBoundingClientRect(),buttonsTop=q('.pgc-speak').getBoundingClientRect().top;
   draftRow.style.setProperty('--pgc-draft-bottom',Math.max(0,stage.bottom-buttonsTop+5)+'px');
   if(hsk1&&!tonePanel.hidden){
    const top=q('.pgc-question').getBoundingClientRect().bottom-stage.top+3;
    draftRow.style.setProperty('--pgc-draft-top',top+'px');
    active.style.setProperty('--pgc-draft-end',(top+draftRow.offsetHeight+3)+'px');
   }
  }
  if(!draft&&details.dataset.voiceDraft==='true'){
   details.dataset.voiceDraft='false';details.querySelector('button[type=submit]').textContent='Отправить';
   details.querySelector('input').setAttribute('aria-label','Ответ по-китайски');
  }
  const source=document.getElementById('message');if(source?.value&&snap.status!==last&&/неуверенно/i.test(snap.status||'')&&document.activeElement!==q('.pgc-text input'))q('.pgc-text input').value=source.value;
  last=snap.status;
  rearmWhenReady(pilot);
 }
 function startConversation(){
  const p=bridge()?.callPilot;
  if(!p||started)return;
  if(manualEntry)delete root.dataset.manualReady;
  ringer.stop();clearTimeout(acceptTimer);accepted=false;started=Date.now();root.dataset.phase='active';showRingStatus();
  q('.pgc-incoming').hidden=true;q('.pgc-active').hidden=false;
  q('.pgc-zh').textContent='';q('.pgc-py').textContent='';q('.pgc-ru').textContent='Соединяемся…';
  q('.pgc-phase').textContent='Соединяемся…';
  for(const selector of ['.pgc-speak','.pgc-repeat','.pgc-hint'])q(selector).disabled=true;
  p.rate(rate);refresh();
  acceptTimer=setTimeout(()=>{
   acceptTimer=0;if(root.dataset.phase!=='active'||!root.isConnected)return;
   accepted=true;started=Date.now();p.accept();refresh();
  },incomingPauseMs);
 }
 q('.pgc-answer').onclick=startConversation;
 function closeComposer(){const details=q('.pgc-text');details.querySelector('input').blur();details.open=false;}
 q('.pgc-repeat').onclick=()=>bridge()?.play();q('.pgc-speak').onclick=()=>{if(manualEntry&&!started){startConversation();return;}if(!accepted)return;closeComposer();
  if(handsFree){pauseListening();refresh();return;}
  if(standardCourse&&!bridge()?.snapshot().grammarPractice&&bridge()?.callPilot?.canHoldMic?.()){startHeldMic();return;}
  clearTimeout(listenTimer);listenTimer=0;pendingListen=false;bridge()?.mic(false);};
 q('.pgc-text summary').addEventListener('click',e=>{if(bridge()?.snapshot().active||bridge()?.callPilot?.tone?.()?.status==='recording'){e.preventDefault();}});
 q('.pgc-speaker').onclick=async()=>{const p=bridge()?.callPilot;if(!p)return;const enabling=p.isMuted();const muted=p.mute(!enabling);q('.pgc-speaker').setAttribute('aria-pressed',String(!muted));q('.pgc-speaker').setAttribute('aria-label',muted?'Включить громкую связь':'Выключить громкую связь');q('.pgc-speaker-disk').textContent=muted?'🔇':'🔊';if(enabling&&p.canSelectAudioOutput?.()){try{const selected=await p.selectAudioOutput();if(selected)q('.pgc-ring-status').textContent='Аудиовыход изменён.'}catch{q('.pgc-ring-status').textContent='Выбор аудиовыхода отменён; используется системный звук.'}}};
 q('.pgc-speed').onclick=()=>{const speeds=[.6,.8,1,1.2];rate=speeds[(speeds.indexOf(rate)+1)%speeds.length];bridge()?.callPilot?.rate(rate);refresh()};
 let previewing=false;
 const updateHints=()=>{
  hints.classList.toggle('no-pinyin',!q('.pgc-hint-py').checked);
  hints.classList.toggle('no-translation',!q('.pgc-hint-ru').checked);
 };
 q('.pgc-hint-py').onchange=updateHints;q('.pgc-hint-ru').onchange=updateHints;
 function filterHints(level){for(const btn of hints.querySelectorAll('[data-level]'))btn.setAttribute('aria-pressed',String(btn.dataset.level===level));for(const card of hints.querySelectorAll('.pgc-example'))card.hidden=!(level==='all'||(level==='more'?card.dataset.difficulty!=='Простой':card.dataset.difficulty===level));q('.pgc-examples').scrollTop=0;}
 for(const btn of hints.querySelectorAll('[data-level]'))btn.onclick=()=>filterHints(btn.dataset.level);
 q('.pgc-hint').onclick=()=>{
  const b=bridge();if(!b?.callPilot?.snapshot().connected||!accepted||hints.open)return;
  b.callPilot?.pause();
  const line=b.snapshot().current||{},text=line.hanzi||line.panda;
  if(b.snapshot().grammarPractice?.id==='experience'){
   q('.pgc-hint-body').textContent='Опыт: глагол + 过. Отрицание: 没 + глагол + 过.';
   q('.pgc-examples').replaceChildren(el('p','pgc-example','去过 qù guo · бывал / 没去过 méi qù guo · не бывал'));
   q('.pgc-hint-status').textContent='Ответь голосом или текстом.';
   hints.showModal();return;
  }
  if(b.snapshot().grammarPractice?.id==='both'){
   q('.pgc-hint-body').textContent='Поставь 又 перед каждым качеством: 又 + качество + 又 + качество.';
   q('.pgc-examples').replaceChildren(el('p','pgc-example','好看 hǎokàn · красивая   /   舒服 shūfu · удобная   /   便宜 piányi · недорогая'));
   q('.pgc-hint-status').textContent='Скажи фразу целиком или ответь текстом.';
   hints.showModal();return;
  }
  const guided=b.callPilot?.lessonHint?.(text);
  const activeQuestion=guidedHsk1Questions.find(question=>isLessonCallQuestion(question,text));
  const reviewed=activeQuestion?acceptedGuidedHints(activeQuestion):[];
  const curated=courseHintsFor(text,route.level);
  const fallback=hsk1&&route.kind==='original'?classicHintsFor(text).map((item,i)=>({...item,level:i<3?'Простой':'Средний'})):classicHintsFor(text);
  let examples=curated.length?curated:reviewed.length?reviewed:guided?[guided]:fallback;
  if(route.level===1&&route.lesson===1&&replyKey(text)==='你好'){
   examples=examples.filter(row=>['你好','你好我叫小明'].includes(replyKey(row.zh))).map((row,i)=>({...row,level:i?'Средний':'Простой'}));
  }
  q('[data-level="more"]').textContent=(curated.length||hsk1&&route.kind==='original')?'Средние':'Сложнее';
  const withToneCards=examples.some(item=>item.syllables?.length);
  hints.classList.toggle('pgc-hints-reviewed',withToneCards);
  const target=q('.pgc-examples');target.replaceChildren();q('.pgc-hint-status').textContent='';let unavailableAudio=0;
  const selectable=!!replyKey(text)&&!b.callPilot?.snapshot().done;
  q('.pgc-hint-body').textContent=examples.length
   ? (selectable?'Нажми на фразу, чтобы послушать, или на «Ответить этим», чтобы отправить.':'Нажми на фразу, чтобы послушать.')+(withToneCards?' 0 — нейтральный тон.':'')
   : 'Для этой реплики пока нет подготовленных примеров.';
  for(const item of examples){
   const card=document.createElement('article');card.className='pgc-example';card.dataset.difficulty=item.level;
   const hasAudio=!!b.callPilot?.hintAudio(item.zh);if(!hasAudio)unavailableAudio++;
   const sample=el(hasAudio?'button':'div','pgc-hint-sample');
   if(hasAudio){sample.type='button';sample.setAttribute('aria-label','Прослушать '+item.zh);sample.onclick=()=>{b.callPilot?.pause();previewing=!!b.callPilot?.playHint(item.zh);q('.pgc-hint-status').textContent=previewing?'Прослушай и повтори самостоятельно.':''};}
   card.append(sample);
   const level=document.createElement('span');level.className='pgc-example-level';level.textContent=item.level;
   const zh=document.createElement('strong');zh.className='pgc-example-zh';zh.lang='zh-CN';zh.textContent=item.zh;
   const py=document.createElement('span');py.className='pgc-example-py';py.textContent=item.py;
   const ru=document.createElement('span');ru.className='pgc-example-ru';ru.textContent=item.ru;
   sample.append(level,zh);
   if(item.syllables?.length){
    const strip=el('div','pgc-example-tones');
    strip.setAttribute('aria-label','Подсказка произношения по слогам');
    for(const s of item.syllables){
     const chip=el('span','pgc-example-tone');
     chip.setAttribute('aria-label',s.py+', '+(s.expected?s.expected+'-й тон':'нейтральный тон'));
     const ns='http://www.w3.org/2000/svg';
     const mark=document.createElementNS(ns,'svg');
     mark.setAttribute('viewBox','0 0 12 12');mark.setAttribute('width','10');mark.setAttribute('height','10');
     mark.setAttribute('aria-hidden','true');mark.setAttribute('focusable','false');mark.style.color='#ffe392';
     const trace=document.createElementNS(ns,'path');
     trace.setAttribute('d',['M5 6h2','M2 4h8','M2 9l8-6','M2 5l4 5 4-6','M2 3l8 6'][s.expected]);
     trace.setAttribute('fill','none');trace.setAttribute('stroke','currentColor');trace.setAttribute('stroke-width','1.6');
     trace.setAttribute('stroke-linecap','round');trace.setAttribute('stroke-linejoin','round');mark.append(trace);
     chip.append(el('b','',s.py),mark,el('small','',String(s.expected)));
     strip.append(chip);
    }
    sample.append(strip,ru);
   }else sample.append(py,ru);
   if(!hasAudio)sample.append(el('small','pgc-hint-unavailable','Без записи'));
   if(selectable){
    const use=el('button','pgc-example-use','Ответить этим');use.type='button';
    use.setAttribute('aria-label','Ответить этим: '+item.zh);
    use.onclick=()=>{
     const live=bridge(),current=live?.snapshot().current,call=live?.callPilot;
     if(!hints.open||root.dataset.phase!=='active'||!call?.snapshot().connected||call.snapshot().done||replyKey(current?.hanzi||current?.panda)!==replyKey(text)){
      q('.pgc-hint-status').textContent='Реплика изменилась. Закрой и снова открой подсказку.';
      return;
     }
     if(previewing)call.pause();
     previewing=false;hints.close();closeComposer();
     live.send(item.zh);refresh();
    };
    card.append(use);
   }
   target.append(card);
  }
  q('.pgc-hint-status').textContent=!examples.length?'':unavailableAudio?`Озвучено: ${examples.length-unavailableAudio} из ${examples.length} фраз.`:`Озвучены все ${examples.length} примеров.`;
  updateHints();filterHints('all');hints.showModal();target.scrollTop=0;requestAnimationFrame(()=>{target.scrollTop=0});
 };
 let writingFromHints=false;
 q('.pgc-hint-write').onclick=()=>{
  const live=bridge();if(root.dataset.phase!=='active'||!live?.callPilot?.snapshot().connected||live.snapshot().active)return;
  if(previewing)live.callPilot.pause();
  previewing=false;writingFromHints=true;hints.close();
  focusCallComposer(q('.pgc-text'));
 };
 hints.addEventListener('close',()=>{if(previewing)bridge()?.callPilot?.pause();previewing=false;if(!writingFromHints)q('.pgc-speak').focus({preventScroll:true});writingFromHints=false});
 q('.pgc-text form').onsubmit=e=>{e.preventDefault();const input=q('.pgc-text input'),value=input.value.trim();if(value&&bridge()){input.value='';input.blur();q('.pgc-text').open=false;bridge().send(value);const echo=q('.pgc-own-line');echo.textContent='Ты: '+value;echo.hidden=false;refresh()}};
 if(standardCourse)root.addEventListener('click',event=>{
  if(handsFree&&event.target.closest('.pgc-hint,.pgc-settings,.pgc-write-menu,.pgc-repeat')){
   clearTimeout(listenTimer);listenTimer=0;pendingListen=true;bridge()?.callPilot?.suspendMic?.();
  }
 },true);
 timer=setInterval(refresh,200);refresh();
 document.addEventListener('visibilitychange',()=>{if(document.hidden){pauseListening();ringer.stop();}else if(root.dataset.phase==='incoming'&&!ringer.isActive())beginRinging()});
 window.addEventListener('pagehide',()=>{pauseListening();clearTimeout(acceptTimer);clearInterval(timer);ringer.stop();bridge()?.callPilot?.hangup()},{once:true});
}

