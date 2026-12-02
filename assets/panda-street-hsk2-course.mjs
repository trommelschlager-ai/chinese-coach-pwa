// Written practice with exact, owner-approved Street call reactions only.
import './panda-street-voice-v20261125.js';
const lessons = [
  ['О себе', '你叫什么名字？', 'Nǐ jiào shénme míngzi?', 'Как тебя зовут?', '我叫米沙。', 'Wǒ jiào Mǐshā.', 'Меня зовут Миша.', ['我', '叫', '米沙']],
  ['Личные вопросы', '你哪年的？', 'Nǐ nǎ nián de?', 'Ты какого года рождения?', '我八二年的。', 'Wǒ bā èr nián de.', 'Я 82-го года.', ['我', '八二年', '的'],
    ['哦，知道了。', 'Ó, zhīdào le.', 'О, понятно.']],
  ['Работа и учёба', '你在哪儿工作？', 'Nǐ zài nǎr gōngzuò?', 'Где ты работаешь?', '我在公司工作。', 'Wǒ zài gōngsī gōngzuò.', 'Я работаю в компании.', ['我', '在公司', '工作']],
  ['Увлечения', '你喜欢做什么？', 'Nǐ xǐhuan zuò shénme?', 'Что ты любишь делать?', '我喜欢听音乐。', 'Wǒ xǐhuan tīng yīnyuè.', 'Я люблю слушать музыку.', ['我', '喜欢', '听音乐']],
  ['Друзья', '你周末跟谁见面？', 'Nǐ zhōumò gēn shéi jiànmiàn?', 'С кем ты встречаешься на выходных?', '我跟朋友见面。', 'Wǒ gēn péngyou jiànmiàn.', 'Я встречаюсь с другом.', ['我', '跟朋友', '见面']],
  ['Что было вчера', '你昨天做了什么？', 'Nǐ zuótiān zuò le shénme?', 'Что ты делал вчера?', '我昨天看电影了。', 'Wǒ zuótiān kàn diànyǐng le.', 'Я вчера смотрел фильм.', ['我', '昨天', '看电影了']],
  ['Планы', '你明天想做什么？', 'Nǐ míngtiān xiǎng zuò shénme?', 'Что ты хочешь сделать завтра?', '我明天想去公园。', 'Wǒ míngtiān xiǎng qù gōngyuán.', 'Завтра я хочу пойти в парк.', ['我', '明天', '想去公园']],
  ['В магазине', '你想买什么？', 'Nǐ xiǎng mǎi shénme?', 'Что ты хочешь купить?', '我想买一件衣服。', 'Wǒ xiǎng mǎi yí jiàn yīfu.', 'Я хочу купить одну вещь из одежды.', ['我', '想买', '一件衣服']],
  ['Самочувствие', '你怎么了？', 'Nǐ zěnme le?', 'Что с тобой?', '我有点儿头疼。', 'Wǒ yǒudiǎnr tóuténg.', 'У меня немного болит голова.', ['我', '有点儿', '头疼']],
  ['Отношения', '你常给家人打电话吗？', 'Nǐ cháng gěi jiārén dǎ diànhuà ma?', 'Ты часто звонишь родным?', '我常给妈妈打电话。', 'Wǒ cháng gěi māma dǎ diànhuà.', 'Я часто звоню маме.', ['我', '常给妈妈', '打电话']]
];

// Lesson 2 uses short spoken turns. Practice with invented details.
const introduction = [
  lessons[0],
  ['Страна', '你来自哪里？', 'Nǐ láizì nǎlǐ?', 'Ты откуда?', '我来自俄罗斯。', 'Wǒ láizì Éluósī.', 'Я из России.', ['我', '来自', '俄罗斯']],
  ['Город', '你现在住在哪里？', 'Nǐ xiànzài zhù zài nǎlǐ?', 'Где ты сейчас живёшь?', '我现在住在莫斯科。', 'Wǒ xiànzài zhù zài Mòsīkē.', 'Я сейчас живу в Москве.', ['我', '现在', '住在', '莫斯科']],
  ['Работа', ...lessons[2].slice(1)],
  ['Увлечения', '你的爱好是什么？', 'Nǐ de àihào shì shénme?', 'Какое у тебя хобби?', '我的爱好是听音乐。', 'Wǒ de àihào shì tīng yīnyuè.', 'Моё хобби — слушать музыку.', ['我的爱好', '是', '听音乐']]
];

