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
// One approved exception: the exact native-reviewed greeting at -30%.
// The clip is enabled only after verifying the actual bytes in this pilot.
const greetingPath='./assets/panda-street-hsk2-audio/L01-037.mp3';
const greetingHash='dcfc36f8c64808eb8b688d997258d6a3a5f657069d9074fa28c9722598b5f32e';
let verifiedGreeting=null;
async function loadVerifiedGreeting(signal){
  if(verifiedGreeting)return verifiedGreeting;
  if(!globalThis.crypto?.subtle)return null;
  try{
    const response=await fetch(greetingPath,{signal,cache:'no-cache'});
    if(!response.ok)return null;
    const bytes=await response.arrayBuffer();
    if(bytes.byteLength!==12096)return null;
    const digest=await crypto.subtle.digest('SHA-256',bytes);
    const hash=Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('');
    if(hash!==greetingHash||signal.aborted)return null;
    verifiedGreeting=Object.freeze({hanzi:'喂？',src:URL.createObjectURL(new Blob([bytes],{type:'audio/mpeg'})),voiceId:STREET_APPROVED_MALE_VOICE_ID});
    return verifiedGreeting;
  }catch{return null;}
}
const lookupLessonAudio = text => (String(text??'').replace(/[\s\p{P}]/gu,'')==='喂'?verifiedGreeting:null) || lookupApprovedStreetMaleMp3(text, lessonAudio, {allowUserReviewed: true}) || reusedLessonAudio.find(clip=>clip.hanzi.replace(/[\s\p{P}]/gu,'')===String(text??'').replace(/[\s\p{P}]/gu,'')) || null;
const stages = ['Новые слова и иероглифы','Ключевые фразы и выражения','Аудирование','Произношение и тоны','Сообщения от панды','Звонок панды','Street Challenge','Моя история и итоги'];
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
let callPinyinVisible=true;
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
  card.append(hanzi, el('div', py, 'py'), el('div', ru));
  return card;
}
function details(label, ...nodes) {
  const item = el('details', '', 'panel');
  item.append(el('summary', label), ...nodes);
  return item;
}

let playing;
let pendingCallGreeting=null;
let greetingRequest=null;
let cancelSpeech=null;
let callStartedAt=0;
function stopSpeech(){const cancel=cancelSpeech;cancelSpeech=null;cancel?.();}

