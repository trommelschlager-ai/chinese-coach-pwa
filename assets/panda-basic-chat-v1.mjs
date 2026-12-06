// Reviewed HSK1/2 everyday intentions, for ungraded chat only.
// No arbitrary speech or tone inference. Questions and negative forms are not matched.
const clean=s=>String(s??'').normalize('NFC').trim().replace(/[。！!，,\s]+$/gu,'');
const rows=[
 [/^我(?:现在|今天)?想(?:跟|和)你聊天$/u,'Wǒ xiǎng gēn nǐ liáotiān.','Хочу с тобой поговорить.','你想聊什么？','Nǐ xiǎng liáo shénme?','О чём хочешь поговорить?','chat'],
 [/^我(?:现在|今天)?想(?:说|练习说|练习)中文$/u,'Wǒ xiǎng shuō Zhōngwén.','Хочу говорить по-китайски.','你想练习什么？','Nǐ xiǎng liànxí shénme?','Что хочешь потренировать?','practice'],
 [/^我(?:现在|今天)?想(?:去)?工作$/u,'Wǒ xiǎng gōngzuò.','Хочу работать.','你想做什么工作？','Nǐ xiǎng zuò shénme gōngzuò?','Кем хочешь работать?','work'],
 [/^我(?:现在|今天)?想(?:去)?睡觉$/u,'Wǒ xiǎng shuìjiào.','Хочу спать.','那你休息一下吧。','Nà nǐ xiūxi yíxià ba.','Тогда немного отдохни.','sleep'],
 [/^我(?:现在|今天)?想画画$/u,'Wǒ xiǎng huàhuà.','Хочу рисовать.','你喜欢画画吗？','Nǐ xǐhuan huàhuà ma?','Ты любишь рисовать?','drawing'],
 [/^(?:我(?:现在|今天)?想|我喜欢)?看电影$/u,'kàn diànyǐng','Смотреть фильмы.','你想看什么电影？','Nǐ xiǎng kàn shénme diànyǐng?','Какой фильм хочешь посмотреть?','movie']
];
const fallback={
 chat:['你还想聊什么？','Nǐ hái xiǎng liáo shénme?','О чём ещё хочешь поговорить?'],
 practice:['你为什么想学中文？','Nǐ wèishénme xiǎng xué Zhōngwén?','Почему хочешь учить китайский?'],
 drawing:['你经常做这件事吗？','Nǐ jīngcháng zuò zhè jiàn shì ma?','Ты часто этим занимаешься?'],
 sleep:['你晚上几点睡觉？','Nǐ wǎnshang jǐ diǎn shuìjiào?','Во сколько ты ложишься спать?']
};
const line=([hanzi,pinyin,ru])=>({hanzi,pinyin,ru});
export function basicChatTurn(raw,{lookupExact=()=>null,previous=''}={}){
 const s=clean(raw);
 const row=rows.find(([re])=>re.test(s));
 if(!row)return null;
 let [,pinyin,translation,zh,py,ru,kind]=row;
 // Compose reviewed metadata only for the exact recognized surface form.
 const time=s.includes('现在')?' xiànzài':s.includes('今天')?' jīntiān':'';
 const prefix='Wǒ'+time;
 if(kind==='chat')pinyin=prefix+' xiǎng '+(s.includes('和')?'hé':'gēn')+' nǐ liáotiān.';
 if(kind==='practice'){
   const action=s.includes('练习说')?'liànxí shuō':s.includes('练习')?'liànxí':'shuō';
   pinyin=prefix+' xiǎng '+action+' Zhōngwén.';
   translation=action==='liànxí'?'Хочу практиковать китайский.':action==='liànxí shuō'?'Хочу практиковаться в разговорном китайском.':translation;
 }
 if(kind==='work'||kind==='sleep')pinyin=prefix+' xiǎng '+(s.includes('去')?'qù ':'')+(kind==='work'?'gōngzuò.':'shuìjiào.');
 if(kind==='drawing')pinyin=prefix+' xiǎng huàhuà.';
 if(kind==='movie'&&s.startsWith('我')){
   pinyin=prefix+(s.includes('喜欢')?' xǐhuan':' xiǎng')+' kàn diànyǐng.';
   translation=s.includes('喜欢')?'Я люблю смотреть фильмы.':'Хочу посмотреть фильм.';
 }
 if(time)translation=(time===' xiànzài'?'Сейчас: ':'Сегодня: ')+translation;
 let reply=line([zh,py,ru]);
 const alt=fallback[kind];
 // Prefer the same meaningful answer with exact existing audio, not an unrelated recorded response.
 if(!lookupExact(zh)&&alt&&lookupExact(alt[0]))reply=line(alt);
 if(kind==='work'&&clean(previous)===clean(zh)){
   reply=line(['你想在哪儿工作？','Nǐ xiǎng zài nǎr gōngzuò?','Где хочешь работать?']);
 }
 return {kind,spoken:{known:true,pinyin,translation,toneVerified:false},reply,autoplay:!!lookupExact(reply.hanzi)};
}