const personalQuestions = [
  lessons[1],
  ['Возраст', '你多大了？', 'Nǐ duō dà le?', 'Сколько тебе лет?', '我四十四岁。', 'Wǒ sìshísì suì.', 'Мне 44 года.', ['我', '四十四', '岁']],
  ['Девушка', '你有女朋友吗？', 'Nǐ yǒu nǚpéngyou ma?', 'У тебя есть девушка?', '我没有女朋友。', 'Wǒ méiyǒu nǚpéngyou.', 'У меня нет девушки.', ['我', '没有', '女朋友']],
  ['Парень', '你有男朋友吗？', 'Nǐ yǒu nánpéngyou ma?', 'У тебя есть парень?', '我没有男朋友。', 'Wǒ méiyǒu nánpéngyou.', 'У меня нет парня.', ['我', '没有', '男朋友']],
  ['Заработок', '你一个月赚多少钱？', 'Nǐ yí ge yuè zhuàn duōshao qián?', 'Сколько ты зарабатываешь в месяц?', '我不想说。', 'Wǒ bù xiǎng shuō.', 'Я не хочу говорить.', ['我', '不想', '说']]
];

const view = document.querySelector('#view');
const nav = document.querySelector('#nav');

function element(tag, text, className = '') {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = text;
  return node;
}

function button(label, action, className = '') {
  const control = element('button', label, className);
  control.type = 'button';
  control.addEventListener('click', action);
  return control;
}

const callInvitation = new Audio('./assets/panda-street-male-voice-v1/03.mp3');
callInvitation.preload = 'none';
const callReactions = Object.freeze([
  ['喂？', 'Wéi?', 'Алло?'],
  ['喂，最近怎么样？', 'Wéi, zuìjìn zěnmeyàng?', 'Алло, как дела в последнее время?'],
  ['嗯……', 'Ńg…', 'Хм…'],
  ['啊，明白了。', 'À, míngbai le.', 'А, понял.'],
  ['哦，原来这样。', 'Ó, yuánlái zhèyàng.', 'А, вот как.'],
  ['好，继续。', 'Hǎo, jìxù.', 'Хорошо, продолжай.'],
  ['那为什么呢？', 'Nà wèishénme ne?', 'А почему?'],
  ['那你晚上做什么？', 'Nà nǐ wǎnshang zuò shénme?', 'А что ты делаешь вечером?'],
  ['怎么了？', 'Zěnme le?', 'Что случилось?'],
  ['听得到吗？', 'Tīng de dào ma?', 'Меня слышно?'],
  ['不会也没关系。', 'Bú huì yě méi guānxi.', 'Ничего страшного, если не умеешь.'],
  ['你可以说：还行。', 'Nǐ kěyǐ shuō: hái xíng.', 'Можешь сказать: нормально.'],
  ['你可以说：我有点累。', 'Nǐ kěyǐ shuō: wǒ yǒudiǎn lèi.', 'Можешь сказать: я немного устал.'],
  ['那我换一个问题。', 'Nà wǒ huàn yí ge wèntí.', 'Тогда задам другой вопрос.'],
  ['再说一遍。', 'Zài shuō yí biàn.', 'Скажи ещё раз.']
]);
let reactionAudio = null;
function stopCallAudio() {
  callInvitation.pause();
  if (reactionAudio) { reactionAudio.pause(); reactionAudio = null; }
}
function exactReaction(text) {
  const clip = globalThis.PandaStreetVoiceV20261125?.lookup(text, 'male');
  return clip?.src?.startsWith('./assets/panda-street-audio/hsk2-pack01-20261202/') ? clip : null;
}
async function playReaction(text, feedback) {
  const clip = exactReaction(text);
  stopCallAudio();
  if (!clip) { feedback.textContent = 'Для этой реплики записи нет.'; return; }
  const audio = new Audio(clip.src);
  reactionAudio = audio;
  const fail = () => {
    if (reactionAudio === audio && feedback.isConnected) feedback.textContent = 'Не удалось воспроизвести запись. Можно продолжить по тексту.';
  };
  feedback.textContent = '';
  audio.onerror = fail;
  try { await audio.play(); } catch { fail(); }
}
function reactionCard(line, autoplay = false) {
  const card = phrase(...line);
  const feedback = status();
  if (exactReaction(line[0])) {
    card.append(button('Слушать Панду', () => playReaction(line[0], feedback)), feedback);
    if (autoplay) {
      // The caller appends the card synchronously in the same click event.
      void playReaction(line[0], feedback);
    }
  } else card.append(element('p', 'Озвучка недоступна.', 'sub'));
  return card;
}
function reactionLibrary() {
  const panel = element('details', '', 'panel');
  panel.append(element('summary', 'Разговорные реплики · 15'));
  const select = element('select', '');
  select.setAttribute('aria-label', 'Разговорная реплика');
  callReactions.forEach((line, i) => {
    const option = element('option', line[0]);
    option.value = String(i);
    select.append(option);
  });
  const result = element('div', '', 'panel');
  const refresh = () => { stopCallAudio(); result.replaceChildren(reactionCard(callReactions[Number(select.value)])); };
  select.addEventListener('change', refresh);
  panel.addEventListener('toggle', () => { if (!panel.open) stopCallAudio(); });
  panel.append(select, result);
  result.append(reactionCard(callReactions[0]));
  return panel;
}

