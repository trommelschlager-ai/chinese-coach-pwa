import './panda-street-voice-v20261125.js';
import {createCallRinger} from './panda-ai-call-ringer-v1.mjs?v=2';
import {referenceCrop} from './panda-street-hsk2-reference-art-v1.mjs';
import {LESSON1} from './panda-street-hsk2-lesson1-content.mjs';
import {createLessonConversation, OPEN, assessChallenge} from './panda-street-hsk2-dialogue-v1.mjs';
import {mountWriting} from './panda-street-hsk2-writing-v1.mjs';
import {lookupApprovedStreetMaleMp3, APPROVED_STREET_MALE_MP3, STREET_APPROVED_MALE_VOICE_ID} from './panda-street-approved-male-mp3-v1.mjs';

// These two tracks were approved for this lesson after listening to the exact MP3s.
const lessonAudio = [
  ...APPROVED_STREET_MALE_MP3,
  ...[['最近怎么样？', '05'], ['还行吧。', '06']].map(([hanzi, number]) => ({
    hanzi, src: 'assets/panda-street-male-voice-v1/' + number + '.mp3',
    voiceId: STREET_APPROVED_MALE_VOICE_ID, status: 'approved', userChecked: true,
    reviewRef: 'reviewed:street-luvvoice-20261201-' + number
  }))
];
// Only exact male entries from the owner-approved legacy clip table, never provisional batches.
const reusedLessonAudio = Object.freeze([
  ...[['最近忙啥呢？','19'],['你今天怎么样？','25'],['挺好的！','07'],['你晚上做什么？','26'],['你吃饭了吗？','31'],['你想聊什么？','33'],['拜拜！','09'],['没关系，我们慢慢来。','27'],['你做什么工作？','29']].map(([hanzi,id])=>({hanzi,src:'./assets/panda-street-voice-v20261125/'+id+'.mp3',voiceId:STREET_APPROVED_MALE_VOICE_ID})),
  {
    "hanzi": "老样子。",
    "src": "./assets/panda-street-voice-v20261125/57.mp3",
    "voiceId": "panda-street-luvvoice-male-approved-v1"
  },
  {
    "hanzi": "你呢？",
    "src": "./assets/panda-street-voice-v20261125/08.mp3",
    "voiceId": "panda-street-luvvoice-male-approved-v1"
  }
]);
// Exact owner-approved pack only; do not activate provisional batches.
const lookupPack01 = text => {
  const clip=globalThis.PandaStreetVoiceV20261125?.lookup(text,'male');
  return clip?.src?.startsWith('./assets/panda-street-audio/hsk2-pack01-20261202/') ? clip : null;
};
const lookupLessonAudio = text => lookupApprovedStreetMaleMp3(text, lessonAudio, {allowUserReviewed: true}) || reusedLessonAudio.find(clip=>clip.hanzi.replace(/[\s\p{P}]/gu,'')===String(text??'').replace(/[\s\p{P}]/gu,'')) || lookupPack01(text) || null;
const stages = ['Новые слова и иероглифы','Ключевые фразы и выражения','Аудирование','Произношение и тоны','Сообщения от панды','Звонок панды','Street Challenge','Моя история и итоги'];
const stageLabels=['Новые слова','Ключевые фразы','Аудирование','Произношение и тоны','Сообщения панды','Звонок панды','Street Challenge','Итог урока'];
const stageIcons=['书','语','♫','声','✉','☎','★','✓'];
const stageDescriptions=['Слова и письмо','Живые выражения','Слушай и понимай','Повтори за диктором','Ответь Панде','Разговор по теме','Выполни миссию','Подведи итоги'];
const exactArtwork=true;
function exactArt(name, cls=''){
  const crop=referenceCrop(name);
  const art=el('span','','reference-illustration reference-crop '+cls);
  art.dataset.referenceArt=name;
  art.setAttribute('aria-hidden','true');
  art.style.aspectRatio=crop.aspect;
  const img=el('img');img.alt='';img.decoding='async';img.src=crop.src;
  Object.assign(img.style,{width:crop.width,left:crop.left,top:crop.top});
  img.onerror=()=>{art.classList.add('art-unavailable');img.hidden=true};
  art.append(img);return art;
}
const wordArt={'最近':'word-recent','怎么样':'word-how','还行':'word-okay','有点':'word-bit','忙':'word-busy','累':'word-tired'};
const tileArt=['icon-words','icon-phrases','icon-listen','icon-tone','icon-messages','icon-call','icon-challenge-icon','icon-recap'];
const words=LESSON1.words;
const streetPhrases=LESSON1.phrases;
const normal = ['还行吧。', 'Hái xíng ba.', 'Да нормально.'];
const busy = ['有点儿忙。', 'Yǒudiǎnr máng.', 'Немного занят.'];
const tired = ['有点儿累。', 'Yǒudiǎnr lèi.', 'Немного устал.'];
const fullReply = ['还行吧，有点儿忙。', 'Hái xíng ba, yǒudiǎnr máng.', 'Да нормально, немного занят.'];
const assembly = ['我有点儿忙。', 'Wǒ yǒudiǎnr máng.', 'Я немного занят.'];
const clipLine = ['我有点忙。', 'Wǒ yǒudiǎn máng.', 'Я немного занят.'];
const question = [OPEN.zh, OPEN.py, OPEN.ru];
// Prefer the full scene. The shorter reply is used only when both of its clips are approved.
const sceneReply = audioAvailable([question, fullReply]) ? fullReply
  : audioAvailable([question, normal]) ? normal : fullReply;
const lessonKey = 'panda-street-hsk2-lesson1-flow';
const recordingKey = lessonKey + ':story';

function load(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
}
function persist(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; }
}
const saved = load(lessonKey, {}) || {};
let step = -1;
let screenVersion = 0;
let dispose = [];
let writing = false;
let selected = [];
let substep=0,phraseIndex=0,wordPage=0,callActive=false,callEnded=false,challengeHint=false,challengeResult=null;
let story = load(recordingKey, null);
let result = {listening: Boolean(saved.listening), said: Boolean(saved.said), mission: Boolean(saved.mission), written:Array.isArray(saved.written)?saved.written.filter(x=>['忙','累','近'].includes(x)):[]};
let callRecap=[],callLastLine=null;
let callDialing=false,callConnecting=false,callAutoListen=false;
let callPinyin=true,callTranslation=true,callMuted=false,callRate=1;
const CALL_GREETING=['喂？','Wéi?','Алло?'];
const DIAL_DELAY=2600;
let practice = newPractice();
let mission = newPractice();

