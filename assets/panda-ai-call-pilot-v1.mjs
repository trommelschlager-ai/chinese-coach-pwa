// Explicit classic call pilot. Existing Panda Brain and ASR remain the source of truth.
import {classicHintsFor} from './panda-ai-classic-hints-v2.mjs?v=3';
import {createCallRinger} from './panda-ai-call-ringer-v1.mjs?v=2';
import {applyApprovedCallLayout} from './panda-ai-call-reference-v2.mjs?v=6';
const params=new URLSearchParams(location.search);
const hsk2=params.get('practice')==='day'&&params.get('from')==='hsk2-lesson1';
const hsk1=params.get('lesson')==='1'&&params.get('from')==='hsk1-first';
const tonePilot=hsk1&&params.get('tone')==='1';
if(params.get('call')==='1'&&!params.has('scenario')&&(hsk1||hsk2))mount();
async function mount(){
 const art='./assets/panda-ai-call-art-20261203/';
 const back=hsk2?'./hsk2-lesson1.html?step=8':'./hsk1-first-v189.html';
 const root=document.createElement('section');root.id='pg-classic-call';root.dataset.phase='incoming';root.dataset.tonePilot=String(tonePilot);
 root.setAttribute('aria-label','Разговорный звонок Panda AI');
 root.innerHTML=`
 <div class="pgc-screen"><div class="pgc-ground" aria-hidden="true"></div>
 <header class="pgc-header"><button type="button" class="pgc-back" aria-label="Вернуться в урок">←</button><div><strong>PANDA AI</strong><small>Разговорный тренажёр китайского</small></div><button type="button" class="pgc-settings" aria-label="Настройки">⚙</button></header>
 <div class="pgc-incoming"><img class="pgc-hero" src="${art}incoming-hero.webp" alt="Розовая панда в наушниках"><div class="pgc-incoming-symbol" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M7 3H4a2 2 0 0 0-2 2c1 9 8 16 17 17a2 2 0 0 0 2-2v-3l-5-3-2 2a13 13 0 0 1-6-6l2-2-3-5Z"/></svg></div><h1>Panda AI звонит…</h1><p>Входящий звонок</p><p class="pgc-ready" role="status">Подключаю тренажёр…</p><button class="pgc-enable-ring" type="button" hidden disabled aria-hidden="true"></button><p class="pgc-ring-status" role="status" hidden></p>
 <div class="pgc-calls"><button type="button" class="pgc-round pgc-decline"><img src="${art}decline.webp" alt=""><span>Отклонить</span></button><button type="button" class="pgc-round pgc-answer" disabled><img src="${art}answer.webp" alt=""><span>Ответить</span></button></div></div>
 <div class="pgc-active" hidden>
 <div class="pgc-badges"><b>HSK${hsk2?2:1}</b><span>Урок 1</span></div>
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
 q('.pgc-back').onclick=ret;q('.pgc-decline').onclick=ret;q('.pgc-hangup').onclick=ret;
 const options=q('.pgc-options'),hints=q('.pgc-hints');
 const tonePanel=q('.pgc-tone-summary');let toneKey='';
 q('.pgc-tone-enabled').onchange=e=>{bridge()?.callPilot?.setToneEnabled(e.target.checked);toneKey='';renderTone(bridge()?.callPilot?.tone?.());};
 function renderTone(result,busy){
  if(!tonePilot){tonePanel.hidden=true;toneKey='';return;}
  result=!q('.pgc-tone-enabled').checked?{status:'off'}:result??{status:'unavailable',reason:'bridge-unavailable'};
  root.dataset.toneStatus=result.status;
  const key=JSON.stringify(result);if(key===toneKey)return;toneKey=key;tonePanel.replaceChildren();tonePanel.hidden=false;
  const label=document.createElement('span');label.className='pgc-tone-label';label.textContent='Panda Tone AI · '+({idle:'ожидаю голосовой ответ',recording:'запись голоса…',processing:'анализ…',measured:'приблизительные контуры',off:'выключено'}[result.status]||({ 'unsupported-phrase':'фраза вне пилота','uncertain-text':'текст распознан неуверенно','unsupported-device':'устройство не поддерживает запись','capture-unavailable':'нет доступа к записи','microphone-conflict':'микрофон занят распознаванием','capture-error':'ошибка записи','empty-recording':'нет записи','capture-timeout':'запись не завершилась','decode-or-worker':'ошибка анализа','bridge-unavailable':'модуль не подключён','text-only':'введён текст, не голос','cancelled':'запись отменена'}[result.reason]||'нет надёжного сигнала'));tonePanel.append(label);
  if(result.referenceOnly&&result.status==='measured')label.textContent='Panda Tone AI · 你好 (текст не проверен)';
  if(result.status!=='measured'){if(result.status==='idle'||result.status==='unavailable'){const hint=document.createElement('span');hint.className='pgc-tone-help';hint.textContent='Приветствия · 我很好 · 我是学生';tonePanel.append(hint);const test=document.createElement('button');test.type='button';test.className='pgc-tone-sample';test.textContent='Отдельный тест: 你好';test.onclick=()=>{const p=bridge()?.callPilot;if(!p||p.snapshot().voiceBusy||bridge()?.snapshot().active)return;closeComposer();p.recordTone?.('你好');};tonePanel.append(test)}return;}
  const row=document.createElement('div');row.className='pgc-tone-row';
  for(const s of result.syllables){const cell=document.createElement('span');cell.className='pgc-tone-cell';const han=document.createElement('b');han.textContent=s.han+' '+s.py;const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 56 24');svg.setAttribute('aria-label','Измеренный контур слога '+s.han+'; границы приблизительны');let d='',pen=false;for(const [i,v] of (s.shape||[]).entries()){if(v==null){pen=false;continue}d+=(pen?' L':' M')+(4+i*12)+' '+(12-Math.max(-10,Math.min(10,v)));pen=true}if(d){const line=document.createElementNS(svg.namespaceURI,'path');line.setAttribute('d',d);line.setAttribute('fill','none');line.setAttribute('stroke','#9cd9f1');line.setAttribute('stroke-width','2');svg.append(line)}else{const t=document.createElementNS(svg.namespaceURI,'text');t.setAttribute('x','28');t.setAttribute('y','15');t.setAttribute('text-anchor','middle');t.setAttribute('fill','#b3c2ca');t.setAttribute('font-size','12');t.textContent='—';svg.append(t)}cell.append(han,svg);row.append(cell)}tonePanel.append(row);
  if(bridge()?.callPilot?.hintAudio(result.phrase)){const sample=document.createElement('button');sample.type='button';sample.className='pgc-tone-sample';sample.textContent='▶ Образец фразы';sample.onclick=()=>{const p=bridge()?.callPilot;if(p&&!p.snapshot().voiceBusy&&!bridge()?.snapshot().active)p.playHint(result.phrase)};tonePanel.append(sample)}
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
  q('.pgc-phase').textContent=speaking?'Панда говорит…':snap.active?'Панда слушает…':cs.done?'Диалог завершён':'Твой ответ';
  q('.pgc-speak').disabled=speaking||cs.done||(!snap.active&&pilot.tone?.()?.status==='recording');q('.pgc-speak').classList.toggle('recording',snap.active);
  q('.pgc-speak span').textContent=snap.active?'Стоп':'Говорить';q('.pgc-speak').setAttribute('aria-label',snap.active?'Остановить запись':'Говорить');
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
  const line=b.snapshot().current||{},examples=classicHintsFor(line.hanzi||line.panda);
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