// Local, non-voice ringtone: short double chime with bounded duration.
// Started from the learner's navigation gesture; never on initial page load.
function startIncomingRingtone(){
  const AudioContext=window.AudioContext||window.webkitAudioContext;
  if(!AudioContext||document.hidden)return;
  let ctx;
  try{ctx=new AudioContext()}catch{return;}
  let stopped=false,interval=null,timeout=null;
  const stop=()=>{
    if(stopped)return;stopped=true;clearInterval(interval);clearTimeout(timeout);
    document.removeEventListener('visibilitychange',onVisibility);
    window.removeEventListener('pagehide',stop);
    try{ctx.close().catch(()=>{})}catch{}
  };
  const onVisibility=()=>{if(document.hidden)stop()};
  const chime=()=>{
    if(stopped||ctx.state!=='running')return;
    try{
      for(const [offset,hz] of [[0,660],[.22,880]]){
        const t=ctx.currentTime+offset;const osc=ctx.createOscillator(),gain=ctx.createGain();
        osc.type='sine';osc.frequency.value=hz;
        gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(.065,t+.025);
        gain.gain.exponentialRampToValueAtTime(.001,t+.18);
        osc.connect(gain);gain.connect(ctx.destination);osc.start(t);osc.stop(t+.2);
        osc.onended=()=>{osc.disconnect();gain.disconnect()};
      }
    }catch{stop()}
  };
  dispose.push(stop);document.addEventListener('visibilitychange',onVisibility);
  window.addEventListener('pagehide',stop,{once:true});
  timeout=setTimeout(stop,18000);
  try{ctx.resume().then(()=>{if(!stopped){chime();if(!stopped)interval=setInterval(chime,2400)}}).catch(stop)}catch{stop()}
}
function stopAudio() {
  // Manual input, replay and navigation must cancel the delayed auto-greeting.
  if(pendingCallGreeting!==null){clearTimeout(pendingCallGreeting);pendingCallGreeting=null;}
  if(greetingRequest){greetingRequest.abort();greetingRequest=null;}
  document.body.dataset.audioPlaying='no';
  const audio=playing;
  playing=null;
  if(audio){audio.onplaying=null;audio.onpause=null;audio.onwaiting=null;audio.onended=null;audio.onerror=null;audio.pause();}
}
function playClips(lines, status, done = () => {}, rate = 1, onError = () => {}) {
  const clips = lines.map(x => lookupLessonAudio(x[0]));
  if (clips.some(x => !x)) return false;
  stopSpeech();
  stopAudio();
  const version = screenVersion;
  function play(index) {
    if (version !== screenVersion) return;
    if (index === clips.length) {
      document.body.dataset.audioPlaying='no';
      playing=null;
      status.textContent = 'Прослушано.';
      done();
      return;
    }
    const audio = new Audio(clips[index].src);
    audio.playbackRate = rate;
    audio.preservesPitch = true;
    playing = audio;
    const active = () => playing === audio && version === screenVersion;
    status.textContent = 'Воспроизводится запись…';
    audio.onplaying=()=>{if(active())document.body.dataset.audioPlaying='yes'};
    audio.onpause=audio.onwaiting=()=>{if(active())document.body.dataset.audioPlaying='no'};
    const fail = () => { if (active()) { stopAudio(); status.textContent = 'Запись не воспроизвелась. Можно продолжить по тексту.'; onError(); } };
    audio.onended = () => { if (active()) play(index + 1); };
    audio.onerror = fail;
    audio.play().catch(fail);
  }
  play(0);
  return true;
}
function audioAvailable(lines) { return lines.every(x => lookupLessonAudio(x[0])); }
// Play the actual reply first; if it has no approved audio, leave it visibly
// as text instead of substituting an unrelated recording.
function playCallReply(reply,state,status){
  const toLine=v=>[v.zh,v.py,v.ru];
  const response=reply.kind==='question'?reply.panda:reply.reciprocal;
  const lines=response?[toLine(response),toLine(state.engine.getState().prompt)]:[toLine(state.engine.getState().prompt)];
  const ready=lines.filter(line=>audioAvailable([line]));
  const missing=ready.length!==lines.length;
  const notice='Часть реплик доступна только по тексту.';
  if(!ready.length){status.textContent=notice;return;}
  if(!playClips(ready,status,()=>{if(missing)status.textContent=notice})&&missing)status.textContent=notice;
}
function playControl(lines, label, status, done, rate = 1) {
  return audioAvailable(lines) ? button(label, () => playClips(lines, status, done, rate), rate === 1 ? 'primary' : '') : null;
}