function heading(title, scene = '') {
  view.dataset.scene = scene;
  stopCallAudio();
  stopListening();
  stopListening = () => {};
  view.replaceChildren();
  nav.replaceChildren();
  const heading = element('h1', title);
  heading.id = 'heading';
  heading.tabIndex = -1;
  view.append(heading);
  heading.focus();
}

view.addEventListener('copy', event => {
  if (!event.target.closest('textarea')) event.preventDefault();
});
view.addEventListener('selectstart', event => {
  if (!event.target.closest('textarea')) event.preventDefault();
});

function answerField(feedback) {
  const input = element('textarea', '');
  input.rows = 2;
  input.setAttribute('aria-label', 'Ответ по-китайски');
  const blockInsertion = event => {
    event.preventDefault();
    feedback.textContent = 'Напиши ответ сам или нажми «Говорить».';
  };
  input.addEventListener('paste', blockInsertion);
  input.addEventListener('drop', blockInsertion);
  input.addEventListener('beforeinput', event => {
    if (['insertFromPaste', 'insertFromPasteAsQuotation', 'insertFromDrop'].includes(event.inputType)) {
      blockInsertion(event);
    }
  });
  return input;
}

function phrase(zh, py, ru) {
  const card = element('section', '', 'panel cardline');
  const hanzi = element('p', zh, 'zh');
  hanzi.lang = 'zh-Hans';
  card.append(hanzi, element('p', py, 'py'), element('p', ru));
  card.style.userSelect = 'none';
  card.style.webkitUserSelect = 'none';
  card.style.webkitTouchCallout = 'none';
  return card;
}

function status() {
  const message = element('p', '', 'result');
  message.setAttribute('role', 'status');
  return message;
}

function showMap() {
  heading('Уроки Panda Street', 'catalogue');
  const grid = element('div', '', 'grid');
  lessons.forEach((lesson, index) => {
    grid.append(button((index + 1) + '. ' + lesson[0], () => lessonTopics(index) ? showTopics(index) : showLesson(index, 0), 'tile'));
  });
  const back = element('a', 'К меню HSK 2', 'btn');
  back.href = './hsk2-start.html#map';
  nav.append(back);
  view.append(grid);
}

