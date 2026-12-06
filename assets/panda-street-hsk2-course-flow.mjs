import {mountPurpleCover, mountPurplePhrases, mountPurpleResults, mountPurpleTeaching} from './panda-street-hsk2-purple-pages.mjs';
import {paintButton, purpleArt, purpleCallArt, streetBrand, streetIcon, lockedArt, applyStreetVisualSystem} from './panda-street-hsk2-purple-art.mjs';
import {callControlArt, callPortrait, callTrim} from './panda-street-hsk2-call-view.mjs';
import {approvedArt, audioButtonArt, progressMarker} from './panda-street-hsk2-design-components.mjs';
import {applyReferenceLayout,clearReferenceLayout} from './panda-street-hsk2-reference-layout-v2.mjs';
import {streetReferenceArt as referenceImage} from './panda-street-hsk2-ref-art.mjs';
import {mountDraftBuilder} from './panda-street-hsk2-draft-builder-v1.mjs';
import {mountApprovedTones} from './panda-street-hsk2-approved-tones-v1.mjs';
import {mountApprovedListening} from './panda-street-hsk2-approved-listening-v1.mjs';
import {mountApprovedConstructions} from './panda-street-hsk2-approved-constructions-v1.mjs';
import {mountApprovedWords} from './panda-street-hsk2-approved-words-v1.mjs';
import {mountPurpleWords} from './panda-street-hsk2-purple-words.mjs';
import {mountApprovedCover} from './panda-street-hsk2-approved-cover-v1.mjs';
import {mountWriting} from './panda-street-hsk2-writing-v1.mjs';


