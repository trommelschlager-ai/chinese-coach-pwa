/* Panda Street HSK1 lesson covers. Exercise routing and progress stay in the lesson engines. */
(() => {
  'use strict';
  const lessons = [
    ['哈喽！', 'Hālou!', 'Встретились на улице', 'Поприветствовать, спросить о делах, попрощаться'],
    ['认识一下！', 'Rènshi yíxià!', 'Давай познакомимся', 'Представиться и обменяться контактами'],
    ['我们走吧！', 'Wǒmen zǒu ba!', 'Разговорные частицы', 'Смягчить вопрос и ответить естественно'],
    ['吃点儿什么？', 'Chī diǎnr shénme?', 'Еда и кафе', 'Сделать заказ и сказать, как на вкус'],
    ['怎么走？', 'Zěnme zǒu?', 'Спросить дорогу', 'Найти метро и объяснить, куда идти'],
    ['忙啥呢？', 'Máng shá ne?', 'Работа и дела', 'Рассказать, чем занят и когда освободишься'],
    ['有空吗？', 'Yǒu kòng ma?', 'Планы и встречи', 'Пригласить друга и договориться о времени'],
  ];
  const stages = [
    ['phrase', 'Живые фразы'], ['dialogue', 'Мини-диалоги'],
    ['listen', 'Аудирование'], ['tone', 'Произношение'],
    ['grammar', 'Как это устроено'], ['build', 'Собрать фразу'],
    ['ai', 'Звонок с Пандой'], ['finish', 'Итоги'],
  ];
  const art = n => n === 1 ? './assets/panda-street-cover-full-hsk1.webp'
    : './assets/street-hsk1-cover-20261207/hero' + n + '.webp';
  globalThis.renderPandaStreetCover = (n, resume = false) => {
    const row = lessons[n - 1];
    if (!row) return '';
    const [zh, py, title, goal] = row;
    // Lesson 3's cover engine doesn't pass resume; it stores the current view itself.
    if (n === 3) {
      try { resume = Number(JSON.parse(localStorage.getItem('panda-street-sakura-lesson-3-v1') || '{}').index) > 0; }
      catch {}
    }
    const card = ([stage, label], i) =>
      '<button type="button" class="psc-section" data-stage-jump="' + stage + '"><span aria-hidden="true">' +
      String(i + 1).padStart(2, '0') + '</span>' + label + '</button>';
    if (n === 2 && document.body.classList.contains('street-go-cover')) {
      return '<article class="psc-cover psc-street-go" aria-labelledby="psc-title">' +
        '<header class="psc-go-head"><a href="./panda-street-hsk1-map.html" aria-label="Все уроки Panda Street">‹</a>' +
        '<div><b>🐼 Panda <em>Street</em></b><small>HSK 1 · Урок 2</small></div><strong>02 / 07</strong>' +
        '<div class="psc-go-meter" aria-hidden="true"><i></i></div></header>' +
        '<div class="psc-go-title"><h1 id="psc-title">' + title + '</h1><span class="psc-go-chip"><b lang="zh-Hans">' + zh + '</b> · <span lang="zh-Latn">' + py + '</span></span></div>' +
        '<figure class="psc-hero"><img src="' + art(n) + '" fetchpriority="high" alt="Панда и собеседник знакомятся у моста"></figure>' +
        '<section class="psc-go-plan"><h2>Краткое содержание урока</h2><p>' + goal + ' по-китайски.</p>' +
        '<nav class="psc-sections" aria-label="Этапы урока">' + stages.map(card).join('') + '</nav></section>' +
        '<button type="button" class="psc-start" data-start>' + (resume ? 'Продолжить урок' : 'Начать урок') + ' →</button></article>';
    }
    return '<article class="psc-cover" aria-labelledby="psc-title">' +
      '<div class="psc-brand"><div>Panda <em>Street</em></div><small>HSK 1 · 0' + n + ' / 07</small></div>' +
      '<p class="psc-legend">Разговорный китайский · Урок ' + n + '</p>' +
      '<figure class="psc-hero"><img src="' + art(n) + '" fetchpriority="high" alt=""></figure>' +
      '<div class="psc-intro"><div class="psc-chinese" data-length="' + zh.length + '"><strong lang="zh-Hans">' + zh +
      '</strong><span>' + py + '</span></div><h1 id="psc-title">' + title + '<span>' + goal + '</span></h1></div>' +
      '<nav class="psc-sections" aria-label="Этапы урока">' + stages.map(card).join('') + '</nav>' +
      '<button type="button" class="psc-start" data-start>' + (resume ? 'Продолжить урок' : 'Начать урок') + '</button>' +
      '<a class="psc-map" href="./panda-street-hsk1-map.html">← Все уроки Panda Street</a></article>';
  };
})();
