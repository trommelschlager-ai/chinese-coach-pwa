// Initial written practice. Voice assets and open-ended dialogue are integrated separately.
const lessons = [
  ['О себе', '你叫什么名字？', 'Nǐ jiào shénme míngzi?', 'Как тебя зовут?', '我叫安东。', 'Wǒ jiào Āndōng.', 'Меня зовут Антон.', ['我', '叫', '安东']],
  ['Мой день', '你几点起床？', 'Nǐ jǐ diǎn qǐchuáng?', 'Во сколько ты встаёшь?', '我七点起床。', 'Wǒ qī diǎn qǐchuáng.', 'Я встаю в семь.', ['我', '七点', '起床']],
  ['Работа и учёба', '你在哪儿工作？', 'Nǐ zài nǎr gōngzuò?', 'Где ты работаешь?', '我在公司工作。', 'Wǒ zài gōngsī gōngzuò.', 'Я работаю в компании.', ['我', '在公司', '工作']],
  ['Увлечения', '你喜欢做什么？', 'Nǐ xǐhuan zuò shénme?', 'Что ты любишь делать?', '我喜欢听音乐。', 'Wǒ xǐhuan tīng yīnyuè.', 'Я люблю слушать музыку.', ['我', '喜欢', '听音乐']],
  ['Друзья', '你周末跟谁见面？', 'Nǐ zhōumò gēn shéi jiànmiàn?', 'С кем ты встречаешься на выходных?', '我跟朋友见面。', 'Wǒ gēn péngyou jiànmiàn.', 'Я встречаюсь с другом.', ['我', '跟朋友', '见面']],
  ['Что было вчера', '你昨天做了什么？', 'Nǐ zuótiān zuò le shénme?', 'Что ты делал вчера?', '我昨天看电影了。', 'Wǒ zuótiān kàn diànyǐng le.', 'Я вчера смотрел фильм.', ['我', '昨天', '看电影了']],
  ['Планы', '你明天想做什么？', 'Nǐ míngtiān xiǎng zuò shénme?', 'Что ты хочешь сделать завтра?', '我明天想去公园。', 'Wǒ míngtiān xiǎng qù gōngyuán.', 'Завтра я хочу пойти в парк.', ['我', '明天', '想去公园']],
  ['В магазине', '你想买什么？', 'Nǐ xiǎng mǎi shénme?', 'Что ты хочешь купить?', '我想买一件衣服。', 'Wǒ xiǎng mǎi yí jiàn yīfu.', 'Я хочу купить одну вещь из одежды.', ['我', '想买', '一件衣服']],
  ['Самочувствие', '你怎么了？', 'Nǐ zěnme le?', 'Что с тобой?', '我有点儿头疼。', 'Wǒ yǒudiǎnr tóuténg.', 'У меня немного болит голова.', ['我', '有点儿', '头疼']],
  ['Отношения', '你常给家人打电话吗？', 'Nǐ cháng gěi jiārén dǎ diànhuà ma?', 'Ты часто звонишь родным?', '我常给妈妈打电话。', 'Wǒ cháng gěi māma dǎ diànhuà.', 'Я часто звоню маме.', ['我', '常给妈妈', '打电话']]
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
  view.replaceChildren();
  nav.replaceChildren();
  const heading = element('h1', title);
  heading.id = 'heading';
  heading.tabIndex = -1;
  view.append(heading);
  heading.focus();
}

function phrase(zh, py, ru) {
  const card = element('section', '', 'panel cardline');
  const hanzi = element('p', zh, 'zh');
  hanzi.lang = 'zh-Hans';
  card.append(hanzi, element('p', py, 'py'), element('p', ru));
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
    grid.append(button((index + 1) + '. ' + lesson[0], () => showLesson(index, 0), 'tile'));
  });
  const pilot = element('a', 'Отдельный урок «Как жизнь?»', 'btn');
  pilot.href = './panda-street-hsk2-pilot.html';
  view.append(grid, pilot);
}

function showLesson(index, stage) {
  const [title, question, questionPinyin, questionRu, answer, pinyin, ru, parts] = lessons[index];
  const steps = ['Образец', 'Собери фразу', 'Вспомни фразу', 'Итог'];
  heading(steps[stage]);
  view.append(element('p', title + ' · ' + (stage + 1) + ' из ' + steps.length, 'sub'));
  nav.append(button(stage === 0 || stage === 3 ? 'К темам' : 'Назад',
    stage === 0 || stage === 3 ? showMap : () => showLesson(index, stage - 1)));

  if (stage === 0) {
    view.append(phrase(question, questionPinyin, questionRu), phrase(answer, pinyin, ru));
    nav.append(button('Потренироваться', () => showLesson(index, 1), 'primary'));
  } else if (stage === 1) {
    const order = [];
    const output = status();
    const tiles = element('div', '', 'actions');
    for (const part of [parts[2], parts[0], parts[1]]) {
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
      if (order.join('') === parts.join('')) showLesson(index, 2);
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
      const normalize = text => text.replace(/[\s\p{P}]/gu, '');
      if (normalize(input.value) === normalize(answer)) showLesson(index, 3);
      else message.textContent = 'Сравни ответ с образцом и попробуй ещё раз.';
    }, 'primary'));
  } else {
    view.append(phrase(answer, pinyin, ru));
    nav.append(button('Повторить', () => showLesson(index, 1), 'primary'));
  }
}

showMap();
