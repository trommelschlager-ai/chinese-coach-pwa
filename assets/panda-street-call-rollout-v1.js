/* Shared call shell for the published Street lessons. Lesson prompts and answers stay in their own engines. */
(()=>{
'use strict';
const base=new URL('./',document.currentScript.src);
let keyboardDock;import(new URL('panda-street-keyboard-dock-v1.mjs',base).href).then(m=>{keyboardDock=m},()=>{});
const ringModule=import(new URL('panda-ai-call-ringer-v1.mjs?v=2',base).href).catch(()=>null);
let incomingRinger=null,ringGeneration=0,acceptTimer=0;
const incomingPauseMs=1750;
let streetIntroTimer=0;
function cancelAccept(){clearTimeout(acceptTimer);acceptTimer=0;}
function stopIncomingRing(){
 ringGeneration++;
 const old=incomingRinger;incomingRinger=null;old?.stop();
}
function beginIncomingRing(screen,byGesture=false){
 if(screen!==node||screen.dataset.callPhase!=='incoming'||acceptTimer||document.hidden)return;
 const activate=screen.querySelector('[data-ui=enableRing]');
 if(!byGesture&&navigator.userActivation&&!navigator.userActivation.hasBeenActive){activate.hidden=false;return}
 const generation=++ringGeneration;
 if(incomingRinger?.isActive())incomingRinger.stop();
 ringModule.then(m=>{
  if(generation!==ringGeneration||screen!==node||!screen.isConnected||document.hidden)return;
  if(!m)return;
  incomingRinger=m.createCallRinger({
   onBlocked:blocked=>{if(generation===ringGeneration)activate.hidden=!blocked},
  });
  activate.hidden=true;
  incomingRinger.start();
 });
}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&node?.dataset.callPhase==='incoming')stopIncomingRing()});
const images=['panda-street-call-incoming-approved.webp','panda-street-call-active-approved.webp'].map(p=>new URL(p,base).href);
const icon=(d,view='0 0 64 64',fill='currentColor')=>'<svg aria-hidden="true" viewBox="'+view+'" fill="'+fill+'"><path '+(fill==='none'?'stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" ':'')+'d="'+d+'"/></svg>';
const hang=icon('M5 33C18 16 46 16 59 33l-7 12-11-3-2-9c-5-2-9-2-14 0l-2 9-11 3z');
const answer=icon('M22 8h-9a5 5 0 0 0-5 5c0 23 19 43 43 43a5 5 0 0 0 5-5v-9l-14-6-5 6c-7-3-12-8-15-15l6-5z');
const hintIcon=icon('M11 23h10m-9 4h8m-6 3h4m-6-10c0-3.1-4-4.1-4-9a8 8 0 1 1 16 0c0 4.9-4 5.9-4 9Z','0 0 32 32','none');
const esc=s=>String(s??'').replace(/[<>&"']/g,x=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[x]));
let node, clockId, rec, speechTimer, stopSpeech, capture, loading=false, localOn=false, session=0, settings, playing, behind, returnFocus;
const normalize=s=>String(s??'').normalize('NFKC').replace(/[\p{P}\s]/gu,'');
let localModule;
let toneState=null,toneApi=null,toneImport;
const toneModule=()=>toneImport??=import(new URL('panda-street-shared-tone-v1.mjs?v=3',base).href).then(m=>(toneApi=m)).catch(e=>{toneImport=null;throw e;});
function drawTone(){
 const panel=node?.querySelector('.street-tone-panel');
 if(!panel||!toneState)return;
 if(toneApi)toneApi.paint(panel,toneState,node.dataset.callPhase==='active');
 else{
  panel.textContent='Загружаю шкалу тонов…';panel.hidden=false;
  toneModule().then(drawTone).catch(()=>{if(panel.isConnected)panel.textContent='Шкала не загрузилась. Попробуй ответить снова.'});
 }
}
function setTone(text,hint,blob=null){
 const state=toneState={text,hint,target:toneApi?.targetFor(text,hint),phase:blob?'processing':'reference'};
 drawTone();
 toneModule().then(async m=>{
  if(toneState!==state)return;
  state.target=m.targetFor(text,hint);drawTone();
  if(!blob)return;
  const actual=await m.analyze(blob,text,state.target);if(toneState!==state)return;
  state.actual=actual;state.phase=actual?'measured':'unavailable';drawTone();
 }).catch(()=>{});
}

const reserve=()=>localModule??=import(new URL('panda-ai-beginner-speech-v1.mjs?v=2',base).href).catch(e=>{localModule=null;throw e;});
function cancelMic(){clearTimeout(speechTimer);const old=rec;rec=null;stopSpeech=null;try{old?.abort()}catch{}const t=capture;capture=null;clearTimeout(t?.timer);t?.r?.cancel();loading=false}
function silence(){if(playing){playing.pause();playing=null}window.PandaStreetCallVisual?.stop()}
function dispose(){cancelAccept();clearTimeout(streetIntroTimer);keyboardDock?.releaseStreetComposer();stopIncomingRing();toneState=null;cancelMic();silence();clearInterval(clockId);if(node){window.PandaStreetCallVisual?.mount(null);node.remove();node=null}if(behind){behind.inert=false;behind=null}if(returnFocus?.isConnected)returnFocus.focus({preventScroll:true});returnFocus=null}
function start(){dispose();localOn=false;session=Date.now();settings={py:true,ru:true,rate:1,sound:true}}
function ownAudio(a,animate=true){if(!settings?.sound)return false;silence();playing=a;a.playbackRate=settings.rate;if(animate)window.PandaStreetCallVisual?.track(a);return true}
const option=(id,label,mark,pressed='')=>'<button type="button" class="call-tool" data-ui="'+id+'" '+pressed+'><span class="tool-icon">'+mark+'</span><span>'+label+'</span></button>';
// Older HSK1 lessons pass one [hanzi, pinyin, translation, usage] tuple;
// newer calls pass a list of [hanzi, pinyin, translation, hasRecording] rows.
function normalizeHintRows(hint){
 if(!Array.isArray(hint)||!hint.length)return [];
 const list=Array.isArray(hint[0]);
 return (list?hint:[hint]).filter(row=>Array.isArray(row)&&typeof row[0]==='string'&&row[0].trim()).map(([zh,py,ru,recording])=>[zh,typeof py==='string'?py:'',typeof ru==='string'?ru:'',list?recording:recording===true]);
}
// Reviewed variants are scoped to an existing, visible option in this turn.
const shortReplyRows = new Map([
 ["好久不见！",["你好！","Nǐ hǎo!","Привет!"]],
 ["叫我小明就行。",["我叫小明。","Wǒ jiào Xiǎomíng.","Меня зовут Сяомин."]],
 ["不太忙，你呢？",["不太忙。","Bú tài máng.","Не очень занят."]],
 ["还没呢。",["还没。","Hái méi.","Ещё нет."]],
 ["就在前面。",["在前面。","Zài qiánmiàn.","Впереди."]],
 ["我有点忙。",["有点忙。","Yǒudiǎn máng.","Немного занят."]],
 ["还没想好。",["没想好。","Méi xiǎng hǎo.","Ещё не решил."]],
 ["我九九年的，你呢？",["我九九年的。","Wǒ jiǔjiǔ nián de.","Я 99-го года."]],
 ["我今年四十四岁，你呢？",["我四十四岁。","Wǒ sìshísì suì.","Мне 44 года."]],
 ["我是二〇〇二年出生的。",["我二〇〇二年的。","Wǒ èr líng líng èr nián de.","Я 2002-го года."]],
 ["这个不太方便说。",["不方便说。","Bù fāngbiàn shuō.","Неудобно об этом говорить."]],
 ["我最近又忙又累。",["又忙又累。","Yòu máng yòu lèi.","И занят, и устал."]],
 ["我最近睡得还不错。",["睡得不错。","Shuì de búcuò.","Сплю неплохо."]],
 ["我喜欢一边吃饭，一边听音乐。",["一边吃饭，一边听音乐。","Yìbiān chīfàn, yìbiān tīng yīnyuè.","Ем и одновременно слушаю музыку."]],
 ["我一下班就想回家。",["一下班就想回家。","Yí xiàbān jiù xiǎng huí jiā.","Как только заканчиваю работу, хочу домой."]],
 ["虽然挣钱不容易，但是我还得工作。",["虽然挣钱不容易，但还得工作。","Suīrán zhèngqián bù róngyì, dàn hái děi gōngzuò.","Хотя зарабатывать нелегко, всё равно надо работать."]],
 ["行啊，没问题！",["行啊！","Xíng a!","Да, давай!"]],
 ["地铁站门口见吧。",["地铁站门口见。","Dìtiězhàn ménkǒu jiàn.","Увидимся у входа в метро."]],
 ["下雨了。要不在咖啡店见？",["咖啡店见吧。","Kāfēidiàn jiàn ba.","Давай встретимся в кафе."]],
 ["我快到了，你呢？",["我快到了。","Wǒ kuài dào le.","Я почти на месте."]],
 ["我去看电影了。",["去看电影了。","Qù kàn diànyǐng le.","Сходил в кино."]],
 ["我跟朋友去了夜市。",["跟朋友去了夜市。","Gēn péngyou qù le yèshì.","Сходил с другом на ночной рынок."]],
 ["我哪儿也没去。",["哪儿也没去。","Nǎr yě méi qù.","Никуда не ходил."]],
 ["我在家看电影了。",["在家看电影了。","Zài jiā kàn diànyǐng le.","Посмотрел фильм дома."]],
 ["我打算去看电影。",["打算看电影。","Dǎsuàn kàn diànyǐng.","Собираюсь посмотреть фильм."]],
 ["我打算在家休息。",["打算在家休息。","Dǎsuàn zài jiā xiūxi.","Планирую отдохнуть дома."]],
 ["我还没想好。",["还没想好。","Hái méi xiǎng hǎo.","Ещё не решил."]],
 ["有空，怎么了？",["有空。","Yǒu kòng.","Да, я свободен."]],
 ["周末没空，下次吧。",["周末没空。","Zhōumò méi kòng.","На выходных не могу."]],
 ["我还是有点儿累。",["还有点累。","Hái yǒudiǎn lèi.","Я всё ещё немного устал."]],
 ["刚看到。",["看到了。","Kàndào le.","Да, увидел."]],
 ["不好意思，刚才没看手机。",["刚才没看手机。","Gāngcái méi kàn shǒujī.","Только что не смотрел в телефон."]],
].map(([full, line])=>[normalize(full), line]));
function mount(s){
 const originalRows=normalizeHintRows(s.hint);
 const originalKeys=new Set(originalRows.map(r=>normalize(r[0])));
 const aliases=new Map(), shortRows=[];
 if(s.phase==='active'&&s.reply)for(const full of originalRows){
  const line=shortReplyRows.get(normalize(full[0]));if(!line)continue;
  const key=normalize(line[0]);if(originalKeys.has(key)||aliases.has(key))continue;
  aliases.set(key,full[0]);shortRows.push(line);
 }
 // Keep original cards (and their audio). Show a single short answer first;
 // the others are accepted without making the hint sheet longer.
 const preferred=shortRows.find(line=>aliases.get(normalize(line[0]))===originalRows[0]?.[0]);
 const hintRows=preferred&&!s.hintTapAudio?[preferred,...originalRows]:originalRows;
 const toneRows=[...originalRows,...shortRows];
 const knownReply=text=>Boolean(s.voiceMatch?.(text)||aliases.has(normalize(text)));
 const replyValue=text=>s.voiceMatch?.(text)?text:(aliases.get(normalize(text))??text);
 const toneHint=text=>toneRows.find(row=>normalize(row[0])===normalize(text))??hintRows[0];
 if(!settings)start();
 const previousScroll=s.phase==='active'&&node?.dataset.callPhase==='active'?node.scrollTop:0;
 cancelAccept();keyboardDock?.releaseStreetComposer();stopIncomingRing();cancelMic();silence();clearInterval(clockId);node?.remove();
 const root=node=document.createElement('section');
 root.className='app street-shared-call';
 root.dataset.step='9';root.dataset.callPhase=s.phase;
 root.setAttribute('aria-label','Звонок Panda AI Street');root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');
 const baseContent='<button type="button" class="call-back" data-ui="close">← К уроку</button><div class="call-brand"><strong>Panda AI Street</strong></div>';
 if(s.phase==='incoming'){
  const incomingImage=images[0];
  root.innerHTML='<div class="call-screen incoming-screen">'+baseContent+'<div class="incoming-art"><img alt="Panda Street" src="'+incomingImage+'"></div><h2 lang="zh-Hans">熊猫来电</h2><p>Panda Street звонит...</p><p class="street-incoming-status" role="status">Входящий видеозвонок</p><button type="button" class="street-enable-ring" data-ui="enableRing" hidden>Включить звук и вибрацию</button><div class="call-ringing-actions"><button type="button" class="call-action decline" data-ui="close" aria-label="Отклонить звонок">'+hang+'</button><button type="button" class="call-action answer" data-ui="accept" aria-label="Ответить на звонок">'+answer+'</button><small>Отклонить</small><small>Ответить</small></div>'+(typeof s.skip==='function'?'<button type="button" class="street-call-skip" data-ui="skip">Пропустить и продолжить</button>':'')+'</div>';
 }else if(s.phase==='ended'){
  root.innerHTML='<div class="call-screen ended-screen">'+baseContent+'<div class="call-end-state"><h2>Разговор завершён</h2><p>'+esc(s.feedback)+'</p>'+(s.ending?.length?'<div class="call-phrase"><strong lang="zh-Hans">'+esc(s.ending[0])+'</strong><span>'+esc(s.ending[1])+'</span><span>'+esc(s.ending[2])+'</span></div>':'')+'<section class="street-tone-panel" aria-live="polite" hidden></section><button type="button" data-ui="close">Продолжить урок →</button></div></div>';
 }else{
  const q=s.question??[];const h=hintRows;
  const previous=s.reciprocal?('<div class="call-phrase street-previous-line"><strong lang="zh-Hans">'+esc(s.reciprocal[0])+'</strong><span data-copy="py" '+(settings.py?'':'hidden')+'>'+esc(s.reciprocal[1])+'</span><span data-copy="ru" '+(settings.ru?'':'hidden')+'>'+esc(s.reciprocal[2])+'</span></div>'):'';
  root.innerHTML='<div class="call-screen active-screen">'+baseContent+'<div class="active-art"><img alt="Panda Street" src="'+images[1]+'"><canvas class="street-call-motion" aria-hidden="true"></canvas></div><div class="active-call-title"><strong>Panda Street</strong><small>Разговор · <time></time></small></div>'+previous+'<div class="call-phrase"><strong lang="zh-Hans">'+esc(q[0])+'</strong><span data-copy="py" '+(settings.py?'':'hidden')+'>'+esc(q[1])+'</span><span data-copy="ru" '+(settings.ru?'':'hidden')+'>'+esc(q[2])+'</span></div><div class="street-call-middle"><button type="button" class="street-call-menu-button" data-ui="menu" aria-label="Меню звонка" aria-expanded="false">⋯</button><div class="street-call-tool-pane" hidden><div class="call-tools">'+option('py','Пиньинь','ā','aria-pressed="'+settings.py+'"')+option('ru','Перевод','文','aria-pressed="'+settings.ru+'"')+option('write','Написать','✎')+option('speed','Скорость '+settings.rate+'×','◷')+option('repeat','Повторить','⟳')+option('sound','Звук','♪','aria-pressed="'+settings.sound+'"')+'</div><button type="button" class="street-call-local-option" data-ui="local">'+(localOn?'Вернуться к браузерному вводу':'Распознать на устройстве (~38 МБ)')+'</button></div><dialog class="call-cue street-hint-sheet" aria-label="Варианты ответа"><header><b>Варианты ответа</b><button type="button" class="street-hint-dismiss" data-ui="hintClose" aria-label="Закрыть подсказку" autofocus>×</button></header><div class="call-hint-list" tabindex="0" aria-label="Список фраз">'+h.map((x,i)=>{
   const copy='<strong lang="zh-Hans">'+esc(x[0])+'</strong><small class="call-hint-pinyin">'+esc(x[1])+'</small><small class="call-hint-translation">'+esc(x[2])+'</small>';
   const canPlay=x[3]&&typeof s.playHint==='function';
   const tap=s.hintTapAudio&&canPlay;
   return '<div class="call-hint-row'+(tap?' call-hint-row-tap':'')+'">'+
    (tap?'<button type="button" class="call-hint-sample" data-ui="hintAudio" data-index="'+i+'" aria-label="Слушать '+esc(x[0])+'">'+copy+'</button>':'<div>'+copy+(canPlay?'':'<small class="call-hint-translation">Без записи</small>')+'</div>')+
    '<button type="button" class="call-hint-use" data-ui="hintUse" data-index="'+i+'">Ответить этим</button>'+
    (canPlay&&!tap?'<button type="button" class="call-hint-audio" data-ui="hintAudio" data-index="'+i+'" aria-label="Прослушать вариант '+(i+1)+'">🔊</button>':'')+'</div>';
  }) .join('')+'</div></dialog><form class="call-compose" hidden><label class="call-answer-label"><textarea rows="1" autocomplete="off" placeholder="Напиши по-китайски…" aria-label="Ответ панде"></textarea></label><button class="call-send" type="submit">Отправить</button><button class="call-close-compose" type="button" data-ui="dismissWrite" aria-label="Закрыть поле ввода">×</button></form><p class="call-own-line" aria-live="polite" hidden></p><p class="call-feedback" id="street-shared-feedback" role="status">'+esc(s.feedback)+'</p><button type="button" class="street-call-local-quick" data-ui="local" hidden>Распознать на устройстве (~38 МБ)</button></div><section class="street-tone-panel" aria-live="polite" hidden></section><div class="call-bottom-controls"><button type="button" class="call-bottom" data-call-mic data-ui="mic" aria-pressed="false" aria-label="Говорить"><span>Говорить</span></button><button type="button" class="call-bottom" data-call-hint data-ui="hint" aria-expanded="false">'+hintIcon+'<span>Подсказка</span></button><button type="button" class="call-bottom" data-call-end data-ui="close"><span>Завершить</span></button></div></div>';
 }
 if(!behind){const main=document.querySelector('main');if(main&&!main.inert){returnFocus=document.activeElement;behind=main;main.inert=true}}
 const css=document.createElement('style');
 css.textContent='.street-shared-call .call-hint-use,.street-shared-call .call-close-compose{border:1px solid #b69457;border-radius:8px;background:#17202b;color:#ffe2a3;padding:6px;font:600 12px system-ui}.street-shared-call .call-hint-row{flex-wrap:wrap}.street-shared-call .call-hint-row.call-hint-row-tap{display:grid;grid-template-columns:minmax(0,1fr) auto}.street-shared-call .call-hint-sample{min-height:44px;width:100%;min-width:0;appearance:none;border:0;border-radius:10px;background:transparent;color:inherit;padding:4px 2px;text-align:left;cursor:pointer}.street-shared-call .call-hint-sample small{display:block}.street-shared-call .call-hint-sample:active{background:#f6cd7120}.street-shared-call .call-hint-sample:focus-visible{outline:2px solid #f8d178}.street-shared-call .call-own-line{font-size:13px;color:#c4d8e4;margin:4px 8px;overflow-wrap:anywhere}';
 css.textContent+=`
 .street-shared-call .street-hint-sheet:not([open]){display:none!important}
 .street-shared-call .street-hint-sheet[open]{position:fixed!important;inset:auto 0 max(95px,calc(env(safe-area-inset-bottom) + 85px))!important;margin:0 auto!important;display:flex!important;flex-direction:column;box-sizing:border-box;width:min(calc(100% - 24px),472px);max-width:none;max-height:min(52dvh,420px)!important;padding:0!important;border:1px solid #9e7942;border-radius:17px;background:#121b29;color:#fff2dd;overflow:hidden;box-shadow:0 12px 38px #000b}
 .street-shared-call .street-hint-sheet::backdrop{background:#05091166}
 .street-shared-call .street-hint-sheet header{display:flex;align-items:center;justify-content:space-between;padding:7px 12px;background:#1a2432;color:#ffe0a0;text-align:left;flex:none}
 .street-shared-call .street-hint-sheet .street-hint-dismiss{display:grid;place-items:center;width:34px;height:32px;min-height:0;padding:0;color:#ffe0a0;background:#121a26;border:1px solid #766040;border-radius:9px;font:20px/1 system-ui}
 .street-shared-call .street-hint-sheet .call-hint-list{overflow:auto;overscroll-behavior:contain;touch-action:pan-y;min-height:0;padding:7px 9px 11px;text-align:left}
 `;
 css.textContent+='.street-shared-call .street-enable-ring[hidden]{display:none!important}.street-shared-call .street-enable-ring:not([hidden]){display:inline-flex;align-self:center;align-items:center;justify-content:center;padding:7px 11px;min-height:36px;border:1px solid #a98348;border-radius:16px;background:#17202b;color:#ffe1a0;font:600 12px system-ui}';
 root.append(css);document.body.append(root);root.scrollTop=previousScroll;
 if(s.phase==='incoming')beginIncomingRing(root);
 drawTone();
 root.addEventListener('keydown',e=>{if(e.key==='Escape'&&!root.querySelector('.street-hint-sheet[open]')){e.preventDefault();dispose();s.close()}});
 root.querySelector('[data-ui=accept], [data-ui=close]')?.focus({preventScroll:true});
 const $=sel=>root.querySelector(sel);
 const hintDialog=$('.street-hint-sheet'),hintToggle=$('[data-ui=hint]');
 if(s.skipIntro&&s.phase==='active'){
  const skip=document.createElement('button');skip.type='button';skip.className='street-call-skip';skip.dataset.ui='skipIntro';skip.textContent='К заданию';
  $('.call-feedback').after(skip);
  if(s.introSpeaking)for(const k of ['mic','hint','menu'])$('[data-ui='+k+']').disabled=true;
 }
 let restoreHintFocus=true;
 function closeHint(restore=true){restoreHintFocus=restore;if(hintDialog?.open)hintDialog.close();hintToggle?.setAttribute('aria-expanded','false')}
 if(hintDialog){
  hintDialog.addEventListener('close',()=>{hintToggle.setAttribute('aria-expanded','false');if(restoreHintFocus&&root===node)hintToggle.focus({preventScroll:true})});
  hintDialog.addEventListener('click',e=>{
   if(e.target!==hintDialog)return;
   const b=hintDialog.getBoundingClientRect();
   if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)closeHint();
  });
 }
 const tell=text=>{const el=$('[role=status]');if(el)el.textContent=text};
 const showWrite=(reveal=true)=>{const f=$('form');if(reveal)f.hidden=false;$('.street-call-tool-pane').hidden=true;$('[data-ui=menu]').setAttribute('aria-expanded','false');return f.elements[0]};
 const sendText=text=>{
  if(!text){tell('Сначала введи ответ.');return}
  settings.lastText=text;
  const last=$('.call-own-line');last.textContent='Ты: '+text;last.hidden=false;
  $('form').hidden=true;closeHint(false);
  if(s.showTones!==false&&knownReply(text))setTone(text,toneHint(text));
  s.reply?.(replyValue(text),tell);
 };
 if(s.phase==='active'&&settings.lastText){
  const last=$('.call-own-line');last.textContent='Ты: '+settings.lastText;last.hidden=false;
 }
 const live=()=>root===node&&root.isConnected&&s.phase==='active';
 const mic=(on)=>{const b=$('[data-ui=mic]');const label=on?'Стоп':'Говорить';b.setAttribute('aria-pressed',String(on));b.setAttribute('aria-label',label);b.firstElementChild.textContent=label};
 const offer=(message)=>{tell(message);if(!localOn)$('.street-call-local-quick').hidden=false};
 const result=(text,confidence=null,final=true,blob=null)=>{
  if(!live())return;
  const value=String(text??'').trim().slice(0,120),key=normalize(value);
  if(!/[\u3400-\u9fff]/u.test(key)){offer('Не разобрал китайские слова. Можно повторить или включить распознавание на устройстве.');return}
  const known=knownReply(value)||(!s.voiceMatch&&originalKeys.has(key));
  const sure=final&&known;
  if(s.showTones!==false){
   if(blob||sure)setTone(value,toneHint(value),blob);
   else if(hintRows[0])setTone(hintRows[0][0],hintRows[0]);
  }
  if(sure&&s.reply?.(replyValue(value),tell)===true)return;
  if(s.skipIntro){const last=$('.call-own-line');last.textContent='Панда услышала: '+value;last.hidden=false;tell(final?'Можно сказать «挺好的» или нажать «К заданию».':'Не расслышал до конца. Можно повторить.');return;}
  showWrite().value=value;
  offer('Панда услышала неуверенно. Повтори или проверь текст перед отправкой.');
 };
 async function toggleLocal(){
  if(!live()||loading||capture||rec)return;
  if(localOn){
   localOn=false;tell('Распознавание в браузере включено.');
  }else{
   loading=true;tell('Загружаю распознавание на устройстве…');
   try{await (await reserve()).prepareBeginnerReserve();if(!live())return;localOn=true;$('.street-call-local-quick').hidden=true;tell('Готово. Нажми «Говорить», скажи фразу и нажми «Стоп».')}
   catch{if(live())offer('Не удалось загрузить модель. Можно повторить попытку.')}
   finally{if(live())loading=false}
  }
  if(live())$('.street-call-local-option').textContent=localOn?'Вернуться к браузерному вводу':'Распознать на устройстве (~38 МБ)';
 }
 async function startLocal(){
  if(capture){capture.r?.stop();return}
  silence();
  const t={r:null};capture=t;
  try{
   const m=await reserve();if(!live()||capture!==t)return;
   t.r=m.recordBeginnerReserve();
   if(!await t.r.ready){if(live()&&capture===t)tell('Нет доступа к микрофону. Проверь разрешение в Chrome.');return}
   if(!live()||capture!==t)return;
   mic(true);tell('Слушаю. Скажи фразу и нажми «Стоп».');
   const blob=await t.r.result;if(!live()||capture!==t)return;
   mic(false);tell('Разбираю запись на устройстве…');
   const text=await m.transcribeBeginnerReserve(blob);if(live()&&capture===t)result(text,null,true,blob);
  }catch{if(live()&&capture===t)tell('Не удалось разобрать запись. Попробуй ещё раз.')}
  finally{if(capture===t){capture=null;if(live())mic(false)}}
 }
 async function toneOnly(){
  if(!toneState||!live()||rec||capture||loading)return;
  silence();
  const previous=toneState,t={r:null,tones:true};capture=t;
  try{
   const m=await reserve();if(!live()||capture!==t)return;
   t.r=m.recordBeginnerReserve();
   if(!await t.r.ready){if(live()&&capture===t)tell('Нет доступа к микрофону. Проверь разрешение в Chrome.');return}
   if(!live()||capture!==t)return;
   mic(true);toneState={...previous,phase:'recording'};drawTone();
   tell('Повтори «'+previous.text+'» и нажми «Стоп».');
   t.timer=setTimeout(()=>{if(capture===t)t.r.stop()},6200);
   const blob=await t.r.result;if(!live()||capture!==t)return;
   setTone(previous.text,previous.hint,blob);
   tell('');
  }catch{if(live()&&capture===t){toneState={...previous,phase:'unavailable',actual:null};drawTone();tell('Не удалось записать голос. Попробуй ещё раз.')}}
  finally{clearTimeout(t.timer);if(capture===t){capture=null;if(live())mic(false)}}
 }
 if(s.phase==='active'){
  const time=$('time');
  function clock(){const n=Math.max(0,Math.floor((Date.now()-session)/1000));time.textContent=String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0')}
  clock();clockId=setInterval(clock,1000);
  window.PandaStreetCallVisual?.mount($('.active-art'),session,true);
  $('form').onsubmit=e=>{e.preventDefault();sendText(e.target.elements[0].value.trim())};
 }else window.PandaStreetCallVisual?.mount(null);
 root.addEventListener('click',e=>{
  const b=e.target.closest('button[data-ui]');if(!b)return;
  switch(b.dataset.ui){
   case 'close': dispose();s.close();break;
   case 'skip':if(s.phase==='incoming'&&typeof s.skip==='function'){dispose();s.skip();}break;
   case 'enableRing':beginIncomingRing(root,true);break;
   case 'skipIntro':s.skipIntro?.();break;
   case 'accept':{
    if(acceptTimer||root!==node)break;
    stopIncomingRing();b.disabled=true;
    $('[data-ui=enableRing]').hidden=true;
    $('.street-incoming-status').textContent='Соединяемся…';
    acceptTimer=setTimeout(()=>{
     acceptTimer=0;if(root===node&&root.isConnected)openStreetIntro(s);
    },incomingPauseMs);
    break;
   }
   case 'hint':{
    if(!hintDialog.open){
     const prior=root.scrollTop;restoreHintFocus=true;hintDialog.showModal();b.setAttribute('aria-expanded','true');
     hintDialog.querySelector('.call-hint-list').scrollTop=0;root.scrollTop=prior;
    }
    break;
   }
   case 'hintClose':closeHint();break;
   case 'hintAudio': {const item=hintRows[Number(b.dataset.index)];if(item?.[3])s.playHint?.(item[0]);break}
   case 'menu':{const c=$('.street-call-tool-pane');c.hidden=!c.hidden;b.setAttribute('aria-expanded',!c.hidden);break}
   case 'write':if(keyboardDock)keyboardDock.focusStreetComposer(root,showWrite(false));else showWrite().focus({preventScroll:true});break;
   case 'dismissWrite': $('form').hidden=true;$('[data-ui=menu]').focus({preventScroll:true});break;
   case 'hintUse':{const item=hintRows[Number(b.dataset.index)];if(item)sendText(item[0]);break}
   case 'py':case 'ru':{const k=b.dataset.ui;settings[k]=!settings[k];root.querySelectorAll('[data-copy='+k+']').forEach(el=>{el.hidden=!settings[k]});b.setAttribute('aria-pressed',settings[k]);break}
   case 'repeat':s.repeat?.(tell);break;
   case 'speed':{const opts=[1,.85,1.15];settings.rate=opts[(opts.indexOf(settings.rate)+1)%opts.length];b.lastElementChild.textContent='Скорость '+settings.rate+'×';if(playing)playing.playbackRate=settings.rate;break}
   case 'sound':settings.sound=!settings.sound;b.setAttribute('aria-pressed',settings.sound);if(!settings.sound)silence();break;
   case 'local':toggleLocal();break;
   case 'tone':toneOnly();break;
   case 'mic':{
    if(loading)break;
    if(capture?.tones){capture.r?.stop();break}
    if(localOn){startLocal();break}
    if(rec){stopSpeech?.();break}
    const R=window.SpeechRecognition||window.webkitSpeechRecognition;
    if(!R){offer('Браузер не поддерживает голосовой ввод. Включи распознавание на устройстве.');break}
    silence();const r=rec=new R();r.lang='zh-CN';r.interimResults=true;r.maxAlternatives=3;
    let interim='';
    const valid=()=>rec===r&&live();
    function finish(){
     if(!valid())return false;
     clearTimeout(speechTimer);rec=null;stopSpeech=null;r.onresult=r.onerror=r.onnomatch=r.onend=null;
     try{r.abort()}catch{}mic(false);return true;
    }
    function empty(message){
     if(!finish())return;
     if(interim)result(interim,null,false);else offer(message);
    }
    r.onresult=ev=>{
     if(!valid())return;
     const item=ev.results?.[ev.resultIndex??0],best=item?.[0];
     if(!best?.transcript)return;
     if(item.isFinal===false){interim=best.transcript;tell('Слышу: '+interim);return}
     if(finish())result(best.transcript,Number.isFinite(best.confidence)&&best.confidence>0?best.confidence:null);
    };
    const noSpeech='Не услышал ответ. Нажми «Говорить», чтобы попробовать снова.';
    const waitForFinal=(delay,message)=>{
     if(!valid())return;
     clearTimeout(speechTimer);speechTimer=setTimeout(()=>empty(message),delay);
    };
    let stopping=false;
    stopSpeech=()=>{
     if(!valid()||stopping)return;
     stopping=true;tell('Разбираю ответ…');
     // Some browsers fire neither result nor end after a manual stop.
     waitForFinal(2200,noSpeech);
     try{r.stop()}catch{empty('Не удалось завершить запись. Попробуй ещё раз.')}
    };
    r.onnomatch=()=>empty(noSpeech);
    r.onerror=e=>{
     if(e.error==='no-speech')empty(noSpeech);
     else if(e.error==='not-allowed'||e.error==='service-not-allowed')empty('Нет доступа к микрофону. Проверь разрешение в Chrome.');
     else empty('Распознавание недоступно. Попробуй ещё раз или напиши ответ.');
    };
    r.onend=()=>waitForFinal(1800,noSpeech);
    try{
     r.start();
     if(valid()){mic(true);tell('Слушаю. Скажи ответ по-китайски.');speechTimer=setTimeout(()=>stopSpeech?.(),11500)}
    }catch{empty('Микрофон не запустился. Проверь разрешение в Chrome.')}
    break;
   }
  }
 });
}
function openStreetIntro(incoming){
 const say=(zh,py,ru,file)=>({line:[zh,py,ru],src:new URL('panda-street-voice-v20261125/'+file,base).href});
 const hello=say('哈喽！','Hālou!','Привет!','02.mp3'),hi=say('嗨！','Hāi!','Привет!','03.mp3');
 const ask=say('最近怎么样？','Zuìjìn zěnmeyàng?','Как ты в последнее время?','05.mp3');
 const good=say('挺好的！','Tǐng hǎo de!','Всё хорошо!','07.mp3');
 const soSo=say('还行吧。','Hái xíng ba.','Нормально.','06.mp3');
 const thanks=say('那就好！','Nà jiù hǎo!','Вот и хорошо!','14.mp3');
 const fits=text=>/^(?:(?:哈喽|嗨|你好))?(?:我)?(?:最近)?(?:很好|挺好的?|还行吧?|还好|不错|好|一般般?|不太好|不怎么好|有点累|很累|有点忙|很忙)(?:谢谢(?:你)?)?(?:你呢)?$/u.test(normalize(text));
 let alt=0;try{alt=Number(localStorage.getItem('panda-street-call-intro-v1'))||0;localStorage.setItem('panda-street-call-intro-v1',String((alt+1)%2));}catch{}
 let ended=false;
 function leave(){
  if(ended)return;ended=true;clearTimeout(streetIntroTimer);
  settings.lastText='';incoming.accept();
 }
 function bye(){ended=true;clearTimeout(streetIntroTimer);incoming.close();}
 function sayIntro(line,next=null){
  const stage=node,valid=()=>!ended&&stage===node&&stage.isConnected;
  const clip=new Audio(line.src);
  let finished=false;
  const done=()=>{if(finished||!valid()||!next)return;finished=true;clearTimeout(streetIntroTimer);streetIntroTimer=setTimeout(()=>{if(valid())next()},240)};
  if(!ownAudio(clip)){done();return;}
  if(next){clip.addEventListener('ended',done,{once:true});clip.addEventListener('error',done,{once:true});streetIntroTimer=setTimeout(done,6000);}
  clip.play().catch(()=>{if(next)done();else if(valid())stage.querySelector('[role=status]').textContent='Нажми «Повторить», чтобы услышать вопрос.';});
 }
 function question(){
  mount({phase:'active',question:ask.line,hint:[[...good.line,true],[...soSo.line,true]],hintTapAudio:true,close:bye,skipIntro:leave,showTones:false,
   feedback:'Ответь коротко или переходи к заданию.',repeat:()=>sayIntro(ask),playHint:value=>sayIntro(normalize(value)===normalize(good.line[0])?good:soSo),
   voiceMatch:fits,reply(value,tell){
    if(!fits(value)){tell('Можно сказать «挺好的» или нажать «К заданию».');return false;}
    if(/不太好|不怎么好|累|忙/u.test(value)){leave();return true;}
    mount({phase:'active',question:thanks.line,close:bye,skipIntro:leave,introSpeaking:true,showTones:false});sayIntro(thanks,leave);return true;
   }});
  sayIntro(ask);
 }
 const greeting=alt%2?hi:hello;
 mount({phase:'active',question:greeting.line,close:bye,skipIntro:leave,introSpeaking:true,showTones:false});sayIntro(greeting,question);
}
function launch(config){
 let id=config.first,question=null,revision=0;
 function close(){revision++;config.close?.();}
 function show(){
  const rev=++revision,state=config.get(id);
  if(!state?.question){config.complete?.(id);mount({phase:'ended',feedback:state?.end||'Разговор завершён.',close});return;}
  question=state;const choices=state.choices.filter(o=>o?.line?.[0]);
  const find=value=>choices.find(o=>normalize(o.line[0])===normalize(value));
  const play=(src,tell,animate=true)=>{
   if(!src){tell?.('Для этой реплики пока нет утверждённой записи. Можно прочитать вопрос и ответить.');return}
   const a=new Audio(src);if(!ownAudio(a,animate))return;
   try{Promise.resolve(a.play()).catch(()=>{if(revision===rev)tell?.('Не удалось проиграть реплику. Нажми «Повторить».')});}
   catch{if(revision===rev)tell?.('Не удалось проиграть реплику.');}
  };
  const repeat=tell=>play(state.audio,tell);
  mount({phase:'active',question:state.question,hint:choices.map(o=>[...o.line.slice(0,3),Boolean(o.audio)]),hintTapAudio:true,close,repeat,
   feedback:state.audio?'Ответь голосом, текстом или выбери фразу в подсказке.':'Пока без озвучки вопроса. Можно ответить голосом, текстом или выбрать фразу.',
   voiceMatch:value=>!!find(value),
   playHint:value=>{const option=find(value);if(option?.audio)play(option.audio,undefined,false)},
   reply(value,tell){
    const option=find(value);if(!option){tell('Этого ответа нет в сценарии. Выбери фразу в подсказке или повтори её голосом.');return false}
    config.chosen?.(state.question,option.line);id=option.next;show();return true;
   }
  });
  if(state.audio)repeat(msg=>{if(revision===rev){const el=node?.querySelector('[role=status]');if(el)el.textContent=msg}});
 }
 start();mount({phase:'incoming',close,accept:show,skip:typeof config.skip==='function'?()=>{revision++;config.skip();}:undefined});
}
window.addEventListener('pagehide',dispose);
window.PandaStreetSharedCall=Object.freeze({launch,mount,start,dispose,ownAudio,running:()=>!!node});
})();
/* Whole-card playback in Street lessons. Keep each lesson's recording and playback handlers intact. */
(()=>{
  'use strict';
  const path=location.pathname;
  const h1=path.match(/\/panda-street-slang-lesson([1-7])-preview\.html$/);
  const h2=path.match(/\/street-hsk2-lesson([1-9]|10)-preview(?:\/index\.html|\/?)$/);
  const level2=/\/panda-street-hsk2-lesson2\.html$/.test(path)?2:Number(h2?.[1]);
  if(!h1&&!level2)return;

  const style=document.createElement('style');
  style.textContent=`
    .street-whole-audio-source{display:none!important}
    .street-whole-audio-card{cursor:pointer;touch-action:pan-y}
    .street-whole-audio-card:focus-visible{outline:2px solid #9b3d92;outline-offset:2px}
    .street-whole-audio-card:active{box-shadow:0 3px 14px #8c3b8366!important}
    #pg-content .dialogue-line .bubble.street-whole-audio-layout,
    #app .say.street-whole-audio-layout,#app .word.street-whole-audio-layout{grid-template-columns:minmax(0,1fr)!important}
    #pg-content .example-row.street-whole-audio-layout{grid-template-columns:minmax(0,1fr)!important}
    #pg-content .grammar-card .rule.street-whole-audio-layout{grid-template-columns:minmax(37px,17%) minmax(0,1fr)!important}
    .street-example-target{margin-block:6px;padding:8px;border-radius:12px}
    #pg-content .street-listen-target{width:100%;height:auto;min-height:48px;display:flex;justify-content:center;align-items:center;gap:10px;border-radius:12px;white-space:normal}
    .street-whole-audio-empty{font-size:.8em;opacity:.78}
  `;
  document.head.append(style);

  function promote(card,source){
    if(!card||!source||source.classList.contains('street-whole-audio-source')||
       card.matches('button,a,[role=button]')||
       [...card.querySelectorAll('a,input,textarea,select,button:not(.street-whole-audio-source)')].some(el=>el!==source))return;
    const label=source.dataset.say||source.dataset.val||card.querySelector('[lang=zh-Hans],.zh,.hanzi,.big-hanzi')?.textContent?.trim();
    card.classList.add('street-whole-audio-layout');
    source.classList.add('street-whole-audio-source');
    if(source.disabled){
      const missing=document.createElement('small');
      missing.className='street-whole-audio-empty';
      missing.textContent='Без записи';
      card.append(missing);
      return;
    }
    card.classList.add('street-whole-audio-card');
    card.setAttribute('role','button');
    card.tabIndex=0;
    card.setAttribute('aria-label',label?'Слушать '+label:'Слушать запись');
    card.addEventListener('click',event=>{
      if(!event.target.closest('button,a,input,textarea,select')&&!source.disabled)source.click();
    });
    card.addEventListener('keydown',event=>{
      if(event.target!==card||event.repeat||!['Enter',' '].includes(event.key))return;
      event.preventDefault();
      if(!source.disabled)source.click();
    });
  }

  function extract(source,nodes){
    if(!nodes.length||nodes.some(el=>el.parentElement!==source.parentElement))return;
    const group=document.createElement('div');
    group.className='street-example-target';
    nodes[0].before(group);
    group.append(...nodes);
    // The original playback button stays in its original place for delegated handlers.
    promote(group,source);
  }

  function mount(){
    const root=document.querySelector(h1?'#pg-content':'#app');
    if(!root)return;
    const update=()=>{
      if(h1){
        for(const b of root.querySelectorAll('.dialogue-line .bubble > button[data-say],.pg-v414-bubble > button[data-say],.street-phrase > button[data-say],.street-rule > button[data-say],.pair-word > button[data-say],.example-row > button[data-say],.grammar-card .rule > button[data-say]')){
          promote(b.parentElement,b);
        }
        for(const b of root.querySelectorAll('.record-card > button[data-say]:not(.street-whole-audio-source), .exercise-card > button[data-say]:not(.street-whole-audio-source)')){
          const text=b.previousElementSibling,zh=text?.previousElementSibling;
          if(zh?.classList.contains('hanzi'))extract(b,[zh,text]);
          else if(text?.classList.contains('ru')&&zh?.classList.contains('py')&&zh.previousElementSibling?.classList.contains('hanzi'))extract(b,[zh.previousElementSibling,zh,text]);
        }
        if(h1[1]==='3'&&root.dataset.stage==='tone'){
          for(const b of root.querySelectorAll('.sheet > button[data-say]:not(.street-listen-target)')){
            b.classList.add('street-listen-target');
            if(!b.disabled)b.textContent=b.dataset.say;
          }
        }
        if(h1[1]==='3'&&root.dataset.stage==='listen'){
          root.querySelector('.sheet > button[data-say]')?.classList.add('street-listen-target');
        }
        for(const b of root.querySelectorAll('.wave-row > .redplay[data-say]')){
          if(b.classList.contains('street-listen-target'))continue;
          const wave=b.parentElement.querySelector('.wave');
          b.classList.replace('redplay','street-listen-target');
          b.textContent=b.disabled?'Запись пока не готова':'▶ Слушать запись';
          if(wave)b.append(wave);
        }
        return;
      }
      if(level2===2){
        for(const b of root.querySelectorAll('.say.card > button.audio[data-action="audio"]'))promote(b.parentElement,b);
      }else if(level2===3){
        for(const b of root.querySelectorAll('.say > button.audio,.word > button.audio'))promote(b.parentElement,b);
      }else if(level2>=5){
        for(const b of root.querySelectorAll('button[data-action="sayLine"],button[data-action="sayTurn"],button[data-action="sayExample"],button[data-action="sayBuild"],button[data-action="pronPlay"],button[data-action="playPron"],.extra-gloss > button[data-action^="gloss:"]')){
          const card=b.parentElement.matches('.extra-gloss')?b.parentElement:
            b.previousElementSibling?.matches('.card:not(button)')?b.previousElementSibling:
            b.parentElement.matches('.group,.chips8')&&b.parentElement.previousElementSibling?.matches('.card:not(button)')?b.parentElement.previousElementSibling:null;
          promote(card,b);
        }
      }
    };
    const observer=new MutationObserver(records=>{
      if(records.some(record=>[...record.addedNodes].some(node=>node.nodeType===1)))update();
    });
    observer.observe(root,{childList:true,subtree:true});
    update();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});
  else mount();
})();

;(()=>{
 if(!/\/(?:panda-street-slang-lesson[1-7]-preview\.html|panda-street-hsk2-lesson2\.html|street-hsk2-lesson(?:10|[2-9])-preview(?:\/index\.html|\/)?)$/.test(location.pathname))return;
 const src=document.currentScript?.src;
 if(!src||document.getElementById('panda-unified-lesson-cover-loader'))return;
 const script=document.createElement('script');
 script.id='panda-unified-lesson-cover-loader';script.src=new URL('./panda-unified-lesson-covers-v1.js?v=2',src).href;
 document.head.append(script);
})();

