import {matchCourseHint,courseHintsFor} from './panda-go-call-hints-v1.mjs?v=go-learned-hints-v2';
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
export const CLASSIC_STUDENT_LINE=Object.freeze({panda:'你是学生吗？',pinyin:'Nǐ shì xuésheng ma?',ru:'Ты студент?',audioKey:'你是学生吗',instruction:'Можно ответить 是的 («да»), 不是 («нет») или полной фразой.',accepted:Object.freeze(['我是学生','wǒ shì xuésheng','wo3 shi4 xue2 sheng5']),feedback:'我是学生。',options:Object.freeze([{match:'我是学生',branch:'short'}]),defaultBranch:'short'});
export function withClassicStudentPractice(conversation){return {...conversation,lines:[...conversation.lines,CLASSIC_STUDENT_LINE]};}
const normalize=s=>String(s??'').normalize('NFC').replace(/[，。！？?!,.、\s]/g,'');
const levels=['Простой','Средний','Сложный'];
export const CLASSIC_HINTS=Object.freeze(Object.fromEntries(Object.entries(raw).map(([q,list])=>[q,Object.freeze(list.map(([zh,py,ru],i)=>Object.freeze({zh,py,ru,level:levels[Math.floor(i/2)]})))])));
export function classicHintsFor(question){return normalize(question)==='你是学生吗'?courseHintsFor(question,1):CLASSIC_HINTS[normalize(question)]||[]}
export function matchClassicHint(question,answer){return matchCourseHint(question,answer,1)||classicHintsFor(question).find(x=>normalize(x.zh)===normalize(answer))||null}

// One natural practice reading per HSK1 guided reply, with spoken tone sandhi and neutral syllables.
// Pinyin is divided by syllable here so that every tone can be shown and read alongside the Hanzi.
const guidedHsk1Rows={
 '你是谁':[
  ['我是学生。','Wǒ shì xué sheng.','Я студент.'],
  ['我是老师。','Wǒ shì lǎo shī.','Я учитель.'],
  ['我叫小明。','Wǒ jiào Xiǎo míng.','Меня зовут Сяомин.']
 ],
 '你是老师吗':[
  ['我不是老师。','Wǒ bú shì lǎo shī.','Я не учитель.'],
  ['是的。','Shì de.','Да.'],
  ['我是老师。','Wǒ shì lǎo shī.','Я учитель.']
 ],
 '你有几个朋友':[
  ['我有三个朋友。','Wó yǒu sān ge péng you.','У меня трое друзей.'],
  ['我有一个朋友。','Wó yǒu yí ge péng you.','У меня один друг.'],
  ['我有四个朋友。','Wó yǒu sì ge péng you.','У меня четверо друзей.'],
  ['我有六个朋友。','Wó yǒu liù ge péng you.','У меня шестеро друзей.'],
  ['我没有朋友。','Wǒ méi yǒu péng you.','У меня нет друзей.']
 ],
 '你有几本书':[
  ['我有两本书。','Wó yǒu liáng běn shū.','У меня две книги.'],
  ['我有一本书。','Wó yǒu yì běn shū.','У меня одна книга.'],
  ['我有三本书。','Wó yǒu sān běn shū.','У меня три книги.'],
  ['我有六本书。','Wó yǒu liù běn shū.','У меня шесть книг.'],
  ['我没有书。','Wǒ méi yǒu shū.','У меня нет книг.']
 ],
 '今天星期几':[
  ['今天星期一。','Jīn tiān xīng qī yī.','Сегодня понедельник.'],
  ['今天星期五。','Jīn tiān xīng qī wǔ.','Сегодня пятница.'],
  ['今天是星期天。','Jīn tiān shì xīng qī tiān.','Сегодня воскресенье.']
 ],
 '你星期几有空':[
  ['我星期六有空。','Wǒ xīng qī liù yǒu kòng.','В субботу я свободен.'],
  ['星期天有空。','Xīng qī tiān yǒu kòng.','В воскресенье я свободен.'],
  ['我星期三有空。','Wǒ xīng qī sān yǒu kòng.','В среду я свободен.'],
  ['我没有空。','Wǒ méi yǒu kòng.','У меня нет свободного времени.']
 ],
 '明天几月几号':[
  ['明天五月十号。','Míng tiān wǔ yuè shí hào.','Завтра десятое мая.'],
  ['明天八月六号。','Míng tiān bā yuè liù hào.','Завтра шестое августа.'],
  ['明天十二月二十号。','Míng tiān shí èr yuè èr shí hào.','Завтра двадцатое декабря.']
 ],
 '这个月有多少天':[
  ['这个月有三十天。','Zhè ge yuè yǒu sān shí tiān.','В этом месяце тридцать дней.'],
  ['这个月有三十一天。','Zhè ge yuè yǒu sān shí yì tiān.','В этом месяце тридцать один день.'],
  ['这个月有二十八天。','Zhè ge yuè yǒu èr shí bā tiān.','В этом месяце двадцать восемь дней.']
 ],
 '你家有几口人':[
  ['我家有三口人。','Wǒ jiā yǒu sān kǒu rén.','В моей семье три человека.'],
  ['我家有四口人。','Wǒ jiā yǒu sì kǒu rén.','В моей семье четыре человека.'],
  ['我家有六口人。','Wǒ jiā yǒu liù kǒu rén.','В моей семье шесть человек.']
 ],
 '你有妹妹吗':[
  ['我没有妹妹。','Wǒ méi yǒu mèi mei.','У меня нет младшей сестры.'],
  ['有妹妹。','Yǒu mèi mei.','Есть младшая сестра.'],
  ['我有一个妹妹。','Wó yǒu yí ge mèi mei.','У меня одна младшая сестра.']
 ],
 '今天天气怎么样':[
  ['今天很冷。','Jīn tiān hén lěng.','Сегодня холодно.'],
  ['今天很热。','Jīn tiān hěn rè.','Сегодня жарко.'],
  ['今天下雨。','Jīn tiān xià yǔ.','Сегодня идёт дождь.'],
  ['今天天气很好。','Jīn tiān tiān qì hén hǎo.','Сегодня хорошая погода.']
 ],
 '今天有风吗':[
  ['今天有风。','Jīn tiān yǒu fēng.','Сегодня ветрено.'],
  ['没风。','Méi fēng.','Ветра нет.'],
  ['今天风很大。','Jīn tiān fēng hěn dà.','Сегодня сильный ветер.'],
  ['今天没有风。','Jīn tiān méi yǒu fēng.','Сегодня нет ветра.']
 ]
};
const diacritics=['\u0304','\u0301','\u030c','\u0300'];
const spokenTone=py=>diacritics.findIndex(mark=>py.normalize('NFD').includes(mark))+1;
const guidedHints=Object.freeze(Object.fromEntries(Object.entries(guidedHsk1Rows).map(([question,rows])=>[question,Object.freeze(rows.map(([zh,py,ru],i)=>{
 const chars=Array.from(normalize(zh)),pinyin=py.replace(/[.!?,]/g,'').split(/\s+/u);
 const syllables=chars.length===pinyin.length?chars.map((han,j)=>Object.freeze({han,py:pinyin[j],expected:spokenTone(pinyin[j])})):[];
 return Object.freeze({zh,py,ru,level:levels[Math.floor(i/2)],syllables:Object.freeze(syllables)});
}))])));
export function guidedHsk1HintsFor(question){return guidedHints[normalize(question)]||[]}