const courseTopics = [
  introduction,
  personalQuestions,
  [lessons[2],
    ["Учёба","你在哪儿学习？","Nǐ zài nǎr xuéxí?","Где ты учишься?","我在大学学习。","Wǒ zài dàxué xuéxí.","Я учусь в университете.",["我","在大学","学习"]],
    ["Китайский","你学什么？","Nǐ xué shénme?","Что ты изучаешь?","我在学中文。","Wǒ zài xué Zhōngwén.","Я учу китайский.",["我","在学","中文"]]
  ],
  [lessons[3],
    ["Спорт","你喜欢什么运动？","Nǐ xǐhuan shénme yùndòng?","Какой спорт ты любишь?","我喜欢跑步。","Wǒ xǐhuan pǎobù.","Я люблю бегать.",["我","喜欢","跑步"]],
    ["Кино","你常看电影吗？","Nǐ cháng kàn diànyǐng ma?","Ты часто смотришь фильмы?","我常看电影。","Wǒ cháng kàn diànyǐng.","Я часто смотрю фильмы.",["我","常","看电影"]]
  ],
  [lessons[4],
    ["Место встречи","我们在哪儿见面？","Wǒmen zài nǎr jiànmiàn?","Где встретимся?","我们在公园见面吧。","Wǒmen zài gōngyuán jiànmiàn ba.","Давай встретимся в парке.",["我们","在公园","见面吧"]],
    ["Время встречи","我们几点见面？","Wǒmen jǐ diǎn jiànmiàn?","Во сколько встретимся?","我们三点见面吧。","Wǒmen sān diǎn jiànmiàn ba.","Давай встретимся в три.",["我们","三点","见面吧"]]
  ],
  [lessons[5],
    ["Куда ходил","你昨天去哪儿了？","Nǐ zuótiān qù nǎr le?","Куда ты ходил вчера?","我昨天去超市了。","Wǒ zuótiān qù chāoshì le.","Я вчера ходил в супермаркет.",["我","昨天","去超市了"]],
    ["Ужин","你昨晚吃了什么？","Nǐ zuówǎn chī le shénme?","Что ты ел вчера вечером?","我昨晚吃面条了。","Wǒ zuówǎn chī miàntiáo le.","Вчера вечером я ел лапшу.",["我","昨晚","吃面条了"]]
  ],
  [lessons[6],
    ["Когда","你打算几点出门？","Nǐ dǎsuàn jǐ diǎn chūmén?","Во сколько собираешься выйти?","我打算九点出门。","Wǒ dǎsuàn jiǔ diǎn chūmén.","Я собираюсь выйти в девять.",["我","打算","九点出门"]],
    ["С кем","你想跟谁一起去？","Nǐ xiǎng gēn shéi yìqǐ qù?","С кем хочешь пойти?","我想跟朋友一起去。","Wǒ xiǎng gēn péngyou yìqǐ qù.","Я хочу пойти с другом.",["我想","跟朋友","一起去"]]
  ],
  [lessons[7],
    ["Примерка","你想试试吗？","Nǐ xiǎng shìshi ma?","Хочешь примерить?","我想试试这件。","Wǒ xiǎng shìshi zhè jiàn.","Я хочу примерить вот эту вещь.",["我","想试试","这件"]],
    ["Цена","这件衣服多少钱？","Zhè jiàn yīfu duōshao qián?","Сколько стоит эта вещь?","这件衣服一百块。","Zhè jiàn yīfu yì bǎi kuài.","Эта вещь стоит сто юаней.",["这件衣服","一百","块"]]
  ],
  [lessons[8],
    ["Сон","你昨晚睡得怎么样？","Nǐ zuówǎn shuì de zěnmeyàng?","Как ты спал прошлой ночью?","我昨晚没睡好。","Wǒ zuówǎn méi shuì hǎo.","Я прошлой ночью плохо спал.",["我","昨晚","没睡好"]],
    ["Отдых","你想休息一下吗？","Nǐ xiǎng xiūxi yíxià ma?","Хочешь немного отдохнуть?","我想休息一下。","Wǒ xiǎng xiūxi yíxià.","Я хочу немного отдохнуть.",["我","想","休息一下"]]
  ],
  [lessons[9],
    ["Переписка","你常给朋友发消息吗？","Nǐ cháng gěi péngyou fā xiāoxi ma?","Ты часто пишешь друзьям?","我常给朋友发消息。","Wǒ cháng gěi péngyou fā xiāoxi.","Я часто пишу друзьям.",["我","常给朋友","发消息"]],
    ["Поддержка","你想跟朋友聊聊吗？","Nǐ xiǎng gēn péngyou liáoliao ma?","Хочешь поговорить с другом?","我想跟朋友聊聊。","Wǒ xiǎng gēn péngyou liáoliao.","Я хочу поговорить с другом.",["我想","跟朋友","聊聊"]]
  ]
];

function lessonTopics(index) {
  return courseTopics[index];
}

function cafeScene() {
  const scene = element('div', '', 'street-cafe');
  scene.setAttribute('role', 'img');
  scene.setAttribute('aria-label', 'Панда в золотых очках в шанхайском кафе');
  return scene;
}

