(() => {
  const key = 'panda-street-hsk1-completed-dialogues';
  const skipKey = 'panda-street-hsk1-skipped-dialogues';
  const map = './panda-street-hsk1-map.html';
  const lessonUrl = lesson => './panda-street-slang-lesson' + lesson + '-preview.html?welcome=1';

  function completed(lesson) {
    try {
      return localStorage.getItem(key + ':' + lesson) === '1';
    } catch {
      return false;
    }
  }

  function skipped(lesson) {
    try { return localStorage.getItem(skipKey + ':' + lesson) === '1'; }
    catch { return false; }
  }

  function skip(lesson) {
    if (!unlocked(lesson)) return false;
    try { localStorage.setItem(skipKey + ':' + lesson, '1'); return skipped(lesson); }
    catch { return false; }
  }

  const callGatePassed = lesson => completed(lesson) || skipped(lesson);

  function unlocked(lesson) {
    for (let previous = 1; previous < lesson; previous++) {
      if (!callGatePassed(previous)) return false;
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

  // Reviewed replies for each situation. Match only the current turn; do not
  // use the hint as an ASR result or accept a phrase from another prompt.
  const shorterPrompts = {
    '这个怎么用啊': {line:['怎么用啊？','Zěnme yòng a?','Как этим пользоваться?'],src:'./assets/panda-street-call-short/l03-zenme-yong-a.mp3'},
    '你晚上有什么计划': {line:['你晚上做什么？','Nǐ wǎnshang zuò shénme?','Что будешь делать вечером?']}
  };
  // Current-turn alternatives. Keep the original model visible and valid.
  const shorterHints = {
    '这个怎么用啊':['我教你。','Wǒ jiāo nǐ.','Я покажу.'],
    '哎你去哪儿呀':['我回家。','Wǒ huí jiā.','Я иду домой.'],
    '吃点儿什么':['来碗面。','Lái wǎn miàn.','Мне миску лапши.'],
    '味道怎么样':['挺好吃。','Tǐng hǎochī.','Довольно вкусно.'],
    '远不远':['不远。','Bù yuǎn.','Недалеко.'],
    '几点下班':['六点。','Liù diǎn.','В шесть.'],
    '累不累':['还行。','Hái xíng.','Нормально.'],
    '几点见':['七点。','Qī diǎn.','В семь.']
  };
  const scenarios = {
    1: ['Встретились со знакомым','Спросили, как дела','Попрощались'],
    2: ['Представились','Обменялись контактами'],
    3: ['Ответили коллеге','Объяснили, как пользоваться','Сказали, куда идёте'],
    4: ['Ответили на вопрос о еде','Сделали заказ','Оценили блюдо'],
    5: ['Подсказали, где метро','Объяснили дорогу','Сказали, далеко ли идти'],
    6: ['Рассказали, чем заняты','Сказали, когда заканчиваете работу','Рассказали, устали ли'],
    7: ['Рассказали о планах','Ответили на приглашение','Договорились о времени'],
  };
  const accepted = {
    '哈喽': ['你好','嗨','哈喽','好久不见','你好好久不见','哈喽好久不见'],
    '最近忙啥呢': ['还行吧','还行','挺好的','最近还行','没啥','没忙啥','没什么','没忙什么','我不太忙','不太忙','我有点忙','有点忙','我很忙','很忙','我最近有点忙','我今天有点忙','我最近很忙','最近有点忙','我在上班','在上班','我在工作','在工作','我在学习','在学习','我最近在学习','我最近在上班','我最近在工作','最近在上班','最近在工作','最近在学习','我在加班','在加班'],
    '先走啦': ['拜拜','再见','回头聊','好回头聊','下次见','明天见','好再见'],
    '加个微信': ['行','行啊','好','好啊','可以','可以啊','没问题','我扫你吧','我扫你','你扫我吧','不方便','不好意思不方便','我没有微信'],
    '你今天忙吗': ['不忙','不太忙','我不忙','我不太忙','不太忙你呢','有点忙','我有点忙','很忙','我很忙','今天有点忙'],
    '这个怎么用啊': ['我教你','我来教你','我给你看看','我给你演示一下','很简单我教你','不好意思我不会','我也不会'],
    '哎你去哪儿呀': ['我要回家','我要回家啦','我回家','我去上班','我去公司','我去买东西','我去吃饭','我去地铁站'],
    '你吃饭了吗': ['吃了','我吃了','吃过了','我吃过了','还没','还没呢','没吃','我还没吃','我还没吃饭','我刚吃完','刚吃完'],
    '吃点儿什么': ['来碗面吧','来碗面','来一碗面','我要一碗面','我想吃面','我想吃米饭','来份米饭','来个包子','来杯茶','我要一杯茶','我先看看'],
    '味道怎么样': ['挺好吃的','挺好吃','好吃','很好吃','不错','还不错','还行','一般','一般吧','有点儿咸','有点咸','太辣了','有点辣','不太好吃','这碗面挺好吃的','还行吧','凑合吧'],
    '地铁站在哪儿': ['就在前面','在前面','在那边','在这边','在左边','在右边','就在路口','就在对面','在对面','我不知道','不好意思我不知道'],
    '怎么走': ['一直走','往前走','往左走','往右走','左转','右转','一直走然后左转','一直走然后右转','过马路','过马路就到了'],
    '远不远': ['不远','不太远','挺近的','很近','有点远','有点儿远','很远','不远五分钟','走路五分钟','走五分钟','走路十分钟'],
    '累不累': ['还行吧','还行','有点累','我有点累','挺累的','很累','不累','我不累','不太累'],
    '你晚上有什么计划': ['还没想好','我还没想好','没什么计划','我没什么计划','我想去吃饭','我想看电影','我想在家休息','我想早点休息','晚上要加班','我晚上要加班'],
    '一起吃饭吧': ['行','行啊','好','好啊','可以啊','可以','没问题','好呀','一起去吧','今天不行','我今天没空','改天吧','不好意思今天不行'],
  };
  const time = '(?:[一二两三四五六七八九十]{1,3}|[0-9]{1,2})点(?:半|(?:零?[一二三四五六七八九十]{1,3}|[0-9]{1,2})分?)?';
  const meeting = new RegExp('^(?:那|我们)?(?:上午|下午|晚上|中午|明天|明天晚上)?'+time+'(?:见面?|吧|怎么样|可以吗)?$');
  const work = new RegExp('^(?:我)?(?:下午|晚上|今天|今天晚上)?'+time+'(?:左右|下班|左右下班)?$');
  const nameIntro = /^(?:你好)?(?:我叫|叫我)(?!什么|谁|名字|我|你|他|她|我们|你们)(?:[\p{Script=Han}·]{1,8}|[A-Za-z][A-Za-z·-]{0,24})(?:就行|就可以)?$/u;

  function conversation(lesson, data, escape, audio, status) {
    let turn = 0;
    const lines = data.dialogs.filter(dialogue => dialogue.length > 1);
    const exchanges = lesson === 2 ? [lines[0], lines[2]].filter(Boolean) : lines;
    const practiced = scenarios[lesson].join(' · ');

    const open = '<button type="button" class="street-gold-link" data-street-open-call>☎ Открыть звонок</button>';
    function render(legacy = false) {
      if (completed(lesson)) {
        const next = lesson < 7 ? '<a class="street-gold-link" href="' + lessonUrl(lesson + 1) + '">Следующий урок →</a>' : '';
        return '<div class="sheet street-conversation"><p>✓ Разговор зачтён.</p><p>'+escape(practiced)+'</p>' + next + (exchanges.length&&!legacy?open.replace('Открыть звонок','Повторить звонок'):'') + '</div>';
      }
      if (turn >= exchanges.length) {
        return '<div class="sheet street-conversation"><p>Разговор пройден. Разреши сайту сохранять данные и нажми «Сохранить прогресс».</p><button type="button" data-street-save>Сохранить прогресс</button>' + status() + '</div>';
      }
      if (!legacy) return '<div class="sheet street-conversation"><p>Отвечай по смыслу: можно сказать по-своему или написать.</p>'+open+'</div>';
      const [cue, response] = exchanges[turn].map(index => data.words[index]);
      return '<div class="sheet street-conversation"><p>Реплика ' + (turn + 1) + ' / ' + exchanges.length + '</p>' +
        '<p lang="zh-Hans"><strong>' + escape(cue[0]) + '</strong></p><p>' + escape(cue[1]) + '</p><p>' + escape(cue[2]) + '</p>' +
        audio(cue[0], 'Слушать Панду') +
        '<form data-street-answer><label for="street-reply">Ответь по-китайски: ' + escape(response[2]) + '</label>' +
        '<input id="street-reply" lang="zh-Hans" autocomplete="off" required><button type="submit">Ответить</button></form>' +
        '<button type="button" data-street-hint>Подсказка</button><p data-street-model hidden>' + escape(response[0]) + ' · ' + escape(response[1]) + '</p>' + status() + '</div>';
    }

    function matches(value) {
      if (!exchanges[turn]) return false;
      const [cue, reply] = exchanges[turn].map(i => data.words[i]);
      const key = normalize(cue[0]);
      const text = normalize(value);
      if (text === normalize(reply[0])) return true;
      if (accepted[key]?.includes(text)) return true;
      if (key === '怎么称呼你') {
        return !/(?:叫什么|怎么称呼|叫我吃饭)/.test(text) && nameIntro.test(text);
      }
      if (key === '几点下班') return work.test(text);
      if (key === '几点见') return meeting.test(text);
      return false;
    }
    function answer(value) {
      if (!matches(value)) return false;
      turn++;
      if (turn === exchanges.length) complete(lesson);
      return true;
    }

    function openCall(card=null, onSkip=null) {
      if(!exchanges.length)return false;
      const ui=window.PandaStreetSharedCall;
      if(!ui){if(card)card.outerHTML=render(true);return false}
      if(turn>=exchanges.length)turn=0;
      const refresh=()=>{if(card){const current=document.querySelector('.street-conversation');if(current)current.outerHTML=render()}};
      const close=()=>{if(card){refresh();document.querySelector('.street-conversation button,.street-conversation a')?.focus()}};
      function next(){
        const [cue,response]=exchanges[turn].map(index=>data.words[index]);
        const key=normalize(cue[0]);
        const shortened=shorterPrompts[key];
        const pack=window.PandaStreetVoiceV20261125;
        const shortClip=shortened?.src ? {src:shortened.src} : shortened && pack?.lookup(shortened.line[0],'male');
        const spoken=shortClip?shortened.line:cue;
        const clip=shortClip||pack?.byText(cue[0]);
        const answerHint=shorterHints[key];
        let hints=answerHint&&matches(answerHint[0])?[answerHint,response]:response;
        const tasteTurn=lesson===4&&key==='味道怎么样';
        // Lesson 4 model and extension, followed by two familiar reviews from lesson 1.
        const tasteHints=tasteTurn?[
          response,
          ['这碗面挺好吃的。','Zhè wǎn miàn tǐng hǎochī de.','Эта лапша довольно вкусная.'],
          ['还行吧。','Hái xíng ba.','Нормально, вроде.'],
          ['凑合吧。','Còuhe ba.','Ну, сойдёт.']
        ].map(row=>[...row.slice(0,3),pack?.lookup(row[0],'male')?.src])
         .filter(row=>row[3]&&matches(row[0])):[];
        const tasteReady=tasteHints.length>0;
        if(tasteTurn)hints=tasteReady?tasteHints:response;
        const playTasteHint=(value)=>{
          const src=tasteHints.find(row=>row[0]===value)?.[3];
          if(!tasteReady||!src)return;
          const recording=new Audio(src);
          if(ui.ownAudio(recording,false))recording.play().catch(()=>{});
        };
        const repeat=(tell)=>{
          if(!clip){tell?.('Для этой фразы пока нет отдельной записи.');return}
          const recording=new Audio(clip.src);
          if(ui.ownAudio(recording))recording.play().catch(()=>tell?.('Не удалось воспроизвести запись.'));
        };
        ui.mount({phase:'active',question:spoken,hint:hints,voiceMatch:matches,close,repeat,
          ...(tasteReady?{hintTapAudio:true,playHint:playTasteHint}:{}),
          reply:(value,tell)=>{
            if(!answer(value)){tell('Не удалось сопоставить ответ с этим вопросом. Попробуй сказать короче или открой подсказку.');return false}
            refresh();
            if(turn<exchanges.length){next();return true}
            ui.mount({phase:'ended',feedback:practiced+'.',close});return true;
          }});
        repeat();
      }
      ui.start();
      ui.mount({phase:'incoming',close,accept:next,skip:onSkip});
      return true;
    }

    let skipByController = null;
    function setSkipHandler(handler) { skipByController = handler; }

    document.addEventListener('click', event => {
      const card=event.target.closest('button[data-street-open-call]')?.closest('.street-conversation');
      if(card)openCall(card,skipByController);
    });
    return { render, answer, openCall, setSkipHandler };
  }

  window.PandaStreetCourseProgress = { completed, skipped, skip, callGatePassed, unlocked, complete, map, lessonUrl, conversation };
})();
