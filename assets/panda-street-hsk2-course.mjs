// Initial written practice. Voice assets and open-ended dialogue are integrated separately.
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

function heading(title) {
  stopListening();
  stopListening = () => {};
  stopClip();
  view.replaceChildren();
  nav.replaceChildren();
  const heading = element('h1', title);
  heading.id = 'heading';
  heading.tabIndex = -1;
  view.append(heading);
  heading.focus();
}

// User-supplied LuvVoice recordings for the lesson preview. Android listening QA is pending.
const introductionClips = new Map([
  ["我叫米沙。","about07.mp3"],
  ["我来自俄罗斯。","about08.mp3"],
  ["我现在住在莫斯科。","about09.mp3"],
  ["我在公司工作。","about10.mp3"],
  ["我的爱好是听音乐。","about11.mp3"],
  ["你来自哪里？","about13.mp3"],
  ["你现在住在哪里？","about15.mp3"],
  ["你的爱好是什么？","about17.mp3"]
]);
let currentClip;

function stopClip() {
  currentClip?.pause();
  currentClip = undefined;
}

function phrase(zh, py, ru) {
  const card = element('section', '', 'panel cardline');
  const hanzi = element('p', zh, 'zh');
  hanzi.lang = 'zh-Hans';
  card.append(hanzi, element('p', py, 'py'), element('p', ru));
  const clip = introductionClips.get(zh);
  if (clip) {
    const feedback = status();
    const play = button('Послушать', async () => {
      stopListening();
      stopClip();
      feedback.textContent = '';
      const audio = new Audio('./assets/hsk2-about-me/voice-luvvoice-20261120/' + clip);
      currentClip = audio;
      try {
        await audio.play();
      } catch {
        if (currentClip === audio) feedback.textContent = 'Аудио не загрузилось. Попробуй ещё раз.';
      }
    });
    card.append(play, feedback);
  }
  return card;
}

function status() {
  const message = element('p', '', 'result');
  message.setAttribute('role', 'status');
  return message;
}