// One course UI, with curriculum, voices and progress namespace supplied by the lesson.
export function mountStreetLesson({lesson, audio, dialogue}) {
  const {lookupLessonAudio, loadVerifiedGreeting, openingHint, tiredHint}=audio;
  const {createLessonConversation, OPEN, assessChallenge, recapChallenge}=dialogue;
  const stages = ['Новые слова и иероглифы','Ключевые фразы и выражения','Аудирование','Произношение и тоны','Диалог','Конструктор предложений','Street Challenge','Моя история и итоги'];
  const words=lesson.words;
  const streetPhrases=lesson.phrases;
  const {question, messagePrompt:clipLine, listeningExercises, speechSecret, practice:miniPractice}=lesson;
  // The theme may provide a crop with the same role from this lesson's approved artwork.
  const approvedCrop=(part,file,rect)=>approvedArt(...(lesson.artCrops?.[file+':'+rect.join(',')]??[part,file,rect]));
  const streetReferenceArt=(name,className,alt)=>referenceImage(name,className,alt,lesson.artwork?.[name]);
  const lessonKey = lesson.storageKey;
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
  let writing = false, writingIndex = null, teachingDetail = false;
  let selected = [];
  let callScreen=false;
  let listeningExercise=0;
  let phraseListPage=0, phraseDetail=false, recapPage='';
  let substep=0,phraseIndex=0,wordPage=0,callActive=false,callEnded=false,challengeHint=false,challengeResult=null;
  let story = load(recordingKey, null);
  let result = {builder:saved.builder??null,listening: Boolean(saved.listening), said: Boolean(saved.said), mission: Boolean(saved.mission), messageReply:typeof saved.messageReply==='string'?saved.messageReply:'',written:Array.isArray(saved.written)?saved.written.filter(x=>lesson.writing.some(([hanzi])=>hanzi===x)):[]};
  const listeningCompleted=Array.isArray(saved.listeningCompleted)?saved.listeningCompleted.filter(i=>Number.isInteger(i)&&i>=0&&i<listeningExercises.length):[];
  const answerHistory=Array.isArray(saved.answerHistory)?saved.answerHistory.filter(entry=>typeof entry?.text==='string'):[];
  let callRecap=Array.isArray(saved.callHistory)?saved.callHistory:[],callLastLine=null;
  let messageReply=typeof saved.messageReply==='string'?saved.messageReply:'';
  let challengeRecap=[],challengeWasAssisted=false;
  let callPinyinVisible=true,callTranslationVisible=true;
  const lessonOneCallLanguageControls=lessonKey==='panda-street-hsk2-lesson1-flow'||lesson.number===2;
  document.body.dataset.streetLessonNumber=String(lesson.number);
  let practice = newPractice();

  function rememberAnswer(text, accepted, feedback) {
    if(!lessonOneCallLanguageControls)return;
    answerHistory.push({text,accepted,feedback});
    if(answerHistory.length>100)answerHistory.shift();
    result.answerHistory=answerHistory;
    persist(lessonKey,result);
  }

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
  let pendingCallGreeting=null;
  let greetingRequest=null;
  let cancelSpeech=null;
  let callStartedAt=0;
  let callRate=1, callMuted=false;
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
      navigator.vibrate?.(0);
      try{ctx.close().catch(()=>{})}catch{}
    };
    const onVisibility=()=>{if(document.hidden)stop()};
    const chime=()=>{
      if(stopped||ctx.state!=='running')return;
      navigator.vibrate?.([120, 100, 120]);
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
    document.querySelector('.call-greeting-subtitle')?.remove();
    const audio=playing;
    playing=null;
    if(audio){audio.onplaying=null;audio.onpause=null;audio.onwaiting=null;audio.onended=null;audio.onerror=null;audio.pause();}
  }
  function playClips(lines, status, done = () => {}, rate = 1, onError = () => {}, onProgress = null) {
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
      const inCall = document.body.dataset.screen === 'call';
      audio.playbackRate = inCall ? callRate : rate;
      audio.muted = inCall && callMuted;
      audio.preservesPitch = true;
      playing = audio;
      const active = () => playing === audio && version === screenVersion;
      // Keep the text of the actual recording visible, including intermediate
      // responses, not just the next prompt. Other lessons retain their status.
      if(inCall && lessonOneCallLanguageControls){
        const [zh,py,ru]=lines[index];
        const isHint=status.classList.contains('call-hint-status');
        status.textContent=[zh,(isHint||callPinyinVisible)&&py,(isHint||callTranslationVisible)&&ru].filter(Boolean).join(' · ');
      }else{
        status.textContent = 'Воспроизводится запись…';
      }
      if(onProgress){const report=()=>{if(active())onProgress(index,audio.currentTime,audio.duration)};audio.addEventListener('loadedmetadata',report);audio.addEventListener('timeupdate',report);audio.addEventListener('ended',report);}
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

  function speech(field, status, allowStop = false) {
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Recognition) return null;
    let stopRecording;
    const control = button('Говорить', () => {
      if (allowStop && control.dataset.recording === 'true') {
        stopRecording?.();
        return;
      }
      stopSpeech();
      stopAudio();
      let recognizer;
      try{recognizer=new Recognition()}catch{status.textContent='Микрофон недоступен. Напиши ответ.';return;}
      const version = screenVersion;
      let cancelled=false;
      const active=()=>!cancelled&&version===screenVersion&&cancelSpeech===cancel;
      const finish=()=>{
        if(cancelSpeech===cancel)cancelSpeech=null;
        control.disabled=false;document.body.dataset.listening='no';
        if (allowStop) {
          control.dataset.recording='false';
          control.lastChild.textContent='Говорить';
          control.setAttribute('aria-label','Говорить');
          stopRecording=undefined;
        }
      };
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
        if (allowStop) {
          control.dataset.recording='true';
          control.lastChild.textContent='Стоп';
          control.setAttribute('aria-label','Стоп');
          stopRecording=()=>{
            try { recognizer.stop(); } catch { cancel(); }
          };
        } else control.disabled=true;
        document.body.dataset.listening='yes';status.textContent='Слушаю…';recognizer.start();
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
  function originalLessonTopic(node,part,name,rect){
    node.classList.add('street-original-topic');
    node.style.setProperty('--topic-ratio',rect[2]+'/'+rect[3]);
    node.setAttribute('role','img');
    node.setAttribute('aria-label','Урок '+lesson.number+'. '+lesson.title.join(' · '));
    if(lesson.number===1)node.replaceChildren(approvedCrop(part,name,rect));else node.replaceChildren(el('strong',lesson.title[0]),el('span',lesson.title[2]));
    return node;
  }
  function phoneButton(label, kind, fn, cls=''){
    const node=button('',fn,cls),icon=el('span','','phone-symbol');
    if(lessonOneCallLanguageControls && !callEnded && ['accept','decline','hang','message','hint'].includes(kind)){
      node.textContent=label;return paintButton(node,purpleCallArt(kind));
    }
    icon.append(callControlArt(kind));
    node.append(icon,el('span',label));node.setAttribute('aria-label',label);return node;
  }
  function callWave(){
    const wave=el('div','','call-wave');wave.setAttribute('aria-hidden','true');
    [2,4,1,6,9,4,7,3,6,2,4,1].forEach(n=>{const bar=el('i');bar.style.setProperty('--bar',n);wave.append(bar)});return wave;
  }
  function callTimer(){
    const node=el('span','','call-timer');const tick=()=>{const seconds=Math.max(0,Math.floor((Date.now()-callStartedAt)/1000));node.textContent='● '+String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0')};tick();
    const id=setInterval(tick,1000);dispose.push(()=>clearInterval(id));return node;
  }
  function wordArtwork([hanzi]){
    const source=lesson.wordArt[hanzi];
    if(!source)return null;
    if(typeof source==='string'){
      const image=el('img');image.src=new URL(source,import.meta.url).href;image.alt='';
      image.dataset.artKey='approved-stage1:'+hanzi;
      return image;
    }
    const crop=el('span');crop.dataset.artKey='approved:'+hanzi;crop.append(approvedCrop(...source));
    return crop;
  }
  function dialog(host, state, isMission) {
    const prompt = state.engine.getState().prompt;
    const current = [prompt.zh, prompt.py, prompt.ru];
    const status = statusLine();
    const currentCard=phrase(current);currentCard.classList.add('call-phrase');
    const pinyin=currentCard.querySelector('.py');pinyin.hidden=!callPinyinVisible;
    const syncCallLanguage=()=>{
      for(const card of host.querySelectorAll('.call-phrase,.call-response')){
        const py=card.querySelector('.py'),ru=card.querySelector('.ru');
        if(py)py.hidden=!callPinyinVisible;
        if(ru)ru.hidden=!callTranslationVisible;
      }
    };
    const pinyinToggle=button(lessonOneCallLanguageControls?'Pīnyīn':'汉',()=>{callPinyinVisible=!callPinyinVisible;if(lessonOneCallLanguageControls)syncCallLanguage();else pinyin.hidden=!callPinyinVisible;pinyinToggle.setAttribute('aria-pressed',String(callPinyinVisible))},'call-pinyin');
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
      rememberAnswer(answer,reply.accepted===true,reply.message??'');
      if(reply.accepted){
        const recap=state.engine.summary();
        if(recap.length){
          callRecap=recap;
          result.callHistory=recap;
          persist(lessonKey,result);
        }
      }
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
      } else if(step===4&&callScreen&&callActive){
        // Keep the portrait, timer and call shell mounted across conversation turns.
        screenVersion++;stopSpeech();stopAudio();
        const wave=host.querySelector('.call-wave');
        while(wave.nextSibling)wave.nextSibling.remove();
        dialog(host,state,false);
        if(!lessonOneCallLanguageControls)applyReferenceLayout();
        const live=host.querySelector('[role=status]');if(live)playCallReply(reply,state,live);
      } else {render();}
    }, 'primary');
    const speak = speech(field, status, true);
    const audio = button('♪',()=>playClips([current],status),'call-repeat');
    audio.disabled=!audioAvailable([current]);audio.setAttribute('aria-label','Послушать Панду');currentCard.append(audio);
    if(lessonOneCallLanguageControls){
      const translate=button('Перевод',()=>{callTranslationVisible=!callTranslationVisible;syncCallLanguage();translate.setAttribute('aria-pressed',String(callTranslationVisible))},'call-translation');
      translate.setAttribute('aria-label','Показать или скрыть перевод');
      translate.setAttribute('aria-pressed',String(callTranslationVisible));
      const languageControls=el('div','','call-language-controls');
      languageControls.append(pinyinToggle,translate,audio);
      currentCard.append(languageControls);
      syncCallLanguage();
    }
    const help = lesson.callHints[prompt.zh] || 'Можно ответить коротко.';
    field.hidden=true;send.hidden=true;
    const showText=phoneButton('Написать','message',()=>{stopSpeech();stopAudio();field.hidden=false;send.hidden=false;field.focus()});
    if(speak){speak.className='green call-mic';speak.prepend(callControlArt('mic'));const action=speak.onclick;speak.onclick=()=>{field.hidden=false;send.hidden=false;action()};host.append(speak)}else{const unavailable=button('Говорить',()=>{},'call-mic');unavailable.disabled=true;unavailable.setAttribute('aria-label','Голосовой ввод недоступен в этом браузере');host.append(unavailable)}
    const hint=el(lessonOneCallLanguageControls?'dialog':'section','','panel call-help');
    hint.hidden=!lessonOneCallLanguageControls;
    const helpText=el('p',help);helpText.lang='zh-Hans';hint.append(helpText);
    if(lessonOneCallLanguageControls){
      helpText.hidden=true;
      const examples=lesson.callExamples?.[prompt.zh]??({
        '最近怎么样？':[
          ['还行吧。','Hái xíng ba.','В целом нормально.'],
          ['我很好。','Wǒ hěn hǎo.','У меня всё хорошо.'],
          ['我有点忙。','Wǒ yǒudiǎn máng.','Я немного занят.'],
          ['我有点累。','Wǒ yǒudiǎn lèi.','Я немного устал.'],
          ['老样子。','Lǎo yàngzi.','Всё по-старому.'],
          ['还行吧，有点累。','Hái xíng ba, yǒudiǎn lèi.','Нормально, немного устал.'],
          ['还行吧，你呢？','Hái xíng ba, nǐ ne?','Нормально, а ты?'],
          openingHint,tiredHint
        ],
        '你在忙什么呢？':[
          ['工作很忙。','Gōngzuò hěn máng.','Много работы.'],
          ['我在上班。','Wǒ zài shàngbān.','Я на работе.'],
          ['我加班。','Wǒ jiābān.','Я работаю сверхурочно.']
        ],
        '为什么有点累？':[
          ['没睡好。','Méi shuì hǎo.','Плохо спал.'],
          ['工作很忙。','Gōngzuò hěn máng.','Много работы.'],
          ['因为我昨晚没睡好。','Yīnwèi wǒ zuówǎn méi shuì hǎo.','Потому что я плохо спал прошлой ночью.']
        ],
        '最近有什么好事吗？':[
          ['没有。','Méiyǒu.','Нет.'],
          ['没啥事儿。','Méi shá shìr.','Ничего особенного.'],
          ['没什么好事。','Méi shénme hǎoshì.','В последнее время ничего особенно хорошего не произошло.']
        ],
        '最近工作怎么样？':[
          ['还行。','Hái xíng.','Нормально.'],
          ['工作很忙。','Gōngzuò hěn máng.','Много работы.'],
          ['最近工作有点忙。','Zuìjìn gōngzuò yǒudiǎn máng.','В последнее время немного занят работой.']
        ],
        '你想休息一下吗？':[
          ['想。','Xiǎng.','Хочу.'],
          ['我想休息一下。','Wǒ xiǎng xiūxi yíxià.','Хочу немного отдохнуть.'],
          ['我不想休息。','Wǒ bù xiǎng xiūxi.','Я не хочу отдыхать.']
        ]
      }[prompt.zh]||[]);
      const hintStatus=statusLine();
      hintStatus.classList.add('call-hint-status');
      const title=el('strong','Варианты ответа','call-hints-title');
      const list=el('div','','call-hints-list');
      list.setAttribute('aria-label','Варианты ответа с пиньинем и переводом');
      for(const item of examples){
        const row=el('div','','call-hint-row');
        const text=phrase(item);
        row.append(text);
        if(audioAvailable([item])){
          const listen=button('♪',()=>{stopSpeech();playClips([item],hintStatus)},'call-hint-listen');
          listen.setAttribute('aria-label','Прослушать '+item[0]);row.append(listen);
        }
        list.append(row);
      }
      hint.append(title,list,hintStatus);
    }else if(prompt===OPEN){
      let activeHint=openingHint;
      const hintExample=el('div','','call-hint-example');
      hintExample.append(phrase(activeHint));
      const otherHint=button('Другой пример',()=>{
        stopAudio();
        activeHint=activeHint===openingHint?tiredHint:openingHint;
        hintExample.replaceChildren(phrase(activeHint));
      });
      hint.append(hintExample,group(button('Послушать подсказку',()=>{
        stopSpeech();
        playClips([activeHint],status);
      }),otherHint));
    }
    const rateButton=button('',()=>{
      callRate=callRate===1?.9:1;
      if(playing)playing.playbackRate=callRate;
      updateSoundControls();
    });
    const muteButton=button('',()=>{
      callMuted=!callMuted;
      if(playing)playing.muted=callMuted;
      updateSoundControls();
    });
    function updateSoundControls(){
      const rateLabel='Скорость ×'+callRate.toFixed(1);
      const muteLabel=callMuted?'Включить звук':'Выключить звук';
      if(lessonOneCallLanguageControls){
        rateButton.setAttribute('aria-label',rateLabel);
        rateButton.title=rateLabel;
        muteButton.setAttribute('aria-label',muteLabel);
        muteButton.title=muteLabel;
      }else{
        rateButton.textContent=rateLabel;
        muteButton.textContent=muteLabel;
      }
      muteButton.setAttribute('aria-pressed',String(callMuted));
    }
    updateSoundControls();
    hint.append(group(rateButton,muteButton));
    const controls=el('div','','call-controls');
    const hintButton=phoneButton('Подсказка','hint',()=>{
      if(lessonOneCallLanguageControls){
        hint.showModal();
        hint.querySelector('.call-hints-list').scrollTop=0;
        hintButton.setAttribute('aria-expanded','true');
      }else{
        hint.hidden=!hint.hidden;
        hintButton.setAttribute('aria-expanded',String(!hint.hidden));
      }
    });
    hintButton.setAttribute('aria-expanded','false');
    controls.append(showText,hintButton,phoneButton('Завершить','hang',()=>{callRecap=result.callHistory??callRecap;callLastLine=null;callActive=false;callEnded=true;render()},'hang'));
    if(lessonOneCallLanguageControls){
      const actionGroup=el('div','','call-action-group');
      const mic=host.querySelector('.call-mic');
      if(mic)mic.querySelector('.street-call-glyph')?.remove();
      if(mic)actionGroup.append(mic);
      actionGroup.append(controls);
      for(const [control,kind] of [[pinyinToggle,'pinyin'],[currentCard.querySelector('.call-translation'),'translation'],[audio,'repeat'],[rateButton,'rate'],[muteButton,'sound']]){
        paintButton(control,purpleCallArt(kind));
      }
      if(mic){
        paintButton(mic,purpleCallArt('mic'));
        mic.classList.add('purple-voice-button');
      }
      currentCard.querySelector('.call-language-controls').append(hintButton,rateButton);
      controls.insertBefore(muteButton,showText);
      const referenceHeader=streetBrand('purple-hints-brand');
      const closeHint=paintButton(button('Закрыть подсказки',()=>hint.close(),'call-hint-close'),streetIcon('back','gold'));
      const heading=el('h2','Подсказки','purple-hints-heading');
      heading.prepend(streetIcon('bulb','gold'));
      const chineseTitle=el('small','提示');
      chineseTitle.lang='zh-Hans';
      heading.append(chineseTitle);
      const header=el('div','','purple-hints-header');
      header.append(closeHint,referenceHeader);
      hint.prepend(header,heading);
      hint.setAttribute('aria-label','Подсказки к разговору');
      hint.addEventListener('close',()=>{
        stopAudio();
        hintButton.setAttribute('aria-expanded','false');
        if(hintButton.isConnected)hintButton.focus();
      });
      const hintList=hint.querySelector('.call-hints-list');
      const footer=el('div','','purple-hints-navigation');
      const previous=paintButton(button('Предыдущие подсказки',()=>hintList.scrollBy({top:-hintList.clientHeight})),streetIcon('back','gold'));
      const next=paintButton(button('Следующие подсказки',()=>hintList.scrollBy({top:hintList.clientHeight})),streetIcon('next','gold'));
      footer.append(previous,next);
      hint.append(footer);
      for(const listen of hint.querySelectorAll('.call-hint-listen')){
        paintButton(listen,streetIcon('audio','purple'));
      }
      const entry=el('div','','purple-call-entry');
      field.hidden=false;send.hidden=false;
      entry.append(field,send);
      host.append(entry,actionGroup,status,hint);
    }else{
      host.append(controls,field,send,status,hint);
    }
  }

  function openLessonCall(){go(4,true)}
  function go(next, showCall=false) {
    if(!Number.isInteger(next)||next < -1||next > 7)return;
    if(next!==step||callScreen!==Boolean(next===4&&showCall)){substep=next===1?-1:0;selected=[];callActive=false;callEnded=false;challengeHint=false;if(next===0)wordPage=0;}
    callScreen=Boolean(next===4&&showCall);
    if(next!==step){listeningExercise=0;phraseListPage=0;phraseDetail=false;recapPage='';}
    if(next===1 && lessonOneCallLanguageControls && step!==1)substep=0;
    step = next;
    writing = false;
    writingIndex = null;
    teachingDetail = false;
    if (step === -1) {
      selected = [];wordPage=0;phraseIndex=0;callPinyinVisible=true;callTranslationVisible=true;
      practice = newPractice();
      callRecap=result.callHistory??callRecap;callLastLine=null;challengeRecap=[];challengeResult=null;challengeWasAssisted=false;
    }
    render();
    window.scrollTo?.(0,0);
    document.querySelector('#view h1')?.focus({preventScroll: true});
  }
  function render() {
    clearReferenceLayout();
    delete document.body.dataset.liveRebuild;
    renderLesson();
    const clean=lessonOneCallLanguageControls && ((step===1&&substep===0&&phraseDetail)||(step===4&&!callScreen)||(step===7&&!recapPage)||step===6);
    if(clean)mountCleanLessonChrome();
    else if (!document.querySelector('.purple-page-host, #purple-call, .purple-challenge-brand, .purple-practice-brand, .street-messages-brand, [data-purple-approved=yes]')) applyReferenceLayout();
    if(lessonOneCallLanguageControls&&step>=0){
      const view=document.getElementById('view');
      for(const host of view.querySelectorAll('.purple-page-host,.approved-listening-host,.approved-tones-host,.draft-builder-host,.approved-words-host')){
        const screen=host.shadowRoot?.querySelector('.screen');
        if(screen)applyStreetVisualSystem(screen);
      }
    }
    document.body.dataset.purplePage=document.querySelector('.purple-page-host')?'yes':'no';
  }

  // Unified, resolution-independent UI for the four legacy views rejected on Android.
  // Never apply the old reference-layout overlay to these screens.
  function mountCleanLessonChrome(){
    const view=document.getElementById('view'),nav=document.getElementById('nav');
    document.body.dataset.liveRebuild=step===1?'phrase':step===4?'message':step===6?'challenge':'recap';
    document.getElementById('home').closest('header').hidden=true;
    document.getElementById('progress').hidden=true;
    const brand=streetBrand('live-street-brand');
    const stageBand=el('div','','live-stage-band');
    stageBand.append(el('strong','Урок '+lesson.number+' · '+(step+1)+'/8'));
    for(const node of view.querySelectorAll('.street-original-topic,.phrase-topic,.recap-topic,.street-messages-brand,.purple-challenge-brand,.challenge-stage-band'))node.remove();
    // Keep the Challenge marker used by its layout, but not the raster header.
    if(step===6)brand.classList.add('purple-challenge-brand');
    view.prepend(brand,stageBand);
    const heading=view.querySelector(':scope > h1');
    const names={1:'Разговорные фразы',4:'Сообщения от панды',6:'Street Challenge',7:'Моя история и итоги'};
    heading.replaceChildren(el('span',names[step]),el('small',({1:'短语',4:'对话',6:'实战挑战',7:'总结'})[step]));
    heading.classList.add('live-street-title');
    if(step===7){
      // The old banner already has a large baked-in title; remove the duplicate
      // banner, keep the learner's story, actions and real completion button.
      view.querySelector('.recap-scene')?.remove();
      for(const summary of view.querySelectorAll('.recap-actions summary')){
        summary.querySelector('.recap-native-icon')?.remove();
        summary.prepend(streetIcon('book','gold'));
      }
      view.querySelector('.recap-native-sides')?.remove();
    }
    if(step===1){
      for(const button of view.querySelectorAll('.phrase-controls button'))button.querySelector('.phrase-action-art')?.remove();
      const speaker=view.querySelector('.phrase-hero-play');
      if(speaker)speaker.replaceChildren(streetIcon('audio','purple'));
    }
    if(step===6){
      // Retain original-layer markers and event callbacks, but mask the
      // rectangular background of the gold navigation skins.
      for(const svg of nav.querySelectorAll('button > svg')){
        const kind=svg.dataset.originalLayer==='challenge-back'?'back':svg.dataset.originalLayer==='challenge-next'?'next':null;
        if(!kind)continue;
        const icon=streetIcon(kind,'gold');icon.dataset.originalLayer=svg.dataset.originalLayer;
        svg.replaceWith(icon);
      }
    }
    const skin=el('style');skin.textContent=`
      body[data-live-rebuild] main{max-width:480px;min-height:100dvh;height:100dvh;padding:5px;gap:4px;border:3px solid #b87522;border-radius:20px;background:radial-gradient(ellipse at 50% 20%,#fff5df,#ffe9bf 78%,#f4c77c);box-shadow:inset 0 0 0 1px #fff3c8,inset 0 0 0 3px #ebae51}
      body[data-live-rebuild] main #view{display:flex;flex-direction:column;justify-content:flex-start;align-content:normal;flex:1 1 0;min-height:0;gap:clamp(4px,.75dvh,7px);padding:0;border:0;border-image:none;background:transparent;overflow:auto;scrollbar-width:none}
      body[data-live-rebuild] main #view>.live-street-brand{display:flex;align-items:center;justify-content:center;gap:7px;flex:none;width:100%;height:auto;aspect-ratio:244/30;border:1px solid #d69a45;border-radius:12px 12px 5px 5px;background:radial-gradient(ellipse at 98% 56%,#f29a32 0,transparent 24%),linear-gradient(115deg,#803733,#301d36 32%,#26172c 65%,#8c491f);color:#fff9e9}
      .live-street-brand strong{font:italic 800 clamp(20px,6.1vw,32px)/1 Georgia,serif;text-shadow:0 2px 3px #1c1323}
      .live-street-brand b{font:800 clamp(13px,3.8vw,20px)/1 system-ui;padding:4px 8px;border:1px solid #ffdc80;border-radius:99px;background:linear-gradient(#b76e1d,#6e3511)}
      .live-paw{display:grid;place-items:center;width:25px;height:25px;border:2px solid #ffd47c;border-radius:50%;color:#e4a344;background:#44230e;font-size:16px}
      .live-stage-band{display:flex;justify-content:center;align-items:center;flex:none;min-height:24px;border-radius:8px;background:radial-gradient(ellipse at 8% 52%,#fff5ab 0 2%,#ef9b34 5%,transparent 17%),radial-gradient(ellipse at 92% 52%,#fff5ab 0 2%,#ef9b34 5%,transparent 17%),linear-gradient(90deg,#a3531e,#56301f 35%,#56301f 65%,#a3531e)}
      .live-stage-band strong{font-size:clamp(13px,4vw,18px);padding:2px 18px;border:1px solid #c18b43;border-radius:99px;background:linear-gradient(#fffdf0,#ffdfa4);color:#35190d;line-height:1.2}
      body[data-live-rebuild] main #view>h1.live-street-title{display:flex;justify-content:space-between;align-items:center;gap:5px;flex:none;min-height:36px;margin:0;padding:4px 10px;border:1px solid #ce8b31;border-radius:999px;background:linear-gradient(#fffdf0,#ffe9b0 55%,#ffd486);color:#35190d;font-size:clamp(16px,5vw,23px);line-height:1.1;text-shadow:none;box-shadow:inset 0 1px 2px #fff,0 2px 2px #a25b2240}
      body[data-live-rebuild] main #view>h1.live-street-title::before,body[data-live-rebuild] main #view>h1.live-street-title::after{display:none!important}
      .live-street-title small{font-size:.72em;white-space:nowrap}
      body[data-live-rebuild] main #nav{display:flex;flex:none;align-items:center;justify-content:space-between;gap:5px;margin:0;padding:3px;background:transparent;border:0;box-shadow:none}
      body[data-live-rebuild] main #nav>button{min-height:44px;min-width:65px;flex:1;max-width:44%;border-radius:999px;padding:4px 8px;font-size:clamp(12px,3.7vw,16px);line-height:1.15;background:linear-gradient(#fff8d3,#ffe27c 51%,#ffc64b);color:#66340c;border:1px solid #bd7b24;box-shadow:inset 0 1px 2px #fff,0 2px 3px #9c54194d;text-shadow:none}
      body[data-live-rebuild] main #nav>button.green,body[data-live-rebuild] main #nav>button.primary{background:linear-gradient(#c54bff,#8104ce 50%,#590099);color:white;border-color:#e6aaff}
      body[data-live-rebuild] main #nav>button::before{display:none!important}
      body[data-live-rebuild=phrase] main #view .phrase-hero-card{flex:1 1 auto;min-height:125px;max-height:42dvh;align-content:center;justify-content:center;margin:0}
      body[data-live-rebuild=phrase] main #view .phrase-tip{padding:7px 10px;font-size:14px;line-height:1.22}
      body[data-live-rebuild=phrase] main #view .phrase-controls{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px}
      body[data-live-rebuild=phrase] main #view .phrase-controls button{border:1px solid #ac54cf;border-radius:999px;background:linear-gradient(#fff1ff,#e6aefb);color:#4d0093;min-height:44px}
      body[data-live-rebuild=phrase] main #view .phrase-pagination{margin-top:auto}
      body[data-live-rebuild=message] main #view .message-scene{flex:1 1 auto;max-height:42dvh;min-height:140px;padding:5px}
      body[data-live-rebuild=message] main #view .message-scene>.approved-crop{max-height:100%;mask-image:radial-gradient(ellipse,#000 64%,transparent 100%)}
      body[data-live-rebuild=message] main #view .message-learner{margin:0}
      body[data-live-rebuild=message] main #view .message-controls{margin-top:auto}
      body[data-live-rebuild=challenge] main #view .challenge-prompt-scene{flex:1 1 0;min-height:0}
      body[data-live-rebuild=challenge] main #view .challenge-controls button svg,body[data-live-rebuild=challenge] main #view .challenge-icon{border-radius:8px}
      body[data-live-rebuild=recap] main #view .recap-story{flex:1 1 auto;min-height:120px;max-height:none;align-content:center;padding:8px}
      body[data-live-rebuild=recap] main #view .recap-story h2{background:linear-gradient(#c54bff,#8104ce 50%,#590099)}
      body[data-live-rebuild=recap] main #view .recap-story>.cardline{min-height:0}
      body[data-live-rebuild=recap] main #view .recap-actions{padding:0;gap:5px;margin-top:auto}
      body[data-live-rebuild=recap] main #view .recap-actions summary{min-height:44px;padding:5px 10px;display:flex;gap:8px}
      body[data-live-rebuild=recap] main #view .recap-actions summary svg{width:26px;height:26px;flex:none}
      body[data-live-rebuild=recap] main #nav>button.green{display:flex!important;align-items:center;justify-content:center;font-size:clamp(12px,3.8vw,17px)}
      @media(max-height:700px){body[data-live-rebuild] main{padding:3px;gap:2px}body[data-live-rebuild] main #view{gap:3px}body[data-live-rebuild] main #view>h1.live-street-title{min-height:30px;font-size:16px}body[data-live-rebuild=phrase] main #view .phrase-hero-card{min-height:110px}}
    `;
    view.append(skin);
  }

  function renderLesson() {
    screenVersion++;
    stopSpeech();
    stopAudio();
    for (const stop of dispose.splice(0)) stop();
    const view = document.getElementById('view');
    const nav = document.getElementById('nav');
    nav.replaceChildren();
    nav.classList.remove('purple-challenge-navigation','purple-practice-navigation');
    view.replaceChildren();
    document.body.dataset.screen=step===4&&callScreen?'call':'lesson';
    document.body.dataset.stage=String(step);
    document.body.dataset.streetLessonOne=lessonOneCallLanguageControls?'yes':'no';
    const fullScreen=(lessonOneCallLanguageControls&&step===6)||step<0||(step===0&&!writing)||(step===1&&substep===-1)||step===2||step===3||step===5;
    document.getElementById('home').closest('header').hidden=fullScreen;
    document.getElementById('progress').hidden=fullScreen;
    document.body.dataset.callState=callActive?'active':callEnded?'ended':'incoming';
    document.body.dataset.writing=writing?'yes':'no';
    document.body.dataset.substep=String(substep);
    document.getElementById('counter').textContent = step < 0 ? 'УРОК '+lesson.number : (step + 1) + ' / 8';
    const progress = document.getElementById('progress');
    progress.setAttribute('aria-valuenow', String(step + 1));
    progress.firstChild.style.width = ((step + 1) / 8 * 100) + '%';
    const title = el('h1', step < 0 ? 'Как жизнь?' : step===0&&writing?'Письмо иероглифов':step===1?['Разговорные выражения','Секреты китайской речи','Конструктор предложений','Разговорная мини-практика'][substep]:stages[step]);
    title.tabIndex = -1;
    view.append(title);
    if (step < 0) {
      view.replaceChildren();
      (lessonOneCallLanguageControls?mountPurpleCover:mountApprovedCover)(view,{lesson,start:()=>go(0)});
      return;
    }
    nav.append(button('Назад', () => go(step - 1)));
    function next(label = 'Далее') { nav.append(button(label, () => go(step === 7 ? -1 : step + 1), 'primary')); }

    if(step===0){
      if(writing){
        nav.replaceChildren();
        const toWords=()=>{writing=false;writingIndex=null;render()};
        if(lessonOneCallLanguageControls && writingIndex===null){
          const meanings=lesson.writingMeanings??['занят','устал','близкий'];
          mountPurpleTeaching(view,{kind:'writing',note:'Пиши по порядку следования черт.',
            rows:lesson.writing.map(([hanzi,pinyin,strokes],index)=>({
              title:hanzi, pinyin, text:meanings[index]+' · '+strokes+' черт',
              art:[151,95+69*index,49,49],actionLabel:'Писать',
              action:()=>{writingIndex=index;render()}
            })),back:toWords,next:()=>go(1)});
          return;
        }
        const host=el('section','','writing');
        view.append(host);
        dispose.push(mountWriting(host,{entries:lesson.writing,initialIndex:writingIndex??0,
          onComplete:hz=>{result.written=[...new Set([...result.written,hz])];persist(lessonKey,result)},
          onBack:lessonOneCallLanguageControls?()=>{writingIndex=null;render()}:toWords}));
        return;
      }
      view.replaceChildren();nav.replaceChildren();
      (lessonOneCallLanguageControls?mountPurpleWords:mountApprovedWords)(view,{words,wordGroups:lesson.wordGroups,contextExamples:lesson.wordExamples,hero:lesson.wordsHero,topic:lesson.title,number:lesson.number,page:wordPage,available:item=>audioAvailable([item]),play:(item,status)=>playClips([item],status),art:wordArtwork,writing:lesson.writing,setPage:p=>{wordPage=p;render()},write:()=>{writing=true;render();window.scrollTo?.(0,0)},back:()=>go(-1),next:()=>go(1)});
      return;
    }
    if(step===1){
      if (lessonOneCallLanguageControls && substep===0 && !phraseDetail) {
        nav.replaceChildren();
        mountPurplePhrases(view,{
          items:streetPhrases,index:phraseListPage,available:item=>audioAvailable([item]),
          play:(item,status)=>playClips([item],status),
          open:index=>{phraseIndex=index;phraseDetail=true;render()},
          back:()=>{if(phraseListPage){phraseListPage--;render()}else go(0)},
          next:()=>{if(phraseListPage+1<(lesson.number===2?Math.ceil(streetPhrases.length/8):2))phraseListPage++;else substep=1;render()}
        });
        return;
      }
      if(lessonOneCallLanguageControls && [1,2].includes(substep) && !teachingDetail){
        const back=()=>{substep--;phraseDetail=false;render()};
        const next=()=>{substep++;render()};
        const practice=()=>{teachingDetail=true;render()};
        const kind=substep===1?'secrets':'constructions';
        const rows=substep===1?[
          {title:speechSecret.term[0],pinyin:speechSecret.term[1],text:speechSecret.idiomatic,art:[9,90,54,51]},
          {title:lesson.number===2?'有…吗？':'吧',pinyin:lesson.number===2?'yǒu…ma?':'ba',text:lesson.messageNote,art:[9,156,54,51]},
          {title:lesson.number===2?'方便':'儿化',pinyin:lesson.number===2?'fāngbiàn':'érhuà',text:lesson.constructions.notes[1].paragraphs.join(' '),art:[9,229,54,55]}
        ]:lesson.constructions.examples.map(({rule,line},index)=>({
          title:line[0],pinyin:line[1],text:rule+' '+line[2],art:[22,98+60*index,38,38]
        }));
        const examples=substep===2?()=>{substep=-1;render()}:null;
        mountPurpleTeaching(view,{kind,rows,back,next,practice,examples,note:substep===2?'Используй конструкции в разговоре.':''});
        return;
      }
      if(substep===-1){
        view.replaceChildren();nav.replaceChildren();
        mountApprovedConstructions(view,{constructions:lesson.constructions,available:item=>audioAvailable([item]),play:(item,status)=>playClips([item],status),back:()=>{if(lessonOneCallLanguageControls){substep=2;render()}else go(0)},next:()=>{substep=lessonOneCallLanguageControls?2:0;render()}});
        return;
      }
      const labels=['Разговорные выражения','Секреты китайской речи','Конструктор предложений','Разговорная мини-практика'];
      const screenLabel=el('span','Экран '+String(substep+1).padStart(2,'0')+'/04','sub');
      const status=statusLine();
      const originalTopicStyle=el('style');originalTopicStyle.textContent="\n/* Approved static lesson-title crop; keep stage counts, controls and answers live. */\nbody[data-screen=\"lesson\"][data-stage=\"1\"] main #view .street-original-topic{width:100%;aspect-ratio:941/141;min-width:0;overflow:hidden;border-radius:10px;box-shadow:0 2px 3px #8f4b1544}\nbody[data-screen=\"lesson\"][data-stage=\"1\"] main #view .street-original-topic svg{display:block;width:100%;height:100%;max-height:none;filter:none}\nbody[data-screen=\"lesson\"][data-stage=\"1\"] main #view>h1{display:flex;align-items:center;justify-content:space-between;gap:4px;padding:4px 7px;line-height:1.12}\nbody[data-screen=\"lesson\"][data-stage=\"1\"] main #view>h1 .phrase-screen-count{flex:0 0 auto;margin-left:auto;max-width:90px;padding:4px 7px;border-radius:10px;color:#fff9e6;background:linear-gradient(#6fb22e,#276309);box-shadow:inset 0 1px 2px #c9ef81,0 1px 2px #6b581e66;font-size:clamp(10px,2.9vw,13px);line-height:1.12;text-align:center}\n@media(max-height:700px){body[data-screen=\"lesson\"][data-stage=\"1\"] main #view .street-original-topic{aspect-ratio:auto;height:clamp(38px,6.6dvh,52px)}body[data-screen=\"lesson\"][data-stage=\"1\"] main #view>h1{padding:2px 4px;font-size:clamp(15px,4.6vw,19px)}}\n";view.append(originalTopicStyle);
      const makeOriginalLessonBanner=()=>{
        const banner=el('div','','street-original-topic');
        const sources=[
          ['02a-phrases.png',[0,104,941,141]],
          ['02b-secrets.png',[0,108,941,119]],
          ['02c-builder.png',[0,105,941,298]],
          ['02d-practice.png',[0,104,941,111]]
        ];
        return originalLessonTopic(banner,'01',...sources[substep]);
      };
      if(substep===0){
        const item=streetPhrases[phraseIndex];
        const design=el('style');design.textContent=`
  body[data-screen="lesson"][data-stage="1"][data-substep="0"] main{background:linear-gradient(145deg,#fff1ce,#e7b46d,#fff3d4);gap:4px;padding:4px}
  body[data-screen="lesson"][data-stage="1"][data-substep="0"] header{background:linear-gradient(#653919,#361708);border:1px solid #f1b85d;border-radius:12px;padding:4px 8px}
  body[data-screen="lesson"][data-stage="1"][data-substep="0"] header .brand,body[data-screen="lesson"][data-stage="1"][data-substep="0"] header #counter{color:#fff3d3;font-weight:850}
  body[data-screen="lesson"][data-stage="1"][data-substep="0"] #view{gap:5px;align-content:start;padding:4px;min-width:0}
  body[data-screen="lesson"][data-stage="1"][data-substep="0"] #view>h1{font-size:clamp(18px,5.2vw,24px);color:#4b190e;margin:0;text-align:left}
  body[data-screen="lesson"][data-stage="1"][data-substep="0"] #view>.sub:first-of-type{background:linear-gradient(#65b62c,#266700);color:white;justify-self:end;padding:4px 9px}
  .phrase-lesson-banner{background:linear-gradient(#fff4d8,#e6b16b);border:1px solid #dca35b;border-radius:13px;text-align:center;padding:5px;font-weight:850;color:#4b170c}
  .phrase-lesson-banner span{display:block;font-size:13px;line-height:1.2}
  .phrase-lesson-banner strong{font-size:clamp(18px,5.2vw,26px);display:block}
  .phrase-hero-card{background:linear-gradient(#fff9e9,#ffe4b2);border:2px solid #d7a460;box-shadow:inset 0 0 0 2px #fff3d3,0 2px 4px #a46b2d55;text-align:center;justify-items:center;border-radius:17px}
  body[data-stage="1"][data-substep="0"] .phrase-hero-card .zh{font-size:clamp(37px,11vw,56px);color:#46170e;font-weight:900}
  body[data-stage="1"][data-substep="0"] .phrase-hero-card .py{background:#dce89a;border-radius:10px;font-size:clamp(19px,5.2vw,24px);color:#45200c;padding:1px 9px}
  .phrase-hero-card>div:last-child{font-size:clamp(16px,4.7vw,21px);font-weight:850;color:#542212}
  .phrase-dialogue-scene{display:grid;grid-template-columns:29% minmax(0,1fr);gap:4px;align-items:stretch}
  .phrase-panda-art{min-height:110px;border-radius:12px;overflow:hidden;object-fit:cover;width:100%;height:100%;max-height:112px}
  .phrase-dialogue-card{display:grid;gap:3px;padding:5px;background:#fff2cf;border:1px solid #d6a75d;border-radius:12px;min-width:0}
  .phrase-dialogue-card h2{margin:0;background:linear-gradient(#61a82b,#316804);border-radius:8px;color:#fff4d8;text-align:center;font-size:14px;padding:3px}
  .phrase-dialogue-row{display:grid;grid-template-columns:20px minmax(0,1fr) 44px;align-items:center;gap:3px}
  .phrase-dialogue-row strong{font-size:15px;color:#672b12}.phrase-dialogue-row .zh{font-size:clamp(17px,5vw,23px);line-height:1.15;font-weight:800}.phrase-dialogue-row .py{font-size:12px;line-height:1.15}
  .phrase-dialogue-row button{min-width:44px;min-height:44px;padding:0;border-radius:50%;background:linear-gradient(#72c32b,#286500);color:white;border:1px solid #e4d18c}
  .phrase-tip{border:1px solid #d6a75d;border-radius:12px;background:#fff2d6;padding:7px;color:#542212;font-size:14px;line-height:1.25;font-weight:650}
  .phrase-controls{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px}.phrase-controls button{min-height:44px;padding:4px;background:linear-gradient(#fff9e6,#edc17d);border:1px solid #d5a25c;color:#542212;font-weight:750}
  .phrase-controls button.primary{background:linear-gradient(#88ca36,#357c09);color:white}
  .phrase-pagination{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:4px}
  .phrase-pagination button{min-height:44px;padding:4px}.phrase-pagination output{font-size:12px;white-space:nowrap}
  @media(max-height:760px){
    body[data-screen="lesson"][data-stage="1"][data-substep="0"] #view{gap:3px}
    .phrase-lesson-banner,.phrase-tip,.phrase-dialogue-card{padding:3px}
    .phrase-panda-art{min-height:90px}
    body[data-stage="1"][data-substep="0"] .phrase-hero-card .zh{font-size:clamp(31px,9vw,42px)}
    body[data-stage="1"][data-substep="0"] .phrase-hero-card .py{font-size:17px}
    body[data-stage="1"][data-substep="0"] .nav{padding-block:4px}
    .phrase-tip{font-size:13px}
  }
  body[data-stage="1"][data-substep="0"] .nav button{background:linear-gradient(#cb8b38,#773600);border:1px solid #ffd78b;color:white;font-weight:850}
  `;view.append(design);
        view.insertBefore(makeOriginalLessonBanner(),title);
        screenLabel.classList.add('phrase-screen-count');
        title.append(screenLabel);
        const titleArt=approvedCrop('01','02a-phrases.png',[30,252,116,112]);titleArt.classList.add('phrase-title-art');title.prepend(titleArt);
        const card=phrase(item);
        card.classList.add('phrase-hero-card');
        const blossom=approvedCrop('01','02a-phrases.png',[36,376,144,236]);
        const pavilion=approvedCrop('01','02a-phrases.png',[810,444,93,207]);
        blossom.classList.add('phrase-blossom');
        pavilion.classList.add('phrase-pavilion');
        card.prepend(blossom,pavilion);
        const hearPhrase=playControl([item],'♪',status);
        if(hearPhrase){
          hearPhrase.classList.add('phrase-hero-play');
          hearPhrase.setAttribute('aria-label','Прослушать основную фразу');
          const nativeSpeaker=approvedCrop('01','02a-phrases.png',[398,744,146,146]);nativeSpeaker.classList.add('native-speaker');
          hearPhrase.replaceChildren(nativeSpeaker);card.append(hearPhrase);
        }
        view.append(card);
        if(phraseIndex===0){
          const scene=el('div','','phrase-dialogue-scene'),art=streetReferenceArt('phrases-dialogue-original','phrase-panda-art');
          const dialogueCard=el('section','','phrase-dialogue-card');dialogueCard.append(el('h2','Пример диалога'));
          for(const [label,line] of [['A',lesson.title],['B',item]]){
            const row=el('div','','phrase-dialogue-row'),copy=el('div');copy.append(el('div',line[0],'zh'),el('div',line[1],'py'));
            const listen=playControl([line],'Слушать',status)||button('Слушать',()=>{});
            listen.disabled=!audioAvailable([line]);
            listen.setAttribute('aria-label',(listen.disabled?'Озвучка пока недоступна: ':'Прослушать: ')+line[0]);
            listen.replaceChildren(approvedCrop('01','02a-phrases.png',[811,958,83,82]));
            row.append(el('strong',label),copy,listen);dialogueCard.append(row);
          }
          scene.append(art,dialogueCard);view.append(scene);
        }
        view.append(el('div','Подсказка: '+(lesson.register[item[0]]||(item[0].includes('吧')?'吧 смягчает ответ и может выражать неуверенность.':item[0].includes('呀')?'呀 добавляет эмоциональный оттенок.':item[2])),'phrase-tip'));
        const actions=el('div','','phrase-controls');
        for(const label of ['Слушать','Повторить']){
          const control=playControl([item],label,status)||button(label,()=>{});
          control.disabled=!audioAvailable([item]);
          actions.append(control);
        }
        const response=el('div','','phrase-response');
        response.hidden=true;
        const field=el('input');field.type='text';field.lang='zh-Hans';
        field.placeholder='Фраза по-китайски';field.setAttribute('aria-label','Фраза для проверки');
        const recognition=speech(field,status);
        const say=button(recognition?'Сказать':'Написать',()=>{
          response.hidden=false;
          if(recognition)recognition.onclick();
          else field.focus();
        },'phrase-say');
        response.append(field,button('Проверить',()=>{
          stopSpeech();
          const normalize=value=>value.replace(/[\p{P}\s]/gu,'');
          status.textContent=normalize(field.value)===normalize(item[0])
            ?'Текст совпадает. Тоны не оценивались.'
            :'Сравни текст с образцом и попробуй ещё раз.';
        }));
        actions.append(say);
        const controlCrops=[[123,1346,100,78],[423,1346,99,78],[727,1343,96,79]];
        [...actions.children].forEach((control,i)=>{const art=approvedCrop('01','02a-phrases.png',controlCrops[i]);art.classList.add('phrase-action-art');control.prepend(art)});
        view.append(actions,response,status);
        if(!audioAvailable([item]))view.append(el('p','Озвучка этой фразы пока недоступна.','sub'));
        const pager=el('div','','phrase-pagination');
        pager.append(button('← Фраза',()=>{phraseIndex=(phraseIndex+streetPhrases.length-1)%streetPhrases.length;render()}),el('output',(phraseIndex+1)+' / '+streetPhrases.length),button('Фраза →',()=>{phraseIndex=(phraseIndex+1)%streetPhrases.length;render()}));
        view.append(pager);
      }
      const nativePhraseStyle=el('style');nativePhraseStyle.textContent=`
  body[data-stage="1"] #view .phrase-title-art{width:clamp(28px,8.5vw,39px);height:auto;flex:none}
  body[data-stage="1"][data-substep="0"] main #view .phrase-hero-card .phrase-hero-play:has(.native-speaker){padding:0;border:0;box-shadow:none;background:transparent;overflow:hidden;border-radius:50%}
  body[data-stage="1"] #view .native-speaker{display:block;width:100%;height:100%;object-fit:contain}
  body[data-stage="1"] #view .phrase-controls .phrase-action-art{display:block;width:clamp(18px,5.4vw,25px);height:auto;max-height:24px;flex:none;margin-right:3px}
  body[data-stage="1"] #view .phrase-controls button{display:flex;align-items:center;justify-content:center;gap:2px;font-weight:850;font-size:clamp(12px,3.8vw,16px)}
  body[data-stage="1"] #view .secret-red{color:#bd180b}
  @media(min-height:720px) and (max-width:899px){
   body[data-stage="1"][data-substep="0"] main #view .phrase-hero-card:has(.phrase-hero-play){padding-inline:7px;gap:3px}
   body[data-stage="1"][data-substep="0"] main #view .phrase-hero-card .phrase-hero-play{position:static;justify-self:center;width:46px;height:46px;min-height:44px}
   body[data-stage="1"][data-substep="0"] main #view .phrase-hero-card .zh{font-size:clamp(42px,12vw,54px)}
  }

  body[data-stage="1"][data-substep="2"] #view .builder-title-art,body[data-stage="1"][data-substep="3"] #view .practice-title-art{width:clamp(28px,8vw,36px);height:auto;flex:none}
  body[data-stage="1"][data-substep="2"] #view .phrase-model{position:relative;grid-template-columns:repeat(3,minmax(0,1fr));gap:clamp(12px,4vw,18px)}
  body[data-stage="1"][data-substep="2"] #view .phrase-token{position:relative}
  body[data-stage="1"][data-substep="2"] #view .phrase-token:not(:nth-child(3))::after{content:"+";position:absolute;left:100%;top:50%;width:clamp(12px,4vw,18px);transform:translateY(-50%);font-weight:900;color:#713507;text-align:center}
  body[data-stage="1"][data-substep="2"] #view .builder-leaf{position:absolute;right:0;top:-18px;width:40px;height:auto;pointer-events:none}
  body[data-stage="1"][data-substep="3"] main #view .practice-answer{grid-template-columns:44px minmax(0,1fr) minmax(0,1.05fr);gap:3px;padding:1px 5px}
  body[data-stage="1"][data-substep="3"] #view .practice-audio{width:44px;min-height:44px;height:44px;padding:5px;border:0;background:transparent;box-shadow:none}
  body[data-stage="1"][data-substep="3"] #view .practice-audio svg{display:block;width:100%;height:100%}
  body[data-stage="1"][data-substep="3"] #view .practice-audio:disabled{opacity:.42}
  body[data-stage="1"][data-substep="3"] #view .practice-answer strong{font-size:clamp(18px,5.6vw,26px)}
  body[data-stage="1"][data-substep="3"] #view .practice-answer>span{font-size:clamp(11px,3.3vw,15px)}
  body[data-stage="1"][data-substep="3"] #view .practice-mic{display:flex;align-items:center;justify-content:center;gap:3px}
  body[data-stage="1"][data-substep="3"] #view .practice-mic .practice-native-mic{width:38px;height:38px;flex:none}
  @media(min-height:800px) and (max-width:899px){body[data-stage="1"][data-substep="3"] #view .practice-mic .practice-native-mic{width:48px;height:48px}}
  /* CI 361: reclaim desktop-only decorative height without changing touch targets. */
  @media(min-width:900px) and (max-height:850px){
   body[data-screen="lesson"][data-stage="1"][data-substep="2"] main #view .street-original-topic{max-height:76px}
   body[data-screen="lesson"][data-stage="1"][data-substep="2"] main #view .builder-title-art{width:26px}
   body[data-screen="lesson"][data-stage="1"][data-substep="2"] main #view{gap:3px}
  }

  /* Native centered microphone composition; preserve text fallback and recording handler. */
  body[data-screen="lesson"][data-stage="1"][data-substep="3"] main #view .native-practice-actions{
   display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.8fr) minmax(0,1fr);grid-template-rows:auto auto;
   gap:3px;align-items:center;justify-items:center;position:relative;
   border:1px solid #e8ba6e;border-radius:20px;background:radial-gradient(ellipse at 50% 30%,#fff5d5,#ffdf9f);
   padding:3px 4px;box-shadow:inset 0 0 0 1px #fff3cc;
  }
  body[data-screen="lesson"][data-stage="1"][data-substep="3"] main #view .native-practice-actions .practice-mic{
   grid-column:2;grid-row:1;display:grid;justify-items:center;gap:2px;max-width:none;width:100%;height:auto;
   background:none;border:0;box-shadow:none;padding:0;color:#315800;text-shadow:none;font-size:clamp(11px,3.3vw,15px);
  }
  body[data-screen="lesson"][data-stage="1"][data-substep="3"] main #view .native-practice-actions .practice-mic .practice-native-mic{
   width:clamp(45px,9dvh,75px);height:clamp(45px,9dvh,75px);max-width:100%;
  }
  body[data-screen="lesson"][data-stage="1"][data-substep="3"] main #view .native-practice-actions .practice-mic span{
   border:1px solid #a9bd55;border-radius:999px;background:linear-gradient(#fbffe4,#dceca4);padding:2px 6px;
   white-space:nowrap;line-height:1.12;
  }
  body[data-screen="lesson"][data-stage="1"][data-substep="3"] main #view .native-practice-actions .practice-wave{
   width:100%;max-width:78px;height:auto;pointer-events:none;
  }
  body[data-screen="lesson"][data-stage="1"][data-substep="3"] main #view .native-practice-actions .wave-left{grid-column:1;grid-row:1}
  body[data-screen="lesson"][data-stage="1"][data-substep="3"] main #view .native-practice-actions .wave-right{grid-column:3;grid-row:1}
  body[data-screen="lesson"][data-stage="1"][data-substep="3"] main #view .native-practice-actions button:not(.practice-mic){grid-column:1/-1;grid-row:2;min-height:44px;width:100%;padding:2px}
  @media(max-height:700px){
   body[data-screen="lesson"][data-stage="1"][data-substep="3"] main #view .native-practice-actions{grid-template-columns:minmax(0,1fr) minmax(0,1fr);grid-template-rows:auto;padding:2px}
   body[data-screen="lesson"][data-stage="1"][data-substep="3"] main #view .native-practice-actions .practice-wave{display:none}
   body[data-screen="lesson"][data-stage="1"][data-substep="3"] main #view .native-practice-actions .practice-mic{grid-column:1;grid-row:1;display:flex;justify-content:center;gap:2px;min-height:44px}
   body[data-screen="lesson"][data-stage="1"][data-substep="3"] main #view .native-practice-actions .practice-mic .practice-native-mic{width:32px;height:32px}
   body[data-screen="lesson"][data-stage="1"][data-substep="3"] main #view .native-practice-actions .practice-mic span{padding:0;border:0;background:none;font-size:11px}
   body[data-screen="lesson"][data-stage="1"][data-substep="3"] main #view .native-practice-actions button:not(.practice-mic){grid-column:2;grid-row:1}
  }
  /* CI 373: fit the approved centered microphone on mid-height viewports.
     Keep the interactive microphone and writing fallback at least 44px. */
  @media(min-height:701px) and (max-height:790px){
   body[data-screen="lesson"][data-stage="1"][data-substep="3"] main #view .native-practice-actions .practice-mic .practice-native-mic{width:50px;height:50px}
   body[data-screen="lesson"][data-stage="1"][data-substep="3"] main #view .native-practice-actions{padding-block:2px;gap:2px}
   body[data-screen="lesson"][data-stage="1"][data-substep="3"] main #view .native-practice-actions .practice-mic{min-height:44px}
  }
  /* CI 375 visual comparison: enlarge the real microphone by moving the
     required writing fallback alongside it rather than adding another row. */
  @media(min-height:701px){
   body[data-screen="lesson"][data-stage="1"][data-substep="3"] main #view .native-practice-actions{
    grid-template-columns:minmax(0,1fr) minmax(0,1.35fr) minmax(0,1fr);
    grid-template-rows:minmax(0,1fr) 44px;align-items:center;gap:2px;
   }
   body[data-screen="lesson"][data-stage="1"][data-substep="3"] main #view .native-practice-actions .practice-mic{
    grid-column:2;grid-row:1/3;min-height:0;
   }
   body[data-screen="lesson"][data-stage="1"][data-substep="3"] main #view .native-practice-actions .practice-mic .practice-native-mic{
    width:clamp(72px,10.6dvh,92px);height:clamp(72px,10.6dvh,92px);
   }
   body[data-screen="lesson"][data-stage="1"][data-substep="3"] main #view .native-practice-actions .wave-left{grid-row:1/3}
   body[data-screen="lesson"][data-stage="1"][data-substep="3"] main #view .native-practice-actions .wave-right{grid-row:1;align-self:end;max-height:30px}
   body[data-screen="lesson"][data-stage="1"][data-substep="3"] main #view .native-practice-actions button:not(.practice-mic){
    grid-column:3;grid-row:2;align-self:start;font-size:clamp(10px,2.9vw,13px);padding-inline:1px;
   }
  }
  `;view.append(nativePhraseStyle);
      if(substep>0){
        screenLabel.classList.add('phrase-screen-count');
        title.append(screenLabel);
        view.insertBefore(makeOriginalLessonBanner(),title);
      }
      if(substep===1){
        const tabs=el('nav','','secret-tabs');
        tabs.setAttribute('aria-label','Разделы этапа «Ключевые фразы»');
        const tabLabels=['Фразы','Секреты речи','Конструктор','Практика'];
        const tabIcons=[[35,248,62,47],[242,246,45,48],[515,249,50,45],[750,246,49,49]];
        tabLabels.forEach((label,index)=>{
          const tab=button(label,()=>{substep=index;render()});
          if(index===substep)tab.setAttribute('aria-current','step');
          tab.prepend(approvedCrop('01','02b-secrets.png',tabIcons[index]));
          tabs.append(tab);
        });
        title.before(tabs);
        const heading=el('section','','secret-heading');
        title.before(heading);
        const lamp=approvedCrop('01','02b-secrets.png',[62,409,122,157]);
        lamp.classList.add('secret-title-icon');
        const bamboo=approvedCrop('01','02b-secrets.png',[744,351,175,125]);
        bamboo.classList.add('secret-landscape');
        heading.append(bamboo,screenLabel,lamp,title);

        const [hanzi,pinyin,translation]=speechSecret.term;
        const teaching=el('section','','secret-scene');
        const panda=approvedCrop('01','02b-secrets.png',[0,570,335,360]);
        panda.classList.add('secret-panda-art');
        const term=el('div','','street-secret-term');
        const character=el('strong',hanzi,'zh');
        character.lang='zh-Hans';
        term.append(character,el('span',pinyin,'py'));
        teaching.append(panda,term,el('p',translation,'secret-gloss'));

        const meaning=el('dl','','secret-meaning');
        meaning.append(el('dt','Буквально'),el('dd',speechSecret.literal),el('dt','В разговоре'),el('dd',speechSecret.idiomatic));
        const exampleLine=speechSecret.example;
        const example=phrase(exampleLine,'Пример:');
        example.classList.add('secret-example');
        const [before,after]=exampleLine[0].split(hanzi);
        if(after!==undefined)example.querySelector('.zh').replaceChildren(document.createTextNode(before),el('span',hanzi,'secret-red'),document.createTextNode(after));
        const illustration=approvedCrop('01','02b-secrets.png',[590,1182,317,147]);
        illustration.classList.add('secret-desk');
        example.prepend(illustration);
        const play=playControl([exampleLine],'♪',status);
        if(play){
          play.classList.add('secret-play');
          play.setAttribute('aria-label','Прослушать пример: '+exampleLine[0]);
          play.replaceChildren(approvedCrop('01','02b-secrets.png',[747,1321,138,139]));
          example.append(play);
        }
        const notes=details('Примеры и справка',example.querySelector('.py'),
          ...speechSecret.examples.map(line=>phrase(line)),el('p',speechSecret.notes));
        notes.classList.add('secret-notes');
        notes.querySelector('summary').replaceChildren(el('span','Справка'));
        notes.querySelector('summary').setAttribute('aria-label','Примеры и справка');
        example.append(notes);
        view.append(teaching,meaning,example,status);
      }
      if(substep===2){
        const art=approvedCrop('01','02c-builder.png',[34,406,151,134]);art.classList.add('builder-title-art');title.prepend(art);
        const task=lesson.builder.tasks[0];
        const target=task.target.map(hanzi=>[hanzi,lesson.builder.tones[hanzi]]);
        const model=el('div','','phrase-model');
        model.setAttribute('aria-label','Разбор фразы');
        for(const [hanzi,pinyin] of target){
          const token=el('div','','phrase-token');
          const text=el('strong',hanzi);text.lang='zh-Hans';
          token.append(text,el('span',pinyin));model.append(token);
        }
        const note=el('section','','phrase-note phrase-builder-note');
        const leaf=approvedCrop('01','02c-builder.png',[820,546,121,99]);leaf.classList.add('builder-leaf');model.append(leaf);
        const guide=el('div');
        guide.append(el('strong','Подсказка'),el('p',task.hint));
        note.append(guide,streetReferenceArt('builder-hint','approved-crop'));
        const tiles=el('div','','tiles');
        for(const word of task.tokens){
          const pinyin=lesson.builder.tones[word];
          const tile=button(word,()=>{
            if(target[selected.length]?.[0]!==word){status.textContent='Попробуй другое слово.';return;}
            selected.push(word);render();
          });
          tile.lang='zh-Hans';
          tile.setAttribute('aria-label',word);
          tile.append(el('span',pinyin,'phrase-tile-pinyin'));
          tile.disabled=selected.includes(word);
          tiles.append(tile);
        }
        const assembled=el('p',selected.length===target.length?task.line[0]:selected.join(' ')||'Нажимай на слова','phrase-assembled');
        assembled.setAttribute('aria-live','polite');
        if(selected.length)assembled.lang='zh-Hans';
        const translation=el('div','','phrase-translation street-builder-translation');
        translation.append(el('span',task.line[2]));
        const listen=playControl([task.line],'Прослушать образец',status);
        if(listen){
          listen.setAttribute('aria-label','Прослушать образец');
          listen.replaceChildren(approvedCrop('01','02c-builder.png',[773,877,111,105]));
          translation.append(listen);
        }
        view.append(model,translation,note,el('h2','Собери предложение','phrase-section-title'),assembled,tiles,status,
          button('Сбросить',()=>{selected=[];render()}));
      }
      if(substep===3){
        if(lessonOneCallLanguageControls){
          const brand=streetBrand('purple-practice-brand');
          view.prepend(brand);
          title.classList.add('purple-practice-title');
          title.replaceChildren(streetIcon('chart','gold'),el('span','Мини-практика'),el('small','实战练习'));
          document.getElementById('home').closest('header').hidden=true;
          document.getElementById('progress').hidden=true;
        }
        const practiceTitleArt=approvedCrop('01','02d-practice.png',[56,316,110,80]);practiceTitleArt.classList.add('practice-title-art');title.prepend(practiceTitleArt);
        const questionCard=phrase(miniPractice.prompt);
        questionCard.classList.add('phrase-focus');
        questionCard.lastElementChild.textContent='Ответь сам.';
        questionCard.lastElementChild.title=miniPractice.prompt[2];
        const teaching=el('section','','phrase-teaching');
        teaching.classList.add('practice-scene');
        const portrait=lessonOneCallLanguageControls?streetReferenceArt('messages-panda','approved-crop','Панда'):approvedCrop('01','02d-practice.png',[0,425,285,365]);
        portrait.classList.add('practice-panda');
        teaching.append(portrait,questionCard);
        const field=el('textarea');
        field.placeholder='Скажи или напиши ответ';
        field.setAttribute('aria-label','Ответ на китайском');
        field.lang='zh-Hans';
        const control=speech(field,status);
        const examples=el('section','','practice-answers');
        examples.append(el('h2','Варианты ответа'));
        for(const [hanzi,pinyin,translation] of miniPractice.examples){
          const row=el('div','','practice-answer');
          const text=el('strong',hanzi);text.lang='zh-Hans';
          const item=[hanzi,pinyin,translation];
          const hear=playControl([item],'Слушать',status)||button('Слушать',()=>{});
          hear.disabled=!audioAvailable([item]);hear.setAttribute('aria-label',(hear.disabled?'Озвучка пока недоступна: ':'Прослушать: ')+hanzi);hear.classList.add('practice-audio');
          const icon=lessonOneCallLanguageControls?streetIcon('audio','purple'):approvedCrop('01','02d-practice.png',[60,901,91,82]);hear.replaceChildren(icon);
          row.append(hear,text);
          if(lessonOneCallLanguageControls)row.append(el('span',pinyin,'practice-example-pinyin'));
          row.append(el('span',translation));examples.append(row);
        }
        const entry=el('div','','practice-entry');
        entry.hidden=true;
        const write=button('Написать',()=>{entry.hidden=false;field.focus();});
        if(control){
          const action=control.onclick;
          control.classList.add('practice-mic');
          const micArt=lessonOneCallLanguageControls?streetIcon('mic','purple'):approvedCrop('01','02d-practice.png',[347,1192,247,219]);micArt.classList.add('practice-native-mic');
          control.replaceChildren(micArt,el('span','Говорить'));
          control.onclick=()=>{entry.hidden=false;action();};
        }
        entry.append(field,button('Проверить',()=>{
          const value=assessChallenge(field.value);
          status.textContent=value.mood?'Состояние понято.':'Пока не удалось подтвердить смысл. Попробуй проще.';
        },'primary'));
        const practiceActions=group(...(control?[control]:[]),write);
        practiceActions.classList.add('practice-actions');
        if(control){
          practiceActions.classList.add('native-practice-actions');
          const left=lessonOneCallLanguageControls?streetIcon('waves'):approvedCrop('01','02d-practice.png',[150,1240,188,104]),right=lessonOneCallLanguageControls?streetIcon('waves'):approvedCrop('01','02d-practice.png',[608,1240,188,104]);
          left.classList.add('practice-wave','wave-left');right.classList.add('practice-wave','wave-right');
          practiceActions.prepend(left,right);
          control.querySelector('span').textContent='Нажми и говори';
          control.setAttribute('aria-label','Говорить');
        }
        if(lessonOneCallLanguageControls){
          const practiceContent=el('div','','purple-practice-content');
          practiceContent.append(questionCard,examples);
          teaching.append(practiceContent);
          view.append(teaching,practiceActions,entry,status);
        }else view.append(teaching,examples,practiceActions,entry,status);
      }
      const progressMark=progressMarker({current:substep+1,total:4,className:'phrase-step-progress',dotsClass:'street-progress-dots',screen:true});
      nav.replaceChildren(button('Назад',()=>{if(lessonOneCallLanguageControls && substep===0){phraseDetail=false;render()}else if(teachingDetail){teachingDetail=false;render()}else if(substep>=0){substep--;phraseDetail=false;render()}else go(0)}),progressMark,button('Далее',()=>{if(substep<3){substep++;teachingDetail=false;render()}else go(2)},'primary'));
      if(lessonOneCallLanguageControls&&substep===3){
        nav.classList.add('purple-practice-navigation');
        paintButton(nav.firstElementChild,streetIcon('back','gold'));
        paintButton(nav.lastElementChild,streetIcon('next','gold'));
      }
      return;
    }
    if (step === 2) {
      const exercise=listeningExercises[listeningExercise];
      const lines=exercise.lines;
      view.replaceChildren();nav.replaceChildren();
      mountApprovedListening(view,{
        purple:lessonOneCallLanguageControls,listeningExercise, ...exercise,topic:lesson.title,artwork:lesson.artwork,available:audioAvailable(lines),
        play:(status,done,rate,fail,progress)=>playClips(lines,status,done,rate,fail,progress),
        stop:stopAudio,success:()=>{
          result.listening=true;
          if(!listeningCompleted.includes(listeningExercise))listeningCompleted.push(listeningExercise);
          result.listeningCompleted=listeningCompleted;
          persist(lessonKey,result);
        },
        alternate:listeningExercises.length>1?()=>{listeningExercise=(listeningExercise+1)%listeningExercises.length;render();}:null,
        alternateLabel:listeningExercises[(listeningExercise+1)%listeningExercises.length].label,
        back:()=>{if(lessonOneCallLanguageControls&&listeningExercise){listeningExercise--;render()}else go(1)},next:()=>{if(lessonOneCallLanguageControls&&listeningExercise+1<listeningExercises.length){listeningExercise++;render()}else go(3)}
      });
      return;
    }
    if (step === 3) {
      view.replaceChildren();nav.replaceChildren();
      mountApprovedTones(view,{purple:lessonOneCallLanguageControls,topic:lesson.title,artwork:lesson.artwork,items:[clipLine,question],lexicalGuides:lesson.lexicalGuides,available:item=>audioAvailable([item]),play:(item,status,rate)=>playClips([item],status,undefined,rate),stopAudio,registerCleanup:fn=>dispose.push(fn),back:()=>go(2),next:()=>go(4)});
      return;
    }
    if(step===4){const design=el('style');design.textContent="\nbody[data-screen=\"lesson\"][data-stage=\"4\"] #view{gap:6px;min-width:0;align-content:space-between;padding:4px 6px}\nbody[data-screen=\"lesson\"][data-stage=\"4\"] #view>h1{display:flex;align-items:center;justify-content:space-between;gap:4px;padding:3px 5px;background:linear-gradient(#b97528,#713500);border:2px solid #ffe4a0;border-radius:26px;box-shadow:inset 0 1px 3px #ffe2a0,0 2px 4px #86420888;text-align:center}\nbody[data-screen=\"lesson\"][data-stage=\"4\"] #view>h1 .approved-crop{width:clamp(34px,11vw,49px);height:auto;flex:none}\n.message-title-text{font-size:clamp(16px,5vw,25px);line-height:1.12;flex:1}\n.message-stage{display:grid;flex:none;justify-items:center;line-height:1;background:linear-gradient(#4b9d1c,#174a04);border:1px solid #d5ef88;border-radius:12px;padding:4px 6px;color:#fff4bb}\n.message-stage strong{font-size:20px;color:#ffe64c}\nbody[data-screen=\"lesson\"][data-stage=\"4\"] .phrase-topic{display:flex;align-items:center;justify-content:space-between;gap:4px;text-align:center;padding:4px;background:linear-gradient(#fff9e6,#f3c27b);border:1px solid #e1aa54;border-radius:14px}\n.message-lesson{font-weight:850;font-size:12px;color:#fff7dc;background:linear-gradient(#af7029,#773901);border:1px solid #ffdc8d;padding:5px;border-radius:20px;white-space:nowrap}\nbody[data-screen=\"lesson\"][data-stage=\"4\"] .message-scene{grid-template-columns:30% minmax(0,1fr);gap:3px;min-height:0;align-items:center;background:radial-gradient(ellipse at 60% 10%,#fff5d5,#eec18a);border-radius:16px}\nbody[data-screen=\"lesson\"][data-stage=\"4\"] .message-scene>.approved-crop{width:100%;height:auto;max-height:clamp(140px,29dvh,230px);object-fit:contain;filter:none;border-radius:12px}\n.message-scene .cardline{position:relative;min-width:0;padding:7px;gap:5px;border:2px solid #ffdc91;box-shadow:inset 0 0 0 1px #cf953f,inset 0 0 0 4px #fff3d4,0 3px 5px #9a5c2755}\n.message-scene .cardline:before{content:'';position:absolute;left:-7px;top:38%;width:12px;height:12px;transform:rotate(45deg);background:#fff1cf;border-left:1px solid #e4ad55;border-bottom:1px solid #e4ad55}\n.message-scene .zh{font-size:clamp(28px,8.6vw,43px);font-weight:850;line-height:1.13;color:#42190c}\n.message-scene .py{font-size:clamp(14px,4.4vw,20px);font-weight:800;background:#dce99a;color:#421e12}\n.message-scene .cardline>div:last-of-type{font-size:clamp(14px,4.3vw,19px);font-weight:800;color:#672b12}\n.message-scene button{min-height:44px;background:linear-gradient(#b97528,#713500);color:white;border:2px solid #ffdc8d;border-radius:28px;box-shadow:inset 0 1px 3px #ffecad,0 2px 4px #88480e66;font-size:14px}\n.message-learner{display:grid;grid-template-columns:minmax(0,1fr) 49px;gap:5px;align-items:center;padding:3px 0 3px 12px}\n.message-learner>.approved-crop{width:49px;height:auto}\n.message-learner-text{position:relative;display:grid;place-items:center;min-height:54px;padding:8px;overflow-wrap:anywhere;border:2px solid #c9dc71;border-radius:20px;background:linear-gradient(#f6f9d8,#d9e7aa);color:#54210e;font-size:16px;font-weight:800;text-align:center;box-shadow:0 2px 4px #80500f55}\n.message-learner-text:after{content:'';position:absolute;right:-7px;top:38%;width:12px;height:12px;background:#e8efb9;border-right:1px solid #9db84c;border-top:1px solid #9db84c;transform:rotate(45deg)}\n.message-learner[data-sent=\"yes\"] .message-learner-text{font-size:clamp(24px,7vw,34px)}\n.message-controls{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px;align-items:start}\n.message-controls>button,.message-controls>details>summary{min-height:44px;display:flex;align-items:center;justify-content:center;gap:5px;font-weight:800;font-size:clamp(14px,4.4vw,20px);border:1px solid #fff3ca;border-radius:24px;padding:5px;background:linear-gradient(#fff9e8,#ffd994);color:#572910;box-shadow:inset 0 1px 3px #fff8df,0 2px 4px #80500f55}\n.message-controls>button:first-child{background:linear-gradient(#f5ffe2,#b1d84c);color:#315800;border-color:#e4faad}\n.message-controls svg{width:24px;height:24px;flex:none}\n.message-controls>details{display:block;background:none;padding:0;border:0;box-shadow:none;min-width:0}\n.message-controls>details>summary{background:linear-gradient(#777e83,#33393e);color:white;cursor:pointer;list-style:none}\n.message-controls>details>summary::-webkit-details-marker{display:none}\n.message-controls>details[open]{grid-column:1/-1}\n.message-controls>details[open] .message-example{margin-top:5px}\n.message-controls>details:not([open])>:not(summary){display:none}\nbody[data-screen=\"lesson\"][data-stage=\"4\"] #view>[role=\"status\"]:empty{display:none}\nbody[data-screen=\"lesson\"][data-stage=\"4\"] .nav{grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);align-items:center;gap:4px;padding:4px 5px;background:linear-gradient(#ffedc5,#eec17b);border:1px solid #fff5d5;border-radius:24px}\nbody[data-screen=\"lesson\"][data-stage=\"4\"] .nav button{background:linear-gradient(#c17a27,#773901);border:2px solid #ffdc8d;color:white}\n.message-progress{display:grid;justify-items:center;gap:4px;color:#54210e;font-size:17px}\n.message-dots{display:flex;gap:2px}\n.message-dots i{width:8px;height:8px;border-radius:50%;background:#c9a477;border:1px solid #aa783f}\n.message-dots i[data-state=\"prior\"]{background:linear-gradient(#b1ed54,#39a700);border-color:#338800}\n.message-dots i[data-state=\"current\"]{background:linear-gradient(#fff3a1,#ffca19);border-color:#d39700;box-shadow:0 0 0 1px #fff5b4}\nbody[data-screen=\"call\"] .call{position:relative;align-content:start;padding:0 10px 6px;gap:clamp(5px,1.2dvh,11px)}\nbody[data-screen=\"call\"] .call-portrait,body[data-screen=\"call\"][data-call-state=\"active\"] .call-portrait,body[data-screen=\"call\"][data-call-state=\"incoming\"] .call-portrait{width:calc(100% + 20px);max-width:none;margin-inline:-10px;height:auto;max-height:none;aspect-ratio:941/520}\nbody[data-screen=\"call\"][data-call-state=\"incoming\"] .call-portrait{aspect-ratio:941/609}\nbody[data-screen=\"call\"] .call-portrait .approved-crop{width:100%;height:100%;display:block}\nbody[data-screen=\"call\"] .call .call-phrase{border-top:2px solid #f4bc54;border-radius:45% 45% 0 0;box-shadow:0 -4px 12px #d49b2920}\nbody[data-screen=\"call\"] .call-phrase .zh{font-size:clamp(29px,9vw,44px);font-weight:850}\nbody[data-screen=\"call\"] .call-incoming-actions{margin-top:5px}\nbody[data-screen=\"call\"] .call-incoming-actions .phone-symbol{box-shadow:inset 0 2px 6px #ffffff42,0 0 18px #19e52d38}\nbody[data-screen=\"call\"] .call-incoming-actions .hang .phone-symbol{box-shadow:inset 0 2px 6px #ffffff42,0 0 18px #ff252840}\n@media(min-height:740px) and (max-width:899px){body[data-screen=\"call\"] .call{align-content:space-between}}\n@media(max-height:700px){body[data-screen=\"lesson\"][data-stage=\"4\"] #view{gap:3px;padding:2px 4px}.message-learner-text{min-height:40px;padding:5px}.message-learner>.approved-crop{width:38px}.message-learner{grid-template-columns:minmax(0,1fr) 38px}.message-controls{gap:4px}.message-scene .cardline{padding:5px;gap:3px}body[data-screen=\"call\"] .call-portrait,body[data-screen=\"call\"][data-call-state=\"active\"] .call-portrait,body[data-screen=\"call\"][data-call-state=\"incoming\"] .call-portrait{max-height:31dvh}body[data-screen=\"call\"] .call{gap:4px}}\n";view.append(design);}
    if(step===4&&!callScreen){
      if (lessonOneCallLanguageControls) {
        document.getElementById('home').closest('header').hidden=true;
        document.getElementById('progress').hidden=true;
        const brand=purpleArt('01-words.png',[244,482],[0,0,244,30]);
        brand.classList.add('street-messages-brand');
        brand.removeAttribute('aria-hidden');
        brand.setAttribute('role','img');
        brand.setAttribute('aria-label','Panda Street HSK2');
        brand.style.cssText='display:block;width:100%;height:auto;aspect-ratio:244/30';
        view.prepend(brand);
      }
      const messageIcon=(name,rect)=>lessonOneCallLanguageControls?streetIcon(name):approvedCrop('02','05-messages.png',rect);
      title.replaceChildren(messageIcon('speech',[26,237,148,146]),el('span','Сообщения от панды','message-title-text'));
      const badge=el('span','','message-stage');badge.append(el('small','Этап'),el('strong','5/8'));title.append(badge);
      const topic=el('div','','phrase-topic');
      const topicText=el('div');
      const hanzi=el('strong',question[0]);
      hanzi.lang='zh-Hans';
      topicText.append(hanzi,el('span',question[1]));
      topic.append(el('span','Урок '+lesson.number,'message-lesson'),topicText,el('span',lesson.title[2],'phrase-screen-count'));
      if(!lessonOneCallLanguageControls)originalLessonTopic(topic,'02','05-messages.png',[0,109,941,125]);
      view.insertBefore(topic,title);
      const status=statusLine();
      const scene=el('div','','message-scene');
      const message=phrase(clipLine);
      const replay=playControl([clipLine],'Прослушать сообщение',status);
      if(replay){
        replay.classList.add('message-audio-player');
        audioButtonArt(replay,{
          label:'Прослушать сообщение',
          play:messageIcon('play',[342,742,135,130]),
          wave:messageIcon('waves',[496,760,354,89])
        });
        message.append(replay);
      }
      scene.append(streetReferenceArt('messages-panda','approved-crop'),message);
      const replyBubble=el('section','','message-learner');
      const replyText=el('div',messageReply,'message-learner-text');
      if(messageReply)replyText.lang='zh-Hans';
      else{
        const model=el('strong',lesson.messageExample[0],'message-model-line');
        model.lang='zh-Hans';
        replyText.append(el('small','Пример ответа','message-model-label'),model);
        if(lessonOneCallLanguageControls)replyText.append(el('span',lesson.messageExample[1],'message-model-py'),el('span',lesson.messageExample[2],'message-model-ru'));
      }if(messageReply)replyBubble.dataset.sent='yes';replyBubble.append(replyText,messageIcon('person',[779,957,141,145]));

      const example=phrase(lesson.messageExample,'Пример ответа');
      example.classList.add('message-example');
      const reply=el('div','','message-reply');
      reply.hidden=true;
      const field=el('textarea');
      field.placeholder='Ответ Панде';
      field.value=messageReply;
      field.setAttribute('aria-label','Ответ Панде');
      field.lang='zh-Hans';
      const send=button('Отправить',()=>{
        const text=field.value.trim().replace(/[。！？，,.!?\s]/g,'');
        const understood=lesson.messageAccepts(text);
        if(!text){status.textContent='Скажи или напиши ответ.';return;}
        replyText.textContent=field.value.trim();replyText.lang='zh-Hans';replyBubble.dataset.sent='yes';
        status.textContent=understood?'Ответ подходит.':'Пока смысл не подтверждён. Можно сказать проще.';
        if(understood){
          messageReply=field.value.trim();
          result.messageReply=messageReply;
          persist(lessonKey,result);
          reply.hidden=true;
          write.focus({preventScroll:true});
        }
      },'primary');
      reply.append(field,send);
      const mic=speech(field,status);
      if(mic){
        const start=mic.onclick;
        mic.classList.add('green');
        mic.onclick=()=>{reply.hidden=false;start();};
      }
      const write=button('Написать',()=>{hint.open=false;reply.hidden=false;field.focus();});
      const hint=details('Подсказка',example,el('p',lesson.messageNote));
      const micControl=mic||button('Говорить',()=>{});if(!mic){micControl.disabled=true;micControl.title='Голосовой ввод недоступен в этом браузере'}
      const micArtwork=messageIcon('mic',[65,1259,79,115]);micArtwork.classList.add('message-native-icon');
      const pencilArtwork=messageIcon('pen',[520,1258,92,106]);pencilArtwork.classList.add('message-native-icon');
      micControl.prepend(micArtwork);write.prepend(pencilArtwork);
      const skip=button('Пропустить',openLessonCall,'message-skip');
      const skipIcon=messageIcon('next',[536,1432,65,41]);skipIcon.classList.add('message-native-icon');skip.prepend(skipIcon);
      const bulb=messageIcon('bulb',[150,1419,49,66]);bulb.classList.add('message-native-icon');hint.querySelector('summary').prepend(bulb);
      const controls=el('div','','message-controls');controls.append(micControl,write,hint,skip);
      const stageIndicator=progressMarker({current:5,total:8,className:'message-progress',dotsClass:'message-dots'});
      const messageTrim=el('style');messageTrim.textContent=`
  body[data-screen="lesson"][data-stage="4"] main #view .message-controls .message-native-icon{width:clamp(22px,7vw,32px);height:clamp(22px,7vw,32px);flex:none}
  body[data-screen="lesson"][data-stage="4"] main #view .message-controls>button,body[data-screen="lesson"][data-stage="4"] main #view .message-controls>details>summary{border:2px solid #fff3cc;box-shadow:inset 0 0 0 1px #cf9855,inset 0 2px 3px #fffbee,0 3px 4px #a35b2055}
  body[data-screen="lesson"][data-stage="4"] main #view .message-controls>button:first-child{box-shadow:inset 0 0 0 1px #98b94a,inset 0 2px 4px #f7ffe2,0 3px 4px #a35b2055}
  body[data-screen="lesson"][data-stage="4"] main #view .message-scene .cardline{border:3px double #c98e43;box-shadow:inset 0 0 0 2px #fff6db,0 3px 5px #8f4b1544}
  body[data-screen="lesson"][data-stage="4"] main #view .message-learner{position:relative;isolation:isolate}
  body[data-screen="lesson"][data-stage="4"] main #view .message-bamboo{position:absolute;bottom:-6px;width:25px;height:40px;pointer-events:none;z-index:-1}
  body[data-screen="lesson"][data-stage="4"] main #view .message-bamboo.left{left:0}
  body[data-screen="lesson"][data-stage="4"] main #view .message-bamboo.right{right:0}
  @media(min-height:720px) and (max-width:899px){body[data-screen="lesson"][data-stage="4"] main #view .message-scene{grid-template-columns:37% minmax(0,1fr)}}
  `;
      if(!lessonOneCallLanguageControls){const bambooL=approvedCrop('02','05-messages.png',[0,1120,82,103]),bambooR=approvedCrop('02','05-messages.png',[856,1135,85,94]);bambooL.classList.add('message-bamboo','left');bambooR.classList.add('message-bamboo','right');replyBubble.prepend(bambooL,bambooR);}
      view.append(messageTrim,scene,replyBubble,controls,reply,status);
      nav.append(stageIndicator,button('К звонку',openLessonCall,'primary'));
    }
    if(step===4&&callScreen){
      const host=el('section','','call');view.append(host);host.append(callPortrait(callActive, lessonOneCallLanguageControls));
      if (lessonOneCallLanguageControls && !callEnded) {
        host.id='purple-call';
        const brand=purpleCallArt(callActive?'brand':'incoming-brand');
        brand.classList.add('purple-call-brand');
        host.prepend(brand);
        if(callActive){
          const trim=purpleCallArt('trim');
          trim.classList.add('purple-call-trim');
          host.append(trim);
        }
      } else if(!callEnded)host.append(callTrim(callActive));
      if(callActive)host.append(callTimer());
      if(!callActive){
        host.append(el('div',callEnded?'Разговор завершён':'熊猫来电','zh'),el('h2',callEnded?'Panda Street':'Panda Street звонит…'),el('p',callEnded?'Учебный звонок':lessonOneCallLanguageControls?'Входящий AI-звонок':'Входящий учебный звонок','call-caption'));
        if(callEnded&&callLastLine){
          const farewell=[callLastLine.zh,callLastLine.py,callLastLine.ru],status=statusLine();
          host.append(phrase(farewell));
          const replay=playControl([farewell],'Прослушать прощание',status);if(replay)host.append(replay);host.append(status);
        }
        const startCall=()=>{practice=newPractice();callLastLine=null;callRecap=[];callPinyinVisible=true;callTranslationVisible=true;callActive=true;callEnded=false;callStartedAt=Date.now();render();const version=screenVersion;const live=document.querySelector('.call [role=status]');if(!live)return;const greeting=['喂？','Wéi?','Алло?'];const ask=()=>{if(version!==screenVersion)return;const prompt=lesson.number===2?practice.engine.getState().prompt:null;const spoken=prompt?[prompt.zh,prompt.py,prompt.ru]:question;if(!playClips([spoken],live))live.textContent='Вопрос доступен по тексту.'};pendingCallGreeting=setTimeout(async()=>{
          pendingCallGreeting=null;
          if(version!==screenVersion)return;
          const request=new AbortController();greetingRequest=request;
          const timeout=setTimeout(()=>request.abort(),2500);
          const clip=await loadVerifiedGreeting(request.signal);
          clearTimeout(timeout);
          if(greetingRequest!==request||version!==screenVersion)return;
          greetingRequest=null;
          if(clip){
            const subtitle=el('p',greeting.join(' · '),'call-greeting-subtitle');
            const continueCall=()=>{subtitle.remove();ask();};
            if(playClips([greeting],live,continueCall,1,continueCall)){
              live.before(subtitle);
              return;
            }
          }
          ask();
        },1000);};
        const incoming=group(phoneButton(callEnded?'Далее':'Отклонить','decline',()=>go(5),'hang'),phoneButton(callEnded?'Позвонить снова':'Ответить','accept',startCall,'accept'));incoming.classList.add('call-incoming-actions');
        host.append(callWave(),incoming);
        nav.replaceChildren(button('Назад к диалогу',()=>go(4)));
        if(callEnded)next('К конструктору');
        else{
          const word=el('div','','call-word');
          word.append(el('strong','喂 · wéi'),el('p','Алло? — так отвечают на телефонный звонок.'));
          host.append(word);
          nav.append(button('Позвонить самому',startCall));
          startIncomingRingtone();
        }
        return;
      }
      nav.replaceChildren();host.append(callWave());dialog(host,practice,false);
    }
    if(step===5){view.replaceChildren();nav.replaceChildren();mountDraftBuilder(view,{purple:lessonOneCallLanguageControls,artwork:lesson.artwork,...lesson.builder,back:()=>go(4),next:()=>go(6),complete:stats=>{result.builder=stats;persist(lessonKey,result)},available:item=>audioAvailable([item]),play:(item,status)=>{stopSpeech();playClips([item],status)},speech,stop:()=>{stopSpeech();stopAudio()}});return;}
    if(step===6){
      // Original reference illustration and decorative icon crops; all controls stay live.
      const style=el('style');
      style.textContent=`
  body[data-stage="6"] main{background:linear-gradient(145deg,#fff1ce,#e4ad65,#fff3d4);gap:3px;padding:3px;border:2px solid #ffe4a0;border-radius:20px}
  body[data-stage="6"] header{min-height:44px;background:linear-gradient(145deg,#73360d,#b87628,#542408);border:1px solid #f5ca72;border-radius:14px;padding:3px 6px}
  body[data-stage="6"] header .brand{color:#fff2cb;font-size:clamp(13px,3.8vw,18px);font-weight:900;letter-spacing:.025em}
  body[data-stage="6"] header #counter{color:#ffe6a3;font-weight:850}
  body[data-stage="6"] #progress{background:#ffedc8}
  body[data-stage="6"] #progress i{background:linear-gradient(90deg,#398a09,#9ddd28)}
  body[data-stage="6"] #view{gap:5px;padding:3px 5px;align-content:start;flex:1;min-width:0}
  .challenge-lesson{display:flex;align-items:center;justify-content:space-between;gap:4px;padding:3px 6px;background:linear-gradient(#fff9e6,#f3c27b);border:1px solid #e1aa54;border-radius:12px;font-size:12px;font-weight:850;color:#672b12;text-align:center}
  .challenge-lesson strong{font-size:clamp(17px,5vw,22px);line-height:1.15}
  .challenge-lesson small{display:block;font-size:10px;line-height:1.1}
  .challenge-title-label{flex:1;min-width:0}
  .challenge-stage{flex:none;padding:3px 7px;border-radius:10px;background:linear-gradient(#63b711,#174a04);border:1px solid #d3eb86;color:#fff4bb;font-size:14px;line-height:1.05}
  .challenge-stage strong{display:block;font-size:20px;color:#ffe64c}
  body[data-stage="6"] #view>h1{color:#fff7df;text-align:center;border:2px solid #f6cf73;border-radius:22px;padding:7px;background:linear-gradient(#b97528,#713500);font-size:clamp(19px,5.7vw,27px);box-shadow:0 2px 3px #8c4a24;display:flex;align-items:center;gap:5px;justify-content:center}
  .challenge-scene{overflow:hidden;border-radius:15px;min-width:0;background:#c08c50}
  .challenge-scene .approved-crop{width:100%;height:auto;display:block}
  .challenge-scene{border:1px solid #edc27a;border-radius:8px;box-shadow:0 2px 4px #85490d44}
  .challenge-question{border:2px solid #dca35b;background:linear-gradient(#fff9e9,#ffe5b1);border-radius:20px;text-align:center;justify-items:center;gap:4px;padding:8px;box-shadow:0 3px 4px #a16c4038}
  .challenge-question .zh{font-size:clamp(30px,9vw,45px);color:#441b10}
  .challenge-question .py{background:#dce99a;color:#421e12;border-radius:12px;padding:2px 10px;font-size:clamp(16px,5vw,22px)}
  .challenge-question>div:last-child{font-size:clamp(17px,5.3vw,23px);font-weight:850;color:#6b2614;background:linear-gradient(#fff8dc,#ffd98b);border:1px solid #e1b06b;border-radius:20px;padding:2px 16px;box-shadow:0 2px 2px #b17a3740}
  .challenge-goal{border:1px solid #e1b06d;border-radius:16px;background:#fff0cd;padding:8px;font-size:14px;font-weight:750;line-height:1.28;color:#542b18}
  .challenge-controls{display:grid;grid-template-columns:1fr 1fr;gap:6px}
  .challenge-controls button{min-height:44px;padding:6px;font-size:16px;border:1px solid #d6a356;background:linear-gradient(#fff9e8,#ffd994);color:#572910}
  .challenge-controls .challenge-mic{grid-column:1/-1;background:linear-gradient(#91df1d,#328a00 30%,#195903);border:2px solid #ffdc79;color:#fff;font-size:clamp(21px,6.6vw,29px);min-height:52px;border-radius:40px;box-shadow:0 3px 4px #80500f55,inset 0 1px 2px #e6ffa0;text-shadow:0 1px 2px #174700}
  .challenge-entry{display:grid;gap:5px}
  .challenge-entry[hidden]{display:none}
  body[data-stage="6"] #view>[role="status"]:empty{display:none}
  @media(max-height:700px){body[data-stage="6"] #view{gap:3px;padding-block:2px}.challenge-scene .approved-crop{max-height:17dvh}body[data-stage="6"] #view>h1{padding:4px}.challenge-goal{margin:0}}
  .challenge-entry textarea{min-height:54px}
  @media(min-width:900px){.challenge-scene .approved-crop{max-height:14dvh}}
  body[data-stage="6"] .nav{background:linear-gradient(#ffedc5,#eec17b);padding:6px 8px}
  body[data-stage="6"] .nav button{background:linear-gradient(#c17a27,#773901);border:2px solid #ffdc8d;color:white}
  @media(min-height:741px){body[data-stage="6"] #view{gap:8px;align-content:space-between}.challenge-question{padding:10px;gap:5px}.challenge-goal{padding:10px}.challenge-controls .challenge-mic{min-height:62px}}
  @media(max-height:700px){.challenge-scene .approved-crop{max-height:16dvh}.challenge-question{padding:5px;gap:2px}.challenge-goal{font-size:13px;padding:6px}.challenge-controls .challenge-mic{min-height:44px}.challenge-lesson{padding:2px 4px}.challenge-lesson strong{font-size:16px}.challenge-lesson small{font-size:9px}}
  /* Original 07-challenge.png decorative crops, without baked-in button text. */
  .challenge-icon{display:inline-block;flex:none;width:30px;height:30px;border-radius:6px;background-image:url('./assets/panda-street-hsk2-ref/challenge-icons.webp');background-repeat:no-repeat;background-size:400% 100%}
  .challenge-icon.chat{background-position:0 0;width:44px;height:44px;border-radius:50%}
  .challenge-icon.target{background-position:33.333333% 0;width:34px;height:34px}
  .challenge-icon.keyboard{background-position:66.666667% 0}
  .challenge-icon.lock{background-position:100% 0}
  body[data-stage="6"] #view>h1{padding:3px 6px 3px 3px;box-shadow:0 2px 4px #86420888,inset 0 1px 3px #ffe4a0}
  .challenge-title-label{font-size:clamp(16px,5vw,25px);line-height:1.12}
  .challenge-scene .approved-crop{filter:none;object-fit:contain}
  .challenge-question{border-color:#ffdc91;box-shadow:inset 0 0 0 1px #cf953f,inset 0 0 0 4px #fff3d4,0 3px 5px #9a5c2755}
  .challenge-question .zh{font-size:clamp(32px,10.3vw,49px);line-height:1.12;font-weight:850}
  .challenge-question .py{font-weight:850}
  .challenge-goal{display:flex;align-items:center;gap:8px;line-height:1.2;background:linear-gradient(#fff9e6,#ffdfa5);border:1px solid #fff4d8;box-shadow:0 2px 4px #a16c4055}
  .challenge-goal-text{min-width:0;border-left:1px solid #ab783e;padding-left:7px}
  .challenge-controls button{display:flex;align-items:center;justify-content:center;gap:5px;min-width:0;border-radius:999px;line-height:1.12;box-shadow:inset 0 1px 3px #fff8df,0 2px 3px #80500f55}
  .challenge-controls .challenge-mic{width:84%;justify-self:center;gap:9px;border-color:#ffe7a4;box-shadow:0 2px 4px #80500f77,inset 0 0 0 1px #55c500,inset 0 2px 5px #ddff88}
  .challenge-mic svg{width:32px;height:32px;flex:none}
  body[data-stage="6"] .nav{gap:4px;padding:4px 5px;border:1px solid #fff5d5;border-radius:24px;box-shadow:0 2px 4px #ad743955}
  body[data-stage="6"] .nav .challenge-progress{display:grid;justify-items:center;gap:4px;background:none;color:#54210e;box-shadow:none;padding:0 2px;line-height:1;font-size:17px}
  .challenge-progress-dots{display:flex;gap:3px}
  .challenge-progress-dots i{width:9px;height:9px;border-radius:50%;background:#c9a477;border:1px solid #aa783f}
  .challenge-progress-dots i[data-state="prior"]{background:linear-gradient(#b1ed54,#39a700);border-color:#338800}
  .challenge-progress-dots i[data-state="current"]{background:linear-gradient(#fff3a1,#ffca19);border-color:#d39700;box-shadow:0 0 0 1px #fff5b4}
  @media(min-height:720px) and (max-width:899px){body[data-stage="6"] #view{align-content:space-between}.challenge-controls .challenge-mic{min-height:56px}}
  @media(max-height:700px){.challenge-icon.chat{width:32px;height:32px}.challenge-icon.target{width:26px;height:26px}.challenge-icon.keyboard,.challenge-icon.lock{width:24px;height:24px}.challenge-question .zh{font-size:clamp(30px,8.8vw,40px)}.challenge-controls button{padding:4px;font-size:14px}.challenge-controls .challenge-mic{font-size:23px}.challenge-mic svg{width:26px;height:26px}.challenge-goal{gap:5px}.challenge-progress-dots{gap:2px}.challenge-progress-dots i{width:7px;height:7px}}
  `;
      const lessonBanner=el('div','','challenge-lesson');
      const lessonTopic=el('span');lessonTopic.append(el('strong',lesson.title[0]),el('small',lesson.title[1]));
      lessonBanner.append(el('span','Урок '+lesson.number),lessonTopic,el('span',lesson.title[2]));
      originalLessonTopic(lessonBanner,'02','07-challenge.png',[0,106,941,124]);
      view.insertBefore(lessonBanner,title);
      function challengeIcon(kind){
        const icon=el('span','','challenge-icon '+kind);icon.setAttribute('aria-hidden','true');return icon;
      }
      const challengeTitle=el('span','Street Challenge','challenge-title-label');
      title.replaceChildren(challengeIcon('chat'),challengeTitle);
      if(lessonOneCallLanguageControls){
        const challengeArt=rect=>purpleArt('../panda-lesson1-07-challenge.png',[364,473],rect);
        const brand=challengeArt([0,0,364,31]);brand.classList.add('purple-challenge-brand');brand.dataset.challengeSkin='brand';
        brand.setAttribute('role','img');brand.setAttribute('aria-label','Panda Street HSK2');brand.removeAttribute('aria-hidden');
        const band=el('div','','challenge-stage-band');
        band.append(challengeArt([0,31,104,23]),el('strong','Урок '+lesson.number+' · 7/8'),challengeArt([260,31,104,23]));
        lessonBanner.replaceWith(brand,band);
        title.classList.add('purple-challenge-title');
        const chinese=el('small','实战挑战','challenge-cn-title');chinese.lang='zh-Hans';
        title.replaceChildren(lockedArt('challenge-trophy'),challengeTitle,chinese);
        document.getElementById('view').style.setProperty('--challenge-frame','url("'+new URL('../docs/design-lock/lesson1-purple/panda-lesson1-07-challenge.png',import.meta.url).href+'")');
      }
      const badge=el('span','','challenge-stage');badge.append(el('span','Этап'),el('strong','7/8'));title.append(badge);
      const scene=el('div','','challenge-scene');
      if(lessonOneCallLanguageControls){
        const portrait=el('img');
        portrait.src=new URL('./panda-street-hsk2-purple-refined/challenge-street.webp',import.meta.url);
        portrait.alt='Собеседник на вечерней улице';
        scene.classList.add('purple-challenge-scene');
        scene.append(portrait);
      }else scene.append(streetReferenceArt('challenge-scene','approved-crop'));
      const questionCard=phrase(miniPractice.prompt);questionCard.classList.add('challenge-question');
      const goal=el('p','','challenge-goal');
      goal.append(challengeIcon('target'),el('span',lesson.challengeGoal??'Ответь, как у тебя дела, и задай встречный вопрос. Причина — по желанию.','challenge-goal-text'));
      const entry=el('section','','challenge-entry'),field=el('textarea');field.placeholder='Скажи или напиши ответ';field.lang='zh-Hans';field.rows=2;field.setAttribute('aria-label','Ответ для Street Challenge');entry.hidden=true;
      const status=statusLine(),controls=el('div','','challenge-controls');
      if(lessonOneCallLanguageControls && audioAvailable([miniPractice.prompt])){
        const replay=button('♪',()=>playClips([miniPractice.prompt],status),'purple-challenge-replay');
        replay.setAttribute('aria-label','Прослушать вопрос');
        replay.replaceChildren(lockedArt('challenge-audio'));
        questionCard.append(replay);
      }
      const reveal=()=>{entry.hidden=false;};
      const mic=speech(field,status,lessonOneCallLanguageControls);
      const micControl=mic||button('Говорить',()=>{},'challenge-mic');
      micControl.className='challenge-mic';const micArt=approvedCrop('02','07-challenge.png',[205,1218,104,121]);micArt.classList.add('challenge-native-mic');micControl.replaceChildren(micArt,el('span','Говорить'));micControl.setAttribute('aria-label','Говорить');
      if(lessonOneCallLanguageControls){
        micControl.classList.add('purple-challenge-voice');
        // Use the approved raster crop as an explicit button skin instead of
        // relying on nested SVG sizing in the legacy challenge styles.
        const originalMic=lockedArt('challenge-mic');
        originalMic.style.display='none';
        micControl.replaceChildren(originalMic,el('span','Говорить'));
        micControl.style.backgroundImage='url("'+new URL('../docs/design-lock/lesson1-purple/panda-lesson1-07-challenge.png',import.meta.url).href+'")';
      }
      if(mic){const action=mic.onclick;mic.onclick=()=>{reveal();action()}}
      else{micControl.disabled=true;micControl.title='Голосовой ввод недоступен в этом браузере'}
      controls.append(micControl);
      const write=button('Написать',()=>{stopSpeech();reveal();field.focus()});const hint=button('Подсказка',()=>{challengeHint=true;status.textContent=lesson.challengeHint});
      write.prepend(challengeIcon('keyboard'));hint.prepend(challengeIcon('lock'));
      controls.append(write,hint);
      entry.append(field,button('Проверить',()=>{
        stopSpeech();
        if(!field.value.trim()){
          status.textContent='Скажи или напиши ответ.';
          return;
        }
        const attempt=assessChallenge(field.value);
        rememberAnswer(field.value.trim(),attempt.complete,attempt.complete?'Задание выполнено.':'Проверь, есть ли ответ о себе и встречный вопрос.');
        if(attempt.complete||!challengeResult?.complete){
          challengeResult=attempt;
          challengeWasAssisted=challengeHint;
          challengeRecap=recapChallenge(field.value);
        }
        if(attempt.complete){
          result.mission=true;
          persist(lessonKey,result);
        }
        status.textContent=(attempt.mood?'✓':'○')+(lesson.number===2?' Ответил на личный вопрос · ':' Ответил, как дела · ')+(attempt.reciprocal?'✓':'○')+' Встречный вопрос'+
          (attempt.unknown.length?' · Не все части ответа понятны.':attempt.complete?
            (challengeHint?' · Выполнено с подсказкой.':' · Выполнено самостоятельно.'):' · Попробуй дополнить.');
      },'primary'));
      const promptScene=el('div','','challenge-prompt-scene');
      const corners=[[35,696,77,76],[829,696,77,76],[35,927,77,76],[829,927,77,76]];
      if(!lessonOneCallLanguageControls)corners.forEach((rect,i)=>{const art=approvedCrop('02','07-challenge.png',rect);art.classList.add('challenge-corner','corner-'+i);questionCard.prepend(art)});
      style.textContent+=`
  body[data-stage="6"] #view .challenge-question{position:relative;isolation:isolate;border:3px double #e4b46c;box-shadow:inset 0 0 0 2px #fff3d4,0 3px 5px #8f4b1544}
  body[data-stage="6"] #view .challenge-corner{position:absolute;width:26px;height:26px;pointer-events:none;z-index:-1}
  body[data-stage="6"] #view .corner-0{left:0;top:0}body[data-stage="6"] #view .corner-1{right:0;top:0}body[data-stage="6"] #view .corner-2{left:0;bottom:0}body[data-stage="6"] #view .corner-3{right:0;bottom:0}
  body[data-stage="6"] #view .challenge-question .zh{position:relative;font-weight:900}
  body[data-screen="lesson"][data-stage="6"] main #view .challenge-controls .challenge-mic{width:92%;background:linear-gradient(#a7ec29 0%,#57b411 13%,#247606 49%,#104403 88%,#41930c);border-color:#f5dc8a;box-shadow:inset 0 0 0 1px #83d421,inset 0 2px 5px #f0ffb3,0 3px 4px #71400b88}
  body[data-stage="6"] #view .challenge-mic .challenge-native-mic{width:32px;height:32px;flex:none}
  `;
      if(lessonOneCallLanguageControls){
        style.textContent+=`
          body[data-screen=lesson][data-stage="6"] main #view .purple-challenge-brand{height:clamp(38px,9dvh,62px);display:block}
          body[data-screen=lesson][data-stage="6"] main #view .challenge-prompt-scene:has(.purple-challenge-scene){width:100%;max-width:480px;justify-self:center;height:clamp(235px,50dvh,510px);min-height:0;isolation:isolate;overflow:hidden}
          body[data-screen=lesson][data-stage="6"] main #view .purple-challenge-scene{border:0;box-shadow:none;border-radius:12px;width:100%;height:100%;display:block}
          body[data-screen=lesson][data-stage="6"] main #view .purple-challenge-scene>img{width:100%;height:100%;object-fit:cover;object-position:50% 49%;display:block}
          body[data-screen=lesson][data-stage="6"] main #view .challenge-prompt-scene:has(.purple-challenge-scene) .challenge-question{box-sizing:border-box;position:absolute;left:45%;right:auto;top:32%;width:53%;height:auto;min-height:77px;padding:7px;border:2px solid #e6bb74;border-radius:16px;box-shadow:0 3px 8px #2c172988;background:linear-gradient(#fff9ee,#ffe6bc);display:flex;flex-direction:column;align-items:flex-start;justify-content:center;text-align:left;gap:0;overflow:hidden}
          body[data-screen=lesson][data-stage="6"] main #view .challenge-prompt-scene:has(.purple-challenge-scene) .challenge-question .zh{font-size:clamp(16px,5.1vw,25px);line-height:1.08;color:#23170e;font-weight:850;max-width:100%;white-space:normal;overflow-wrap:anywhere}
          body[data-screen=lesson][data-stage="6"] main #view .challenge-prompt-scene:has(.purple-challenge-scene) .challenge-question :is(.py,.ru){max-width:100%;font-size:clamp(11px,3.1vw,16px);line-height:1.13;padding:0;color:#23170e;background:none;border:0;box-shadow:none;font-weight:750;overflow-wrap:anywhere}
          body[data-screen=lesson][data-stage="6"] main #view .challenge-question:has(.purple-challenge-replay) :is(.py,.ru){max-width:calc(100% - 44px)}
          body[data-screen=lesson][data-stage="6"] main #view .challenge-question .purple-challenge-replay{position:absolute;right:0;top:34%;width:44px;height:44px;min-height:44px;background:transparent;border:0;box-shadow:none;padding:0}
          body[data-screen=lesson][data-stage="6"] main #view .challenge-prompt-scene>.purple-challenge-voice{left:36%;bottom:2%;width:28%;height:26%;border:0;background:transparent;box-shadow:none;padding:0;display:grid;place-items:center;min-height:44px}
          body[data-screen=lesson][data-stage="6"] main #view .purple-challenge-voice>svg{display:block;width:100%;height:100%;pointer-events:none}
          body[data-screen=lesson][data-stage="6"] main #view .purple-challenge-voice>span{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
          body[data-screen=lesson][data-stage="6"] main #view .purple-challenge-voice[data-recording=true]{outline:3px solid #fff;outline-offset:-5px;border-radius:50%}
          body[data-screen=lesson][data-stage="6"] main #view .purple-challenge-voice[data-recording=true]>span{width:auto;height:auto;clip-path:none;bottom:2px;background:#7900bc;color:white;border-radius:8px;padding:2px 7px;font-size:12px}
          body[data-screen=lesson][data-stage="6"] main #view .challenge-controls button{background:linear-gradient(#fff5ff,#e1a3f6);border:2px solid #b95cdb;color:#4c0879;min-height:44px;box-shadow:inset 0 1px 2px #fff,0 2px 3px #8f4b1544;font-weight:800}
          body[data-screen=lesson][data-stage="6"] main #view .challenge-goal{padding:4px 6px;font-size:12px}
          body[data-screen=lesson][data-stage="6"] main .purple-challenge-navigation .challenge-progress-dots i[data-state=current]{background:#8c12d1;border-color:#60049e}
          body[data-screen=lesson][data-stage="6"] main .purple-challenge-navigation .challenge-progress-dots i[data-state=prior]{background:#c9a477;border-color:#aa783f}
          body[data-screen=lesson][data-stage="6"] main #view {align-content:start;gap:clamp(3px,.75dvh,7px)}
          body[data-screen=lesson][data-stage="6"] main #view .purple-challenge-title svg[data-original-layer]{width:40px;height:34px;flex:none;mix-blend-mode:multiply}
          body[data-screen=lesson][data-stage="6"] main #view .purple-challenge-voice>svg[data-original-layer]{max-width:116px;max-height:116px;filter:drop-shadow(0 0 7px #c34aff)}
          body[data-screen=lesson][data-stage="6"] main #view .purple-challenge-replay>svg[data-original-layer]{width:100%;height:100%}
          body[data-screen=lesson][data-stage="6"] main .purple-challenge-navigation button:has(svg[data-original-layer]){background:transparent;border:0;box-shadow:none;padding:0}
          /* Keep the original scene and live microphone in one positioned layer stack. */
          body[data-screen=lesson][data-stage="6"] main:has(.purple-challenge-brand){height:100dvh;min-height:100dvh;max-width:480px}
          body[data-screen=lesson][data-stage="6"] main #view:has(.purple-challenge-brand){display:flex;flex-direction:column;min-height:0;flex:1}
          body[data-screen=lesson][data-stage="6"] main #view:has(.purple-challenge-brand)>:not(.challenge-prompt-scene){flex-shrink:0}
          body[data-screen=lesson][data-stage="6"] main #view .challenge-prompt-scene:has(.purple-challenge-scene){position:relative;display:block;flex:1 1 0;min-height:0;height:auto;max-height:none;align-self:stretch}
          body[data-screen=lesson][data-stage="6"] main #view .challenge-prompt-scene>.purple-challenge-voice{position:absolute;z-index:3;left:50%;bottom:3%;transform:translateX(-50%);width:clamp(82px,26vw,116px);height:auto;aspect-ratio:1;overflow:visible}
          body[data-screen=lesson][data-stage="6"] main #view .challenge-prompt-scene>.purple-challenge-voice{background-color:#8e10ce;background-size:343.396% 473%;background-position:50.388% 87.399%;background-repeat:no-repeat;border-radius:50%;border:2px solid #e8abff;box-shadow:0 0 14px #c34aff;opacity:1;visibility:visible}
          body[data-screen=lesson][data-stage="6"] main #view .challenge-prompt-scene>.purple-challenge-voice>svg[data-original-layer]{display:none}
          body[data-screen=lesson][data-stage="6"] main #view .challenge-prompt-scene>.purple-challenge-voice:active{transform:translateX(-50%) scale(.96)}
          body[data-screen=lesson][data-stage="6"] main #view .challenge-prompt-scene>.challenge-question{z-index:2}
          body[data-screen=lesson][data-stage="6"] main #view .purple-challenge-brand{height:clamp(38px,7dvh,56px)}
          body[data-screen=lesson][data-stage="6"] main #view:has(.purple-challenge-brand){border:5px solid #d38c29;border-image:var(--challenge-frame) 11 11 11 11 stretch;background:linear-gradient(90deg,#ffdfa4,#ffefcc 9%,#fff0cf 91%,#efb45e);padding:0 3px 3px;gap:2px}
          body[data-screen=lesson][data-stage="6"] main #view .purple-challenge-brand{height:auto;aspect-ratio:364/31;width:100%;max-height:none;display:block;flex:none}
          .challenge-stage-band{position:relative;isolation:isolate;width:100%;height:clamp(22px,3.8dvh,33px);display:flex;align-items:center;justify-content:center;overflow:hidden;border-radius:0 0 11px 11px;background:linear-gradient(#563024,#a55b29 58%,#e0a14c)}
          .challenge-stage-band>svg{position:absolute;z-index:-1;top:0;width:28%;height:100%;pointer-events:none}
          .challenge-stage-band>svg:first-child{left:0}.challenge-stage-band>svg:last-child{right:0}
          .challenge-stage-band strong{min-width:43%;white-space:nowrap;color:#39190a;text-align:center;font-size:clamp(14px,4.2vw,19px);padding:2px 12px;border:1px solid #b67328;border-radius:999px;background:linear-gradient(#fffdf0,#ffe5a7 70%,#ffd17f);box-shadow:inset 0 1px 2px #fff,0 1px 3px #64341b}
          body[data-screen=lesson][data-stage="6"] main #view > h1.purple-challenge-title{border:2px solid #d79835;border-radius:999px;min-height:36px;background:linear-gradient(#fffdf0,#ffefbb 56%,#ffd48a);box-shadow:inset 0 1px 2px #fff,0 2px 2px #9f571e99;padding:1px 4px;gap:3px}
          .purple-challenge-title .challenge-cn-title{font-size:clamp(12px,3.6vw,16px);color:#421b0e;font-weight:850;white-space:nowrap}
          @media(max-height:700px){.challenge-stage-band{height:22px}.challenge-stage-band strong{font-size:14px;padding-block:1px}}

          body[data-screen=lesson][data-stage="6"] main:has(.purple-challenge-brand) .nav{flex:none;margin-top:0}
          body[data-screen=lesson][data-stage="6"] main #view .challenge-entry:not([hidden]) textarea{min-height:44px;height:48px;resize:vertical}
          @media(max-height:700px){body[data-screen=lesson][data-stage="6"] main #view .challenge-prompt-scene>.purple-challenge-voice{width:clamp(68px,23vw,92px)}}
        `;
      }
      promptScene.append(scene,questionCard);
      if(lessonOneCallLanguageControls)promptScene.append(micControl);
      view.append(style,promptScene,goal,controls,entry,status);
      const stageIndicator=progressMarker({current:7,total:8,className:'challenge-progress',dotsClass:'challenge-progress-dots'});
      nav.append(stageIndicator);
      next('К итогам');
      if(lessonOneCallLanguageControls){
        paintButton(nav.firstElementChild,lockedArt('challenge-back'));
        paintButton(nav.lastElementChild,lockedArt('challenge-next'));
        nav.classList.add('purple-challenge-navigation');
      }
    }
    if (step === 7) {
      const style=el('style');style.textContent=`
  body[data-stage="7"] main{background:linear-gradient(145deg,#fff1ce,#e4ad65,#fff3d4);gap:5px;padding:8px}
  body[data-stage="7"] #view{gap:6px;min-width:0}
  body[data-stage="7"] #view>h1{color:#fff7df;text-align:center;border:2px solid #f6cf73;border-radius:20px;padding:7px;background:linear-gradient(#b97528,#713500);font-size:clamp(20px,5.6vw,27px);box-shadow:0 2px 3px #8c4a24}
  .recap-scene{overflow:hidden;border-radius:14px;background:#e6b778}
  .recap-scene .approved-crop{width:100%;height:auto;max-height:20dvh;display:block}
  .recap-story{display:grid;gap:4px;padding:7px;border:2px solid #dda752;border-radius:19px;background:linear-gradient(#fff9e9,#ffe4b2);box-shadow:0 3px 4px #a16c4038;min-width:0}
  .recap-story h2{background:linear-gradient(#69ac13,#245703);border:1px solid #e8c35a;color:#fff;text-align:center;border-radius:14px;padding:4px;font-size:17px}
  .recap-story .cardline{background:transparent;border:0;box-shadow:none;padding:4px;text-align:center;overflow-wrap:anywhere}
  .recap-story .zh{font-size:clamp(23px,6.4vw,32px);color:#441b10}
  .recap-story .py{color:#542b18;background:#e5ecaf;border-radius:8px;padding:2px}
  .recap-story .sub{font-size:12px}
  .recap-actions{display:grid;gap:5px;min-width:0}
  .recap-actions>details{padding:0;border:1px solid #d6a356;border-radius:20px;background:linear-gradient(#fffaf0,#ffdfa5);min-width:0}
  .recap-actions>details>summary{min-height:44px;display:flex;align-items:center;padding:6px 12px;font-size:17px;font-weight:800;color:#672b12;cursor:pointer;list-style:none}
  .recap-actions>details>summary::after{content:'›';margin-left:auto;font-size:24px}
  .recap-actions>details[open]>summary::after{content:'⌄'}
  .recap-actions>details>summary::-webkit-details-marker{display:none}
  .recap-actions>details>:not(summary){margin:0 10px 8px;overflow-wrap:anywhere}
  body[data-stage="7"] .nav{gap:5px}
  body[data-stage="7"] .nav button:first-child{background:linear-gradient(#c17a27,#773901);color:white;border:2px solid #ffdc8d}
  body[data-stage="7"] .nav button.green{grid-column:1/-1;background:linear-gradient(#6bbd12,#195903);border:2px solid #e8c35a;color:white;font-size:20px;min-height:48px}
  /* Keep the baseline recap compact without concealing any opened panel.
     Closed details explicitly exclude their content from the grid layout. */
  body[data-screen="lesson"][data-stage="7"] main{padding:0;gap:0}
  body[data-screen="lesson"][data-stage="7"] #view{padding:6px 8px;gap:5px;align-content:start}
  body[data-stage="7"] .recap-scene{height:clamp(64px,12dvh,104px)}
  body[data-stage="7"] .recap-scene .approved-crop{height:100%;max-height:none;width:100%}
  body[data-stage="7"] .recap-story{gap:3px;padding:5px}
  body[data-stage="7"] .recap-story .cardline{min-height:0;padding:2px;gap:2px;line-height:1.2}
  body[data-stage="7"] .recap-story .zh{line-height:1.15}
  body[data-stage="7"] .recap-story .py{font-size:15px;line-height:1.2}
  body[data-stage="7"] .recap-story details,body[data-stage="7"] .recap-actions>details{display:block;padding:0;box-shadow:none}
  body[data-stage="7"] details:not([open])>:not(summary){display:none}
  body[data-stage="7"] .recap-story details>summary,body[data-stage="7"] .recap-actions>details>summary{min-height:44px;padding:6px 9px;font-size:15px;line-height:1.2}
  body[data-stage="7"] .recap-story details>summary{display:flex;align-items:center}
  body[data-stage="7"] .recap-story details[open]>.cardline{margin:4px}
  body[data-stage="7"] .recap-actions{gap:4px}
  body[data-screen="lesson"][data-stage="7"] .nav{padding:5px 8px max(5px,env(safe-area-inset-bottom))}
  @media(max-height:820px){
    body[data-stage="7"] #view>h1{padding:5px;font-size:clamp(20px,5.6vw,25px)}
    body[data-stage="7"] .recap-story .zh{font-size:clamp(23px,6.4vw,27px)}
    body[data-stage="7"] .recap-actions{grid-template-columns:repeat(2,minmax(0,1fr))}
    body[data-stage="7"] .recap-actions>details:last-child,
    body[data-stage="7"] .recap-actions>details[open]{grid-column:1/-1}
  }
  @media(max-height:700px){
    body[data-stage="7"] .recap-scene{height:64px}
    body[data-stage="7"] .recap-story .zh{font-size:23px}
    body[data-stage="7"] .recap-story h2{padding:2px;font-size:16px}
  }
  /* Reference-aligned recap: use extra height on tall phones, preserve 44px targets. */
  .recap-progress{display:grid;justify-items:center;align-content:center;gap:3px;color:#672b12;font-weight:850;font-size:15px;min-width:0}
  .recap-progress-dots{display:flex;gap:4px;justify-content:center;align-items:center}
  .recap-progress-dots i{width:9px;height:9px;border-radius:50%;border:1px solid #347121;background:linear-gradient(#b8f16b,#398923);box-shadow:0 1px 2px #5c371d45}
  .recap-progress-dots i:last-child{background:linear-gradient(#ffe69a,#e5a331);border-color:#b77b13}
  body[data-stage="7"] .recap-actions>details>summary::before{content:attr(data-symbol);flex:none;font-size:20px;line-height:1;margin-right:8px;color:#783909}
  body[data-stage="7"] .recap-story details>summary::after{content:'›';margin-left:auto;font-size:20px}
  body[data-stage="7"] .recap-story details[open]>summary::after{content:'⌄'}
  /* Use the original stacked action layout at the 393x740 reference viewport.
     Keep the compact short-screen fallback for 360x640. */
  .recap-topic{display:none}
  @media(min-height:720px){
    body[data-stage="7"] #view{align-content:space-between;flex:1}
    body[data-stage="7"] .recap-actions{grid-template-columns:1fr;gap:5px}
    body[data-stage="7"] .recap-scene{height:clamp(100px,16dvh,140px)}
    body[data-stage="7"] .recap-actions>details>summary{font-size:17px}
    body[data-stage="7"] .recap-topic{display:flex;align-items:center;justify-content:space-between;gap:4px;padding:3px 7px;border-radius:12px;border:1px solid #e6b45e;background:linear-gradient(#fff9e6,#f3c27b);color:#672b12;text-align:center;font-size:12px;font-weight:800;line-height:1.15}
    .recap-topic strong{display:block;font-size:clamp(17px,5vw,22px)}
    .recap-topic small{display:block;font-size:11px}
  }
  body[data-stage="7"] .recap-actions>details>summary{border-radius:999px}
  body[data-stage="7"] .recap-actions>details{border-radius:24px;border:2px solid #ffdc8d}
  body[data-stage="7"] .nav button.green{border-radius:999px;border:2px solid #ffdc79;box-shadow:inset 0 1px 3px #d8ff9c,0 3px 4px #80500f55}
  body[data-stage="7"] .recap-scene .approved-crop{filter:none;object-fit:contain}
  /* Stage 8: original recap artwork and decorative icons, real DOM controls. */
  body[data-screen="lesson"][data-stage="7"] header .brand{
    background-image:url('./docs/design-lock/references/hsk2-v1-part-02/08-recap.png');
    background-size:168.04% auto;aspect-ratio:560/105;
  }
  body[data-screen="lesson"][data-stage="7"] #view>h1{
    justify-content:space-between;text-align:left;gap:5px;
    background:linear-gradient(#c17a27,#864307 48%,#603006);
    border-color:#ffdc79;box-shadow:inset 0 1px 2px #fff4c2,0 2px 4px #88450e88;
  }
  body[data-stage="7"] .recap-stage{
    flex:none;white-space:nowrap;color:#fff4a8;font-size:clamp(15px,4vw,20px);
    border:1px solid #b7d85a;background:linear-gradient(#629f17,#225400);
  }
  body[data-stage="7"] .recap-story{
    border-color:#e1a34b;
    box-shadow:inset 0 0 0 2px #fff6d8,inset 0 0 0 3px #e6b761,0 3px 4px #a16c4055;
  }
  body[data-stage="7"] .recap-story h2{
    border-radius:999px;border:2px solid #ffdc79;
    box-shadow:inset 0 1px 2px #d6ff9a,0 2px 3px #78410955;
  }
  body[data-stage="7"] .recap-actions>details{
    background:linear-gradient(#fffdf3,#ffe5b5 58%,#ffd592);
    box-shadow:0 2px 4px #8e4a1266;
  }
  body[data-stage="7"] .recap-actions>details>summary::before{
    content:'';width:30px;height:30px;border-radius:4px;
    background-image:url('./docs/design-lock/references/hsk2-v1-part-02/08-recap.png');
    background-repeat:no-repeat;background-size:871.296% 1548.148%;
    background-position:14.4% 67.3%;
  }
  body[data-stage="7"] .recap-actions>details:nth-child(2)>summary::before{background-position:14.4% 75.1%}
  body[data-stage="7"] .recap-actions>details:nth-child(3)>summary::before{background-position:14.4% 83%}
  body[data-stage="7"] .recap-actions>details>summary:focus-visible{outline:3px solid #704314;outline-offset:2px}
  body[data-screen="lesson"][data-stage="7"] .nav{
    grid-template-columns:minmax(0,1fr) minmax(0,1.8fr);align-items:center;
    border-top:1px solid #ffdc8d;border-radius:20px 20px 0 0;
    background:linear-gradient(#fff8e4,#ffd28d);
  }
  body[data-stage="7"] .nav button.green{
    background:linear-gradient(#7ed313,#338400 45%,#165104);
    box-shadow:inset 0 1px 3px #e1ffa4,0 3px 4px #80500f77;
  }
  @media(min-height:720px){
    body[data-stage="7"] .recap-actions>details>summary{font-size:clamp(18px,4.8vw,22px)}
    body[data-stage="7"] .recap-scene{height:auto;aspect-ratio:720/228}
    body[data-stage="7"] .recap-scene .approved-crop{width:100%;height:100%;object-fit:contain}
    body[data-stage="7"] .recap-progress-dots i{width:10px;height:10px}
  }
  @media(max-height:719px){
    body[data-stage="7"] .recap-actions>details>summary::before{width:23px;height:23px;margin-right:5px}
  }


  @media(min-height:850px){
    body[data-screen="lesson"][data-stage="7"] #view{gap:9px;padding:10px 12px}
    body[data-stage="7"] .recap-story{padding:10px;gap:7px}
    body[data-stage="7"] .recap-actions{gap:8px}
    body[data-stage="7"] .recap-actions>details>summary{min-height:52px;font-size:19px}
    body[data-stage="7"] .recap-scene{height:auto;aspect-ratio:720/228}
  }

  /* Recap: approved 08-recap.png composition. Keep original artwork and actual controls. */
  body[data-screen="lesson"][data-stage="7"] #view>h1{
    display:flex;align-items:center;justify-content:space-between;
    font-size:clamp(18px,5.1vw,25px);line-height:1.12;text-shadow:0 2px 2px #4e210b;
  }
  body[data-screen="lesson"][data-stage="7"] #view>h1::before{
    content:'';flex:none;width:clamp(26px,8vw,36px);aspect-ratio:1;border-radius:50%;
    background:url('./docs/design-lock/references/hsk2-v1-part-02/08-recap.png') no-repeat 3.5% 13.9%;
    background-size:672.14% 1194.29%;
  }
  body[data-stage="7"] .recap-topic>span:first-child,
  body[data-stage="7"] .recap-topic>span:last-child{
    padding:4px 8px;border:1px solid #ffc96a;border-radius:999px;
    box-shadow:inset 0 1px #fff3cc,0 1px 3px #8f4b1544;white-space:nowrap;
  }
  body[data-stage="7"] .recap-topic>span:first-child{
    background:linear-gradient(#c17a27,#713500);color:#fff8df;
  }
  body[data-stage="7"] .recap-topic>span:last-child{
    background:linear-gradient(#fffdf1,#ffdfa4);color:#672b12;
  }
  body[data-stage="7"] .recap-story>.cardline>.zh{font-weight:850}
  body[data-stage="7"] .recap-story>.cardline>.py{
    background:linear-gradient(90deg,#f6f7ce,#dbe79a,#f6f7ce);font-weight:750;
  }
  body[data-stage="7"] .recap-story>.cardline>div:last-child:not(.zh):not(.py){
    border:1px solid #e6b45e;border-radius:999px;background:linear-gradient(#fffaf0,#ffdeb0);
    padding:4px 7px;font-size:clamp(14px,4vw,18px);font-weight:750;color:#672b12;line-height:1.18;
  }
  body[data-stage="7"] .recap-actions>details>summary::before{box-shadow:1px 0 0 #b77632}
  body[data-screen="lesson"][data-stage="7"] .nav{
    grid-template-columns:minmax(0,1fr) minmax(0,1.8fr);grid-template-areas:"back progress" "finish finish";
  }
  body[data-screen="lesson"][data-stage="7"] .nav>button:first-child{grid-area:back}
  body[data-screen="lesson"][data-stage="7"] .nav>.recap-progress{grid-area:progress}
  body[data-screen="lesson"][data-stage="7"] .nav>button.green{
    grid-area:finish;display:flex;align-items:center;justify-content:center;gap:8px;
    color:#fff9e6;font-weight:900;text-shadow:0 2px 2px #235508;
  }
  body[data-screen="lesson"][data-stage="7"] .nav>button.green::before{
    content:'';width:30px;aspect-ratio:1;flex:none;border-radius:5px;
    background:url('./docs/design-lock/references/hsk2-v1-part-02/08-recap.png') no-repeat 19.2% 98.2%;
    background-size:871.3% 1548.1%;
  }
  @media(min-height:720px){
    body[data-stage="7"] .recap-scene{border-radius:8px}
    body[data-stage="7"] .recap-actions>details>summary::before{margin-right:12px}
  }
  @media(max-height:719px){
    body[data-stage="7"] .recap-story>.cardline>div:last-child:not(.zh):not(.py){padding:2px 5px}
    body[data-screen="lesson"][data-stage="7"] .nav>button.green::before{width:24px}
  }
  `;
      const topic=el('div','','recap-topic');
      const topicText=el('span');
      const topicChinese=el('strong',question[0]);topicChinese.lang='zh-Hans';
      topicText.append(topicChinese,el('small',question[1]));
      topic.append(el('span','Урок '+lesson.number),topicText,el('span',lesson.title[2]));
      originalLessonTopic(topic,'02','08-recap.png',[0,104,941,116]);
      view.insertBefore(topic,title);
      const recapBadge=el('span','8/8','recap-stage');
      recapBadge.setAttribute('aria-label','Этап 8 из 8');
      title.append(recapBadge);
      const scene=el('div','','recap-scene');
      // Illustration from the exact stored reference, excluding the example story and fake buttons.
      scene.append(streetReferenceArt('recap-scene','approved-crop'));
      const summary=el('section','','recap-story');
      const storyHeading=el('h2','Моя история');
      summary.append(storyHeading);
      const recap=challengeRecap.length?challengeRecap:callRecap;
      if(recap.length){
        const lines=recap.map(x=>[x.zh,x.py,x.ru]);
        summary.append(el('p',challengeRecap.length?'По ответу в Street Challenge':'По ответам в звонке','sub'));
        summary.append(phrase([lines.map(x=>x[0]).join(' '),lines.map(x=>x[1]).join(' '),lines.map(x=>x[2]).join(' ')]));
        const status=statusLine(),play=playControl(lines,'Прослушать историю',status);
        if(play){
          const storyHeader=el('div','','recap-story-header');
          storyHeading.replaceWith(storyHeader);
          const playArt=approvedCrop('02','08-recap.png',[39,763,125,124]);playArt.classList.add('recap-native-speaker');play.replaceChildren(playArt);
          play.setAttribute('aria-label','Прослушать историю');
          storyHeader.append(storyHeading,play);
          summary.append(status);
        }else summary.append(el('p','Озвучка истории пока недоступна.','sub'));
        // Do not mix possibly contradictory statements from different exercises.
        if(challengeRecap.length&&callRecap.length)summary.append(details('История из звонка',...callRecap.map(x=>phrase([x.zh,x.py,x.ru]))));
      }else{
        summary.classList.add('recap-story-example');
        storyHeading.textContent='Пример моей истории';
        const lines=lesson.storyExample;
        const exampleLine=phrase(lines[0].map((_,index)=>lines.map(line=>line[index]).join(' ')));
        const status=statusLine();
        const listen=playControl(lines,'Прослушать пример истории',status);
        if(listen){
          const art=approvedCrop('02','08-recap.png',[39,763,125,124]);
          art.classList.add('recap-native-speaker');
          listen.replaceChildren(art);listen.classList.add('recap-example-play');
          listen.setAttribute('aria-label','Прослушать пример истории');exampleLine.prepend(listen);
        }
        summary.append(exampleLine,el('p','Пока нет подтверждённых ответов для рассказа.','sub'),status);
      }
      view.append(style,scene,summary);
      const storyBox = details('Записать свою историю');
      if (story) {
        const player = el('audio');
        player.controls = true;
        player.src = story;
        storyBox.append(player, button('Удалить запись', () => {
          if (persist(recordingKey, null)) { story = null; render(); }
        }));
      } else {
        storyBox.append(el('p', (lesson.number===2?'Расскажи о себе. ':'Расскажи, как дела. ')+'Запись сохранится на этом устройстве только после нажатия «Сохранить».'));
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
      if(lessonOneCallLanguageControls && recapPage){
        const errors=answerHistory.filter(entry=>!entry.accepted).slice(-3).reverse().map(entry=>entry.text+' — '+entry.feedback);
        if(!errors.length)errors.push('Нет ответов, которые нужно пересмотреть.');
        const progressRows=[
          {label:'Письмо иероглифов',value:result.written.length+'/'+lesson.writing.length,done:result.written.length===lesson.writing.length},
          {label:'Аудирование',value:listeningCompleted.length||!result.listening?listeningCompleted.length+'/'+listeningExercises.length:'Есть сохранённый результат',done:listeningCompleted.length===listeningExercises.length},
          {label:'Диалог',value:result.said?'Ответ подтверждён':'Ожидает выполнения',done:result.said},
          {label:'Конструктор',value:(result.builder?.total??0)+'/'+lesson.builder.tasks.length,done:result.builder?.total===lesson.builder.tasks.length},
          {label:'Street Challenge',value:result.mission?'Выполнен':'Ожидает выполнения',done:result.mission}
        ];
        const pages=['errors','progress','summary','results'];
        const current=pages.indexOf(recapPage);
        const checks=progressRows.length;
        const completed=progressRows.filter(row=>row.done).length;
        const change=page=>{recapPage=page;render()};
        nav.replaceChildren();
        mountPurpleResults(view,{kind:recapPage,rows:recapPage==='errors'?errors:progressRows,
          completed,checks,
          back:()=>change(pages[current-1]??''),next:()=>current===3?go(-1):change(pages[current+1])});
        return;
      }
      const errorPanel=details('Разбор ошибок',el('p','Подтверждённые языковые ошибки не оценивались. Оценка тонов пока недоступна.'));
      if(challengeResult?.unknown.length)errorPanel.append(el('p','Часть ответа не удалось уверенно понять. Это не доказанная языковая ошибка.'));
      const reviewPanel=details('Что повторить');
      if(lessonOneCallLanguageControls && answerHistory.length){
        const answers=details('Последние ответы');
        for(const entry of answerHistory.slice(-5).reverse()){
          const item=el('p',entry.text+' — '+entry.feedback);
          answers.append(item);
        }
        reviewPanel.append(answers);
      }
      const review=[];
      if(!result.listening)review.push(question);
      if(!challengeResult?.mood)review.push(clipLine);
      if(!challengeResult?.reciprocal)review.push(lesson.reciprocalPrompt);
      if(!review.length)review.push(question);
      reviewPanel.append(...review.map(x=>phrase(x)));
      const progressPanel=details('Мой прогресс',
        el('p',result.listening?'Аудирование: выполнено':'Аудирование: повторить'),
        el('p',callRecap.length?'Звонок: есть подтверждённые ответы':'Звонок: нет подтверждённых ответов в текущем проходе'),
        el('p',challengeResult?(challengeResult.complete?(challengeWasAssisted?'Street Challenge: выполнен с подсказкой':'Street Challenge: выполнен самостоятельно'):'Street Challenge: не завершён'):(result.mission?'Street Challenge: ранее выполнен':'Street Challenge: нет попытки')),
        el('p',result.builder?'Конструктор: '+result.builder.total+'; самостоятельно: '+result.builder.independent:'Конструктор: нет сохранённого результата'),
        el('p','Иероглифы: '+result.written.length+'/3'),
        storyBox);
      const panels=el('div','','recap-actions');
      for(const [panel,rect] of [[errorPanel,[119,1056,105,98]],[reviewPanel,[113,1182,105,95]],[progressPanel,[118,1303,101,88]]]){
        const summary=panel.querySelector('summary');summary.removeAttribute('data-symbol');const icon=approvedCrop('02','08-recap.png',rect);icon.classList.add('recap-native-icon');summary.prepend(icon);
        panel.setAttribute('name','street-recap-details');
        panel.addEventListener('toggle',()=>{if(panel.open)for(const other of panels.querySelectorAll('details'))if(other!==panel)other.open=false});
        panels.append(panel);
      }
      style.textContent+=`
  body[data-stage="7"] #view .recap-story{position:relative;isolation:isolate;border:3px double #e4b46c;box-shadow:inset 0 0 0 2px #fff7df,0 3px 4px #8f4b1544}
  body[data-stage="7"] #view .recap-story-header button:has(.recap-native-speaker){padding:0;background:none;box-shadow:none;border:0;border-radius:50%;overflow:hidden}
  body[data-stage="7"] #view .recap-native-speaker{display:block;width:100%;height:100%;max-height:44px}
  body[data-stage="7"] #view .recap-actions>details>summary::before{display:none!important}
  body[data-stage="7"] #view .recap-native-icon{width:clamp(26px,8vw,33px);height:30px;flex:none;margin-right:8px;padding-right:4px;border-right:1px solid #b77632}
  body[data-stage="7"] #view .recap-actions>details{border:2px solid #fff0c4;box-shadow:inset 0 0 0 1px #c38949,inset 0 2px 3px #fffbee,0 3px 4px #8f4b1544}
  body[data-screen="lesson"][data-stage="7"] main .nav>button.green{background:linear-gradient(#a7ec29 0%,#57b411 13%,#247606 49%,#104403 88%,#41930c);border-color:#f5dc8a;box-shadow:inset 0 0 0 1px #83d421,inset 0 2px 5px #f0ffb3,0 3px 4px #71400b88}
  @media(max-height:700px){body[data-stage="7"] #view .recap-native-icon{width:26px;height:26px;margin-right:5px}}
  `;
      const recapSides=el('div','','recap-native-sides');recapSides.setAttribute('aria-hidden','true');
      const left=approvedCrop('02','08-recap.png',[0,1047,59,352]),right=approvedCrop('02','08-recap.png',[880,1047,61,352]);left.classList.add('recap-side-left');right.classList.add('recap-side-right');recapSides.append(left,right);panels.prepend(recapSides);
      style.textContent+=`
  body[data-stage="7"] #view .recap-actions{position:relative;isolation:isolate;padding-inline:clamp(7px,3vw,12px)}
  body[data-stage="7"] #view .recap-native-sides{position:absolute;inset:0;pointer-events:none;z-index:-1}
  body[data-stage="7"] #view .recap-native-sides svg{position:absolute;height:100%;width:clamp(12px,4vw,18px)}
  body[data-stage="7"] #view .recap-side-left{left:0;top:0}
  body[data-stage="7"] #view .recap-side-right{right:0;top:0}
  body[data-stage="7"] #view .recap-actions>details>summary{font-size:clamp(16px,4.7vw,21px);font-weight:850}
  body[data-stage="7"] #view .recap-actions>details>summary::after{font-weight:900;color:#713507}
  body[data-stage="7"] #view .recap-story-header{position:relative}
  body[data-stage="7"] #view .recap-story-header h2{color:#fff9dd;text-shadow:0 1px 2px #315800}
  body[data-stage="7"] #view .recap-story{background:radial-gradient(ellipse at 50% 30%,#fffdf1,#ffdfa5)}
  @media(max-height:700px){body[data-stage="7"] #view .recap-actions>details>summary{font-size:16px}}
  `;
      style.textContent+=`
  /* CI 375 visual audit: typography follows the reference, not the
     previous compact desktop labels. Preserve live accordion content. */
  @media(min-height:701px) and (max-width:899px){
   body[data-screen="lesson"][data-stage="7"] main #view .recap-actions>details>summary{font-size:clamp(17px,5.3vw,23px);line-height:1.12;padding-block:4px}
   body[data-screen="lesson"][data-stage="7"] main #view .recap-native-icon{width:clamp(31px,9vw,39px);height:30px}
   body[data-screen="lesson"][data-stage="7"] main #view .recap-story .zh{font-size:clamp(27px,7.7vw,35px);line-height:1.15}
   body[data-screen="lesson"][data-stage="7"] main #view .recap-story-header h2{font-size:clamp(16px,4.7vw,21px)}
   body[data-screen="lesson"][data-stage="7"] main .nav>button.green{font-size:clamp(20px,5.9vw,26px)}
  }
  `;
      view.append(panels);
      const recapProgress=progressMarker({current:8,total:8,className:'recap-progress',dotsClass:'recap-progress-dots'});
      nav.append(recapProgress,button('Завершить урок',()=>{persist(lessonKey,result);if(lessonOneCallLanguageControls){recapPage='errors';render()}else go(-1)},'green'));
    }
  }

  document.getElementById('home').onclick = () => go(-1);
  render();
  return {go, openLessonCall};
}
