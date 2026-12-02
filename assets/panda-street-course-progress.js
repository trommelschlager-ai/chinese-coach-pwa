(() => {
  const key = 'panda-street-hsk1-completed-dialogues';
  const map = './panda-street-hsk1-map.html';
  const lessonUrl = lesson => './panda-street-slang-lesson' + lesson + '-preview.html?welcome=1';

  function completed(lesson) {
    try {
      return localStorage.getItem(key + ':' + lesson) === '1';
    } catch {
      return false;
    }
  }

  function unlocked(lesson) {
    for (let previous = 1; previous < lesson; previous++) {
      if (!completed(previous)) return false;
    }
    return lesson >= 1 && lesson <= 7;
  }

  function complete(lesson) {
    try {
      localStorage.setItem(key + ':' + lesson, '1');
      return completed(lesson);
    } catch {
      return false;
    }
  }

  const normalize = text => text.normalize('NFKC').replace(/[\p{P}\s]/gu, '');

  function conversation(lesson, data, escape, audio, status) {
    let turn = 0;
    const exchanges = data.dialogs.filter(lines => lines.length > 1).slice(0, 2);

    function render() {
      if (completed(lesson)) {
        const next = lesson < 7 ? '<a class="street-gold-link" href="' + lessonUrl(lesson + 1) + '">Следующий урок →</a>' : '';
        const destination = lesson === 1 ? './panda-street-ai-preview.html?call=1' : lesson === 3 ? './panda-street-ai-preview.html?lesson=3' : './panda-street-ai-preview.html';
        const practice = '<a class="ai-link street-pink-link" href="' + destination + '">' + (lesson === 1 ? '📞 Позвонить Панде' : 'Поговорить с Пандой') + '</a>';
        return '<div class="sheet street-conversation"><p>✓ Разговор зачтён.</p>' + practice + next + '</div>';
      }
      if (turn >= exchanges.length) {
        return '<div class="sheet street-conversation"><p>Разговор пройден. Разреши сайту сохранять данные и нажми «Сохранить прогресс».</p><button type="button" data-street-save>Сохранить прогресс</button>' + status() + '</div>';
      }
      const [cue, response] = exchanges[turn].map(index => data.words[index]);
      return '<div class="sheet street-conversation"><p>Реплика ' + (turn + 1) + ' / ' + exchanges.length + '</p>' +
        '<p lang="zh-Hans"><strong>' + escape(cue[0]) + '</strong></p><p>' + escape(cue[1]) + '</p><p>' + escape(cue[2]) + '</p>' +
        audio(cue[0], 'Слушать Панду') +
        '<form data-street-answer><label for="street-reply">Ответь по-китайски: ' + escape(response[2]) + '</label>' +
        '<input id="street-reply" lang="zh-Hans" autocomplete="off" required><button type="submit">Ответить</button></form>' +
        '<button type="button" data-street-hint>Подсказка</button><p data-street-model hidden>' + escape(response[0]) + ' · ' + escape(response[1]) + '</p>' + status() + '</div>';
    }

    function answer(value) {
      const reply = data.words[exchanges[turn][1]][0];
      if (normalize(value) !== normalize(reply)) return false;
      turn++;
      if (turn === exchanges.length) complete(lesson);
      return true;
    }

    return { render, answer };
  }

  window.PandaStreetCourseProgress = { completed, unlocked, complete, map, lessonUrl, conversation };
})();