function speech(field, status) {
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Recognition) return null;
  const control = button('Говорить', () => {
    stopSpeech();
    stopAudio();
    let recognizer;
    try{recognizer=new Recognition()}catch{status.textContent='Микрофон недоступен. Напиши ответ.';return;}
    const version = screenVersion;
    let cancelled=false;
    const active=()=>!cancelled&&version===screenVersion&&cancelSpeech===cancel;
    const finish=()=>{if(cancelSpeech===cancel)cancelSpeech=null;control.disabled=false;document.body.dataset.listening='no';};
    const cancel=()=>{cancelled=true;if(status.textContent==='Слушаю…')status.textContent='';finish();try{recognizer.abort()}catch{}};
    cancelSpeech=cancel;
    recognizer.lang = 'zh-CN';
    recognizer.onresult = event => {
      if (!active()) return;
      field.value = event.results[0][0].transcript;
      status.textContent = 'Проверь текст и отправь ответ.';
    };
    recognizer.onerror = () => { if(active()){status.textContent='Речь не удалось распознать. Повтори или напиши ответ.';finish();} };
    recognizer.onend = () => { if(active()){if(status.textContent==='Слушаю…')status.textContent='Не услышал ответ. Повтори или напиши.';finish();} };
    try {
      control.disabled=true;document.body.dataset.listening='yes';status.textContent='Слушаю…';recognizer.start();
    } catch { cancel();status.textContent='Микрофон недоступен. Напиши ответ.'; }
  });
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
  return {engine: createLessonConversation(), answers: 0, last: null};
}
const normalize = raw => raw.trim();
function acceptReply(state, raw) {
  const reply = state.engine.reply(normalize(raw));
  if (reply.accepted && (reply.kind === 'answer' || reply.kind === 'end' && reply.message)) state.answers++;
  state.last = reply;
  return reply;
}
// Display only the verified illustration regions; all controls and text remain live HTML.
const designRoot='./docs/design-lock/references/hsk2-v1-part-';
let cropSequence=0;
function approvedCrop(part,name,rect,source=[941,1672]){
  const ns='http://www.w3.org/2000/svg';
  const svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox',rect.join(' '));svg.setAttribute('preserveAspectRatio','xMidYMid meet');svg.setAttribute('aria-hidden','true');svg.setAttribute('class','approved-crop');
  const img=document.createElementNS(ns,'image');img.setAttribute('href',designRoot+part+'/'+name);img.setAttribute('width',source[0]);img.setAttribute('height',source[1]);const clip=document.createElementNS(ns,'clipPath');const id='street-art-clip-'+(++cropSequence);clip.setAttribute('id',id);clip.setAttribute('clipPathUnits','userSpaceOnUse');const bounds=document.createElementNS(ns,'rect');['x','y','width','height'].forEach((key,i)=>bounds.setAttribute(key,rect[i]));clip.append(bounds);img.setAttribute('clip-path','url(#'+id+')');svg.append(clip,img);return svg;
}
function artwork(kind){
  const files={
    cover:['01','00-cover.png'],
    words:['01','01-words.png'],
    challenge:['02','07-challenge.png']
  };
  const [part,name]=files[kind];
  const art=el('div','','locked-art art-'+kind);
  if(kind==='cover'){art.append(approvedCrop(part,name,[0,110,390,500]));art.setAttribute('aria-hidden','true');return art;}
  const img=el('img');img.src='./docs/design-lock/references/hsk2-v1-part-'+part+'/'+name;
  img.alt='';img.decoding='async';img.onerror=()=>{art.hidden=true};
  art.setAttribute('aria-hidden','true');art.append(img);return art;
}
function callPortrait(){
  const portrait=el('div','','call-portrait');
  portrait.setAttribute('role','img');portrait.setAttribute('aria-label','Panda Street в золотых очках и кожаной куртке');
  const svg=approvedCrop('02','06-original-user-call.webp',[57,160,1033,583],[1152,1536]);
  // Experimental, feathered local motion using the unchanged original image.
  // Coordinates are in the original 1152×1536 screenshot, not the viewport.
  const ns='http://www.w3.org/2000/svg';
  const node=(name,attrs={})=>{const n=document.createElementNS(ns,name);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));return n;};
  const defs=node('defs');svg.prepend(defs);
  function patch(name,cx,cy,rx,ry,shift){
    const id='street-face-'+(++cropSequence);
    const gradient=node('radialGradient',{id:id+'-fade'});
    for(const [offset,color] of [['0%','white'],['65%','white'],['100%','black']])gradient.append(node('stop',{offset,'stop-color':color}));
    const mask=node('mask',{id,maskUnits:'userSpaceOnUse',x:cx-rx,y:cy-ry,width:rx*2,height:ry*2});
    mask.append(node('ellipse',{cx,cy,rx,ry,fill:'url(#'+id+'-fade)'}));defs.append(gradient,mask);
    const layer=node('g',{class:'street-face-patch street-face-'+name,mask:'url(#'+id+')'});
    const pixels=node('image',{href:designRoot+'02/06-original-user-call.webp',width:1152,height:1536,transform:'translate(0 '+shift+')',class:'street-face-pixels'});
    layer.append(pixels);svg.append(layer);
  }
  // Keep the nose, glasses, head outline, jacket and attribution fixed.
  patch('mouth',576,583,111,43,0);
  // Only the visible eye inside the left lens; do not animate the glasses/reflection.
  patch('blink',497,410,24,17,14);
  portrait.append(svg);return portrait;
}
function phoneButton(label, symbol, fn, cls=''){
  const node=button('',fn,cls);node.append(el('span',symbol,'phone-symbol'),el('span',label));node.setAttribute('aria-label',label);return node;
}
function callWave(){
  const wave=el('div','','call-wave');wave.setAttribute('aria-hidden','true');
  [2,4,1,6,9,4,7,3,6,2,4,1].forEach(n=>{const bar=el('i');bar.style.setProperty('--bar',n);wave.append(bar)});return wave;
}
function callTimer(){
  const node=el('span','','call-timer');const tick=()=>{const seconds=Math.max(0,Math.floor((Date.now()-callStartedAt)/1000));node.textContent='● '+String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0')};tick();
  const id=setInterval(tick,1000);dispose.push(()=>clearInterval(id));return node;
}
function wordRow(item,status){
  const [zh,py,ru]=item;const card=el('section','','panel word-row');
  const crops={'最近':[34,534,168,137],'怎么样':[489,534,168,137],'还行':[34,706,168,136],'有点':[489,706,168,136],'累':[34,877,168,137],'忙':[489,877,168,137]};
  const extraArt={'不错':'bucuo','工作':'gongzuo'};
  const pic=el('span','','word-icon');pic.setAttribute('aria-hidden','true');
  if(crops[zh]){pic.dataset.artKey='approved:'+crops[zh].join(',');pic.append(approvedCrop('01','01-words.png',crops[zh]));}
  else if(extraArt[zh]){pic.dataset.artKey='local:'+extraArt[zh];const img=el('img');img.src='./assets/panda-street-hsk2-word-'+extraArt[zh]+'.svg';img.alt='';img.decoding='async';img.style.width='100%';img.style.height='100%';img.style.objectFit='cover';pic.append(img);}
  const content=el('div','','word-text');const hz=el('div',zh,'zh');hz.lang='zh-Hans';content.append(hz,el('div',py,'py'),el('div',ru,'word-ru'));
  const audio=button('♪',()=>playClips([item],status),'primary word-audio');audio.disabled=!audioAvailable([item]);audio.setAttribute('aria-label',audio.disabled?'Озвучка пока недоступна: '+zh:'Прослушать: '+zh);
  card.append(pic,content,audio);return card;
}
function dialog(host, state, isMission) {
  const prompt = state.engine.getState().prompt;
  const current = [prompt.zh, prompt.py, prompt.ru];
  const status = statusLine();
  const currentCard=phrase(current);currentCard.classList.add('call-phrase');
  const pinyin=currentCard.querySelector('.py');pinyin.hidden=!callPinyinVisible;
  const pinyinToggle=button('汉',()=>{callPinyinVisible=!callPinyinVisible;pinyin.hidden=!callPinyinVisible;pinyinToggle.setAttribute('aria-pressed',String(callPinyinVisible))},'call-pinyin');
  pinyinToggle.setAttribute('aria-label','Показать или скрыть пиньинь');pinyinToggle.setAttribute('aria-pressed',String(callPinyinVisible));currentCard.append(pinyinToggle);host.append(currentCard);
  if(state.last?.message&&state.last.kind!=='answer')host.append(el('p',state.last.message,'sub'));
  if (state.last?.reciprocal || state.last?.kind === 'question') {
    const reply = state.last.reciprocal || state.last.panda;
    const responseLine=[reply.zh,reply.py,reply.ru];
    const responseCard=phrase(responseLine,'Ответ Панды');responseCard.classList.add('call-response');
    if(audioAvailable([responseLine])){
      const replay=button('♪',()=>playClips([responseLine],status),'call-response-repeat');
      replay.setAttribute('aria-label','Послушать ответ Панды');responseCard.append(replay);
    }else responseCard.append(el('div','Ответ пока доступен только по тексту.','sub'));
    host.append(responseCard);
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
    if (!reply.accepted) { status.textContent = reply.message; return; }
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
      else {callLastLine=reply.panda;callActive=false;callEnded=true;render();const live=document.querySelector('.call [role=status]');if(live&&reply.panda){if(!playClips([[reply.panda.zh,reply.panda.py,reply.panda.ru]],live))live.textContent='Прощание доступно по тексту.';}}
    } else {render();if(step===5&&callActive){const live=document.querySelector('.call [role=status]');if(live)playCallReply(reply,state,live)}}
  }, 'primary');
  const speak = speech(field, status);
  const audio = button('♪',()=>playClips([current],status),'call-repeat');
  audio.disabled=!audioAvailable([current]);audio.setAttribute('aria-label','Послушать Панду');currentCard.append(audio);
  const help = prompt === OPEN ? '还行吧 · 有点儿忙 · 有点儿累'
    : {'你在忙什么呢？':'工作很忙 · 在上班', '为什么有点累？':'没睡好 · 工作很忙',
      '最近有什么好事吗？':'没什么好事 · 没啥事儿', '最近工作怎么样？':'工作很忙 · 还行',
      '你想休息一下吗？':'我想休息一下 · 不想休息'}[prompt.zh] || 'Можно ответить коротко.';
  field.hidden=true;send.hidden=true;
  const showText=phoneButton('Написать','✎',()=>{stopSpeech();stopAudio();field.hidden=false;send.hidden=false;field.focus()});
  if(speak){speak.className='green call-mic';const action=speak.onclick;speak.onclick=()=>{field.hidden=false;send.hidden=false;action()};host.append(speak)}else{const unavailable=button('Говорить',()=>{},'call-mic');unavailable.disabled=true;unavailable.setAttribute('aria-label','Голосовой ввод недоступен в этом браузере');host.append(unavailable)}
  const hint=el('p',help,'panel');hint.hidden=true;
  const controls=el('div','','call-controls');
  controls.append(showText,phoneButton('Подсказка','💡',()=>{hint.hidden=!hint.hidden}),phoneButton('Завершить','☎',()=>{callRecap=practice.engine.summary();callLastLine=null;callActive=false;callEnded=true;render()},'hang'));
  host.append(controls,field,send,status,hint);
}