function el(tag, text = '', cls = '') {
  const node = document.createElement(tag);
  node.textContent = text;
  node.className = cls;
  return node;
}
function button(label, fn, cls = '') {
  const node = el('button', label, cls);
  node.type = 'button';
  node.onclick = fn;
  return node;
}
function group(...nodes) {
  const section = el('div', '', 'actions');
  section.append(...nodes);
  return section;
}
function statusLine() {
  const node = el('p', '', 'result');
  node.setAttribute('role', 'status');
  return node;
}
function phrase([zh, py, ru], speaker = '') {
  const card = el('section', '', 'panel cardline');
  const hanzi = el('div', zh, 'zh');
  hanzi.lang = 'zh-Hans';
  if (speaker) card.append(el('strong', speaker, 'sub'));
  card.append(hanzi, el('div', py, 'py'), el('div', ru, 'ru'));
  return card;
}
function details(label, ...nodes) {
  const item = el('details', '', 'panel');
  item.append(el('summary', label), ...nodes);
  return item;
}

let playing;
function stopAudio() {
  if (playing) playing.pause();
  playing = null;
}
function playClips(lines, status, done = () => {}, rate = 1, onLine = () => {}) {
  const clips = lines.map(x => lookupLessonAudio(x[0]));
  if (clips.some(x => !x)) return false;
  stopAudio();
  const version = screenVersion;
  function play(index) {
    if (version !== screenVersion) return;
    if (index === clips.length) {
      status.textContent = 'Прослушано.';
      done();
      return;
    }
    const audio = new Audio(clips[index].src);
    audio.playbackRate = rate;
    if(step===5&&callActive)audio.muted=callMuted;
    onLine(lines[index]);
    audio.preservesPitch = true;
    playing = audio;
    const active = () => playing === audio && version === screenVersion;
    status.textContent = 'Воспроизводится запись…';
    const fail = () => { if (active()) status.textContent = 'Запись не воспроизвелась. Можно продолжить по тексту.'; };
    audio.onended = () => { if (active()) play(index + 1); };
    audio.onerror = fail;
    audio.play().catch(fail);
  }
  play(0);
  return true;
}
function audioAvailable(lines) { return lines.every(x => lookupLessonAudio(x[0])); }
function playControl(lines, label, status, done, rate = 1) {
  return audioAvailable(lines) ? button(label, () => playClips(lines, status, done, rate), rate === 1 ? 'primary' : '') : null;
}

function speech(field, status, onRecognized) {
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Recognition) return null;
  let cancelActive = null, stopActive = null;
  const isCall=typeof onRecognized==='function'&&step===5;
  const control = button('Говорить', () => {
    if (cancelActive) { if(isCall)stopActive?.();return; }
    const version = screenVersion;
    let recognizer, timer, settled = false;
    const finish = (message, abort = false) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      cancelActive = null;stopActive=null;
      if(isCall){control.classList.remove('recording');const label=control.querySelector('.call-round-label');if(label)label.textContent='Говорить';control.setAttribute('aria-label','Говорить');}
      if (version === screenVersion) {
        control.disabled = false;
        if (message) status.textContent = message;
      }
      if (abort) { try { recognizer?.abort(); } catch {} }
    };
    try {
      recognizer = new Recognition();
      recognizer.lang = 'zh-CN';
      recognizer.continuous = false;
      recognizer.interimResults = false;
      recognizer.onresult = event => {
        if (settled || version !== screenVersion) return;
        const transcript = String(event.results?.[0]?.[0]?.transcript || '').trim();
        if (!transcript) { finish('Речь не удалось распознать. Повтори или напиши ответ.', true); return; }
        field.value = transcript;
        const confidence=event.results?.[0]?.[0]?.confidence;
        finish('Проверь текст и отправь ответ.', true);
        if(onRecognized)onRecognized(transcript,!(Number.isFinite(confidence)&&confidence>0&&confidence<.55));
      };
      recognizer.onerror = () => finish('Речь не удалось распознать. Повтори или напиши ответ.', true);
      recognizer.onend = () => finish('Речь не удалось распознать. Повтори или напиши ответ.');
      cancelActive = () => finish('', true);
      stopActive=()=>{try{recognizer.stop()}catch{finish('Запись остановлена.',true)}};
      control.disabled = !isCall;
      if(isCall){control.classList.add('recording');const label=control.querySelector('.call-round-label');if(label)label.textContent='Стоп';control.setAttribute('aria-label','Стоп');}
      status.textContent = 'Слушаю…';
      timer = setTimeout(() => finish('Распознавание не ответило. Повтори или напиши ответ.', true), 12000);
      recognizer.start();
    } catch { finish('Микрофон недоступен. Напиши ответ.', true); }
  });
  control.cancelRecognition=()=>cancelActive?.();
  dispose.push(() => cancelActive?.());
  return control;
}

function recorder(host, onRecord) {
  const status = statusLine();
  const player = el('audio');
  player.controls = true;
  player.hidden = true;
  let media;
  let stream;
  let timeout;
  let preview;
  const version = screenVersion;
  function release() {
    clearTimeout(timeout);
    stream?.getTracks().forEach(track => track.stop());
    stream = null;
  }
  const start = button('Записать', async () => {
    start.disabled = true;
    try {
      stream = await navigator.mediaDevices.getUserMedia({audio: true});
      if (version !== screenVersion) { release(); return; }
      const chunks = [];
      media = new MediaRecorder(stream);
      media.ondataavailable = event => { if (event.data.size) chunks.push(event.data); };
      media.onerror = () => {
        release();
        if (version !== screenVersion) return;
        stop.hidden = true;
        start.disabled = false;
        status.textContent = 'Запись прервалась. Можно попробовать ещё раз.';
      };
      media.onstop = () => {
        release();
        if (version !== screenVersion) return;
        start.disabled = false;
        stop.hidden = true;
        if (!chunks.length) { status.textContent = 'Запись пуста. Попробуй ещё раз.'; return; }
        const blob = new Blob(chunks, {type: media.mimeType});
        if (preview) URL.revokeObjectURL(preview);
        preview = URL.createObjectURL(blob);
        player.src = preview;
        player.hidden = false;
        status.textContent = 'Послушай свою запись или повтори попытку.';
        onRecord?.(blob);
      };
      media.start();
      stop.hidden = false;
      status.textContent = 'Идёт запись.';
      timeout = setTimeout(() => { if (media.state === 'recording') media.stop(); }, 30000);
    } catch {
      release();
      if (version !== screenVersion) return;
      start.disabled = false;
      status.textContent = 'Микрофон недоступен. Можно продолжить.';
    }
  });
  const stop = button('Остановить', () => { if (media?.state === 'recording') media.stop(); });
  stop.hidden = true;
  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
    start.disabled = true;
    status.textContent = 'Запись в этом браузере недоступна.';
  }
  dispose.push(() => {
    if (media?.state === 'recording') media.stop();
    release();
    if (preview) URL.revokeObjectURL(preview);
  });
  host.append(group(start, stop), status, player);
}