function sceneWithDialogue(dialogue) {
  const scene = element('section', '', 'street-dialogue-scene');
  const art = cafeScene();
  art.setAttribute('aria-hidden', 'true');
  dialogue.classList.add('street-speech-bubble');
  scene.append(art, dialogue);
  return scene;
}

function showTopics(index) {
  heading('Урок ' + (index + 1) + ' · ' + lessons[index][0], 'cover');
  view.append(element('p', index === 0 ? 'Представься Панде и расскажи о себе.' : 'Ответь по образцу. Можно использовать вымышленные данные.'));
  const grid = element('div', '', 'grid');
  lessonTopics(index).forEach((topic, topicIndex) => {
    const label = topicIndex === 0 ? (['Имя', 'Год рождения', 'Место работы', 'Любимое занятие', 'С кем встретиться', 'Что делал', 'Планы на завтра', 'Покупка', 'Что случилось', 'Звонки родным'][index]) : topic[0];
    grid.append(button(label, () => showLesson(index, 0, topicIndex), 'tile'));
  });
  view.append(grid);
  nav.append(button('К темам курса', showMap));
  view.append(button('Звонок Панды', () => showPracticeCall(index)));
  nav.append(button('Начать урок', () => showLessonWelcome(index), 'primary'));
}

const lessonWords = [
  [['叫', 'jiào', 'зваться'], ['来自', 'láizì', 'быть родом из'], ['住在', 'zhù zài', 'жить в'], ['工作', 'gōngzuò', 'работать'], ['爱好', 'àihào', 'увлечение']],
  [['哪年', 'nǎ nián', 'какой год'], ['岁', 'suì', 'лет (о возрасте)'], ['女朋友', 'nǚpéngyou', 'девушка'], ['男朋友', 'nánpéngyou', 'парень'], ['一个月', 'yí ge yuè', 'один месяц']],
  [['公司', 'gōngsī', 'компания'], ['大学', 'dàxué', 'университет'], ['中文', 'Zhōngwén', 'китайский язык']],
  [['听音乐', 'tīng yīnyuè', 'слушать музыку'], ['跑步', 'pǎobù', 'бегать'], ['看电影', 'kàn diànyǐng', 'смотреть фильмы']],
  [['朋友', 'péngyou', 'друг'], ['公园', 'gōngyuán', 'парк'], ['见面', 'jiànmiàn', 'встретиться']],
  [['昨天', 'zuótiān', 'вчера'], ['超市', 'chāoshì', 'супермаркет'], ['面条', 'miàntiáo', 'лапша']],
  [['明天', 'míngtiān', 'завтра'], ['打算', 'dǎsuàn', 'планировать'], ['一起', 'yìqǐ', 'вместе']],
  [['衣服', 'yīfu', 'одежда'], ['试试', 'shìshi', 'попробовать'], ['块', 'kuài', 'юань (разг.)']],
  [['头疼', 'tóuténg', 'болит голова'], ['没睡好', 'méi shuì hǎo', 'плохо спал'], ['休息', 'xiūxi', 'отдохнуть']],
  [['打电话', 'dǎ diànhuà', 'звонить'], ['发消息', 'fā xiāoxi', 'отправить сообщение'], ['聊聊', 'liáoliao', 'поговорить']]
];

const lessonGoals = [
  'Назови своё имя, расскажи, откуда ты и где живёшь.',
  'Скажи, сколько тебе лет, и потренируй ответы на личные вопросы.',
  'Расскажи, где работаешь или учишься и что изучаешь.',
  'Расскажи, чем любишь заниматься в свободное время.',
  'Договорись с другом о месте и времени встречи.',
  'Расскажи, что ты делал вчера, куда ходил и что ел.',
  'Расскажи, куда собираешься пойти, когда и с кем.',
  'Выбери вещь, попроси её примерить и обсуди цену.',
  'Скажи, как себя чувствуешь и хочешь ли отдохнуть.',
  'Расскажи, как общаешься с близкими и друзьями.'
];

function showLessonWelcome(lesson) {
  if (lesson === 0) {
    showIntroductionWelcome();
    return;
  }
  const [, question, py, ru] = lessonTopics(lesson)[0];
  heading(lessons[lesson][0]);
  view.append(element('p', lessonGoals[lesson], 'panel'), phrase(question, py, ru));
  nav.append(button('К уроку', () => showTopics(lesson)),
    button('К словам', () => showLessonWord(lesson, 0), 'primary'));
}