function go(next) {
  if(next!==step){substep=0;selected=[];callActive=false;callEnded=false;challengeHint=false;}
  step = next;
  writing = false;
  if (step === -1) {
    selected = [];wordPage=0;phraseIndex=0;callPinyinVisible=true;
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
  stopSpeech();
  stopAudio();
  for (const stop of dispose.splice(0)) stop();
  const view = document.getElementById('view');
  const nav = document.getElementById('nav');
  nav.replaceChildren();
  view.replaceChildren();
  document.body.dataset.screen=step===5?'call':'lesson';
  document.body.dataset.stage=String(step);
  document.body.dataset.callState=callActive?'active':callEnded?'ended':'incoming';
  document.body.dataset.writing=writing?'yes':'no';
  document.body.dataset.substep=String(substep);
  document.getElementById('counter').textContent = step < 0 ? 'УРОК 1' : (step + 1) + ' / 8';
  const progress = document.getElementById('progress');
  progress.setAttribute('aria-valuenow', String(step + 1));
  progress.firstChild.style.width = ((step + 1) / 8 * 100) + '%';
  const title = el('h1', step < 0 ? 'Как жизнь?' : step===0&&writing?'Письмо иероглифов':step===1?['Разговорные выражения','Секреты китайской речи','Конструктор предложений','Разговорная мини-практика'][substep]:stages[step]);
  title.tabIndex = -1;
  view.append(title);
  if (step < 0) {
    const cover=el('section','','hero cover-heading');const intro=el('div','','cover-intro');intro.append(artwork('cover'),phrase(question));cover.append(intro);
    const meta=el('div','','cover-meta');meta.append(el('span','◉ Общение'),el('span',words.length+' слов'),el('span','8 этапов'));cover.append(meta);
    const grid=el('div','','grid cover-grid');const icons=['书','语','♫','声','✉','☎','★','✓'];const descriptions=['Выучи и повтори','Живые выражения','Пойми на слух','Тренируй произношение','Ответь Панде','Разговор по теме','Выполни миссию','Сохрани результат'];stages.forEach((name,i)=>{const tile=button('',()=>go(i),'tile');tile.dataset.icon=icons[i];tile.setAttribute('aria-label',(i+1)+'. '+name);const icon=el('span','','tile-icon');icon.setAttribute('aria-hidden','true');const iconCrops=[[32,817,140,135],[489,817,137,135],[32,990,140,125],[489,990,137,125],[32,1155,140,125],[489,1155,137,125],[32,1322,140,126],[489,1322,137,126]];icon.append(approvedCrop('01','00-cover.png',iconCrops[i]));const label=el('span',(i+1)+'. '+name,'tile-name');label.append(el('small',descriptions[i],'tile-desc'));tile.append(icon,label);grid.append(tile)});view.append(cover,grid);
    nav.append(button('Начать урок', () => go(0), 'primary'));
    return;
  }
  nav.append(button('Назад', () => go(step - 1)));
  function next(label = 'Далее') { nav.append(button(label, () => go(step === 7 ? -1 : step + 1), 'primary')); }

  if(step===0){
    if(writing){nav.replaceChildren();const host=el('section','','writing');view.append(host);dispose.push(mountWriting(host,{entries:[['忙','máng',6],['累','lèi',11],['近','jìn',7]],onComplete:hz=>{result.written=[...new Set([...(result.written||[]),hz])];persist(lessonKey,result)},onBack:()=>{writing=false;render()}}));return;}
    const wordStatus=statusLine();const grid=el('div','','word-grid');words.slice(wordPage*4,wordPage*4+4).forEach(item=>grid.append(wordRow(item,wordStatus)));
    const intro=el('div','','words-intro');intro.append(artwork('words'),el('p','Слова '+(wordPage*4+1)+'–'+(wordPage*4+4)+' из '+words.length+' · письмо '+result.written.length+'/3','sub'));view.append(intro,grid,wordStatus,group(button('← Слова',()=>{wordPage=0;render()}),button('Слова →',()=>{wordPage=1;render()})),button('Письмо: 忙 · 累 · 近',()=>{writing=true;render();window.scrollTo?.(0,0)},'primary'));next(); 
  }
  if(step===1){
    const labels=['Разговорные выражения','Секреты китайской речи','Конструктор предложений','Разговорная мини-практика'];
    view.append(el('p','Этап 2 · экран '+(substep+1)+'/4','sub'));
    const status=statusLine();
    if(substep===0){const item=streetPhrases[phraseIndex];view.append(phrase(item),el('p',(phraseIndex+1)+' / '+streetPhrases.length,'sub'));const play=playControl([item],'Слушать',status);if(play)view.append(play,status);else view.append(el('p','Озвучка готовится','sub'));view.append(group(button('← Фраза',()=>{phraseIndex=(phraseIndex+streetPhrases.length-1)%streetPhrases.length;render()}),button('Фраза →',()=>{phraseIndex=(phraseIndex+1)%streetPhrases.length;render()})),details('Подсказка',el('p',LESSON1.register[item[0]]||'吧 смягчает ответ, 呀 добавляет эмоциональный оттенок.')));}
    if(substep===1){const key=phrase(['死','sǐ','Буквально: умирать, смерть']);key.append(el('p','В разговоре: усиливает эмоцию (до предела).','notice'));view.append(key,phrase(['忙死了！','Máng sǐ le!','Просто завал дел!']),details('Примеры и справка',phrase(['累死我了！','Lèi sǐ wǒ le!','Устал до смерти!']),phrase(['笑死我了！','Xiào sǐ wǒ le!','Умираю со смеху!']),el('p','吧 ba — нейтральный тон, смягчает ответ или передаёт неуверенность.'),el('p','儿化: 一会儿 yíhuìr — скоро. 儿 сливается с предыдущим слогом, особенно на севере Китая.')));}
    if(substep===2){const target=['我','有点','累'];const tiles=el('div','','tiles');view.append(el('p','Собери: «Я немного устал».'),el('p',selected.join(' ')||'Нажимай на слова','panel'));for(const w of ['累','我','有点']){const t=button(w,()=>{if(target[selected.length]!==w){status.textContent='Попробуй другое слово.';return}selected.push(w);render()});t.disabled=selected.includes(w);tiles.append(t)}view.append(tiles,status,button('Сбросить',()=>{selected=[];render()}));if(selected.length===3)view.append(phrase(['我有点累。','Wǒ yǒudiǎn lèi.','Я немного устал.']));}
    if(substep===3){view.append(phrase(['最近咋样？','Zuìjìn zǎyàng?','Ну как жизнь?']));const field=el('textarea');field.placeholder='Скажи или напиши ответ';const control=speech(field,status);view.append(field,group(...(control?[control]:[]),button('Проверить',()=>{const v=assessChallenge(field.value);status.textContent=v.mood?'Состояние понято.':'Пока не удалось подтвердить смысл. Попробуй проще.'},'primary')),status,details('Подсказка',el('p','还行吧。 / 有点累。 / 我有点忙。')));}
    nav.replaceChildren(button('Назад',()=>{if(substep>0){substep--;render()}else go(0)}),button('Далее',()=>{if(substep<3){substep++;render()}else go(2)},'primary'));return;
  }
  if (step === 2) {
    const status = statusLine();
    const choices = el('section', '', 'panel listening-choices');
    const full = audioAvailable([question, sceneReply]);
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
    view.append(el('p', full ? 'Что знакомый ответил на первый вопрос?' : 'Что означает короткая запись?'));
    if (play) {const player=el('section','','panel listening-player');const art=el('div','','listening-art');art.append(approvedCrop('01','03-listening.png',[0,361,342,385]));const controls=el('div','','listening-controls');controls.append(callWave(),group(play,slow));player.append(art,controls);view.append(player);}
    else {transcript.hidden=false;view.append(el('p', 'Открой текст и проверь смысл фразы.'));}
    if(play)view.append(button('Не воспроизводится? Открыть текст',()=>{heard=false;revealed=true;transcript.hidden=false;transcript.open=true;for(const choice of choices.children)choice.disabled=false;status.textContent='Режим чтения: результат не засчитывается как аудирование.'}));
    [options[2], options[0], options[1]].forEach(option => {
      const choice = button(option, () => {
        transcript.hidden=false;
        for(const row of choices.children){row.removeAttribute('data-choice');row.setAttribute('aria-pressed','false')}choice.dataset.choice=option===options[0]?'correct':'retry';choice.setAttribute('aria-pressed','true');
        if (option === options[0]) {
          if (heard && !revealed && !transcript.open) { result.listening = true; persist(lessonKey, result); }
          status.textContent = item === normal ? 'Верно. 还行吧 — «да нормально».' : 'Верно. 忙 значит «занят».';
          revealed = true;
          transcript.open = true;
        } else status.textContent = full ? 'Попробуй ещё раз. Обрати внимание на начало ответа.' : 'Попробуй ещё раз. Обрати внимание на последнее слово.';
      });
      choice.classList.add('listen-choice');choice.setAttribute('aria-pressed','false');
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
    const guide=el('div','','panel tone-guide');[['1-й','—'],['2-й','╱'],['3-й','∨'],['4-й','╲']].forEach(([label,mark])=>{const cell=el('span',label);cell.append(el('b',mark));guide.append(cell)});view.append(guide,phrase(clipLine));
    const play = playControl([clipLine], 'Слушать образец', status);
    if (play) view.append(play);
    else view.append(el('p', 'Запись вопроса пока недоступна. Произнеси фразу по пиньиню.', 'sub'));
    const slow=playControl([clipLine],'Медленнее',status,undefined,.9);if(slow)view.append(slow);
    view.append(status,details('Подробный разбор',el('p','Словарные тоны: 3–3–3–2. В связной речи третьи тоны меняются. Точный акустический график появится только после проверенной интеграции Panda Tone.')));
    recorder(view);
    next('К сообщениям');
  }
  if(step===4){const status=statusLine(),field=el('textarea');field.placeholder='Ответ Панде';view.append(phrase(clipLine,'Панда'));const play=playControl([clipLine],'Прослушать сообщение',status);if(play)view.append(play);const mic=speech(field,status);view.append(field,group(...(mic?[mic]:[]),button('Отправить',()=>{const t=field.value.trim().replace(/[。！？，,.!?\s]/g,'');status.textContent=/^(?:我)?(?:也)?(?:有点|很)?忙$|^(?:好|好的|我知道了|没事|你忙吧|你先忙吧|加油|辛苦了)$/.test(t)?'Ответ подходит.':'Пока смысл не подтверждён. Можно сказать проще.'},'primary')),status,details('Подсказка',phrase(['你先忙吧！','Nǐ xiān máng ba!','Тогда занимайся своими делами!'])));next('К звонку');}
  if(step===5){
    const host=el('section','','call');view.append(host);host.append(callPortrait());
    if(callActive)host.append(callTimer());
    if(!callActive){
      host.append(el('div',callEnded?'Разговор завершён':'熊猫来电','zh'),el('h2',callEnded?'Panda Street':'Panda Street звонит…'),el('p','Учебный звонок'));
      if(callEnded&&callLastLine){
        const farewell=[callLastLine.zh,callLastLine.py,callLastLine.ru],status=statusLine();
        host.append(phrase(farewell));
        const replay=playControl([farewell],'Прослушать прощание',status);if(replay)host.append(replay);host.append(status);
      }
      const startCall=()=>{practice=newPractice();callLastLine=null;callRecap=[];callPinyinVisible=true;callActive=true;callEnded=false;callStartedAt=Date.now();render();const version=screenVersion;const live=document.querySelector('.call [role=status]');if(!live)return;const greeting=['喂？','Wéi?','Алло?'];live.textContent='喂？ · Wéi? · Алло?';const ask=()=>{if(version!==screenVersion)return;if(!playClips([question],live))live.textContent='Вопрос доступен по тексту.'};pendingCallGreeting=setTimeout(async()=>{
        pendingCallGreeting=null;
        if(version!==screenVersion)return;
        const request=new AbortController();greetingRequest=request;
        const timeout=setTimeout(()=>request.abort(),2500);
        const clip=await loadVerifiedGreeting(request.signal);
        clearTimeout(timeout);
        if(greetingRequest!==request||version!==screenVersion)return;
        greetingRequest=null;
        if(!clip||!playClips([greeting],live,ask,1,ask))ask();
      },1000);};
      const incoming=group(phoneButton(callEnded?'Далее':'Отклонить','☎',()=>go(6),'hang'),phoneButton(callEnded?'Позвонить снова':'Ответить','☎',startCall,'accept'));incoming.classList.add('call-incoming-actions');
      host.append(callWave(),incoming);
      if(!callEnded){startIncomingRingtone();host.append(button('☎ Позвонить самому',startCall));const word=el('div','','call-word');word.append(el('strong','喂 · wéi'),el('p','Алло? — так отвечают на телефонный звонок.'));host.append(word);}
      if(callEnded)next('К Street Challenge');return;
    }
    nav.replaceChildren();host.append(callWave());dialog(host,practice,false);
  }
  if(step===6){view.append(artwork('challenge'),phrase(['最近咋样？','Zuìjìn zǎyàng?','Как жизнь?']),el('p','Ответь, как дела, и задай встречный вопрос. Причина — по желанию.'));const field=el('textarea');field.placeholder='Скажи или напиши ответ';const status=statusLine();const mic=speech(field,status);view.append(field,group(...(mic?[mic]:[]),button('Проверить',()=>{const v=assessChallenge(field.value);challengeResult=v;result.mission=v.complete;persist(lessonKey,result);status.textContent=(v.mood?'✓':'○')+' Ответил, как дела · '+(v.reciprocal?'✓':'○')+' Встречный вопрос'+(v.unknown.length?' · Не все части ответа понятны.':v.complete?(challengeHint?' · Выполнено с подсказкой.':' · Выполнено самостоятельно.'):' · Попробуй дополнить.')},'primary')),status,button('Подсказка',()=>{challengeHint=true;status.textContent='Ответь о себе и добавь 你呢？'}));next('К итогам');}
  if (step === 7) {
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