function newPractice() {
  return {engine: createLessonConversation({nonStop:true,voiced:true}), answers: 0, last: null};
}
const normalize = raw => raw.trim();
function acceptReply(state, raw) {
  const reply = state.engine.reply(normalize(raw));
  if (reply.accepted && (reply.kind === 'answer' || reply.kind === 'end' && reply.message)) state.answers++;
  state.last = reply;
  return reply;
}
// Display only the verified illustration regions; all controls and text remain live HTML.
function artwork(kind){
  const files={
    cover:['01','00-cover.png'],
    words:['01','01-words.png'],
    challenge:['02','07-challenge.png']
  };
  const [part,name]=files[kind];
  const art=el('div','','locked-art art-'+kind);
  const img=el('img');img.src='./docs/design-lock/references/hsk2-v1-part-'+part+'/'+name;
  img.alt='';img.decoding='async';img.onerror=()=>{art.hidden=true};
  art.setAttribute('aria-hidden','true');art.append(img);return art;
}
function callPortrait(){
  const portrait=el('div','','call-portrait');
  const img=el('img');img.src='./docs/design-lock/references/hsk2-v1-part-02/06a-incoming.png';
  img.alt='Panda Street в золотых очках и кожаной куртке';img.decoding='async';
  img.onerror=()=>{portrait.replaceChildren(el('p','Портрет временно недоступен.','sub'));portrait.classList.add('portrait-missing')};
  portrait.append(img);return portrait;
}
const CALL_ICONS={
  pinyin:'<path d="M5 5h14M8 19l4-11 4 11M9 15h6"/>',
  translation:'<path d="M2 5h12M8 2v3M4 5c1 5 4 8 8 10M12 5c-1 5-4 8-8 10M14 21l4-10 4 10M15.5 17h5"/>',
  repeat:'<path d="M20 7v5h-5M4 17v-5h5M5 8a8 8 0 0 1 13-3l2 3M19 16a8 8 0 0 1-13 3l-2-3"/>',
  speed:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l4-2"/>',
  write:'<path d="m4 20 4-1 12-12-3-3L5 16l-1 4Z"/><path d="m14 7 3 3"/>',
  hint:'<path d="M9 18h6M10 22h4M8 15a7 7 0 1 1 8 0l-1 2H9Z"/>',
  sound:'<path d="M3 9h4l5-4v14l-5-4H3Z"/><path d="M16 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
  phone:'<path d="M6 3H3c-1 0-1 2-1 3 1 9 7 15 16 16 1 0 3 0 3-1v-3l-5-3-2 2c-3-1-6-4-7-7l2-2-3-5Z"/>',
  hang:'<path d="M2 14c0-5 5-7 10-7s10 2 10 7v3h-5v-4a14 14 0 0 0-10 0v4H2Z"/>',
  mic:'<rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2m-7 9v3m-4 0h8"/>'
};
function callIcon(name){
 const wrap=el('span','','call-glyph');
 wrap.setAttribute('aria-hidden','true');
 wrap.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+CALL_ICONS[name]+'</svg>';
 return wrap;
}
function callRound(label,name,fn,variant=''){
 const control=button('',fn,'call-round '+variant);control.setAttribute('aria-label',label);
 control.append(callIcon(name),el('span',label,'call-round-label'));return control;
}
function callHangup(){callRecap=practice.engine.summary();callLastLine=null;callActive=false;callConnecting=false;callAutoListen=false;callEnded=true;render()}
function dialog(host, state, isMission) {
  const prompt = state.engine.getState().prompt;
  const current = [prompt.zh, prompt.py, prompt.ru];
  const status = statusLine();
  const currentCard=phrase(current);currentCard.classList.add('call-phrase');host.append(currentCard);
  function syncLanguage(){host.classList.toggle('call-no-py',!callPinyin);host.classList.toggle('call-no-ru',!callTranslation)}syncLanguage();
  if(state.last?.message&&state.last.kind!=='answer')host.append(el('p',state.last.message,'sub'));
  if (state.last?.reciprocal || state.last?.kind === 'question') {
    const reply = state.last.reciprocal || state.last.panda;
    host.append(phrase([reply.zh, reply.py, reply.ru], 'Ответ Панды'));
  }
  if (isMission) host.append(el('p', 'Ответы: ' + Math.min(state.answers, 2) + ' / 2', 'sub'));
  const field = el('textarea');
  field.lang = 'zh-Hans';
  field.rows = 2;
  field.placeholder = 'Напиши по-китайски';
  field.setAttribute('aria-label', 'Ответ Панде');
  const send = button('Отправить', () => {
    const answer = field.value.trim();
    if (!answer) { status.textContent = 'Скажи или напиши ответ.'; return; }
    const reply = acceptReply(state, answer);
    if(reply.accepted)callRecap=state.engine.summary();
    if (!reply.accepted) { status.textContent = reply.message;openEditor(false);return; }
    if (!isMission && state.answers > 0) {
      result.said = true;
      persist(lessonKey, result);
    }
    if (isMission && state.answers >= 2) {
      result.mission = true;
      persist(lessonKey, result);
      go(7);
    } else if (reply.kind === 'end') {
      if (isMission) go(7);
      else {callLastLine=reply.panda;callActive=false;callEnded=true;render();}
    } else {render();if(step===5&&callActive){const nextPrompt=state.engine.getState().prompt;const extra=reply.reciprocal||(reply.kind==='question'?reply.panda:null);speakCall([...(extra?[[extra.zh,extra.py,extra.ru]]:[]),[nextPrompt.zh,nextPrompt.py,nextPrompt.ru]])}}
  }, 'primary');
  const speak = speech(field, status,(_text,confident)=>{if(step!==5||!callActive||callConnecting)return;if(callAutoListen&&confident){send.click()}else openEditor(false)});
  const audio = playControl([current], 'Послушать Панду', status);
  const replay=()=>{if(audioAvailable([current]))speakCall([current]);else status.textContent='Для этой реплики пока нет утверждённой записи.'};
  const hintRows={
    '最近怎么样？':[
      ['还行吧。','Hái xíng ba.','Да нормально.'],['挺好的！','Tǐng hǎo de!','Всё хорошо!'],
      ['我有点忙。','Wǒ yǒudiǎn máng.','Я немного занят.'],['我最近有点累。','Wǒ zuìjìn yǒudiǎn lèi.','В последнее время немного устал.'],
      ['还行吧，你呢？','Hái xíng ba, nǐ ne?','Нормально, а ты?'],['我最近很忙，你呢？','Wǒ zuìjìn hěn máng, nǐ ne?','В последнее время очень занят, а ты?']],
    '最近忙啥呢？':[
      ['在上班。','Zài shàngbān.','На работе.'],['工作很忙。','Gōngzuò hěn máng.','Много работы.'],['我今天加班。','Wǒ jīntiān jiābān.','Сегодня работаю сверхурочно.']],
    '你在忙什么呢？':[
      ['在工作。','Zài gōngzuò.','Работаю.'],['我在上班。','Wǒ zài shàngbān.','Я на работе.'],['我最近工作很忙。','Wǒ zuìjìn gōngzuò hěn máng.','В последнее время много работы.']],
    '你晚上有什么计划？':[
      ['休息。','Xiūxi.','Отдохнуть.'],['我想睡觉。','Wǒ xiǎng shuìjiào.','Хочу спать.'],['我晚上打算学中文。','Wǒ wǎnshang dǎsuàn xué Zhōngwén.','Вечером планирую учить китайский.']],
    '你晚上做什么？':[
      ['看电视。','Kàn diànshì.','Смотрю телевизор.'],['我想休息。','Wǒ xiǎng xiūxi.','Хочу отдохнуть.'],['我晚上打算学中文。','Wǒ wǎnshang dǎsuàn xué Zhōngwén.','Вечером планирую учить китайский.']],
    '你吃饭了吗？':[
      ['吃了。','Chī le.','Поел.'],['还没吃。','Hái méi chī.','Ещё не ел.'],['我吃过了。','Wǒ chīguo le.','Я уже поел.']],
    '你今天怎么样？':[
      ['很好。','Hěn hǎo.','Очень хорошо.'],['有点累。','Yǒudiǎn lèi.','Немного устал.'],['我今天工作很忙。','Wǒ jīntiān gōngzuò hěn máng.','Сегодня много работы.']],
    '你做什么工作？':[
      ['老师。','Lǎoshī.','Учитель.'],['我是工程师。','Wǒ shì gōngchéngshī.','Я инженер.'],['我是服务员。','Wǒ shì fúwùyuán.','Я официант.']]
  };
  const editor=el('section','','call-sheet');editor.hidden=true;
  const hint=el('section','','call-sheet-hint');hint.hidden=true;
  const close=button('Закрыть',()=>{stopAudio();editor.hidden=true;hint.hidden=true},'call-sheet-close');
  function pauseForHelp(){speak?.cancelRecognition?.();stopAudio();}
  function openEditor(focus=true){pauseForHelp();hint.hidden=true;field.hidden=false;send.hidden=false;editor.hidden=false;if(focus)field.focus()}
  function openHint(){
    pauseForHelp();field.hidden=true;send.hidden=true;hint.hidden=false;editor.hidden=false;hint.replaceChildren();
    hint.append(el('h3','Подсказки и примеры'),el('p','Выбери вариант ответа. Озвучка доступна только для утверждённых MP3.','sub'));
    const filters=el('div','','call-hint-filters'),items=el('div','','call-hint-list');
    const rows=hintRows[prompt.zh]||[];
    function filter(mode){
      for(const b of filters.children)b.setAttribute('aria-pressed',String(b.dataset.filter===mode));
      for(const card of items.children)card.hidden=mode!=='all'&&card.dataset.level!==mode;
    }
    for(const [key,label] of [['all','Все'],['easy','Простые'],['more','Сложнее']]){
      const b=button(label,()=>filter(key));b.dataset.filter=key;filters.append(b);
    }
    const switchRow=el('div','','call-hint-filters');
    const localPy=button('Пиньинь',()=>{const show=localPy.getAttribute('aria-pressed')!=='true';localPy.setAttribute('aria-pressed',String(show));items.classList.toggle('hint-no-py',!show)});
    const localRu=button('Перевод',()=>{const show=localRu.getAttribute('aria-pressed')!=='true';localRu.setAttribute('aria-pressed',String(show));items.classList.toggle('hint-no-ru',!show)});
    localPy.setAttribute('aria-pressed','true');localRu.setAttribute('aria-pressed','true');switchRow.append(localPy,localRu);
    rows.forEach((row,i)=>{
      const card=phrase(row);card.classList.add('call-hint-card');card.dataset.level=i<2?'easy':'more';
      const play=button('▶',()=>{pauseForHelp();playClips([row],status,undefined,callRate)},'call-hint-play');
      play.disabled=!audioAvailable([row]);play.setAttribute('aria-label',(play.disabled?'Нет утверждённой записи: ':'Слушать ')+row[0]);card.append(play);items.append(card);
    });
    if(!rows.length)items.append(el('p','Для этой реплики пока нет подготовленных примеров. Можно ответить коротко.','sub'));
    hint.append(switchRow,filters,items);filter('all');
    if(prompt===OPEN){
      const model=['你可以说：还行。','Nǐ kěyǐ shuō: hái xíng.','Можешь сказать: нормально.'];
      if(audioAvailable([model])){
        const intro=button('▶ Подсказка от Панды',()=>{pauseForHelp();playClips([model],status,undefined,callRate)},'call-hint-intro');
        hint.insertBefore(intro,items);
      }
    }
  }
  editor.append(close,field,send,hint);
  const controls=el('div','','call-round-row');
  const pyToggle=callRound('Пиньинь','pinyin',()=>{callPinyin=!callPinyin;pyToggle.setAttribute('aria-pressed',String(callPinyin));syncLanguage()});
  const ruToggle=callRound('Перевод','translation',()=>{callTranslation=!callTranslation;ruToggle.setAttribute('aria-pressed',String(callTranslation));syncLanguage()});
  pyToggle.setAttribute('aria-pressed',String(callPinyin));ruToggle.setAttribute('aria-pressed',String(callTranslation));
  const speedButton=callRound('Скорость '+callRate+'×','speed',()=>{const speeds=[.8,.9,1,1.2];callRate=speeds[(speeds.indexOf(callRate)+1)%speeds.length];const label='Скорость '+callRate+'×';speedButton.setAttribute('aria-label',label);speedButton.querySelector('.call-round-label').textContent=label;if(playing)playing.playbackRate=callRate});
  controls.append(pyToggle,ruToggle,callRound('Повтор','repeat',()=>{pauseForHelp();editor.hidden=true;replay()}),callRound('Подсказка','hint',openHint,'round-hint'),speedButton);
  const primary=el('div','','call-primary-row');
  if(speak){speak.className='call-round round-green call-mic';speak.replaceChildren(callIcon('mic'),el('span','Говорить','call-round-label'));speak.setAttribute('aria-label','Говорить');const action=speak.onclick;speak.onclick=()=>{stopAudio();editor.hidden=true;action()};primary.append(speak)}
  else{primary.append(button('Микрофон недоступен',()=>openEditor(),'call-mic'))}
  const speaker=callRound('Динамик','sound',()=>{callMuted=!callMuted;speaker.setAttribute('aria-pressed',String(!callMuted));speaker.querySelector('.call-round-label').textContent=callMuted?'Без звука':'Динамик';if(playing)playing.muted=callMuted},'round-gold');
  speaker.setAttribute('aria-pressed',String(!callMuted));
  primary.append(speaker,callRound('Завершить','hang',()=>{pauseForHelp();callHangup()},'round-red'));
  host.append(controls,primary,button('Написать / помощь',()=>openEditor(),'call-text-link'),status,editor);
  const mode=button(callAutoListen?'Non-Stop ✓':'Non-Stop',()=>{callAutoListen=!callAutoListen;mode.textContent=callAutoListen?'Non-Stop ✓':'Non-Stop';mode.setAttribute('aria-pressed',String(callAutoListen))},'call-mode');
  mode.setAttribute('aria-label','Non-Stop');mode.setAttribute('aria-pressed',String(callAutoListen));
  host.querySelector('.call-portrait')?.append(mode);

}