function showIntroductionWelcome() {
  heading('Панда знакомится', 'dialogue');
  view.append(sceneWithDialogue(phrase('你好！我叫熊猫。', 'Nǐ hǎo! Wǒ jiào Xióngmāo.', 'Привет! Меня зовут Панда.')));
  nav.append(button('К уроку', () => showTopics(0)), button('К словам', () => showLessonWord(0, 0), 'primary'));
}

function showLessonWord(lesson, index) {
  const words = lessonWords[lesson];
  const [, , , , answer, py, ru] = lessonTopics(lesson)[index];
  const more = index + 1 < words.length;
  heading('Слова в контексте');
  view.append(element('p', (index + 1) + ' из ' + words.length, 'street-stage'),
    phrase(...words[index]), phrase(answer, py, ru));
  const next = more ? () => showLessonWord(lesson, index + 1)
    : lesson === 0 ? showIntroductionPattern : () => showLesson(lesson, 0);
  nav.append(button('Назад', index ? () => showLessonWord(lesson, index - 1) : () => showLessonWelcome(lesson)),
    button(more ? 'Дальше' : 'К практике', next, 'primary'));
}

function showIntroductionPattern() {
  heading('Как строится фраза');
  view.append(phrase('我现在住在……', 'Wǒ xiànzài zhù zài…', 'Я сейчас живу в…'),
    element('p', 'Скажи 我 («я»), затем 现在 («сейчас»), 住在 («живу в») и название города.', 'panel'));
  nav.append(button('Назад', () => showLessonWord(0, lessonWords[0].length - 1)),
    button('Потренироваться', () => showLesson(0, 0), 'primary'));
}

function showPracticeCall(lesson) {
  heading('Звонок Панды', 'dialogue');
  const invitation = phrase('我们聊聊吧！', 'Wǒmen liáoliao ba!', 'Давай поговорим!');
  const feedback = status();
  invitation.append(button('Послушать Панду', async () => {
    stopCallAudio();
    callInvitation.currentTime = 0;
    feedback.textContent = '';
    try { await callInvitation.play(); }
    catch { if (feedback.isConnected) feedback.textContent = 'Не удалось воспроизвести запись. Попробуй ещё раз.'; }
  }), feedback);
  view.append(sceneWithDialogue(invitation));
  view.append(element('p', 'Ответь на три вопроса по-китайски. Ответ можно произнести или написать.'), reactionLibrary());
  nav.append(button('Назад', () => showTopics(lesson)), button('Ответить', () => showCallTurn(lesson, 0, []), 'primary'));
}

const normalizeAnswer = text => text.replace(/[\s\p{P}]/gu, '');

const ageDigits = [...'零一二三四五六七八九'];
const agePinyin = ['líng', 'yī', 'èr', 'sān', 'sì', 'wǔ', 'liù', 'qī', 'bā', 'jiǔ'];

function ageNumber(n, digits, ten) {
  if (n < 10) return digits[n];
  if (n < 100) {
    return (n < 20 ? '' : digits[Math.floor(n / 10)]) + ten + (n % 10 ? digits[n % 10] : '');
  }
  if (n === 100) return digits[1] + (ten === '十' ? '百' : 'bǎi');
  const rest = n - 100;
  const hundred = digits[1] + (ten === '十' ? '百' : 'bǎi');
  return hundred + (rest < 10 ? digits[0] + digits[rest] : digits[1] + ageNumber(rest, digits, ten));
}

const writtenAges = new Map(Array.from({length: 121}, (_, age) => [ageNumber(age, ageDigits, '十'), age]));
writtenAges.set('两', 2);
writtenAges.set('兩', 2);

function ageReply(text) {
  const match = /^(?:我(?:今年|现在)?|今年|现在)?([0-9零一二两兩三四五六七八九十百]+)(?:岁|歲)?(?:了)?[。！？.!?]?$/
    .exec(text.normalize('NFKC').trim().replace(/\s+/gu, ''));
  if (!match) return null;
  const value = match[1];
  const age = /^\d{1,3}$/.test(value) ? Number(value) : writtenAges.get(value);
  if (!Number.isInteger(age) || age < 0 || age > 120) return null;
  const ending = age % 100 >= 11 && age % 100 <= 14 ? 'лет'
    : age % 10 === 1 ? 'год' : age % 10 >= 2 && age % 10 <= 4 ? 'года' : 'лет';
  return ['我' + ageNumber(age, ageDigits, '十') + '岁。', 'Wǒ ' + ageNumber(age, agePinyin, 'shí') + ' suì.', 'Мне ' + age + ' ' + ending + '.'];
}