function showMap() {
  heading('Темы HSK 2');
  const grid = element('div', '', 'grid');
  lessons.forEach((lesson, index) => {
    grid.append(button((index + 1) + '. ' + lesson[0], () => lessonTopics(index) ? showTopics(index) : showLesson(index, 0), 'tile'));
  });
  const pilot = element('a', 'Отдельный урок «Как жизнь?»', 'btn');
  pilot.href = './panda-street-hsk2-pilot.html';
  view.append(grid, pilot);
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

function showTopics(index) {
  heading('Урок ' + (index + 1) + ' · ' + lessons[index][0]);
  view.append(element('p', 'Ответь по образцу. Можно использовать вымышленные данные.'));
  const grid = element('div', '', 'grid');
  lessonTopics(index).forEach((topic, topicIndex) => {
    const label = topicIndex === 0 ? (['Имя', 'Год рождения', 'Место работы', 'Любимое занятие', 'С кем встретиться', 'Что делал', 'Планы на завтра', 'Покупка', 'Что случилось', 'Звонки родным'][index]) : topic[0];
    grid.append(button(label, () => showLesson(index, 0, topicIndex), 'tile'));
  });
  view.append(grid);
  nav.append(button('К темам курса', showMap));
  nav.append(button('Звонок Панды', () => showPracticeCall(index), 'primary'));
}

function showPracticeCall(lesson) {
  heading('Звонок Панды');
  view.append(element('p', 'Ответь на три вопроса по-китайски. Ответ можно произнести или написать.'));
  nav.append(button('Назад', () => showTopics(lesson)), button('Ответить', () => showCallTurn(lesson, 0, []), 'primary'));
}

const normalizeAnswer = text => text.replace(/[\s\p{P}]/gu, '');

let stopListening = () => {};

function speechInput(input, feedback) {
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  let active;
  const mic = button('Говорить', () => {
    if (!Recognition) {
      feedback.textContent = 'Голосовой ввод недоступен. Напиши ответ.';
      return;
    }
    stopClip();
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
  const input = element('textarea', '');
  input.rows = 2;
  input.setAttribute('aria-label', 'Ответ по-китайски');
  const feedback = status();
  const hint = button('Подсказка', () => hint.replaceWith(phrase(answer, answerPy, answerRu)));
  const mic = speechInput(input, feedback);
  view.append(phrase(question, py, ru), input, feedback, mic, hint);
  nav.append(button('Завершить', () => showTopics(lesson)), button('Отправить', () => {
    const reply = normalizeAnswer(input.value);
    const model = normalizeAnswer(answer);
    if (reply !== model && !(lesson === 0 && reply === parts.at(-1))) {
      feedback.textContent = 'Для этой тренировки попробуй ответить по образцу.';
      return;
    }
    const nextReplies = [...replies, [answer, answerPy, answerRu]];
    if (reply !== model) {
      feedback.textContent = 'Короткий ответ подходит. Попробуй сказать полностью.';
      stopListening();
      mic.hidden = true;
      input.replaceWith(phrase(answer, answerPy, answerRu));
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
  view.append(...replies.map(reply => phrase(...reply)));
  nav.append(button('К уроку', () => showTopics(lesson)), button('Повторить звонок', () => showPracticeCall(lesson), 'primary'));
}

function showLesson(index, stage, topic = 0) {
  const topics = lessonTopics(index);
  const [title, question, questionPinyin, questionRu, answer, pinyin, ru, parts, reaction] =
    topics?.[topic] ?? lessons[index];
  const go = step => showLesson(index, step, topic);
  const backToTopics = topics ? () => showTopics(index) : showMap;
  const steps = ['Образец', 'Собери фразу', 'Вспомни фразу', 'Итог'];
  heading(steps[stage]);
  view.append(element('p', title + ' · ' + (stage + 1) + ' из ' + steps.length, 'sub'));
  nav.append(button(stage === 0 || stage === 3 ? 'К темам' : 'Назад',
    stage === 0 || stage === 3 ? backToTopics : () => go(stage - 1)));

  if (stage === 0) {
    view.append(phrase(question, questionPinyin, questionRu), phrase(answer, pinyin, ru));
    if (reaction) {
      view.append(phrase(...reaction), element('p', '八二 читается как две цифры: bā èr.', 'sub'));
    }
    nav.append(button('Потренироваться', () => go(1), 'primary'));
  } else if (stage === 1) {
    const order = [];
    const output = status();
    const tiles = element('div', '', 'actions');
    for (const part of [...parts.slice(2), ...parts.slice(0, 2)]) {
      const tile = button(part, () => {
        order.push(part);
        tile.disabled = true;
        output.textContent = order.join('');
      });
      tile.lang = 'zh-Hans';
      tiles.append(tile);
    }
    const reset = button('Очистить', () => {
      order.length = 0;
      output.textContent = '';
      for (const tile of tiles.children) tile.disabled = false;
    });
    const check = button('Проверить', () => {
      if (order.join('') === parts.join('')) go(2);
      else output.textContent = 'Проверь порядок слов или начни заново.';
    }, 'primary');
    view.append(element('p', ru), output, tiles, reset);
    nav.append(check);
  } else if (stage === 2) {
    const input = element('textarea', '');
    input.rows = 2;
    input.setAttribute('aria-label', 'Ответ по-китайски');
    const message = status();
    const hint = button('Показать образец', () => {
      hint.replaceWith(phrase(answer, pinyin, ru));
    });
    view.append(phrase(question, questionPinyin, questionRu), element('p', 'Напиши по-китайски: ' + ru), input, message, hint);
    nav.append(button('Проверить', () => {
      if (normalizeAnswer(input.value) === normalizeAnswer(answer)) go(3);
      else message.textContent = 'Сравни ответ с образцом и попробуй ещё раз.';
    }, 'primary'));
  } else {
    view.append(phrase(answer, pinyin, ru));
    if (topic + 1 < topics.length) {
      nav.append(button('Следующая тема', () => showLesson(index, 0, topic + 1), 'primary'));
    } else {
      nav.append(button('Повторить', () => go(1), 'primary'));
    }
  }
}

showMap();
