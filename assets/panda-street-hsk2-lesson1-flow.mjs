import {createLessonConversation, OPEN} from './panda-street-hsk2-dialogue-v1.mjs';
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
const lookupLessonAudio = text => lookupApprovedStreetMaleMp3(text, lessonAudio, {allowUserReviewed: true});
const stages = ['Услышь разговор', 'Вопрос и три ответа', 'Проверь себя на слух', 'Повтори за Пандой', 'Собери свой ответ', 'Ответь Панде', 'Поговори с Пандой', 'Твой итог'];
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
let story = load(recordingKey, null);
let result = {listening: Boolean(saved.listening), said: Boolean(saved.said), mission: Boolean(saved.mission)};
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
function stopAudio() {
  if (playing) playing.pause();
  playing = null;
}
function playClips(lines, status, done = () => {}, rate = 1) {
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

function speech(field, status) {
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Recognition) return null;
  const control = button('Говорить', () => {
    const recognizer = new Recognition();
    const version = screenVersion;
    recognizer.lang = 'zh-CN';
    recognizer.onresult = event => {
      if (version !== screenVersion) return;
      field.value = event.results[0][0].transcript;
      status.textContent = 'Проверь текст и отправь ответ.';
    };
    recognizer.onerror = () => { if (version === screenVersion) status.textContent = 'Речь не удалось распознать. Повтори или напиши ответ.'; };
    recognizer.onend = () => { if (version === screenVersion) control.disabled = false; };
    dispose.push(() => { try { recognizer.abort(); } catch {} });
    try {
      recognizer.start();
      control.disabled = true;
      status.textContent = 'Слушаю…';
    } catch { status.textContent = 'Микрофон недоступен. Напиши ответ.'; }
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
const normalize = raw => raw.trim().replace(/有点儿/g, '有点').replace(/^(还行吧|还好)[，,]\s*(?=(?:我)?有点[忙累])/, '');
function acceptReply(state, raw) {
  const reply = state.engine.reply(normalize(raw));
  if (reply.accepted && (reply.kind === 'answer' || reply.kind === 'end' && reply.message)) state.answers++;
  state.last = reply;
  return reply;
}
function dialog(host, state, isMission) {
  const prompt = state.engine.getState().prompt;
  const current = [prompt.zh, prompt.py, prompt.ru];
  const status = statusLine();
  host.append(phrase(current, 'Панда'));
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
      else go(6);
    } else render();
  }, 'primary');
  const speak = speech(field, status);
  const audio = playControl([current], 'Послушать Панду', status);
  if (audio) host.append(audio);
  const help = prompt === OPEN ? '还行吧 · 有点儿忙 · 有点儿累'
    : {'你在忙什么呢？':'工作很忙 · 在上班', '为什么有点累？':'工作很忙 · 在工作',
      '最近有什么好事吗？':'还不错 · 最近很好', '最近工作怎么样？':'工作很忙 · 还行',
      '你想休息一下吗？':'想休息 · 不想休息'}[prompt.zh] || 'Можно ответить коротко.';
  host.append(field, group(...(speak ? [speak, send] : [send])), status, details('Что можно ответить?', el('p', help)));
}