// Original synthesized telephone signals, independent of the approved speech recordings.
// Audio and vibration are best-effort: mobile browsers may disable either.
function callSignal(kind){
  if(kind==='incoming'){
    const ringer=createCallRinger();ringer.start();
    const stop=()=>{ringer.stop();document.removeEventListener('visibilitychange',hidden);window.removeEventListener('pagehide',stop)};
    const hidden=()=>{if(document.hidden)stop()};
    document.addEventListener('visibilitychange',hidden);window.addEventListener('pagehide',stop,{once:true});return stop;
  }
  let context=null, interval=null, limit=null, closed=false;
  const nodes=new Set();
  const vibrate=pattern=>{try{navigator.vibrate?.(pattern)}catch{}};
  function stop(){
    if(closed)return;closed=true;clearInterval(interval);clearTimeout(limit);
    document.removeEventListener('visibilitychange',hidden);
    window.removeEventListener('pagehide',stop);
    vibrate(0);
    for(const node of nodes){try{node.stop()}catch{}}
    nodes.clear();if(context){try{context.close().catch(()=>{})}catch{}}
  }
  function hidden(){if(document.hidden)stop()}
  document.addEventListener('visibilitychange',hidden);window.addEventListener('pagehide',stop,{once:true});
  if(document.hidden){stop();return stop}
  try{const AudioContext=window.AudioContext||window.webkitAudioContext;if(AudioContext){context=new AudioContext();context.resume().catch(()=>{})}}catch{}
  function tone(frequency,offset,length){
    if(closed||!context||context.state==='closed')return;
    try{
      const osc=context.createOscillator(),gain=context.createGain(),t=context.currentTime+offset;
      osc.type='sine';osc.frequency.value=frequency;
      gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(.065,t+.025);
      gain.gain.setValueAtTime(.065,t+length-.035);gain.gain.linearRampToValueAtTime(0,t+length);
      osc.connect(gain);gain.connect(context.destination);nodes.add(osc);
      osc.onended=()=>{nodes.delete(osc);osc.disconnect();gain.disconnect()};
      osc.start(t);osc.stop(t+length+.01);
    }catch{}
  }
  function pulse(){
    if(closed)return;
    if(kind==='incoming'){
      tone(523.25,0,.18);tone(659.25,.21,.18);tone(783.99,.42,.3);vibrate([220,120,220]);
    }else{tone(425,0,.72)}
  }
  pulse();interval=setInterval(pulse,kind==='incoming'?1800:1400);
  limit=setTimeout(stop,kind==='incoming'?30000:DIAL_DELAY);
  return stop;
}
function speakCall(lines){
  const live=document.querySelector('.call [role=status]');
  if(!live||step!==5||!callActive)return;
  const version=screenVersion;
  if(!playClips(lines,live,()=>{
    if(callAutoListen&&step===5&&callActive&&version===screenVersion){
      const timer=setTimeout(()=>{if(callAutoListen&&step===5&&callActive&&version===screenVersion)(document.querySelector('.call-sheet')?.hidden?document.querySelector('.call-mic'):null)?.click()},350);
      dispose.push(()=>clearTimeout(timer));
    }
  },callRate,line=>{const card=document.querySelector('.call-phrase');if(card){card.querySelector('.zh').textContent=line[0];card.querySelector('.py').textContent=line[1];card.querySelector('.ru').textContent=line[2];}})){callAutoListen=false;live.textContent='Для этой реплики пока нет утверждённой записи.'}
}
function connectCall(){
  if(step!==5)return;
  practice=newPractice();callLastLine=null;callDialing=false;callActive=true;callEnded=false;callConnecting=true;callAutoListen=true;
  render();
}
function dialCall(){
  if(step!==5||callDialing||callActive)return;
  callDialing=true;render();
}
function cancelDial(){
  if(!callDialing)return;callDialing=false;callActive=false;callEnded=true;render();
}
function go(next) {
  if(next!==step){substep=0;selected=[];callActive=false;callEnded=false;callDialing=false;callConnecting=false;callAutoListen=false;challengeHint=false;}
  step = next;
  writing = false;
  if (step === -1) {
    selected = [];
    practice = newPractice();
    mission = newPractice();
    callRecap=[];callLastLine=null;
  }
  render();
  window.scrollTo?.(0,0);
  document.querySelector('#view h1')?.focus({preventScroll: true});
}
function render() {
  screenVersion++;
  stopAudio();
  for (const stop of dispose.splice(0)) stop();
  const view = document.getElementById('view');
  const nav = document.getElementById('nav');
  nav.replaceChildren();
  view.replaceChildren();
  document.body.dataset.screen=step===5?'call':'lesson';
  document.body.dataset.stage=String(step);
  document.body.dataset.callState=callDialing?'dialing':callConnecting?'connecting':callActive?'active':callEnded?'ended':'incoming';
  document.body.dataset.writing=writing?'yes':'no';
  document.body.dataset.substep=String(substep);
  document.getElementById('counter').textContent = step < 0 ? 'УРОК 1' : (step + 1) + ' / 8';
  document.getElementById('counter').dataset.build='H';
  const progress = document.getElementById('progress');
  progress.setAttribute('aria-valuenow', String(step + 1));
  progress.firstChild.style.width = ((step + 1) / 8 * 100) + '%';
  const title = el('h1', step < 0 ? 'Как жизнь?' : step===0&&writing?'Письмо иероглифов':step===1?['Разговорные выражения','Секреты китайской речи','Конструктор предложений','Разговорная мини-практика'][substep]:stages[step]);
  title.tabIndex = -1;
  view.append(title);
  if (step < 0) {
    const cover=el('section','','hero cover-heading');
    const intro=el('div','','cover-intro');
    intro.append(exactArtwork?exactArt('cover','cover-illustration'):artwork('cover'),phrase(question));
    cover.append(intro);
    const facts=el('div','','cover-facts');
    facts.append(el('span','8 этапов'),el('span',words.length+' слов'),el('span','Разговорная практика'));
    cover.append(facts);
    const grid=el('div','','grid cover-grid');
    stages.forEach((name,i)=>{
      const tile=button('',()=>go(i),'tile');
      tile.setAttribute('aria-label',(i+1)+'. '+name);
      const icon=el('span','','stage-icon');
      if(exactArtwork&&tileArt[i])icon.append(exactArt(tileArt[i]));else icon.textContent=stageIcons[i];
      icon.setAttribute('aria-hidden','true');
      const copy=el('span','','stage-copy');
      const label=el('strong',stageLabels[i]);
      copy.append(label,el('small',stageDescriptions[i]));
      tile.append(icon,copy,el('span',String(i+1),'stage-number'));grid.append(tile);
    });
    view.append(cover,el('h2','Этапы урока (8)','cover-section-title'),grid);
    nav.append(button('Начать урок', () => go(0), 'primary'));
    return;
  }
  nav.append(button('Назад', () => go(step - 1)));
  function next(label = 'Далее') { nav.append(button(label, () => go(step === 7 ? -1 : step + 1), 'primary')); }

  if(step===0){
    if(writing){nav.replaceChildren();const host=el('section','','writing');view.append(host);dispose.push(mountWriting(host,{entries:[['忙','máng',6],['累','lèi',11],['近','jìn',7]],onComplete:hz=>{result.written=[...new Set([...(result.written||[]),hz])];persist(lessonKey,result)},onBack:()=>{writing=false;render()}}));return;}
    const grid=el('div','','word-grid');const wordStatus=statusLine();words.slice(wordPage*4,wordPage*4+4).forEach(item=>{
      const card=phrase(item);card.classList.add('vocab-card');
      if(exactArtwork&&wordArt[item[0]])card.prepend(exactArt(wordArt[item[0]],'word-illustration'));
      if(item[0]==='喂')card.append(el('p','В начале телефонного разговора: 喂？— Алло? Обычно wéi (2-й тон); словарное wèi — 4-й тон. Не заменяет обычное 你好 при встрече.','phone-note'));
      const play=playControl([item],'Слушать',wordStatus);if(play){play.classList.add('word-audio');play.setAttribute('aria-label','Слушать '+item[0]);card.append(play)}
      grid.append(card);
    });
    const intro=el('div','','words-intro');intro.append(artwork('words'),el('p','Слова '+(wordPage*4+1)+'–'+Math.min(wordPage*4+4,words.length)+' из '+words.length+' · письмо '+result.written.length+'/3','sub'));view.append(intro,grid,wordStatus,group(button('← Слова',()=>{wordPage=Math.max(0,wordPage-1);render()}),button('Слова →',()=>{wordPage=Math.min(Math.ceil(words.length/4)-1,wordPage+1);render()})),button('Письмо: 忙 · 累 · 近',()=>{writing=true;render();window.scrollTo?.(0,0)},'primary'));next(); 
  }
  if(step===1){
    const labels=['Разговорные выражения','Секреты китайской речи','Конструктор предложений','Разговорная мини-практика'];
    view.append(el('p','Этап 2 · экран '+(substep+1)+'/4','sub'));
    const status=statusLine();
    if(substep===0){const item=streetPhrases[phraseIndex];const hero=el('section','','lesson-art-row');hero.append(exactArt('phrases','stage-portrait'),phrase(item));view.append(hero,el('p',(phraseIndex+1)+' / '+streetPhrases.length,'sub'));const play=playControl([item],'Слушать',status);if(play)view.append(play,status);else view.append(el('p','Озвучка готовится','sub'));view.append(group(button('← Фраза',()=>{phraseIndex=(phraseIndex+streetPhrases.length-1)%streetPhrases.length;render()}),button('Фраза →',()=>{phraseIndex=(phraseIndex+1)%streetPhrases.length;render()})),details('Подсказка',el('p',LESSON1.register[item[0]]||'吧 смягчает ответ, 呀 добавляет эмоциональный оттенок.')));}
    if(substep===1){const key=phrase(['死','sǐ','Буквально: умирать, смерть']);key.append(el('p','В разговоре: усиливает эмоцию (до предела).','notice'));const secretHero=el('section','','lesson-art-row');secretHero.append(exactArt('secrets','stage-portrait'),key);view.append(secretHero,phrase(['忙死了！','Máng sǐ le!','Просто завал дел!']),details('Примеры и справка',phrase(['累死我了！','Lèi sǐ wǒ le!','Устал до смерти!']),phrase(['笑死我了！','Xiào sǐ wǒ le!','Умираю со смеху!']),el('p','吧 ba — нейтральный тон, смягчает ответ или передаёт неуверенность.'),el('p','儿化: 一会儿 yíhuìr — скоро. 儿 сливается с предыдущим слогом, особенно на севере Китая.')));}
    if(substep===2){const target=['我','有点','累'];const tiles=el('div','','tiles');const builderHero=el('section','','lesson-art-row');builderHero.append(exactArt('builder','stage-portrait'),el('p','Собери: «Я немного устал».','stage-instruction'));view.append(builderHero,el('p',selected.join(' ')||'Нажимай на слова','panel'));for(const w of ['累','我','有点']){const t=button(w,()=>{if(target[selected.length]!==w){status.textContent='Попробуй другое слово.';return}selected.push(w);render()});t.disabled=selected.includes(w);tiles.append(t)}view.append(tiles,status,button('Сбросить',()=>{selected=[];render()}));if(selected.length===3)view.append(phrase(['我有点累。','Wǒ yǒudiǎn lèi.','Я немного устал.']));}
    if(substep===3){const practiceHero=el('section','','lesson-art-row');practiceHero.append(exactArt('practice','stage-portrait'),phrase(['最近咋样？','Zuìjìn zǎyàng?','Ну как жизнь?']));view.append(practiceHero);const field=el('textarea');field.placeholder='Скажи или напиши ответ';const control=speech(field,status);view.append(field,group(...(control?[control]:[]),button('Проверить',()=>{const v=assessChallenge(field.value);status.textContent=v.mood?'Состояние понято.':'Пока не удалось подтвердить смысл. Попробуй проще.'},'primary')),status,details('Подсказка',el('p','还行吧。 / 有点累。 / 我有点忙。')));}
    nav.replaceChildren(button('Назад',()=>{if(substep>0){substep--;render()}else go(0)}),button('Далее',()=>{if(substep<3){substep++;render()}else go(2)},'primary'));return;
  }
  if (step === 2) {
    const status = statusLine();
    const choices = el('section', '', 'panel');
    const full = !audioAvailable([clipLine]) && audioAvailable([question, sceneReply]);
    const item = full ? sceneReply : clipLine;
    let heard = false;
    let revealed = false;
    const transcript = details('Показать текст', phrase(item));
    transcript.hidden = true;
    transcript.addEventListener('toggle', () => { if (transcript.open) { heard = false; revealed = true; } });
    const options = [item[2], 'Немного устал.', 'У меня всё хорошо.'];
    const lines = full ? [question, item] : [item];
    const ready = () => {
      heard = !revealed && !transcript.open;
      for (const choice of choices.children) choice.disabled = false;
    };
    const play = playControl(lines, 'Послушать', status, ready);
    const slow = playControl(lines, 'Медленнее', status, ready, 0.9);
    const listenHero=el('section','','lesson-art-row');
    listenHero.append(exactArt('listening','stage-portrait'),el('p',full?'Что знакомый ответил на первый вопрос?':'Прослушай запись и выбери её смысл.','stage-instruction'));view.append(listenHero);
    if (play) view.append(group(play, slow));
    else {transcript.hidden=false;view.append(el('p', 'Открой текст и проверь смысл фразы.'));}
    if(play)view.append(button('Не воспроизводится? Открыть текст',()=>{heard=false;revealed=true;transcript.hidden=false;transcript.open=true;for(const choice of choices.children)choice.disabled=false;status.textContent='Режим чтения: результат не засчитывается как аудирование.'}));
    [options[2], options[0], options[1]].forEach(option => {
      const choice = button(option, () => {
        transcript.hidden=false;
        if (option === options[0]) {
          if (heard && !revealed && !transcript.open) { result.listening = true; persist(lessonKey, result); }
          status.textContent = item === normal ? 'Верно. 还行吧 — «да нормально».' : 'Верно. 忙 значит «занят».';
          revealed = true;
          transcript.open = true;
        } else status.textContent = full ? 'Попробуй ещё раз. Обрати внимание на начало ответа.' : 'Попробуй ещё раз. Обрати внимание на последнее слово.';
      });
      choice.disabled = Boolean(play);
      choices.append(choice);
    });
    transcript.addEventListener('toggle', () => {
      if (transcript.open) for (const choice of choices.children) choice.disabled = false;
    });
    view.append(choices, status, transcript);
    next('К произношению');
  }
  if (step === 3) {
    const status = statusLine();
    const legend=el('div','','tone-legend');
    ['1-й · —','2-й · ↗','3-й · ∨','4-й · ↘'].forEach((label,i)=>{const item=el('div',label,'tone-'+(i+1));legend.append(item)});
    legend.setAttribute('aria-label','Образцы направления четырёх тонов, не оценка записи');
    const toneHero=el('section','','lesson-art-row');toneHero.append(exactArt('tones','stage-portrait'),phrase(clipLine));view.append(toneHero,legend);
    const play = playControl([clipLine], 'Слушать образец', status);
    if (play) view.append(play);
    else view.append(el('p', 'Запись вопроса пока недоступна. Произнеси фразу по пиньиню.', 'sub'));
    const slow=playControl([clipLine],'Медленнее',status,undefined,.9);if(slow)view.append(slow);
    view.append(status,details('Подробный разбор',el('p','Словарные тоны: 3–3–3–2. В связной речи третьи тоны меняются. Точный акустический график появится только после проверенной интеграции Panda Tone.')));
    recorder(view);
    next('К сообщениям');
  }
  if(step===4){const status=statusLine(),field=el('textarea');field.placeholder='Ответ Панде';const messageHero=el('section','','lesson-art-row message-art-row');messageHero.append(exactArt('messages','stage-portrait'),phrase(clipLine,'Панда'));view.append(messageHero);const play=playControl([clipLine],'Прослушать сообщение',status);if(play)view.append(play);const mic=speech(field,status);view.append(field,group(...(mic?[mic]:[]),button('Отправить',()=>{const t=field.value.trim().replace(/[。！？，,.!?\s]/g,'');status.textContent=/^(?:我)?(?:也)?(?:有点|很)?忙$|^(?:好|好的|我知道了|没事|你忙吧|你先忙吧|加油|辛苦了)$/.test(t)?'Ответ подходит.':'Пока смысл не подтверждён. Можно сказать проще.'},'primary')),status,details('Подсказка',phrase(['你先忙吧！','Nǐ xiān máng ba!','Тогда занимайся своими делами!'])));next('К звонку');}
  if(step===5){
    const host=el('section','','call');view.append(host);host.append(callPortrait());nav.replaceChildren();
    if(callDialing){
      nav.replaceChildren();
      host.append(el('div','正在呼叫…','zh'),el('h2','Вызов Panda Street…','call-ringing'),el('p','Ожидаем ответа','call-status'));
      host.append(callRound('Отменить звонок','hang',cancelDial,'round-red'));
      dispose.push(callSignal('outgoing'));
      const timer=setTimeout(()=>{if(step===5&&callDialing&&!document.hidden)connectCall();else if(step===5&&callDialing)cancelDial()},DIAL_DELAY);
      dispose.push(()=>clearTimeout(timer));
      return;
    }
    if(!callActive){
      host.append(el('div',callEnded?'Разговор завершён':'熊猫来电','zh'),el('h2',callEnded?'Panda Street':'Panda Street звонит…'),el('p','Учебный звонок'));
      if(callEnded&&callLastLine)host.append(phrase([callLastLine.zh,callLastLine.py,callLastLine.ru]));
      const callActions=el('div','','call-incoming-actions');callActions.append(callRound(callEnded?'Далее':'Отклонить','hang',()=>go(6),'round-red'),callRound(callEnded?'Позвонить снова':'Ответить','phone',callEnded?dialCall:connectCall,'round-green'));host.append(callActions);
      if(callEnded)next('К Street Challenge');else{host.append(button('Позвонить самому',dialCall,'call-self'));dispose.push(callSignal('incoming'));}return;
    }
    nav.replaceChildren();
    if(callConnecting){
      const greeting=el('section','','panel cardline');greeting.append(el('p','Соединение установлено…','sub'));host.append(greeting);
      const hello=setTimeout(()=>{if(step!==5||!callConnecting)return;greeting.replaceChildren(phrase(CALL_GREETING));},1000);
      const start=setTimeout(()=>{if(step!==5||!callConnecting)return;callConnecting=false;render();speakCall(audioAvailable([CALL_GREETING])?[CALL_GREETING,question]:[question]);},1000);
      dispose.push(()=>{clearTimeout(hello);clearTimeout(start)});
      host.append(callRound('Завершить','hang',callHangup,'round-red'));return;
    }
    dialog(host,practice,false);

  }
  if(step===6){view.append(exactArtwork?exactArt('challenge','challenge-illustration'):artwork('challenge'),phrase(['最近咋样？','Zuìjìn zǎyàng?','Как жизнь?']),el('p','Ответь, как дела, и задай встречный вопрос. Причина — по желанию.'));const field=el('textarea');field.placeholder='Скажи или напиши ответ';const status=statusLine();const mic=speech(field,status);view.append(field,group(...(mic?[mic]:[]),button('Проверить',()=>{const v=assessChallenge(field.value);challengeResult=v;result.mission=v.complete;persist(lessonKey,result);status.textContent=(v.mood?'✓':'○')+' Ответил, как дела · '+(v.reciprocal?'✓':'○')+' Встречный вопрос'+(v.unknown.length?' · Не все части ответа понятны.':v.complete?(challengeHint?' · Выполнено с подсказкой.':' · Выполнено самостоятельно.'):' · Попробуй дополнить.')},'primary')),status,button('Подсказка',()=>{challengeHint=true;status.textContent='Ответь о себе и добавь 你呢？'}));next('К итогам');}
  if (step === 7) {
    const recapHero=el('section','','lesson-art-row recap-art-row');recapHero.append(exactArt('recap','stage-portrait'),el('p','Твои ответы и результаты урока','stage-instruction'));view.append(recapHero);
    const recap=callRecap;if(recap.length){const summary=el('section','','recap-story');summary.append(phrase([recap[0].zh,recap[0].py,recap[0].ru],'Моя история'));if(recap.length>1)summary.append(details('Продолжение истории',...recap.slice(1).map(x=>phrase([x.zh,x.py,x.ru]))));view.append(summary);}else view.append(el('p','Пока нет подтверждённых ответов для рассказа.','sub'));
    view.append(el('p', result.said || result.mission ? 'Ты уже рассказал, как у тебя дела.' : 'Попробуй ответить Панде в диалоге.','sub'));
    const storyBox = details('Записать свою историю');
    if (story) {
      const player = el('audio');
      player.controls = true;
      player.src = story;
      storyBox.append(player, button('Удалить запись', () => {
        if (persist(recordingKey, null)) { story = null; render(); }
      }));
    } else {
      storyBox.append(el('p', 'Расскажи, как дела. Запись сохранится на этом устройстве только после нажатия «Сохранить».'));
      let pending;
      const status = statusLine();
      const save = button('Сохранить в истории', () => {
        if (!pending) return;
        const version = screenVersion;
        const reader = new FileReader();
        reader.onload = () => {
          if (version !== screenVersion) return;
          if (!persist(recordingKey, reader.result)) { status.textContent = 'Запись не удалось сохранить.'; return; }
          story = reader.result;
          render();
        };
        reader.onerror = () => { status.textContent = 'Запись не удалось прочитать.'; };
        reader.readAsDataURL(pending);
      });
      save.hidden = true;
      recorder(storyBox, blob => { pending = blob; save.hidden = false; });
      storyBox.append(save, status);
    }
    view.append(details('Разбор ошибок',el('p','Оценка тонов пока недоступна. Непонятые ответы не считаются языковыми ошибками без подтверждения.')),details('Что повторить',phrase(question),phrase(clipLine)),details('Мой прогресс',el('p',result.listening?'Аудирование: выполнено':'Аудирование: повторить'),el('p',result.mission?'Street Challenge: выполнен':'Street Challenge: не завершён'),el('p','Иероглифы: '+result.written.length+'/3'),storyBox));
    nav.append(button('Завершить урок',()=>{persist(lessonKey,result);go(-1)},'green'));
  }
}

document.getElementById('home').onclick = () => go(-1);
render();

