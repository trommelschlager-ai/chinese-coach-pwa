(() => {
  const sections = ['Слова', 'Правило', 'Речь', 'Тест', 'Рассказ и диалог'];

  window.PandaGoJadeArt = (scene, index, cssClass = '') => {
    const x = (index % 4) * 240;
    const y = Math.floor(index / 4) * 240;
    return `<svg class="${cssClass} jade-lesson-art" viewBox="${x} ${y} 240 240" aria-hidden="true" focusable="false">
      <image href="./assets/hsk2-premium/${scene}-words.webp" width="960" height="480"/>
    </svg>`;
  };

  window.PandaGoJadeScene = (scene, cssClass = '') =>
    `<img class="${cssClass} jade-lesson-art" src="./assets/hsk2-premium/${scene}.webp" alt="" loading="lazy" decoding="async">`;

  window.PandaGoJadeCover = ({ number, title, chinese, scene, count, completed }) => {
    const percent = Math.round(completed.filter(Boolean).length * 100 / sections.length);
    return `<section class="jade-cover" aria-labelledby="jade-title">
      <div class="jade-cover-art">
        <img src="./assets/hsk2-premium/${scene}.webp" width="600" height="400" alt="" fetchpriority="high">
        <div class="jade-cover-title">
          <small>HSK 2 · Урок ${number}</small>
          <h1 id="jade-title">${title}</h1>
          <p lang="zh-Hans">${chinese}</p>
        </div>
      </div>
      <div class="jade-progress">
        <label for="jade-progress">Прогресс урока</label><strong>${percent}%</strong>
        <progress id="jade-progress" max="100" value="${percent}"></progress>
      </div>
      <ul class="jade-plan" aria-label="Содержание урока">
        ${sections.map((section, index) => `<li>${completed[index] ? '<span aria-label="Пройдено">✓</span>' : ''}<b>${section}</b>${index === 0 ? `<small>${count} выражений</small>` : ''}</li>`).join('')}
      </ul>
    </section>`;
  };
})();
