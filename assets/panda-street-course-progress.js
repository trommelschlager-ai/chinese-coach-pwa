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
  // Exact lesson or review phrases; do not show future lesson recordings.
  const reviewedHints = [
    {
      "哈喽": [
        [
          "嗨！",
          "Hāi!",
          "Хай!"
        ],
        [
          "哈喽！",
          "Hālou!",
          "Привет!"
        ]
      ],
      "最近忙啥呢": [
        [
          "没啥。",
          "Méi shá.",
          "Да ничего особенного."
        ],
        [
          "挺好的！",
          "Tǐng hǎo de!",
          "Вполне хорошо!"
        ],
        [
          "老样子。",
          "Lǎo yàngzi.",
          "Всё по-старому."
        ]
      ],
      "先走啦": [
        [
          "拜拜！",
          "Bàibài!",
          "Пока!"
        ]
      ]
    },
    {
      "加个微信": [
        [
          "我扫你吧。",
          "Wǒ sǎo nǐ ba.",
          "Давай я отсканирую твой код."
        ]
      ]
    },
    {},
    {
      "你吃饭了吗": [
        [
          "我还没吃饭呢。",
          "Wǒ hái méi chīfàn ne.",
          "Я ещё не ел."
        ]
      ],
      "吃点儿什么": [
        [
          "给我来碗面吧。",
          "Gěi wǒ lái wǎn miàn ba.",
          "Мне, пожалуйста, миску лапши."
        ]
      ],
      "味道怎么样": [
        [
          "这碗面挺好吃的。",
          "Zhè wǎn miàn tǐng hǎochī de.",
          "Эта лапша довольно вкусная."
        ],
        [
          "还行吧。",
          "Hái xíng ba.",
          "Да нормально вроде."
        ],
        [
          "凑合吧。",
          "Còuhe ba.",
          "Более-менее."
        ]
      ]
    },
    {
      "地铁站在哪儿": [
        [
          "地铁站就在前面。",
          "Dìtiězhàn jiù zài qiánmiàn.",
          "Метро прямо впереди."
        ]
      ],
      "怎么走": [
        [
          "往左拐。",
          "Wǎng zuǒ guǎi.",
          "Поверните налево."
        ],
        [
          "到前面往左拐。",
          "Dào qiánmiàn wǎng zuǒ guǎi.",
          "Впереди поверните налево."
        ],
        [
          "从这儿一直走。",
          "Cóng zhèr yìzhí zǒu.",
          "Отсюда идите прямо."
        ]
      ],
      "远不远": [
        [
          "不远，走五分钟。",
          "Bù yuǎn, zǒu wǔ fēnzhōng.",
          "Недалеко, пять минут пешком."
        ]
      ]
    },
    {
      "最近忙啥呢": [
        [
          "我今天有点忙。",
          "Wǒ jīntiān yǒudiǎn máng.",
          "Я сегодня немного занят."
        ],
        [
          "我在餐厅工作。",
          "Wǒ zài cāntīng gōngzuò.",
          "Я работаю в ресторане."
        ],
        [
          "还行吧。",
          "Hái xíng ba.",
          "Нормально вроде."
        ],
        [
          "没啥。",
          "Méi shá.",
          "Да ничего особенного."
        ]
      ],
      "几点下班": [
        [
          "我今天六点下班。",
          "Wǒ jīntiān liù diǎn xiàbān.",
          "Я сегодня заканчиваю в шесть."
        ]
      ],
      "累不累": [
        [
          "今天还行吧。",
          "Jīntiān hái xíng ba.",
          "Сегодня вроде нормально."
        ],
        [
          "凑合吧。",
          "Còuhe ba.",
          "Более-менее."
        ]
      ]
    },
    {
      "你晚上有什么计划": [
        [
          "我还没想好呢。",
          "Wǒ hái méi xiǎng hǎo ne.",
          "Я ещё не решил."
        ]
      ],
      "一起吃饭吧": [
        [
          "好呀！",
          "Hǎo ya!",
          "Давай!"
        ],
        [
          "行啊，没问题！",
          "Xíng a, méi wèntí!",
          "Давай, без проблем!"
        ]
      ],
      "几点见": [
        [
          "晚上七点见！",
          "Wǎnshang qī diǎn jiàn!",
          "До встречи в семь вечера!"
        ],
        [
          "七点门口见！",
          "Qī diǎn ménkǒu jiàn!",
          "В семь у входа!"
        ]
      ]
    }
  ];
  const reviewedAudio = {"行啊！":"data:audio/mpeg;base64,SUQzBAAAAAAAIlRTU0UAAAAOAAADTGF2ZjYxLjcuMTAzAAAAAAAAAAAAAAD/8xTEAAAAA/wAAAAAUSqtuSfiO2z87yD/8xTECwAAA/wAAAAAkpBmyVkt3zKLDvb/8xTEFgAAA/wAAAAAORmh8Xrody4QRSb/86TEIRfzAimcEEY8Hy+nBCZPQQVGP7ITEdgNgbS6dewnvCePCJ57wvIO2TWdl8jzqd/zS//Bc8jrL/xlPQObBN//U36n1o2cB8mtgAqpuSfALr/p7Tu1TE6JJRrcz687Ed0Qnu07NYERocMB8TAy80NDZUeCQcB9aCQqcApcqeFZmqWCThXmFiM5GC+dwi0N29i3rd/7P7v/y6pauYKKVyhZuCQO1jA5+EXc8nepzvdJaWGCwP/WcmzbLEDQegWgOYtnmRwuMC1kNQVP++A6wd4A+BbCUS6qaqCLiWIsgSBKf2MTdaaCAwZfRL5fL49P+g1TJpupZLj0HAYlNRIDj/pr6DakFrV2ZBBEwUXy+o0Jf//6/29SFSCl2TNjRd3/81TE1BPJGimdQhAA1G6H/+fvTJ62Cc+0XLmXuE/yx262WyWS2ySQyNpoIzEIEADaEwxICSoBEQSYAC1JsTsQwz1eRdVSaBigKeK/oVL1xRIeinKv9r7nspV1A00+mLbtSnqq7Y601uTqQZBsXouvovBW+WM/Xs//83TE7yU7Mj5dmGgAyoMja6EPrCOE01nLk1mDp3tLgOmgXkPuzEG3h2++kohl/Xsjcrkb/PlDDc4lEXngLkxIqetSz1PDEDx2RQNOSuVUl6R/Y3MZO5NNLh6aeVyaV4KtuajzWKR9YAhiMS6CqsfuU0zJX4hx/alNKYOpKavSymty/KaWs7MojUMw9fqSOOWtfre7FNZsXctYamIEuVbcvp68ERSJROb/86TE9UsMOjpfmsAANw3P3qebt2ZjXKWXXcZdfmr9+3evXbGs8sbN///////f///9yr2R5Sm/T0/Yfp/pNWafDGnp76oS72fa3SyVyy57uS6F4t2JAtaN2gvNeTXkv27u+spLyB30Lhuc0FM9bDsK0KhfyOvgyhDRTRpSWKDaJa71OGDxZ2WhhcNL1nZqlviyguuBSTLLEijVXEJC6BUVu08wcCBBYwDjjwICncBibMIQooDhEB8SkkmWHed00B5hFA7cyLj6WGQ00iUEzS2TgEVEgvYpY6mckaqivEngRsLYKCLsL+AwAHANQYqXDMcdQJTV8EhHs63ZlpZOB1hC5C9KZeCV7nOys+CWVl71awAIiOlRAswlQoAWsJQx4dL/88TE21yEOlZf2MgAHfO4nuimviWpkJ4mQE9qPDw0Je9QcChhhYJDTDXOuuA3Hk7sSZ/KWJSzJ0FSMslll32txeMyJpCpG8VJFL33GUNMdty2lsvoIzftRBxL1h2JBSRSZgNy4XL43G3XlEbpn8qRxnEBwvv3GAP5ElyNoyOHpZKp2NuA8LwK2Oo1iHYvL3ccCrFpY1uHlhHTS8bSvE4HwaW5+phCRXfFXI1mQ1x1KVfCGMbg994hTQlMdnb/vE5jO56VwO9zeusztmMaVvDkIuPaqssSCYalr123nhmRT1E9Tc3TuT0ErQW4nO6JeoRAgRX7uq/GShg3qfcttES1hnqkNEUhE4kwSzkSfx/GsofA5heRvhGJMpASHHBwwSNtjWFIxPm2yFs8M1q9LEH7ZRlNxtm65GqrHYgYACRTeWA2pQIzR+inT6EsjkLwhCIWi5m4QgnheBDx9KwsZ1gpyuZX6rbVYAYE03Celza15EzmQb8vSj1EjuH+oz2MgG3/87TE3FOsOnL0xh78oI2EgeFiCGQrDtHWiHDb5GnGCMFhVQuYOcL84x+JxQKk860SRgjHRCMYGAMwdEY4y/k7YMKBOJ1HzIZqR8PREvmMW+Cr378v4dZ/t14ilKorGK+HTWpmOIbwVjMqEPUagQxwVDwgYhZfCSC2CGHScbLHvcVCZJXAzBKcBgyBQwPtSXSV9ZBFobhsYAfFiEHpoTE6GSjM1KBTXxGm9sSpDOC1EWSpa1jsrJ8L4hCcahQZkhWV18Tt1GGSx/17r4RnZaW4VVRTgFuUTeenqPC6kWh8sgMoES25DUWjpityQ3bFKk6Gov1PM/beURxl8XcBIhqzjsta61JQd/0d0cxARHxWxfamqJr9NBi8FPu1922nt3QJqZzDFC+7LE6nIVOW7gdDyO000/LAwaFfrK5UyhgkUUAbq3dw5dA0FTK52Yp5wmP/88TE0FTUOob2wzB8ruN3ZSq5gbQoEWupUrh9Ggv69DW4EcKekTL5LRMzhhlEghSsEVaY0aKWtPCyJl9dStRFd8BqKK/U8/eoZb+KrnYgvBgbZHZrcWDjDM1cSJkGbX30UdZk+zttwdlnynmkQiFzzT4rF68+xZbjuLvlKPEbZw0+su99X0k9mneZps5WdOjV/f65iahYiAK0fYmqiyq/XWy8MILBS9j+RyXxe3XnsafVPD96rNwLT6sxrCsbZiygpj+89xXTpKkKEaONNQhXGX2mQa1b9h8uUZ03JZV7xoeaadnz2ltUiSKamvRtUFwbBsAQhihBQ3XRIGM6yCl9f6lAnDxEkLC9AziwUy4hE8mraJp6baeIMQuro+DKhRePub21/tAjZ0EM/POP5dfG1n/zfkRGf/551u385Hd0kXfd7zLIQzbUd9nSlf25mZmIXAAgN4uRjUWy7wowhaBXM0V8+PZkUirQiNFbmWRqYmdVv9Syx3OJqWAuXUJ9nfj/84TE7y6UHrscwk0ccDx5twWOts7vrWPp/hr7B8f/E+GTdXjBFh4YYp3qKNDV+P8Z/wzRW1Uw6IS/LCpC+FGq4awWEx3JZYYTqRfVUKMX+AeRRGIrkiX5KqNqVywh7SwspfFRSEyRoF30lY+KW7yfeW9zknBNKrg7cKcfv8jCcHmEk/3P9sfsp4U/NzDaWxRA9Gvnhkv+2Et/M5O0heb8wPz0z0+9Scro6HrfvNX6dmNztGsNppW+X+GWbQayieb/85TE5zUUCrMSe809VQcrY7XMr5WZkdx4VDvOouCXOEysxr67bG3eLC3WSP4W/Ld/Dq3KFqgxlmY/LM5iImK9bVA9Os/j8OxxYGEIcnxhKktTqXSnBlBxQ1wlf0zI/wpGD5aY2ROUmgdQL2ewRnQdEhBD1qp9l13IlaiqhjuJE0jA1QrySgwUZDErzVytteK1B5wOGAmCSErIG/EnA0QkVmM5xeL6hJCbgkRO29XtR8nWSyROlgGIT8eaSLIwRzNxTl70zOyBuBY0WIWh6PQ18/ju56LCqnOZiOFStjs+oR1qtggmaPl2pWBQHSdsCZD/86TE9UiUOprgfh/ETLBPM74+PglCqweH6mrDVMbcLcOAnVBRoX1WxKNpq2R4rfiSK9fN0rujHCivVfcyQ/RRLArkebyOqqJz3cLKGJGTC2rNFBdVztKpPNYbrahx56e8rDF3E376iOD+Sk9i/w1aikIeaGomsIpc0BN4FOKHERaZKy13P4+LfRGNyl9l3s8VUUBMAoQnln0ikOSC4CRIIAM4FgIYQCPdrccf6GEymKJDMzVOKCoDW3AoBqir2Mk0lIMYkGqk6JgZs7TSNA+Nll0HFhA40vyjcyQssn4AiALIAwDbCAWI9oDCCJ0a7MpMGAFoBx14k+mAPyOC0g6kEJqA0ogASIplLkqiAkGiUsaIqQxUOOThIkETkcmCr0n/88TE5VfEOobAfl94GX8UTaakKzwhBe5R8uWnygAbsr8uE0J/FOGpyxZgjCVoS+bbWNhX2ejYCP50k5IQQIYsR6uRjCTByCSD4O8gBeooxGBmW2At52iziZnSuFQQEtphIlZf0oRtRD5nPMw1eWFWGElmhVnSmDxMtOssNOoI/RDhiGShrRv92Md4imgIAVkJ+0JMKcFrsEC4fHkSbH0qxHquWIDW7kG2Qzyi1E42eUnK/UvbHnynkrMQzM5AsXqXiu8kevM9vzTY4nysdvo38XKaUrMzM/UwUMIMteZmejSvD5DGCSieBPCcJpkgSWDkgeB8RsTFbiAQQPoW16Hxt5Ur+cj1HsKY2yswy1+TiEkCsTa3GEDdIOdJx8kqCFLz/N7//8vPz2sZS8R7czBLVmv2S7V5348M1ZedoMSPQ+Y/uAv5pYZod0TyAEzaNz9r7JBMpBAItAVI81eGam6SUzdmMRa3GKeOUk/hfoqVYiQnF5EhRLsjXZWZR8193nf/84TE+S9D+r8aYk3lnfwNRG5wRCGFjaChVJY7s1deS25GdvXlCfqIGqMUcyLOmM0qdlZP//ZcXVqSOL5U9DksuBooaISmozmSpClEuVrFpVSf6aKkhJfkdGZlFBVsR+9kqLAUwGj4IiJC9ULG1EYWloBUKCRVkhhU1WfWRlRYlSiKyCVHjcyehK1AqoXhv1y7G3/BnKatel0axFDUNsKyxQ1//T16r1uR/etOPlJKUuWa3yjBh6rSuN11mbmpViv/85TE7zn8NqsAw9McTjlYaIyRyIhqiyZAKcqBoPs6WPI/l3I3csQQy+vPxep2OfQX7GPzFlKjZcztO4i3wUGjHb9Gjx6b1YJreLUHecfSHWePQbJtLAmcti6M26f/+P/ZZrwitfUHfj/iHk0wLy1NlfwL4KC1BcJgEnFR0QXBDT//+l+GVnY2Z1DhEOlxmPVS42Zv/Zk6qTNgj8z/SEqoH/jK0Mj1cnpQ/U6Gaql5eniHQJTWySlYOdbJmjIJqEcbgdmHC5rZiYacHUVyDSBFLKtLEByPaj15777RL1916WYgaNRSmf+VRKKe3S5JW+z/84TE6im0Jsse0scdo5qPvPaUrb6bw+WfNztV/1YOAXA1gHBckXUzW3L8zJgs2gDkh0YIQjO3H+651MtqQDboqYD6aFqtai+ZyTZNuRU2OA6OtrXzTaprW5VBYeUxS6f/zGh0crZilqV3060JyC3KCzOd2YecPe1nN8/MpebRqYtU9YbqAJz/QAHeovKSl+I6W2bwKnixhf4FpZqOkQaxETm7MFlsbh2MS6JUtWpqWZXMd2O39zHOTl2R2X3iTlv/84TE9i6UCrse2gt0dn6TdaiyiBrTyu46kHgyAiclIyM1fxRroOospCfOF1MVk5fWpID9tFa1Ld80/odqp7Kz0zubn1n0T6WCgJByHCsZDKyO6mFzqICGAQqsg9S2cH//pTuVWogqvV6sldLscyLOUtFtbaa7EYhjWkYeQlntAocD+WoADzsAAb83PgBHmCRxOqQlqEPsHixJNAIKYAkHUSDjdmtHJPel+Nf6l+9XvZ4/Y5fq08zdrve1RSD+qDT/84TE7ixj2qI+ywVsJOKojgREMgiwSRY7mrrswSu1dC1eh1rWtqTtxAOSZVMwdOX+fme0UU7KzN6M//83lL+RpRYhRcguYTYVIJN2e8OE+/21Z8RQrkK5JP/K0QLYYKAMIDxYhqChxQ5vynEjVnczMLXF/qp90e1d01UAH6jchZwwi1jFIAVrMUdOgYMMBOHYKx0AtAtrKisAqXtyZe/zOnkuOvSwRA1NOdt3q8Tlr7yqAl6wgUAtVTdRIfYLgGL/84TE7ypL5qI+ywtNUuUGWs1hhzdWWto6bgKUGmttZ9S2tOkwmEQakqWJgWEgWKH05ipBBiAp69+28Wsyynn6qGct////+ro+91MRjlJRqezogmPoY7FHw49GWMKQeUQHxFo5F/+agsUSFnAYRFhocURDwwVHCD/XKPccQTHLq6CpZhrhhCVVCMDH9Unpo5oCY0OAIQ6Y2fFTJdQLAzWAMoW79C4MLomUwPWfeLxF34ccslEzidyOn/To840AxvD/84TE+C/T+oAc0ktsUzXc31SIoFwdS00sr/9j/LavJxh3JW5EqytSZlilWmn/fxBRMOqNccm7G////mc6MrCRlJCZldXFlQkhWKHWVGN3PMPlKrIMRSEdNCzSsv/6IPDphpGFhZZzB4799ckScpSqZHdi1KgseKsqEFJvVLedIsalMElTJKggGICI18aMYEwYMKqOIyKKtZjTNk6oFn3+dl0Yg5IjGJaPmVa45bb7X1tXz1mK0BZlgGqmEPuqH1D/84TE6ykEEoje0kr45qN/9K61vJuxosOGQODhjQkC8ByWwq5QToIZn//////////7D3JTmvSUkOSKUOB7TZg2v3i//59ZjWlZCYh4mrirGDiybSVSv/9reyoMrVfuJpvh0WhjoVdHksdVQSHt0lio6ALoCa3rdzh0G7EJLOACsPStLfAmAfiITLWTIBpAylOCjYCgOV44ypkwIYZcyxhTQV3yuijdd6RosKHFjiTlETLPgWWYLiwJnCQ4eIQ6FpL/83TE+itEDoQ+0xDsqruK2qJmXIGnsIJ4wfMvHYoONdOEqeK/////+0iO6/UqGbqZzquDRYidYI4V5YW9L0S4HHMh1JMVUO2m1NCWeWN+q+P376gcPpC/inj34+niQ6eNrJpJrq9puxogLV8V1+HQqLG+kKBOIGCQRiwYgPEg814eDgGaahYYUoX2qIAVBemni3j2Ok7IBC6IKCElJ24zJ2WoK5NdqaP/84TE6Co8DoAe0ZEIWbkykgauCBFiNEKyS8T2KBTVEDFLo4WHoJkYMRMDs6ETCAg2ExuXYfPzDE///7XOHjXKGK65RkVyxaisr8shBy6mjTR6LPzEe1S+ddSxjGzwDxkaA8FSnlTjHMMuOnnM5dDyR07bmWFmrWLf/nnnIQSSgAAnamjMFCEZFVJQdJ0BOYCVUDzAio5QzWOsODg5Cej2ARtv1hwuBvwjmluYiFvw1hDglbAVlb0siAMLLjaIkYL/84TE8ixEDoQ+2k74rCIofIFSaDCGMyiBRhqMnE5ckNr1h7t9S97vRYTihtB7BgwxYW6gsQwpZCK5duk///v8n5ffI9FF4YsMheDz3+4av7e0MQkfUotTW027jK+30d+Z0R5t6HmIYWHxgBghE4cCxKCBUwKO9jFSkw7D9ESReIQaQpb3sldcf/WKnbKk/JDo6epAICmW/7Lvqo8Avr2JkHB7NFVguxPpuaeh0fGTWMso3yCiiq9C5jwswTch1W7/84TE9DGUIoS+2lENXOjXAEPU9RsVrUIvGLTCVg8W3fXLX34W/OjyL1Dr5IPMTofwq7QqoWHHSkPkCYmNoAjnQCocgrDaOs3ppXPaLDHoESFBGp3+v8//H//zFXMa7EyAwI8Ga7f9b7+7bhBcZMHppTsIXFe6dP0nKcWx16k3bew52Aq0Cl7GbYfn/n7KZC5QdEEc8Swve1LCBEPyIfmfnJx0hFOH9aoALRp/6X60m42soQ4PNKGQNrOvu02GVjj/85TE4DHjqqGeww0ZRVgjxxdib0XqdwI9TuxXZ9CIarWEhFG0/AlSEAyeDbiOr3x9op0s1YqG1yiy+QW1iiEGPFOxxAYC4gQHY8ojkc/llkkBxUkC7kEClDKpN0lE3m366XGk2UPU8+vr+Uv9raHower0wdw2Q7vTvTnpfttFIW83VEIU/M7zvTpTwTcQZN01TxdJF1e+5lyeU9VA7j274vi76WB3QWqVQAKRSb2TUXAGvRCyJfvUwcz5uboRY2wp6pAh6vIe/S6EKw8Zh1YJmXgyyKUkpJD9oqp/r1Pygza7v/F9KpAjMhNkJM5GzND/84TE+yyUKrB+wlENrkq57ViJIdKMvx2R6f5IsY7RoCUMDhXMQpFdQQgTKzd4ZwcWLCjf//zPYQ7UFwTqYWIQE4IR0cy1S6OYd2rV6mZXchSbRinVHyFYwxXvjKrFFIHdXcbUEgd0zxX+QAPdTf7b2aiTK1DUy4yKqqpxGhvn6tmQ442Uy1y6MNnfsyExZYuCfpjT9/Awmpbva106pPRRZEuwuf/u70lkmoeLPItr/MxkTj0AIlqXsrZvrAIg3Qz/83TE+yj7+rG+ekT5PgUHpqtW3zrC6VYVG+zeaT/z////+NdvcqdJVQVGb/lOHqf0UfowMmqeAssuyw8V9yO5dojUd4M8FN8NpRxxSnrCAAJ6r9rvYThmNtDSxHc5uLU+khNtkjMpe1Ls/ihZzkMc8Zk6BYURF0Sp6CsKw9J2d9s6zJci1DLynXujRKUguNM7fvxhviRWfIA29uPjW+rRTJhQiBEIG1//83TE8iWberW+eYdNd06WTOVVxnCOROIcWqBxTnmQqkGOt5p/88kAqX+8OGWRv7f7MRpr5kqmpeCFbYO4Iy/WbUJhIxxZK3/8P/hpwVPVRkxALZLSu+RiVxRqmqKJP2xWKNdIfHq5qp+qIh+ENMk/AegXahKFOR6vwGXMR2UR5yXWmZnF/6s6zcr4ioGp6tfK61wOBqMiUOcqHVz6GivFxjWWFWockz//83TE9icMCqpeekb582sFypEQjLWojHKf68MdXk9VKlDYaFsaHrypVTK1tPDr/8pxKf/zXc1tayvzPpF/ZzNHDXP3oqybbN+V28XwfWPmmgWzhtY51aY99zIDSXpZvGS4hRJzQeZOltXS/CsfqtJCrTtfLcZJFCMsBZFgHuwCBG8eCvQ0DQjDIVEL53tofVRUxNEprBNPtZiGGeTZcwGBNBUlrETUljT/83TE9CjzwpY+exEQyhJRSDiaFmLTUs/g3ErGEt9uhm/T80my7lRJV5RNBHDuJZmFH0Zzq/GLNeflDs//wo16J/2Kcuq8LUU2zgTDqy/IUO116TK3dv7SX8zVmP5/Gb/8KSrTJkA6QrLeFMMA9VUadiZqJ5dhcGFSxXUqiTiuZIQdQtqPJSoUiYqWP1nZSUqmGiFGoR0KU8TQVuVKDJi2ern+V8gVMBr/84TE6ylMHooeekcYVZhkftXfWhLSEkv/E68fwamABpsRHTVZbDNZfpGGpU/hM4XoR9LNv/yjXyz6Ss2Z0zDOqERGWrdy/qvwBAjaARDycOXAq+bj1MKIgAAoKMfANksKwvKhYRKEOD5WrcMmBIVWg0+QkgrKpzULsAKhxE6QMc8GQaqGmKThDziL0QdNRFTVnf7tI43iy7xF193pXE8KV64KpaYysQ5Qxo8FltGtXEnc4ULWLY3ErAtYxJzZiC3/82TE+COzKoY+ekcVXPm0OkvmK420fUKVY22AvHcTf3T0FE2R4U9qsFMuJAaNwVKSQKkdxt0bdTXGlwFS0kuyUyj6RaNzt9fl4x/1xkkKRt/fjGcRIRDBeTTW5x+KRpkaBsQih404QjYiCwiDoQVXBBaUwJuwZDXWNCklZRItYd6OSGeYbvW8pZWDQ6FCC2j/84TE7Cm7omI2eM3MEG1HRbEuo4kFVxBsrU/oONOIoabfFq5OOZ2i3qtZaJggeTNxK5kw0+v6rEDTa/i+Oz5FTriaxU3KaORFQ48TIgr///ZlP8Qd6ioyQEbG23pIagr50ni3q4wlKp9tEva4u2LMVW0jSnMuIZIxoOnULlYrKwkOoForMjCJqHqrRNL3loWKhRptCqcxelmiqqsUSFJNQVItjcYeSS37GZ89WZtlo0yK6IsqmOY9RnqWUWYQHmv/82TE+CNa6m5ewlBcPdFVWw5hFxJymZfTBo6CVeGMpitST/q50f9T/04iEQrTWFnE7H1T8VQQDkSke2sttkopcsTCmgeSUS2rEpnnlyU3Kt4DotplzG0aJS5GVl7URye4voWknXtBChMFPeotXJvvYgaBapD1pqjqrfTruSSJprFwiinv7LSrYA8LNFBAasf/83TE7SUDklJeekTcEe52JSqCgJNoYlFBjGMGEEjllGUy0Q8tsav//3uZ51DKMXEpfafSZjdNZ/cs7u7cq+9J/yRhgjGMlLTBiJPj2cADpBGrLJZY7I2QqKRSJVTMlmvHFiIDTaqEmImliayXOQoY0tLayiwmJgayITmblAY9KHa6quRVUPNsiq5am4k6u0WBnvDFGqgIxgyiwUzUhIUdkbVSOxarARn/83TE9CcD8lJeYYdpzarltGPVRl+lYKY7VKCqsaZF2hQ2FRZ4iOqEIydxZPdQHbKVabveqhiAo5bZfgeWvo/+ywGbEDcyxpE5kpzMshdtWh4+vm2ExhXFCnSel+U625sWO6IKhAjUEZDNjBQMq0yGhx2AwogaOrHMaKCYXSULBoWoS4+iRgtsd14/R93/9PdVhRW9uR8ALY/MAM7oz0Zbu2dta3Ity1//82TE8x/izjZeSYcgCfS1JUTPk4hhDMIKABNQEDNzQYUZChQhI0oMYxzJOqtofyNmAPp3U1eUiQzBLcOaA3zTQmJCaiKga17P5XNa//e30q2NVvkkCs4qICr6SScA8Ra75L8kzzwt6bffv+QaVVbXGCAaDJ8cHWlDgwiwTxEGQM8FBFDZF40PpYwskAsXLkX/80TE9hbJyjG8CYdELA2bRF/aPO1t///99X+YJFHtpx8A8YwGN+ZojKeTgVMmbalZmROodJbFOAzz+a8sgM93Re2dbRWpBtaWQmXVzLbyeesiUg6Uyos3QhaR3+CQcgj/81TE7RhKGimcGEYYDCZgeLBYyZLjnof8Qv//qOgd//9f5AbVTEFNRVVMQU1FMy4xMDBVVUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/8zTE9hHA6i2cCAYoVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/81TE6hbKLiWcCAagVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/8xTE9AAAA/wAAAAAVVVVVVVVVVVVVVX/8xTE9AAAA0gAAAAAVVVVVVVVVVVVVVU="};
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
      if (reviewedHints[lesson-1]?.[key]?.some(row=>normalize(row[0])===text)) return true;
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
        const reviewed=reviewedHints[lesson-1]?.[key]??[];
        const rows=[response,...reviewed].map(row=>[...row.slice(0,3),pack?.lookup(row[0],'male')?.src||reviewedAudio[row[0]]]);
        const seen=new Set();
        const voiced=rows.filter(row=>{
          const k=normalize(row[0]);
          if(seen.has(k)||!row[3]||!matches(row[0]))return false;
          seen.add(k);return true;
        });
        if(voiced.length)hints=voiced;
        else hints=response;
        const playReviewed=value=>{
          const src=voiced.find(row=>normalize(row[0])===normalize(value))?.[3];
          if(!src)return;
          const a=new Audio(src);
          if(ui.ownAudio(a,false))a.play().catch(()=>{});
        };
        const repeat=(tell)=>{
          if(!clip){tell?.('Для этой фразы пока нет отдельной записи.');return}
          const recording=new Audio(clip.src);
          if(ui.ownAudio(recording))recording.play().catch(()=>tell?.('Не удалось воспроизвести запись.'));
        };
        ui.mount({phase:'active',question:spoken,hint:hints,voiceMatch:matches,close,repeat,
          ...(voiced.length?{hintTapAudio:true,playHint:playReviewed}:{}),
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
