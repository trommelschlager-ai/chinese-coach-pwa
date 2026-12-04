// Reviewed, exact question-specific suggestions for the two classic call pilots.
// Pinyin is dictionary-style with lexical tones; common 一/不 sandhi where shown.
// Difficulty labels are relative to the question, not formal CEFR certification.
const raw={
  "你好": [
    [
      "你好！",
      "Nǐ hǎo!",
      "Привет!"
    ],
    [
      "您好！",
      "Nín hǎo!",
      "Здравствуйте!"
    ],
    [
      "你好呀！",
      "Nǐ hǎo ya!",
      "Привет! (дружелюбно)"
    ],
    [
      "你好，朋友！",
      "Nǐ hǎo, péngyou!",
      "Привет, друг!"
    ],
    [
      "你好，我叫小明。",
      "Nǐ hǎo, wǒ jiào Xiǎomíng.",
      "Привет, меня зовут Сяомин."
    ],
    [
      "你好，很高兴认识你。",
      "Nǐ hǎo, hěn gāoxìng rènshi nǐ.",
      "Привет, приятно познакомиться."
    ]
  ],
  "你好吗": [
    [
      "很好。",
      "Hěn hǎo.",
      "Хорошо."
    ],
    [
      "我很好。",
      "Wǒ hěn hǎo.",
      "У меня всё хорошо."
    ],
    [
      "我很好，谢谢。",
      "Wǒ hěn hǎo, xièxie.",
      "У меня всё хорошо, спасибо."
    ],
    [
      "我今天很好。",
      "Wǒ jīntiān hěn hǎo.",
      "Сегодня у меня всё хорошо."
    ],
    [
      "我很好，你呢？",
      "Wǒ hěn hǎo, nǐ ne?",
      "У меня всё хорошо, а у тебя?"
    ],
    [
      "我今天很好，谢谢你。",
      "Wǒ jīntiān hěn hǎo, xièxie nǐ.",
      "Сегодня у меня всё хорошо, спасибо тебе."
    ]
  ],
  "你早上做什么": [
    [
      "我七点起床。",
      "Wǒ qī diǎn qǐchuáng.",
      "Я встаю в семь."
    ],
    [
      "我早上刷牙。",
      "Wǒ zǎoshang shuāyá.",
      "Утром я чищу зубы."
    ],
    [
      "我早上吃早饭。",
      "Wǒ zǎoshang chī zǎofàn.",
      "Утром я завтракаю."
    ],
    [
      "我每天七点起床。",
      "Wǒ měitiān qī diǎn qǐchuáng.",
      "Я каждый день встаю в семь."
    ],
    [
      "我每天早上六点半起床。",
      "Wǒ měitiān zǎoshang liù diǎn bàn qǐchuáng.",
      "Каждое утро я встаю в половине седьмого."
    ],
    [
      "我每天早上都学习中文。",
      "Wǒ měitiān zǎoshang dōu xuéxí Zhōngwén.",
      "Каждое утро я учу китайский."
    ]
  ],
  "你起床以后做什么": [
    [
      "我洗脸。",
      "Wǒ xǐliǎn.",
      "Я умываюсь."
    ],
    [
      "我刷牙。",
      "Wǒ shuāyá.",
      "Я чищу зубы."
    ],
    [
      "我早上吃早饭。",
      "Wǒ zǎoshang chī zǎofàn.",
      "Утром я завтракаю."
    ],
    [
      "我起床以后洗脸。",
      "Wǒ qǐchuáng yǐhòu xǐliǎn.",
      "После подъёма я умываюсь."
    ],
    [
      "我每天起床以后都刷牙。",
      "Wǒ měitiān qǐchuáng yǐhòu dōu shuāyá.",
      "Каждый день после подъёма я чищу зубы."
    ],
    [
      "我今天起床以后不吃早饭。",
      "Wǒ jīntiān qǐchuáng yǐhòu bù chī zǎofàn.",
      "Сегодня после подъёма я не завтракаю."
    ]
  ],
  "你上午做什么": [
    [
      "我看书。",
      "Wǒ kàn shū.",
      "Я читаю."
    ],
    [
      "我上午上班。",
      "Wǒ shàngwǔ shàngbān.",
      "В первой половине дня я работаю."
    ],
    [
      "我上午学习中文。",
      "Wǒ shàngwǔ xuéxí Zhōngwén.",
      "В первой половине дня я учу китайский."
    ],
    [
      "我每天上午看书。",
      "Wǒ měitiān shàngwǔ kàn shū.",
      "Каждый день в первой половине дня я читаю."
    ],
    [
      "我每天上午都学习中文。",
      "Wǒ měitiān shàngwǔ dōu xuéxí Zhōngwén.",
      "Каждый день в первой половине дня я учу китайский."
    ],
    [
      "我今天上午不上班。",
      "Wǒ jīntiān shàngwǔ bú shàngbān.",
      "Сегодня в первой половине дня я не работаю."
    ]
  ],
  "你今天做什么": [
    [
      "我上班。",
      "Wǒ shàngbān.",
      "Я работаю."
    ],
    [
      "我休息。",
      "Wǒ xiūxi.",
      "Я отдыхаю."
    ],
    [
      "我今天学习中文。",
      "Wǒ jīntiān xuéxí Zhōngwén.",
      "Сегодня я учу китайский."
    ],
    [
      "我今天做饭。",
      "Wǒ jīntiān zuòfàn.",
      "Сегодня я готовлю."
    ],
    [
      "我先刷牙，再吃早饭。",
      "Wǒ xiān shuāyá, zài chī zǎofàn.",
      "Сначала я чищу зубы, потом завтракаю."
    ],
    [
      "我今天早上先吃早饭，再去上班。",
      "Wǒ jīntiān zǎoshang xiān chī zǎofàn, zài qù shàngbān.",
      "Сегодня утром я сначала завтракаю, потом иду на работу."
    ]
  ],
  "你晚上做什么": [
    [
      "我看书。",
      "Wǒ kàn shū.",
      "Я читаю."
    ],
    [
      "我晚上休息。",
      "Wǒ wǎnshang xiūxi.",
      "Вечером я отдыхаю."
    ],
    [
      "我晚上听音乐。",
      "Wǒ wǎnshang tīng yīnyuè.",
      "Вечером я слушаю музыку."
    ],
    [
      "我晚上常常看书。",
      "Wǒ wǎnshang chángcháng kàn shū.",
      "Вечером я часто читаю."
    ],
    [
      "我晚上经常学习中文。",
      "Wǒ wǎnshang jīngcháng xuéxí Zhōngwén.",
      "Вечером я часто учу китайский."
    ],
    [
      "我晚上通常看电影。",
      "Wǒ wǎnshang tōngcháng kàn diànyǐng.",
      "Вечером я обычно смотрю фильмы."
    ]
  ],
  "早上好": [
    [
      "早上好！",
      "Zǎoshang hǎo!",
      "Доброе утро!"
    ],
    [
      "你好！",
      "Nǐ hǎo!",
      "Привет!"
    ],
    [
      "您好！",
      "Nín hǎo!",
      "Здравствуйте!"
    ],
    [
      "早上好呀！",
      "Zǎoshang hǎo ya!",
      "Доброе утро! (дружелюбно)"
    ],
    [
      "早上好，朋友！",
      "Zǎoshang hǎo, péngyou!",
      "Доброе утро, друг!"
    ],
    [
      "早上好，很高兴见到你。",
      "Zǎoshang hǎo, hěn gāoxìng jiàndào nǐ.",
      "Доброе утро, приятно тебя видеть."
    ]
  ],
  "中午好": [
    [
      "中午好！",
      "Zhōngwǔ hǎo!",
      "Добрый день!"
    ],
    [
      "你好！",
      "Nǐ hǎo!",
      "Привет!"
    ],
    [
      "您好！",
      "Nín hǎo!",
      "Здравствуйте!"
    ],
    [
      "中午好呀！",
      "Zhōngwǔ hǎo ya!",
      "Добрый день! (дружелюбно)"
    ],
    [
      "中午好，朋友！",
      "Zhōngwǔ hǎo, péngyou!",
      "Добрый день, друг!"
    ],
    [
      "中午好，很高兴见到你。",
      "Zhōngwǔ hǎo, hěn gāoxìng jiàndào nǐ.",
      "Добрый день, приятно тебя видеть."
    ]
  ],
  "下午好": [
    [
      "下午好！",
      "Xiàwǔ hǎo!",
      "Добрый день!"
    ],
    [
      "你好！",
      "Nǐ hǎo!",
      "Привет!"
    ],
    [
      "您好！",
      "Nín hǎo!",
      "Здравствуйте!"
    ],
    [
      "下午好呀！",
      "Xiàwǔ hǎo ya!",
      "Добрый день! (дружелюбно)"
    ],
    [
      "下午好，朋友！",
      "Xiàwǔ hǎo, péngyou!",
      "Добрый день, друг!"
    ],
    [
      "下午好，很高兴见到你。",
      "Xiàwǔ hǎo, hěn gāoxìng jiàndào nǐ.",
      "Добрый день, приятно тебя видеть."
    ]
  ],
  "晚上好": [
    [
      "晚上好！",
      "Wǎnshang hǎo!",
      "Добрый вечер!"
    ],
    [
      "你好！",
      "Nǐ hǎo!",
      "Привет!"
    ],
    [
      "您好！",
      "Nín hǎo!",
      "Здравствуйте!"
    ],
    [
      "晚上好呀！",
      "Wǎnshang hǎo ya!",
      "Добрый вечер! (дружелюбно)"
    ],
    [
      "晚上好，朋友！",
      "Wǎnshang hǎo, péngyou!",
      "Добрый вечер, друг!"
    ],
    [
      "晚上好，很高兴见到你。",
      "Wǎnshang hǎo, hěn gāoxìng jiàndào nǐ.",
      "Добрый вечер, приятно тебя видеть."
    ]
  ]
};
// Lesson 1 role-play: reinforce the exact construction learned in Foundations.
raw['你是学生吗']=[['我是学生。','Wǒ shì xuésheng.','Я студент.']];
export const CLASSIC_STUDENT_LINE=Object.freeze({panda:'你是学生吗？',pinyin:'Nǐ shì xuésheng ma?',ru:'Ты студент?',audioKey:'你是学生吗',instruction:'Представь, что ты студент. Ответь полной фразой: 我是学生。',accepted:Object.freeze(['我是学生','wǒ shì xuésheng','wo3 shi4 xue2 sheng5']),feedback:'我是学生。',options:Object.freeze([{match:'我是学生',branch:'short'}]),defaultBranch:'short'});
export function withClassicStudentPractice(conversation){return {...conversation,lines:[...conversation.lines,CLASSIC_STUDENT_LINE]};}
const normalize=s=>String(s??'').normalize('NFC').replace(/[，。！？?!,.、\s]/g,'');
const levels=['Простой','Средний','Сложный'];
export const CLASSIC_HINTS=Object.freeze(Object.fromEntries(Object.entries(raw).map(([q,list])=>[q,Object.freeze(list.map(([zh,py,ru],i)=>Object.freeze({zh,py,ru,level:levels[Math.floor(i/2)]})))])));
export function classicHintsFor(question){return CLASSIC_HINTS[normalize(question)]||[]}
export function matchClassicHint(question,answer){return classicHintsFor(question).find(x=>normalize(x.zh)===normalize(answer))||null}
