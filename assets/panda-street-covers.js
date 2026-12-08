(() => {
  const layouts = {
    1: [44, 51.5, 58.7, 66.5, 82.5],
    4: [44, 51.5, 58.5, 66.2, 83.2],
    7: [44.5, 52.4, 59.5, 67.4, 83.8]
  };

  globalThis.renderPandaStreetCover = (lesson, resume = false) => {
    const [start, first, second, navigation, conversation] =
      layouts[lesson] || [50, 57.5, 64.7, 72.5, 87.5];
    const control = (label, attributes, x, y, width, height = 6.4) => {
      const tag = attributes.startsWith('href') ? 'a' : 'button';
      return `<${tag} ${attributes} class="street-cover-control" style="left:${x}%;top:${y}%;width:${width}%;height:${height}%" aria-label="${label}"></${tag}>`;
    };
    const section = (label, stage, x, y, width) =>
      control(label, `data-stage-jump="${stage}"`, x, y, width);
    return `<div class="street-illustrated-cover">
      <img src="./assets/panda-street-covers/${lesson}.webp" alt="Panda Street · Живой китайский · Урок ${lesson}">
      ${control(resume ? 'Продолжить урок' : 'Начать урок', 'data-start', 5, start, 90)}
      ${section('Фразы', 'phrase', 3, first, 31)}
      ${section('Диалоги', 'dialogue', 35, first, 30)}
      ${section('Грамматика', 'grammar', 66, first, 32)}
      ${section('Аудио', 'listen', 3, second, 31)}
      ${section('Практика', 'build', 35, second, 30)}
      ${section('Panda Tone · Проверка тонов', 'tone', 66, second, 32)}
      ${section('Panda Street AI', 'ai', 3, navigation, 49)}
      ${control('Все темы', 'href="./panda-street-hsk1-map.html"', 53, navigation, 45)}
      ${section('Начать разговор', 'ai', 44, conversation, 50)}
    </div>`;
  };
})();