function go(next) {
  step = next;
  writing = false;
  if (step === -1) {
    selected = [];
    practice = newPractice();
    mission = newPractice();
  }
  render();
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
  document.getElementById('counter').textContent = step < 0 ? 'УРОК 1' : (step + 1) + ' / 8';
  const progress = document.getElementById('progress');
  progress.setAttribute('aria-valuenow', String(step + 1));
  progress.firstChild.style.width = ((step + 1) / 8 * 100) + '%';
  const title = el('h1', step < 0 ? 'Как дела в последнее время?' : stages[step]);
  title.tabIndex = -1;
  view.append(title);
  if (step < 0) {
    view.append(phrase(question), el('p', 'Научись спрашивать, как дела, и рассказывать о себе одной фразой.'));
    nav.append(button('Начать урок', () => go(0), 'primary'));
    return;
  }
  nav.append(button('Назад', () => go(step - 1)));
  function next(label = 'Далее') { nav.append(button(label, () => go(step === 7 ? -1 : step + 1), 'primary')); }

  if (step === 0) {
    const status = statusLine();
    const play = playControl([question, sceneReply], 'Послушать сцену', status);
    const script = details('Показать реплики', phrase(question, 'Панда'), phrase(sceneReply, 'Знакомый'));
    if (!play) script.open = true;
    view.append(el('p', 'Панда встретила знакомого. Как она спрашивает о его делах?'));
    if (play) view.append(play, status);
    else view.append(el('p', 'Запись сцены пока недоступна. Прочитай реплики.', 'sub'));
    view.append(script);
    next('Разобрать реплики');
  }
  if (step === 1) {
    if (writing) {
      const host = el('section', '', 'writing');
      view.append(host);
      dispose.push(mountWriting(host, {
        entries: [['忙', 'máng', 6], ['累', 'lèi', 11], ['近', 'jìn', 7]],
        onComplete: () => {}, onBack: () => { writing = false; render(); }
      }));
      return;
    }
    view.append(...[question, normal, busy, tired].map(item => phrase(item)));
    const ref = details('Разбор слов и произношения',
      phrase(['忙死了！', 'Máng sǐ le!', 'Дел просто завал!']),
      el('p', '死 (sǐ) означает «умирать». После 忙 оно усиливает эмоцию.'),
      phrase(['有点儿 · 一会儿', 'yǒudiǎnr · yíhuìr', 'немного · немного / скоро']),
      el('p', 'При эризации r присоединяется к предыдущему слогу.'),
      button('Письмо: 忙 · 累 · 近', () => { writing = true; render(); }));
    view.append(ref);
    next('Проверить понимание');
  }
  if (step === 2) {
    const status = statusLine();
    const choices = el('section', '', 'panel');
    const full = audioAvailable([question, sceneReply]);
    const item = full ? sceneReply : clipLine;
    let heard = false;
    let revealed = false;
    const transcript = details('Показать текст', phrase(item));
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
    if (play) view.append(group(play, slow));
    else view.append(el('p', 'Открой текст и проверь смысл фразы.'));
    [options[2], options[0], options[1]].forEach(option => {
      const choice = button(option, () => {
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
    view.append(phrase(question));
    const play = playControl([question], 'Слушать эталон', status);
    if (play) view.append(play);
    else view.append(el('p', 'Запись вопроса пока недоступна. Произнеси фразу по пиньиню.', 'sub'));
    view.append(status, el('p', 'zěn часто звучит низко, me коротко и легко, yàng произносится с чётким падением.'));
    recorder(view);
    next('Собрать ответ');
  }
  if (step === 4) {
    const target = ['我', '有点儿', '忙'];
    const status = statusLine();
    const slots = el('p', selected.join(' ') || 'Выбранные слова появятся здесь.', 'panel');
    const tiles = el('div', '', 'tiles');
    for (const word of ['忙', '我', '有点儿']) {
      const tile = button(word, () => {
        if (target[selected.length] !== word) { status.textContent = 'Попробуй другое слово.'; return; }
        selected.push(word);
        render();
      });
      tile.lang = 'zh-Hans';
      tile.disabled = selected.includes(word);
      tiles.append(tile);
    }
    view.append(el('p', '«Я немного занят». Нажимай на слова по порядку.'), slots, tiles, status);
    if (selected.length) view.append(button('Сбросить', () => { selected = []; render(); }));
    if (selected.length === target.length) {
      view.append(phrase(assembly), el('p', 'Произнеси фразу вслух.'));
      next('Ответить Панде');
    }
  }
  if (step === 5) { dialog(view, practice, false); next('К самостоятельному разговору'); }
  if (step === 6) {
    dialog(view, mission, true);
    nav.append(button('Завершить разговор', () => go(7), 'primary'));
  }
  if (step === 7) {
    view.append(
      el('p', result.listening ? 'Узнал ответ на слух.' : 'Аудирование можно повторить.'),
      el('p', result.said || result.mission ? 'Сам ответил, как у тебя дела.' : 'Попробуй ответить Панде в диалоге.'),
      phrase(question, 'Фраза для повторения')
    );
    const storyBox = details('Моя история');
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
    view.append(storyBox);
    next('Завершить урок');
  }
}

document.getElementById('home').onclick = () => go(-1);
render();