let stopListening = () => {};

function speechInput(input, feedback) {
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  let active;
  const mic = button('Говорить', () => {
    stopCallAudio();
    if (!Recognition) {
      feedback.textContent = 'Голосовой ввод недоступен. Напиши ответ.';
      return;
    }
    const recognition = new Recognition();
    recognition.lang = 'zh-CN';
    recognition.interimResults = false;
    active = recognition;
    mic.disabled = true;
    feedback.textContent = 'Слушаю…';
    const finish = message => {
      active = undefined;
      mic.disabled = false;
      feedback.textContent = message;
    };
    recognition.onresult = event => {
      if (active !== recognition) return;
      input.value = event.results[event.resultIndex][0].transcript;
      finish('Проверь распознанный текст и нажми «Отправить».');
    };
    recognition.onerror = () => {
      if (active === recognition) finish('Не удалось распознать речь. Попробуй ещё раз или напиши ответ.');
    };
    recognition.onend = () => {
      if (active === recognition) finish('Речь не распознана. Попробуй ещё раз или напиши ответ.');
    };
    try {
      recognition.start();
    } catch {
      finish('Микрофон недоступен. Попробуй ещё раз или напиши ответ.');
    }
  });
  stopListening = () => {
    const recognition = active;
    active = undefined;
    if (recognition) {
      recognition.abort();
      mic.disabled = false;
      feedback.textContent = '';
    }
  };
  return mic;
}

function showCallTurn(lesson, index, replies) {
  const [, question, py, ru, answer, answerPy, answerRu, parts] = lessonTopics(lesson)[index];
  heading('Разговор · ' + (index + 1) + ' из 3');
  const feedback = status();
  const input = answerField(feedback);
  const hint = button('Подсказка', () => hint.replaceWith(phrase(answer, answerPy, answerRu)));
  const mic = speechInput(input, feedback);
  const reaction = element('div', '');
  view.append(reaction, phrase(question, py, ru), input, feedback, mic, hint);
  reaction.replaceChildren(reactionCard(callReactions[index === 0 ? 0 : 5], true));
  nav.append(button('Завершить', () => showTopics(lesson)), button('Отправить', () => {
    const reply = normalizeAnswer(input.value);
    const model = normalizeAnswer(answer);
    const spokenAge = lesson === 1 && index === 1 ? ageReply(input.value) : null;
    if (!spokenAge && reply !== model && !(lesson === 0 && reply === parts.at(-1))) {
      feedback.textContent = 'Для этой тренировки попробуй ответить по образцу.';
      reaction.replaceChildren(reactionCard(callReactions[10], true));
      return;
    }
    const fullReply = spokenAge ?? [answer, answerPy, answerRu];
    const nextReplies = [...replies, fullReply];
    if (reply !== normalizeAnswer(fullReply[0])) {
      feedback.textContent = 'Короткий ответ подходит. Попробуй сказать полностью.';
      reaction.replaceChildren(reactionCard(callReactions[14], true));
      stopListening();
      mic.hidden = true;
      input.replaceWith(phrase(...fullReply));
      hint.hidden = true;
      nav.lastElementChild.replaceWith(button('Дальше', () => advanceCall(lesson, index, nextReplies), 'primary'));
      return;
    }
    advanceCall(lesson, index, nextReplies);
  }, 'primary'));
}

function advanceCall(lesson, index, replies) {
  if (index < 2) {
    showCallTurn(lesson, index + 1, replies);
    return;
  }
  heading(lesson === 0 ? 'Мой рассказ' : 'Твои ответы');
  view.append(reactionCard(callReactions[3], true), ...replies.map(reply => phrase(...reply)));
  nav.append(button('К уроку', () => showTopics(lesson)), button('Повторить звонок', () => showPracticeCall(lesson), 'primary'));
}

