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

    const open = '<button type="button" class="street-gold-link" data-street-open-call>☎ Открыть звонок</button>';
    function render(legacy = false) {
      if (completed(lesson)) {
        const next = lesson < 7 ? '<a class="street-gold-link" href="' + lessonUrl(lesson + 1) + '">Следующий урок →</a>' : '';
        return '<div class="sheet street-conversation"><p>✓ Разговор зачтён.</p>' + next + (exchanges.length&&!legacy?open.replace('Открыть звонок','Повторить звонок'):'') + '</div>';
      }
      if (turn >= exchanges.length) {
        return '<div class="sheet street-conversation"><p>Разговор пройден. Разреши сайту сохранять данные и нажми «Сохранить прогресс».</p><button type="button" data-street-save>Сохранить прогресс</button>' + status() + '</div>';
      }
      if (!legacy) return '<div class="sheet street-conversation"><p>Ответь Панде по-китайски. Можно говорить или написать ответ.</p>'+open+'</div>';
      const [cue, response] = exchanges[turn].map(index => data.words[index]);
      return '<div class="sheet street-conversation"><p>Реплика ' + (turn + 1) + ' / ' + exchanges.length + '</p>' +
        '<p lang="zh-Hans"><strong>' + escape(cue[0]) + '</strong></p><p>' + escape(cue[1]) + '</p><p>' + escape(cue[2]) + '</p>' +
        audio(cue[0], 'Слушать Панду') +
        '<form data-street-answer><label for="street-reply">Ответь по-китайски: ' + escape(response[2]) + '</label>' +
        '<input id="street-reply" lang="zh-Hans" autocomplete="off" required><button type="submit">Ответить</button></form>' +
        '<button type="button" data-street-hint>Подсказка</button><p data-street-model hidden>' + escape(response[0]) + ' · ' + escape(response[1]) + '</p>' + status() + '</div>';
    }

    function answer(value) {
      if(!exchanges[turn])return false;
      const reply = data.words[exchanges[turn][1]][0];
      if (normalize(value) !== normalize(reply)) return false;
      turn++;
      if (turn === exchanges.length) complete(lesson);
      return true;
    }

    document.addEventListener('click', event => {
      const control = event.target.closest('button[data-street-open-call]');
      const card = control?.closest('.street-conversation');
      if(!card||!exchanges.length)return;
      const ui=window.PandaStreetSharedCall;
      if(!ui){card.outerHTML=render(true);return}
      if(turn>=exchanges.length)turn=0;
      const refresh=()=>{const current=document.querySelector('.street-conversation');if(current)current.outerHTML=render()};
      const close=()=>{refresh();document.querySelector('.street-conversation button,.street-conversation a')?.focus()};
      function next(){
        const [cue,response]=exchanges[turn].map(index=>data.words[index]);
        const repeat=(tell)=>{
          const clip=window.PandaStreetVoiceV20261125?.byText(cue[0]);
          if(!clip){tell?.('Для этой фразы пока нет отдельной записи.');return}
          const recording=new Audio(clip.src);
          if(ui.ownAudio(recording))recording.play().catch(()=>tell?.('Не удалось воспроизвести запись.'));
        };
        ui.mount({phase:'active',question:cue,hint:response,close,repeat,
          reply:(value,tell)=>{
            if(!answer(value)){tell('Попробуй ответить по образцу из подсказки.');return}
            refresh();
            if(turn<exchanges.length){next();return}
            ui.mount({phase:'ended',feedback:'Разговор пройден.',close});
          }});
        repeat();
      }
      ui.start();
      ui.mount({phase:'incoming',close,accept:next});
    });
    return { render, answer };
  }

  window.PandaStreetCourseProgress = { completed, unlocked, complete, map, lessonUrl, conversation };
})();
