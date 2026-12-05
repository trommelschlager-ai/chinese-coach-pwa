import {mountApprovedCallCharacter} from './panda-call-character-v1.mjs';
import {courseDayToneEnabled,courseHSK1Lesson,COURSE_HSK1_BACK} from './panda-tone-course-gate-v1.mjs';
// Explicit classic call pilot. Existing Panda Brain and ASR remain the source of truth.
import {classicHintsFor} from './panda-ai-classic-hints-v2.mjs?v=3';
import {createCallRinger} from './panda-ai-call-ringer-v1.mjs?v=2';
import {applyApprovedCallLayout} from './panda-ai-call-reference-v2.mjs?v=23';
const params=new URLSearchParams(location.search);
const hsk2=params.get('practice')==='day'&&params.get('from')==='hsk2-lesson1';
const courseLesson=courseHSK1Lesson(params);
const hsk1=!!courseLesson||(params.get('lesson')==='1'&&params.get('from')==='hsk1-first');
const tonePilot=(hsk1&&params.get('tone')==='1')||courseDayToneEnabled(params);
if(params.get('call')==='1'&&!params.has('scenario')&&(hsk1||hsk2))mount();
async function mount(){
 const art='./assets/panda-ai-call-art-20261203/';
 const back=hsk2?'./hsk2-lesson1.html?step=8':courseLesson?'./'+COURSE_HSK1_BACK[courseLesson]:'./hsk1-first-v189.html';
 const root=document.createElement('section');root.id='pg-classic-call';root.dataset.phase='incoming';root.dataset.tonePilot=String(tonePilot);
 root.setAttribute('aria-label','Разговорный звонок Panda AI');
 root.innerHTML=`
 <div class="pgc-screen"><div class="pgc-ground" aria-hidden="true"></div>
 <header class="pgc-header"><button type="button" class="pgc-back" aria-label="Вернуться в урок">←</button><div><strong>PANDA AI</strong><small>Разговорный тренажёр китайского</small></div><button type="button" class="pgc-settings" aria-label="Настройки">⚙</button></header>
 <div class="pgc-incoming"><img class="pgc-hero" src="${art}incoming-hero.webp" alt="Розовая панда в наушниках"><div class="pgc-incoming-symbol" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M7 3H4a2 2 0 0 0-2 2c1 9 8 16 17 17a2 2 0 0 0 2-2v-3l-5-3-2 2a13 13 0 0 1-6-6l2-2-3-5Z"/></svg></div><h1>Panda AI звонит…</h1><p>Входящий звонок</p><p class="pgc-ready" role="status">Подключаю тренажёр…</p><button class="pgc-enable-ring" type="button" hidden disabled aria-hidden="true"></button><p class="pgc-ring-status" role="status" hidden></p>
 <div class="pgc-calls"><button type="button" class="pgc-round pgc-decline"><img src="${art}decline.webp" alt=""><span>Отклонить</span></button><button type="button" class="pgc-round pgc-answer" disabled><img src="${art}answer.webp" alt=""><span>Ответить</span></button></div></div>
 <div class="pgc-active" hidden>
 <div class="pgc-badges"><b>HSK${hsk2?2:1}</b><span>Урок ${courseLesson||1}</span></div>
 <div class="pgc-timer"><span aria-hidden="true">🎙</span><time>00:00</time></div><div class="pgc-phase" role="status">Панда готова</div>
 <img class="pgc-hero" src="${art}conversation-hero.webp" alt="Панда приветствует ученика">
 <div class="pgc-question" aria-live="polite" aria-atomic="true"><strong lang="zh-CN" class="pgc-zh"></strong><span class="pgc-py"></span><span class="pgc-ru"></span><small class="pgc-missing" hidden>Для этой фразы пока нет MP3</small></div>
 <div class="pgc-actions" role="group" aria-label="Помощь в разговоре"><button type="button" class="pgc-pinyin-toggle" aria-pressed="true" aria-label="Пиньинь"><i aria-hidden="true">ā</i><span>Пиньинь</span></button><button type="button" class="pgc-translation-toggle" aria-pressed="true" aria-label="Перевод"><i aria-hidden="true">文/A</i><span>Перевод</span></button><button type="button" class="pgc-repeat" aria-label="Повторить"><i aria-hidden="true">↻</i><span>Повторить</span></button><button type="button" class="pgc-hint" aria-label="Подсказка и примеры" aria-haspopup="dialog"><i aria-hidden="true">💡</i><span>Подсказка</span></button><button type="button" class="pgc-speed" aria-label="Скорость 0.8×"><i aria-hidden="true">◴</i><span>Скорость 0.8×</span></button></div>
 <div class="pgc-calls"><button type="button" class="pgc-round pgc-speak"><img src="${art}speak.webp" alt=""><span>Говорить</span></button><button type="button" class="pgc-round pgc-speaker" aria-label="Выключить громкую связь" aria-pressed="true"><span class="pgc-speaker-disk" aria-hidden="true">🔊</span><span>Динамик</span></button><button type="button" class="pgc-round pgc-hangup"><img src="${art}hangup.webp" alt=""><span>Завершить</span></button></div>
 <details class="pgc-text"><summary>Ответить текстом / помощь</summary><form><input maxlength="160" lang="zh-CN" aria-label="Ответ по-китайски" placeholder="Напиши по-китайски…"><button type="submit">Отправить</button></form><p class="pgc-status" role="status"></p><p class="pgc-feedback"></p></details><div class="pgc-tone-summary" hidden aria-live="polite"></div>
 </div>
 <p class="pgc-art-warning" hidden>Тестовый экран: графика ещё не импортирована.</p>
 <img class="pgc-wave" src="${art}wave.webp" alt="">
 </div>
 <dialog class="pgc-options"><h2>Настройки разговора</h2><label><input type="checkbox" class="pgc-ring-enabled" checked> Мелодия звонка</label><label><input type="checkbox" class="pgc-vibrate-enabled" checked> Вибрация</label><button type="button" class="pgc-output-select" hidden>Выбрать аудиовыход устройства</button><p>Пиньинь и перевод включаются отдельно кнопками под репликой.</p><label class="pgc-tone-setting" ${tonePilot?'':'hidden'}><input type="checkbox" class="pgc-tone-enabled" checked> Диагностика тонов (эксперимент)</label><p>Контуры голоса измеряются локально. Оценка правильности тонов пока не подтверждена.</p><button type="button" class="pgc-close">Готово</button></dialog>
 <dialog class="pgc-hints" aria-label="Подсказка и примеры"><div class="pgc-sheet-grip" aria-hidden="true"></div><h2>💡 Подсказки и примеры</h2><p class="pgc-hint-body"></p><div class="pgc-hint-switches"><label><input type="checkbox" class="pgc-hint-py" checked> Пиньинь</label><label><input type="checkbox" class="pgc-hint-ru" checked> Перевод</label></div><div class="pgc-hint-levels" role="group" aria-label="Сложность примеров"><button type="button" data-level="all" aria-pressed="true">Все</button><button type="button" data-level="Простой" aria-pressed="false">Простые</button><button type="button" data-level="more" aria-pressed="false">Сложнее</button></div><div class="pgc-examples" tabindex="0" aria-label="Примеры от простого к сложному"></div><p class="pgc-hint-status" role="status"></p><button type="button" class="pgc-close">Готов говорить</button></dialog>`;
 const css=document.createElement('link');css.rel='stylesheet';css.href='./assets/panda-ai-call-pilot-v1.css?v=7';document.head.append(css);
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
  ringStarted=true;root.dataset.ringing='true';ringSound='pending';ringVibration='pending';
  q('.pgc-enable-ring').hidden=true;ringer.start();root.dataset.ringing='true';showRingStatus();refresh();
 }
 const ret=()=>{clearTimeout(acceptTimer);acceptTimer=0;ringer.stop();bridge()?.callPilot?.hangup();location.assign(back)};
 root.querySelectorAll('img').forEach(img=>img.addEventListener('error',()=>{img.hidden=true;q('.pgc-art-warning').hidden=false;}));
 document.body.append(root);document.documentElement.dataset.classicCall='true';
 applyApprovedCallLayout(root);
 if(tonePilot&&params.get('animate')==='1'){
  let mounted=false;
  const startAnimation=()=>{if(mounted||root.dataset.referenceArt!=='ready')return;mounted=true;observer.disconnect();mountApprovedCallCharacter(root,{readLevel:()=>window.PandaApprovedBridge337?.getCallAnimationLevel?.()??0});};
  const observer=new MutationObserver(startAnimation);observer.observe(root,{attributes:true,attributeFilter:['data-reference-art']});startAnimation();
  window.addEventListener('pagehide',()=>observer.disconnect(),{once:true});
 }
 q('.pgc-back').onclick=ret;q('.pgc-decline').onclick=ret;q('.pgc-hangup').onclick=ret;
 const options=q('.pgc-options'),hints=q('.pgc-hints');
 const tonePanel=q('.pgc-tone-summary');let toneKey='',expandedToneId=null;
 const toneDialog=document.createElement('dialog');toneDialog.className='pgc-tone-detail';toneDialog.setAttribute('aria-label','Графики тонов');root.append(toneDialog);
 const toneHeading=document.createElement('header'),toneTitle=document.createElement('strong'),toneClose=document.createElement('button');
 toneTitle.textContent='🐼 Panda Tone AI';toneClose.type='button';toneClose.textContent='Закрыть';toneClose.onclick=()=>toneDialog.close();toneHeading.append(toneTitle,toneClose);
 const toneDetailBody=document.createElement('div');toneDetailBody.className='pgc-tone-detail-body';toneDialog.append(toneHeading,toneDetailBody);
 const el=(tag,cls,txt)=>{const a=document.createElement(tag);if(cls)a.className=cls;if(txt!=null)a.textContent=txt;return a;};
 // V32: keep only an explicitly limited diagnostic summary on this device.
 const reportKey='panda-tone-v32-last-reports';
 let reports=[],reportSignature='',storageFailed=false;
 try{const saved=JSON.parse(localStorage.getItem(reportKey)||'[]');if(Array.isArray(saved))reports=saved.filter(x=>typeof x==='string').slice(-3);}catch{storageFailed=true;}
 const fmtMs=x=>Number.isFinite(x)?x+' мс':'нет данных';
 function buildReport(r){
  const lines=['Panda Tone V32 · '+(r.phrase||'без текста'),'Статус: '+r.status+' · смысл принят: '+(r.contentAccepted?'да':'нет')];
  if(r.recognizedText)lines.push('Распознано: '+String(r.recognizedText).slice(0,80));
  if(r.candidate)lines.push('Не подтверждённый вариант: '+String(r.candidate).slice(0,80));
  if(r.reason)lines.push('Причина: '+r.reason);
  if(r.signal)lines.push('Длительность: '+r.signal.duration+' с · пик: '+r.signal.peakDb+' дБFS · RMS: '+r.signal.rmsDb+' дБFS');
  lines.push('Запись: '+fmtMs(r.recordingMs)+' · после остановки: '+fmtMs(r.analysisMs)+' · декодирование: '+fmtMs(r.decodeMs)+' · ASR: '+fmtMs(r.asrMs)+' · высота: '+fmtMs(r.pitchMs));
  if(r.asrTiming){const t=r.asrTiming;lines.push('Модель: '+fmtMs(t.modelWaitMs)+' · первый проход: '+fmtMs(t.primaryMs)+' · повтор: '+fmtMs(t.retryMs)+' · остаток: '+fmtMs(t.tailMs)+' · проходов: '+t.passes);}
  if(r.evidence){const e=r.evidence;lines.push('Границы: '+e.boundarySource+' · кадров: '+e.frames+' · исключён хвост: '+(e.tailExcluded?'да':'нет'));for(const x of e.syllables)lines.push(x.token+': '+x.startMs+'–'+x.endMs+' мс · кадров '+x.frames+' · размах '+x.spanMs+' мс · разрыв '+x.maxGapMs+' мс · '+x.state);}
  lines.push('Границы приблизительные. Оценка тонов не подтверждена.');return lines.join('\n');
 }
 function rememberReport(r){
  if(!['measured','unavailable'].includes(r.status)||!Number.isFinite(r.recordingMs)||(!r.signal&&!r.evidence&&!r.analysisMs))return;
  const report=buildReport(r),signature=String(r.id)+':'+report;
  if(signature===reportSignature)return;reportSignature=signature;
  reports=[...reports,report].slice(-3);
  try{localStorage.setItem(reportKey,JSON.stringify(reports));storageFailed=false;}catch{storageFailed=true;}
 }
 const reportDialog=el('dialog','pgc-tone-detail pgc-tone-reports');reportDialog.setAttribute('aria-label','Последние отчёты Panda Tone');root.append(reportDialog);
 const reportHeader=el('header',''),reportTitle=el('strong','','Отчёты Panda Tone'),reportClose=el('button','','×');
 reportClose.type='button';reportClose.setAttribute('aria-label','Закрыть');reportClose.onclick=()=>reportDialog.close();reportHeader.append(reportTitle,reportClose);
 const reportBody=el('div','pgc-tone-detail-body'),reportField=el('textarea',''),reportFeedback=el('p','pgc-tone-info','');
 reportField.readOnly=true;reportField.rows=10;reportField.setAttribute('aria-label','Текст диагностических отчётов');
 Object.assign(reportField.style,{width:'100%',boxSizing:'border-box',fontSize:'14px',color:'#e6f2f8',background:'#0d2029',border:'1px solid #84929a',borderRadius:'10px',padding:'10px'});
 const copyReports=el('button','pgc-tone-sample','Копировать отчёт'),clearReports=el('button','pgc-tone-sample','Удалить отчёты');
 copyReports.type=clearReports.type='button';
 function refreshReports(){reportField.value=reports.join('\n\n');copyReports.disabled=clearReports.disabled=!reports.length;reportFeedback.textContent=storageFailed?'Память браузера недоступна: отчёт сохраняется только до закрытия страницы.':reports.length?'Последние '+reports.length+' отчёта · только на этом устройстве, без аудио.':'Отчётов пока нет.';}
 copyReports.onclick=async()=>{try{await navigator.clipboard.writeText(reportField.value);reportFeedback.textContent='Отчёт скопирован.';}catch{reportField.focus();reportField.select();reportFeedback.textContent='Выделенный текст можно скопировать вручную.';}};
 clearReports.onclick=()=>{reports=[];try{localStorage.removeItem(reportKey);storageFailed=false;}catch{storageFailed=true;}refreshReports();if(storageFailed)reportFeedback.textContent='Не удалось удалить данные из памяти браузера.';};
 reportBody.append(reportField,copyReports,clearReports,reportFeedback);reportDialog.append(reportHeader,reportBody);
 const openReports=()=>{refreshReports();if(toneDialog.open)toneDialog.close();if(options.open)options.close();if(!reportDialog.open)reportDialog.showModal();};
 const reportSettings=el('button','pgc-tone-sample','Последние отчёты');reportSettings.type='button';reportSettings.hidden=!tonePilot;reportSettings.onclick=openReports;options.insertBefore(reportSettings,options.querySelector('.pgc-close'));
 // A recovery entry on the incoming screen is visible only if reports exist.
 const recovery=el('button','pgc-report-recovery','Последние отчёты');recovery.type='button';recovery.hidden=!tonePilot||!reports.length;recovery.onclick=()=>{ringer.stop();openReports();};root.append(recovery);
 const recoveryCss=el('style','');recoveryCss.textContent='#pg-classic-call .pgc-report-recovery{position:absolute;bottom:max(12px,env(safe-area-inset-bottom));left:50%;transform:translateX(-50%);z-index:30;background:#10212c;color:#f4d897;border:1px solid #d5af59;border-radius:12px;padding:10px 16px;white-space:nowrap;font-size:14px}#pg-classic-call[data-phase=active] .pgc-report-recovery,#pg-classic-call .pgc-report-recovery[hidden]{display:none!important}';root.append(recoveryCss);
 reportDialog.addEventListener('close',()=>{recovery.hidden=!tonePilot||!reports.length;});
 const openTone=()=>{if(!toneDialog.open)toneDialog.showModal()};
 for(const b of [toneClose,reportClose]){b.textContent='×';b.setAttribute('aria-label','Закрыть');Object.assign(b.style,{width:'44px',minWidth:'44px',maxWidth:'44px',flex:'0 0 44px',padding:'0',fontSize:'28px',lineHeight:'1',textAlign:'center'});}

 const reasons={'local-asr-failed':'локальное распознавание недоступно','asr-no-text':'слова не распознаны','unsupported-phrase':'фраза вне пилота','uncertain-text':'текст распознан неуверенно','unsupported-device':'устройство не поддерживает запись','capture-unavailable':'нет доступа к записи','microphone-conflict':'возможен конфликт микрофона; используй отдельный тест','capture-error':'ошибка записи','empty-recording':'нет записи','capture-timeout':'запись не завершилась','capture-too-long':'запись слишком длинная','decode-or-worker':'не удалось декодировать запись','worker-error':'ошибка модуля анализа','worker-timeout':'анализ не завершился','bridge-unavailable':'модуль не подключён','text-only':'введён текст, не голос','cancelled':'запись отменена','insufficient-signal':'не обнаружена речь','insufficient-pitch':'не удалось выделить высоту голоса','insufficient-boundary-evidence':'не удалось разделить слоги','unsupported-input':'неподдерживаемая запись'};
 q('.pgc-tone-enabled').onchange=e=>{bridge()?.callPilot?.setToneEnabled(e.target.checked);toneKey='';renderTone(bridge()?.callPilot?.tone?.());};
 function makeCurve(s,large=false,phrase=''){
  const flexibleThird=phrase==='我很好'&&s.han==='我'&&s.expected===null;
  const cell=el('span','pgc-tone-cell');cell.append(el('b','',s.han+' '+s.py),el('small','pgc-tone-number',s.expected===null?(flexibleThird?'3 / 2':'контекст'):s.expected===0?'нейтр.':s.lexical!==s.expected?s.lexical+' → '+s.expected:String(s.expected)));
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 120 54');svg.setAttribute('aria-label','Учебная форма и измеренный контур '+s.han);
  const addPath=(values,color,dashed)=>{let d='',pen=false;for(const [i,v] of (values||[]).entries()){if(!Number.isFinite(v)){pen=false;continue}d+=(pen?' L':' M')+(22+i*23)+' '+(27-Math.max(-20,Math.min(20,v*3.2)));pen=true}if(!d)return;const path=document.createElementNS(svg.namespaceURI,'path');path.setAttribute('d',d);path.setAttribute('fill','none');path.setAttribute('stroke',color);path.setAttribute('stroke-width',dashed?'1.7':'2.6');path.setAttribute('stroke-linecap','round');if(dashed)path.setAttribute('stroke-dasharray','4 3');svg.append(path);};
  for(const [x1,y1,x2,y2] of [[22,49,114,49],[22,49,22,4]]){const axis=document.createElementNS(svg.namespaceURI,'line');for(const [key,value] of Object.entries({x1,y1,x2,y2,stroke:'#b7c3ca','stroke-width':'.7'}))axis.setAttribute(key,value);svg.append(axis)}
  for(const v of [6,0,-6]){
   const y=27-v*3.2,grid=document.createElementNS(svg.namespaceURI,'line');
   for(const [k,val] of Object.entries({x1:22,y1:y,x2:114,y2:y,stroke:'#768695','stroke-width':'.55',opacity:'.6'}))grid.setAttribute(k,val);
   svg.append(grid);
   const tick=document.createElementNS(svg.namespaceURI,'text');
   for(const [k,val] of Object.entries({x:19,y:y+2.5,'text-anchor':'end','font-size':9,fill:'#c3cfda'}))tick.setAttribute(k,val);
   tick.textContent=v>0?'+'+v:String(v);svg.append(tick);
  }
  if(flexibleThird){addPath([0,-1,-2,-3,-3],'#d0d5da',true);addPath([-3,-2,0,2,3],'#a0adb9',true);}
  else addPath(s.guide,'#d0d5da',true);
  addPath(s.shape,'#26d9f2',false);
  const fragment=s.partial?.status==='partial-voiced-fragment'&&s.partial.points?.length>=5?s.partial:null;
  if(fragment&&!s.shape?.some(Number.isFinite)){
   const values=fragment.points.map(p=>12*Math.log2(p.hz));const sorted=[...values].sort((a,b)=>a-b),mid=(sorted[Math.floor((sorted.length-1)/2)]+sorted[Math.floor(sorted.length/2)])/2;
   const d=fragment.points.map((p,i)=>(i&&!p.break?'L':'M')+(22+92*(p.t-fragment.start)/(fragment.end-fragment.start)).toFixed(2)+' '+(27-Math.max(-20,Math.min(20,(values[i]-mid)*3.2))).toFixed(2)).join(' ');
   const line=document.createElementNS(svg.namespaceURI,'path');for(const [k,v] of Object.entries({d,fill:'none',stroke:'#f9c76b','stroke-width':2.6,'stroke-linecap':'round'}))line.setAttribute(k,v);svg.append(line);cell.dataset.measured='partial';svg.setAttribute('aria-label','Частичный голосовой участок '+s.han+'; тон не оценён');
   const number=cell.querySelector('.pgc-tone-number');number.textContent+=' · часть';
  }else if(!s.shape?.some(Number.isFinite)){const missing=document.createElementNS(svg.namespaceURI,'text');for(const [k,v] of Object.entries({x:68,y:27,'text-anchor':'middle','font-size':12,fill:'#fff4a8',stroke:'#07121c','stroke-width':2,'paint-order':'stroke'}))missing.setAttribute(k,v);missing.textContent='Нет данных';svg.append(missing);cell.dataset.measured='false'}else cell.dataset.measured='true';cell.append(svg);
  if(large)cell.append(el('small','pgc-tone-verdict',s.shape?.some(Number.isFinite)?'Контур измерен':fragment?'Частичный участок · без оценки':'Нет данных'));
  return cell;
 }
 function renderTone(result,busy){
  if(!tonePilot){tonePanel.hidden=true;toneKey='';return;}
  result=!q('.pgc-tone-enabled').checked?{status:'off'}:result??{status:'unavailable',reason:'bridge-unavailable'};
  root.dataset.toneStatus=result.status;tonePanel.dataset.confirmation=String(!!result.candidate);
  const key=JSON.stringify(result);if(key===toneKey)return;toneKey=key;rememberReport(result);tonePanel.replaceChildren();toneDetailBody.replaceChildren();tonePanel.hidden=false;const footer=tonePanel.closest('.pgc-ref-response');if(footer)footer.scrollTop=0;
  const stateText=({idle:'ожидаю голосовой ответ',loading:'загрузка модели китайского…',recording:'говори сейчас…',processing:'анализ…',measured:'контуры готовы',off:'выключено'}[result.status]||reasons[result.reason]||'нет надёжного сигнала');
  if(['measured','unavailable'].includes(result.status)&&Number.isFinite(result.recordingMs)){const top=el('div','pgc-tone-info');top.append(el('p','','После остановки: '+fmtMs(result.analysisMs)+' · ASR: '+fmtMs(result.asrMs)+' · высота: '+fmtMs(result.pitchMs)));if(result.signal)top.append(el('p','','RMS: '+result.signal.rmsDb+' дБFS · кадров: '+(result.evidence?.frames??result.voicedFrames??0)));const b=el('button','pgc-tone-sample','Отчёт и копирование');b.type='button';b.onclick=openReports;top.append(b);toneDetailBody.append(top);}
  const label=el('span','pgc-tone-label','🐼 Panda Tone AI · '+(result.status==='measured'?'Контуры тонов':stateText));tonePanel.append(label);
  if(result.referenceOnly&&result.status==='measured')label.textContent='Panda Tone AI · '+result.phrase+(result.contentAccepted?' · смысл принят':' (текст не проверен)');
  const addTest=parent=>{const test=el('button','pgc-tone-sample','Отдельный тест: 你好');test.type='button';test.onclick=()=>{const p=bridge()?.callPilot;if(!p||p.snapshot().voiceBusy||bridge()?.snapshot().active){label.textContent='Panda Tone AI · дождись окончания реплики';return;}if(toneDialog.open)toneDialog.close();closeComposer();p.recordTone?.('你好');};parent.append(test)};
  if(result.status==='idle'||result.status==='unavailable'){
   const actions=el('div','pgc-tone-actions');addTest(actions);if(result.status==='unavailable'){const details=el('button','pgc-tone-sample','Детали');details.type='button';details.onclick=openTone;actions.append(details)}tonePanel.append(actions);
  }
  if(result.rawContour?.length>1&&result.status!=='measured'){
   const raw=el('div','pgc-tone-row');raw.style.setProperty('--tone-count','1');
   const cell=el('span','pgc-tone-cell');cell.append(el('small','pgc-tone-number','Твой голос · без привязки к слогам'));
   const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 280 48');svg.setAttribute('aria-label','Измеренная высота голоса без оценки тонов');
   const points=result.rawContour.filter(p=>Number.isFinite(p.t)&&Number.isFinite(p.y));const start=points[0]?.t??0,span=Math.max(.001,(points.at(-1)?.t??0)-start);
   let d='';for(const [i,p] of points.entries()){d+=(i===0||p.break?' M':' L')+(6+268*(p.t-start)/span).toFixed(1)+' '+(24-Math.max(-20,Math.min(20,p.y*3.2))).toFixed(1);}
   const path=document.createElementNS(svg.namespaceURI,'path');for(const [k,v] of Object.entries({d,fill:'none',stroke:'#26d9f2','stroke-width':'2','stroke-linecap':'round'}))path.setAttribute(k,v);svg.append(path);cell.append(svg);raw.append(cell);tonePanel.append(raw);toneDetailBody.append(raw.cloneNode(true));
   tonePanel.append(el('span','pgc-tone-legend-mini',result.status==='processing'?'Распознаём слова…':'Слова не подтверждены · без оценки тонов'));
  }
  if(result.syllables?.length){
   const row=el('div','pgc-tone-row');row.style.setProperty('--tone-count',String(result.syllables.length));for(const s of result.syllables)row.append(makeCurve(s,false,result.phrase));if(result.status==='measured'){tonePanel.append(row);row.tabIndex=0;row.setAttribute('role','button');row.setAttribute('aria-label','Увеличить графики тонов');row.onclick=openTone;row.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openTone()}};if(!result.candidate)tonePanel.append(el('span','pgc-tone-legend-mini','┄ Образец   ━ Твой голос'));}
   toneDetailBody.append(el('p','pgc-tone-phrase',result.phrase||''));
   const largeRow=el('div','pgc-tone-row');for(const s of result.syllables)largeRow.append(makeCurve(s,true,result.phrase));toneDetailBody.append(largeRow);
   toneDetailBody.append(el('p','pgc-tone-legend','┄ Учебная форма · ━ Твой голос'));toneDetailBody.append(el('p','pgc-tone-info','Шкала: относительная высота в полутонах (−6…+6); сравнивается форма, а не абсолютная высота. Образец схематический, это не оценка.'));if(result.phrase==='我很好')toneDetailBody.append(el('p','pgc-tone-info','В 我很好 допустимы низкий третий или второй тон 我; 很 произносится вторым тоном.'));if(result.syllables.some(s=>s.partial))toneDetailBody.append(el('p','pgc-tone-info','Жёлтая линия: измеренный фрагмент голоса. Границы приблизительные, тон не оценён.'));
  }
  if(result.candidate){label.textContent='Возможно: '+result.candidate;label.style.flexShrink='0';const confirm=el('button','pgc-tone-sample','Да, '+result.candidate);confirm.type='button';confirm.style.minHeight='22px';confirm.style.flexShrink='0';confirm.onclick=()=>{if(bridge()?.callPilot?.confirmToneText(result.candidate)){confirm.disabled=true;confirm.textContent='Ответ принят';label.textContent='Panda Tone AI · '+result.candidate+' · текст подтверждён'}};tonePanel.append(confirm);toneDetailBody.append(el('p','pgc-tone-info','Свободное распознавание: '+(result.recognizedText||'нет текста')+'. Контекстный вариант не подтверждён.'))}
  toneDetailBody.append(el('p','pgc-tone-info',result.status==='measured'?'Границы слогов приблизительные. Правильность тона пока не оценена.':stateText));
  if(result.signal){toneDetailBody.append(el('p','pgc-tone-info','Запись: '+result.signal.duration+' с · пик '+result.signal.peakDb+' дБFS · RMS '+result.signal.rmsDb+' дБFS · голосовых кадров: '+(result.voicedFrames??0)+' · усиление ×'+Number(result.signal.gain??1).toFixed(1)));if(result.status==='unavailable')toneDetailBody.append(el('p','pgc-tone-info','Повтори отдельно без записи экрана; при возможности открой в Chrome. График ученика отсутствует, если высота голоса не выделена.'));}
  if(result.referenceOnly)toneDetailBody.append(el('p','pgc-tone-info',result.contentAccepted?'Распознанный текст совпадает с допустимым ответом. Уверенность распознавания низкая; правильность тонов не оценена.':'Содержание записи не проверено. Результат не влияет на диалог.'));if(Number.isFinite(result.asrMs))toneDetailBody.append(el('p','pgc-tone-info','Распознавание: '+result.asrMs+' мс'));
  if(Number.isFinite(result.recordingMs)){const fmt=x=>Number.isFinite(x)?(x/1000).toFixed(2)+' с':'—';toneDetailBody.append(el('p','pgc-tone-info','V23 · запись: '+fmt(result.recordingMs)+' · остановка: '+({silence:'автоматическая',limit:'лимит времени',manual:'ручная'}[result.endReason]||'—')+' · декодирование: '+fmt(result.decodeMs)+' · слова: '+fmt(result.asrMs)+' · высота голоса: '+fmt(result.pitchMs)+' · после остановки: '+fmt(result.analysisMs)));}
  if(result.evidence){const e=result.evidence;toneDetailBody.append(el('p','pgc-tone-info','Диагностика · границы: '+(e.tailExcluded?'уточнены после исключения конечного шума':'исходные')+' · кадров: '+e.frames));for(const s of e.syllables)toneDetailBody.append(el('p','pgc-tone-info',s.token+' · '+s.startMs+'–'+s.endMs+' мс · кадров '+s.frames+' · размах по времени '+s.spanMs+' мс · наибольший разрыв '+s.maxGapMs+' мс · '+({full:'контур',partial:'часть',missing:'нет данных'}[s.state])));if(e.tailExcluded)toneDetailBody.append(el('p','pgc-tone-info','Конец области анализа: '+e.originalEndMs+' → '+e.proposedEndMs+' мс.'));}
  if(result.asrError)toneDetailBody.append(el('p','pgc-tone-info','Код сбоя распознавания: '+result.asrError));
  if(result.asrTiming){const t=result.asrTiming;const sec=v=>(v/1000).toFixed(2)+' с';toneDetailBody.append(el('p','pgc-tone-info','Модель: '+sec(t.modelWaitMs)+' · первый проход: '+sec(t.primaryMs)+' · повтор: '+sec(t.retryMs)+' · проходов: '+t.passes+' · режим: '+(t.streaming?'потоковый':'пакетный')+(Number.isFinite(t.tailMs)?' · остаток после Стоп: '+sec(t.tailMs):'')));}
  if(result.phrase&&bridge()?.callPilot?.hintAudio(result.phrase)){const sample=el('button','pgc-tone-sample','▶ Образец фразы');sample.type='button';sample.onclick=()=>{const p=bridge()?.callPilot;if(p&&!p.snapshot().voiceBusy&&!bridge()?.snapshot().active)p.playHint(result.phrase)};toneDetailBody.append(sample)}
  addTest(toneDetailBody);
  if((result.status==='measured'||result.status==='unavailable')&&result.manual&&expandedToneId!==result.id){expandedToneId=result.id;openTone();}
 }

 const bindTextToggle=(selector,line)=>{const button=q(selector),target=q(line);button.onclick=()=>{const show=button.getAttribute('aria-pressed')!=='true';button.setAttribute('aria-pressed',String(show));target.classList.toggle('pgc-text-concealed',!show);target.setAttribute('aria-hidden',String(!show));};};
 bindTextToggle('.pgc-pinyin-toggle','.pgc-py');bindTextToggle('.pgc-translation-toggle','.pgc-ru');
 q('.pgc-settings').onclick=()=>options.showModal();
  for(const selector of ['.pgc-ring-enabled','.pgc-vibrate-enabled'])q(selector).onchange=()=>{if(root.dataset.phase==='incoming'&&ringStarted)beginRinging()};
 // Automatically attempt the ringtone and vibration without an extra button.
 // A fresh external tab may deny autoplay or vibration. Never gate answering
 // on those permissions; an ordinary tap on the incoming artwork can retry.
 queueMicrotask(()=>{if(!document.hidden&&root.dataset.phase==='incoming')beginRinging()});
 let activationRetried=false;
 const retryRing=e=>{
  if(activationRetried||!e.isTrusted||document.hidden||root.dataset.phase!=='incoming'||e.target?.closest?.('button, a, input, dialog'))return;
  if(ringSound==='blocked'||ringVibration==='blocked'||!ringStarted){activationRetried=true;beginRinging()}
 };
 root.addEventListener('click',retryRing);
 for(const d of [options,hints])d.querySelector('.pgc-close').onclick=()=>d.close();
 const outputButton=q('.pgc-output-select');
 outputButton.hidden=!bridge()?.callPilot?.canSelectAudioOutput?.();
 outputButton.onclick=async()=>{try{const selected=await bridge()?.callPilot?.selectAudioOutput?.();q('.pgc-ring-status').textContent=selected?'Аудиовыход изменён.':''}catch{q('.pgc-ring-status').textContent='Браузер не разрешил выбрать аудиовыход.'}};
 let started=0,rate=hsk2?1:.8,last='',readySince=Date.now(),timer=0;
 function refresh(){
  const b=bridge(),pilot=b?.callPilot;
  if(!pilot){
   if(Date.now()-readySince>15000)q('.pgc-ready').textContent='Тренажёр не загрузился. Вернись в урок и попробуй снова.';
   return;
  }
  q('.pgc-ready').textContent='';q('.pgc-answer').disabled=false;
  if(!started)return;
  if(!accepted){q('.pgc-phase').textContent='Подключаемся…';renderTone(pilot.tone?.());return;}
  const snap=b.snapshot(),cs=pilot.snapshot(),line=cs.voiceLine||snap.current||{};if(snap.active&&q('.pgc-text').open)closeComposer();renderTone(pilot.tone?.(),cs.voiceBusy);
  q('.pgc-zh').textContent=line.hanzi||line.panda||'';q('.pgc-py').textContent=line.pinyin||'';q('.pgc-ru').textContent=line.ru||'';
  q('.pgc-missing').hidden=!!snap.audioAvailable;
  const elapsed=Math.max(0,Math.floor((Date.now()-started)/1000));
  q('time').textContent=String(Math.floor(elapsed/60)).padStart(2,'0')+':'+String(elapsed%60).padStart(2,'0');
  const speaking=cs.voiceBusy||snap.pose==='talking';
  const toneStatus=pilot.tone?.()?.status,localModelState=cs.localModelState;
  const sherpaMode=localModelState!==null&&localModelState!==undefined;
  const preparing=sherpaMode&&localModelState==='loading';
  const analyzing=sherpaMode&&toneStatus==='processing';
  const connecting=sherpaMode&&snap.active&&!preparing&&!analyzing&&toneStatus!=='recording';
  const micRecording=snap.active&&(!sherpaMode||toneStatus==='recording');
  q('.pgc-phase').textContent=speaking?'Панда говорит…':analyzing?'Анализ записи…':preparing?'Подготовка модели…':connecting?'Подключение микрофона…':micRecording?'Панда слушает…':cs.done?'Диалог завершён':sherpaMode&&localModelState==='error'?'Модель не загружена. Повтори попытку.':'Твой ответ';
  q('.pgc-speak').disabled=speaking||cs.done||preparing||connecting||['loading','processing'].includes(toneStatus)||(!snap.active&&toneStatus==='recording');q('.pgc-speak').classList.toggle('recording',micRecording);
  q('.pgc-speak span').textContent=micRecording?'Стоп':'Говорить';q('.pgc-speak').setAttribute('aria-label',micRecording?'Остановить запись':'Говорить');
  q('.pgc-repeat').disabled=!snap.audioAvailable||cs.voiceBusy;
  q('.pgc-speed span').textContent=String(rate)+'×';q('.pgc-speed').setAttribute('aria-label','Скорость '+rate+'×');
  const statusText=tonePilot?(snap.status||'').replace(/Тоны (?:произношения |по тексту )?не оценивались\.?/g,'').trim():snap.status||'';if(q('.pgc-status').textContent!==statusText)q('.pgc-status').textContent=statusText;if(q('.pgc-feedback').textContent!==(snap.feedback||''))q('.pgc-feedback').textContent=snap.feedback||'';
  const source=document.getElementById('message');if(source?.value&&snap.status!==last&&/неуверенно/i.test(snap.status||'')&&document.activeElement!==q('.pgc-text input'))q('.pgc-text input').value=source.value;
  last=snap.status;
 }
 q('.pgc-answer').onclick=()=>{const p=bridge()?.callPilot;if(!p)return;ringer.stop();clearTimeout(acceptTimer);accepted=false;started=Date.now();root.dataset.phase='active';showRingStatus();q('.pgc-incoming').hidden=true;q('.pgc-active').hidden=false;q('.pgc-zh').textContent='';q('.pgc-py').textContent='';q('.pgc-ru').textContent='';q('.pgc-phase').textContent='Подключаемся…';p.rate(rate);refresh();acceptTimer=setTimeout(()=>{if(root.dataset.phase!=='active')return;accepted=true;p.accept();refresh()},1000)};
 function closeComposer(){const details=q('.pgc-text');details.querySelector('input').blur();details.open=false;}
 q('.pgc-repeat').onclick=()=>bridge()?.play();q('.pgc-speak').onclick=()=>{closeComposer();bridge()?.mic();};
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
  const b=bridge();if(!b||hints.open)return;
  b.callPilot?.pause();
  const line=b.snapshot().current||{},courseExamples=b.callPilot?.courseHints?.()||[],examples=courseExamples.length?courseExamples:classicHintsFor(line.hanzi||line.panda);
  const target=q('.pgc-examples');target.replaceChildren();q('.pgc-hint-status').textContent='';let unavailableAudio=0;
  q('.pgc-hint-body').textContent=examples.length===1&&examples[0].zh==='我是学生。'?'Представь, что ты студент. Ответь полной фразой.':examples.length?'Прочитай пример и произнеси свой ответ.':'Для этой реплики пока нет подготовленных примеров.';
  for(const item of examples){
   const card=document.createElement('article');card.className='pgc-example';card.dataset.difficulty=item.level;
   const level=document.createElement('span');level.className='pgc-example-level';level.textContent=item.level;
   const zh=document.createElement('strong');zh.className='pgc-example-zh';zh.lang='zh-CN';zh.textContent=item.zh;
   const py=document.createElement('span');py.className='pgc-example-py';py.textContent=item.py;
   const ru=document.createElement('span');ru.className='pgc-example-ru';ru.textContent=item.ru;
   card.append(level,zh,py,ru);
   const hasAudio=!!b.callPilot?.hintAudio(item.zh);if(!hasAudio)unavailableAudio++;
   const play=document.createElement('button');play.type='button';play.className='pgc-example-play'+(hasAudio?'':' unavailable');play.textContent=hasAudio?'▶':'🔊';play.disabled=!hasAudio;play.setAttribute('aria-label',hasAudio?'Прослушать '+item.zh:'Нет точной записи Xiaoxiao: '+item.zh);if(!hasAudio)play.title='Для этой фразы пока нет точной MP3-записи утверждённого голоса Xiaoxiao';
   play.onclick=()=>{b.callPilot?.pause();previewing=!!b.callPilot?.playHint(item.zh);q('.pgc-hint-status').textContent=previewing?'Прослушай и повтори самостоятельно.':''};card.append(play);
   target.append(card);
  }
  q('.pgc-hint-status').textContent=unavailableAudio?`Точная озвучка Xiaoxiao есть для ${examples.length-unavailableAudio} из ${examples.length} фраз.`:'Для всех примеров есть точная озвучка Xiaoxiao.';
  updateHints();filterHints('all');hints.showModal();target.scrollTop=0;requestAnimationFrame(()=>{target.scrollTop=0});
 };
 hints.addEventListener('close',()=>{if(previewing)bridge()?.callPilot?.pause();previewing=false;q('.pgc-speak').focus({preventScroll:true})});
 q('.pgc-text form').onsubmit=e=>{e.preventDefault();const input=q('.pgc-text input'),value=input.value.trim();if(value&&bridge()){input.value='';input.blur();q('.pgc-text').open=false;bridge().send(value);refresh()}};
 timer=setInterval(refresh,200);refresh();
 document.addEventListener('visibilitychange',()=>{if(document.hidden)ringer.stop();else if(root.dataset.phase==='incoming'&&!ringer.isActive())beginRinging()});
 window.addEventListener('pagehide',()=>{clearInterval(timer);ringer.stop();bridge()?.callPilot?.hangup()},{once:true});
}