function showLesson(index, stage, topic = 0, practiceReply) {
  const isAge = index === 1 && topic === 1;
  const topics = lessonTopics(index);
  const [title, question, questionPinyin, questionRu, answer, pinyin, ru, parts, reaction] =
    topics?.[topic] ?? lessons[index];
  const go = step => showLesson(index, step, topic);
  const backToTopics = topics ? () => showTopics(index) : showMap;
  const steps = ['Образец', 'Собери фразу', 'Вспомни фразу', 'Итог'];
  heading(steps[stage], stage === 0 ? 'example' : '');
  const progress = element('progress', '', 'street-progress');
  progress.max = steps.length;
  progress.value = stage + 1;
  progress.setAttribute('aria-label', 'Этап упражнения');
  view.append(element('p', title + ' · ' + (stage + 1) + ' из ' + steps.length, 'street-stage'), progress);
  nav.append(button(stage === 0 || stage === 3 ? 'К темам' : 'Назад',
    stage === 0 || stage === 3 ? backToTopics : () => go(stage - 1)));

  if (stage === 0) {
    const questionScene = sceneWithDialogue(phrase(question, questionPinyin, questionRu));
    questionScene.classList.add('street-example-scene');
    view.append(questionScene, phrase(answer, pinyin, ru));
    if (isAge) view.append(phrase(...ageReply('30岁')));
    if (reaction) {
      view.append(phrase(...reaction), element('p', '八二 читается как две цифры: bā èr.', 'sub'));
    }
    nav.append(button('Потренироваться', () => go(1), 'primary'));
  } else if (stage === 1) {
    const order = [];
    const output = element('p', 'Нажимай слова в нужном порядке.', 'panel');
    output.setAttribute('aria-live', 'polite');
    const feedback = status();
    const tiles = element('div', '', 'actions');
    const update = () => {
      output.textContent = order.length ? order.map(tile => tile.textContent).join(' · ') : 'Нажимай слова в нужном порядке.';
      for (const tile of tiles.children) {
        const position = order.indexOf(tile);
        tile.setAttribute('aria-pressed', String(position !== -1));
        tile.className = position === -1 ? '' : 'green';
      }
      feedback.textContent = '';
    };
    for (const part of [...parts.slice(2), ...parts.slice(0, 2)]) {
      const tile = button(part, () => {
        const position = order.indexOf(tile);
        if (position === -1) order.push(tile);
        else order.splice(position, 1);
        update();
      });
      tile.lang = 'zh-Hans';
      tiles.append(tile);
    }
    const reset = button('Очистить', () => {
      order.length = 0;
      update();
    });
    const check = button('Проверить', () => {
      if (order.length < parts.length) {
        feedback.textContent = 'Выбрано ' + order.length + ' из ' + parts.length + ' частей.';
      } else if (order.every((tile, position) => tile.textContent === parts[position])) {
        go(2);
      } else {
        feedback.textContent = 'Порядок пока неверный. Нажми выбранное слово ещё раз, чтобы убрать его, или очисти ответ.';
      }
    }, 'primary');
    const hint = button('Показать порядок', () => {
      feedback.textContent = parts.join(' → ');
    });
    update();
    view.append(element('p', ru), output, tiles, reset, hint, feedback);
    nav.append(check);
  } else if (stage === 2) {
    const message = status();
    const input = answerField(message);
    const hint = button('Показать образец', () => {
      hint.replaceWith(phrase(answer, pinyin, ru));
    });
    view.append(phrase(question, questionPinyin, questionRu), element('p', isAge ? 'Скажи или напиши свой возраст по-китайски.' : 'Скажи или напиши по-китайски: ' + ru), input, speechInput(input, message), message, hint);
    nav.append(button('Проверить', () => {
      const spokenAge = isAge ? ageReply(input.value) : null;
      if (spokenAge) showLesson(index, 3, topic, spokenAge);
      else if (normalizeAnswer(input.value) === normalizeAnswer(answer)) go(3);
      else message.textContent = 'Сравни ответ с образцом и попробуй ещё раз.';
    }, 'primary'));
  } else {
    view.append(phrase(...(practiceReply ?? [answer, pinyin, ru])));
    if (topic + 1 < topics.length) {
      nav.append(button('Следующая тема', () => showLesson(index, 0, topic + 1), 'primary'));
    } else {
      nav.append(button('К звонку', () => showPracticeCall(index), 'primary'));
    }
  }
}

showMap();
