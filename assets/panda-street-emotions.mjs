const rows = [
 ['hungry','饿死了！','È sǐ le!','Умираю с голоду!','我现在饿死了！','Wǒ xiànzài è sǐ le!','Я сейчас умираю с голоду!'],
 ['tired','累死了！','Lèi sǐ le!','Устал до смерти!','今天工作太多了，累死了！','Jīntiān gōngzuò tài duō le, lèi sǐ le!','Сегодня работы было столько, устал до смерти!'],
 ['cold','冷死了！','Lěng sǐ le!','Ужасно холодно!','哎呀，今天冷死了！','Āiyā, jīntiān lěng sǐ le!','Ой, сегодня жутко холодно!'],
 ['hot','热死了！','Rè sǐ le!','Ужасно жарко!','这里热死了！','Zhèlǐ rè sǐ le!','Здесь ужасно жарко!'],
 ['annoyed','烦死了！','Fán sǐ le!','Как же достало!','又下雨了，烦死了！','Yòu xiàyǔ le, fán sǐ le!','Опять дождь, как же достало!'],
 ['great','爽死了！','Shuǎng sǐ le!','Как же кайфово!','喝了冰水，爽死了！','Hē le bīngshuǐ, shuǎng sǐ le!','Выпил ледяной воды — вот это кайф!'],
 ['sleepy','困死了！','Kùn sǐ le!','Ужасно хочется спать!','我困死了，想睡觉。','Wǒ kùn sǐ le, xiǎng shuìjiào.','Ужасно хочется спать, хочу лечь.'],
 ['busy','忙死了！','Máng sǐ le!','Дел по горло!','今天忙死了！','Jīntiān máng sǐ le!','Сегодня дел по горло!'],
 ['worried','急死了！','Jí sǐ le!','Ужасно волнуюсь!','你怎么还没来？我急死了！','Nǐ zěnme hái méi lái? Wǒ jí sǐ le!','Почему тебя ещё нет? Я ужасно волнуюсь!'],
 ['laugh','笑死了！','Xiào sǐ le!','Умираю со смеху!','哈哈，笑死我了！','Hāhā, xiào sǐ wǒ le!','Ха-ха, я просто умираю со смеху!']
];
export const phrases=rows.map(([id,zh,py,ru,example,examplePy,exampleRu])=>({id,zh,py,ru,example,examplePy,exampleRu}));
export const scenes=[
 {prompt:'Ты весь день не ел. Что скажешь другу?',options:['cold','hungry','laugh'],target:'hungry'},
 {prompt:'На улице мороз, а ты забыл куртку.',options:['cold','hot','busy'],target:'cold'},
 {prompt:'День был очень тяжёлым, сил совсем нет.',options:['great','worried','tired'],target:'tired'},
 {prompt:'Друг прислал очень смешное видео.',options:['busy','laugh','annoyed'],target:'laugh'}
];
export const dialogues=[
 {question:'你想吃点儿什么吗？',py:'Nǐ xiǎng chī diǎnr shénme ma?',ru:'Хочешь что-нибудь поесть?',task:'Скажи, что умираешь с голоду.',target:'hungry',model:'我饿死了！',response:'走，我们去吃饭吧！',responseRu:'Пойдём поедим!'},
 {question:'今天外面怎么样？',py:'Jīntiān wàimiàn zěnmeyàng?',ru:'Как сегодня на улице?',task:'Скажи, что ужасно холодно.',target:'cold',model:'今天冷死了！',response:'那你多穿一点儿！',responseRu:'Тогда одевайся теплее!'},
 {question:'今天工作怎么样？',py:'Jīntiān gōngzuò zěnmeyàng?',ru:'Как сегодня на работе?',task:'Скажи, что очень устал.',target:'tired',model:'我累死了！',response:'那你早点儿休息吧。',responseRu:'Тогда отдохни пораньше.'},
 {question:'这个视频好笑吗？',py:'Zhège shìpín hǎoxiào ma?',ru:'Это видео смешное?',task:'Скажи, что умираешь со смеху.',target:'laugh',model:'笑死我了！',response:'哈哈，我也觉得很好笑！',responseRu:'Ха-ха, мне тоже очень смешно!'}
];
export function matchReply(value,d){
 const text=String(value??'').replace(/[\s，。！？、,.!?~～]/gu,'');
 const stem=phrases.find(x=>x.id===d.target)?.zh.slice(0,-3);
 if(!stem||!text)return false;
 if(/不|没|別|别|不是|没有/.test(text))return false;
 return new RegExp(stem+'死(?:我)?了$').test(text);
}
