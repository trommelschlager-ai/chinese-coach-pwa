/* Shared reviewed free chat. Exact voice is required for Panda AI; Street may explicitly permit reviewed text-only replies. */
import {initialSemanticState,reduceSemanticContext} from './panda-unified-context-v1.mjs';
import {planSemanticConversationTurn} from './panda-unified-replies-v1.mjs';
import {sharedPandaMemoryEnabled,readSharedPandaProfile,updateSharedPandaPreference} from './panda-cross-character-memory-v1.mjs';
const SAFE_REPLIES=new Set(['那你休息一下吧。','你想学什么？','你为什么想学中文？','然后呢？','你打算什么时候去？','你接下来想做什么？','我在和你聊天。','我今天和你练习中文。','你打算怎么去？','祝你旅途愉快！','你有什么爱好？','你想吃什么？','好的。我们聊点别的吧！','你经常做这件事吗？','还要别的吗？','你周末喜欢做什么？','你还喜欢吃什么？','你周末有什么计划？','你早上吃早饭吗？','你晚上几点睡觉？','你今天忙吗？','你几点去上班？','你有兄弟姐妹吗？','明白了。你家有几口人？','我是虚拟熊猫，没有实际的旅行经历。','你想练习什么？','没关系，我们慢慢来。','你想买什么？','你喜欢什么颜色？','你想买几件？']);

/* Living Conversation: reviewed, bounded reactions. Never infer tone from text.
 * A short evaluation is interpreted only against the immediately preceding question. */
const livingClean=s=>String(s??'').normalize('NFC').replace(/[\p{P}\s]/gu,'');
const evaluations={
 '非常好':['Fēicháng hǎo.','Очень хорошо.','positive'],
 '我非常好':['Wǒ fēicháng hǎo.','У меня всё отлично.','positive'],
 '很好':['Hěn hǎo.','Хорошо.','positive'],
 '我很好':['Wǒ hěn hǎo.','У меня всё хорошо.','positive'],
 '不错':['Búcuò.','Неплохо.','positive'],
 '挺好的':['Tǐng hǎo de.','Вполне хорошо.','positive'],
 '还好':['Hái hǎo.','Нормально.','neutral'],
 '一般':['Yìbān.','Так себе.','neutral'],
 '不好':['Bù hǎo.','Плохо.','negative'],
 '我不好':['Wǒ bù hǎo.','У меня не всё хорошо.','negative'],
 '不太好':['Bú tài hǎo.','Не очень хорошо.','negative']
};
const moods={
 '我今天很累':['Wǒ jīntiān hěn lèi.','Я сегодня очень устал(а).','tired'],
 '我很累':['Wǒ hěn lèi.','Я очень устал(а).','tired'],
 '我有点累':['Wǒ yǒudiǎn lèi.','Я немного устал(а).','tired'],
 '我今天很开心':['Wǒ jīntiān hěn kāixīn.','Я сегодня очень рад(а).','happy'],
 '我很开心':['Wǒ hěn kāixīn.','Я очень рад(а).','happy'],
 '我今天不开心':['Wǒ jīntiān bù kāixīn.','Я сегодня не в настроении.','sad'],
 '我不开心':['Wǒ bù kāixīn.','Я не в настроении.','sad']
};
const pools={
 wellbeing:[
 ['太好了！为什么这么开心？','Tài hǎo le! Wèishénme zhème kāixīn?','Отлично! Почему ты так рад(а)?'],
 ['真不错！你今天做了什么？','Zhēn búcuò! Nǐ jīntiān zuò le shénme?','Здорово! Что ты сегодня делал(а)?'],
 ['太好了！你今天有什么计划？','Tài hǎo le! Nǐ jīntiān yǒu shénme jìhuà?','Отлично! Какие у тебя планы на сегодня?']],
 sleep:[
 ['那就好！你睡了几个小时？','Nà jiù hǎo! Nǐ shuì le jǐ ge xiǎoshí?','Хорошо! Сколько часов ты спал(а)?'],
 ['真不错！你几点起床的？','Zhēn búcuò! Nǐ jǐ diǎn qǐchuáng de?','Здорово! Во сколько ты встал(а)?']],
 lesson:[
 ['谢谢！你今天学会了什么？','Xièxie! Nǐ jīntiān xuéhuì le shénme?','Спасибо! Чему ты сегодня научился(ась)?'],
 ['太好了！你还想学什么？','Tài hǎo le! Nǐ hái xiǎng xué shénme?','Отлично! Что ещё хочешь изучить?']],
 work:[
 ['真不错！你今天做了什么？','Zhēn búcuò! Nǐ jīntiān zuò le shénme?','Здорово! Что ты сегодня делал(а)?'],
 ['太好了！你喜欢你的工作吗？','Tài hǎo le! Nǐ xǐhuan nǐ de gōngzuò ma?','Отлично! Тебе нравится твоя работа?']],
 food:[
 ['真不错！你还喜欢吃什么？','Zhēn búcuò! Nǐ hái xǐhuan chī shénme?','Здорово! Что ещё ты любишь есть?'],
 ['太好了！你经常吃这个吗？','Tài hǎo le! Nǐ jīngcháng chī zhège ma?','Отлично! Ты часто это ешь?']],
 tired:[
 ['那你休息一下吧。','Nà nǐ xiūxi yíxià ba.','Тогда немного отдохни.'],
 ['你今天很忙吗？','Nǐ jīntiān hěn máng ma?','Ты сегодня очень занят(а)?']],
 sad:[
 ['怎么了？你想说说吗？','Zěnme le? Nǐ xiǎng shuōshuo ma?','Что случилось? Хочешь рассказать?'],
 ['没关系，我们慢慢来。','Méi guānxi, wǒmen mànmàn lái.','Ничего страшного, будем двигаться постепенно.']],
 neutral:[
 ['你想说说今天的事吗？','Nǐ xiǎng shuōshuo jīntiān de shì ma?','Хочешь рассказать о сегодняшнем дне?'],
 ['你今天想做什么？','Nǐ jīntiān xiǎng zuò shénme?','Что ты сегодня хочешь делать?']],
 negativeSleep:[
 ['你昨晚睡了几个小时？','Nǐ zuówǎn shuì le jǐ ge xiǎoshí?','Сколько часов ты спал(а) прошлой ночью?'],
 ['你今天想休息吗？','Nǐ jīntiān xiǎng xiūxi ma?','Хочешь сегодня отдохнуть?']],
 negativeLesson:[
 ['你觉得什么最难？','Nǐ juéde shénme zuì nán?','Что тебе кажется самым трудным?'],
 ['你想练习什么？','Nǐ xiǎng liànxí shénme?','Что хочешь потренировать?']],
 negativeOther:[
 ['为什么呢？','Wèishénme ne?','А почему?'],
 ['你能多说一点儿吗？','Nǐ néng duō shuō yìdiǎnr ma?','Можешь рассказать немного подробнее?']]
};
function livingTopic(previous){
 const q=String(previous??'').normalize('NFC').split(/[。！!]/u).at(-1).replace(/[\p{P}\s]/gu,'');
 if(/^(?:你)?(?:昨晚|昨天晚上|今天|最近)?睡得怎么样$/u.test(q))return 'sleep';
 if(/^(?:你觉得)?(?:今天的?|这节|这堂|这个)?(?:中文)?(?:课|课程)(?:怎么样|好吗)$/u.test(q))return 'lesson';
 if(/^(?:你觉得)?(?:你)?(?:今天的?|最近的?|你的)?工作(?:怎么样|好吗)$/u.test(q))return 'work';
 if(/^(?:你觉得)?(?:这个菜|这道菜|今天的饭|饭菜|这个|这家餐厅)(?:怎么样|好吃吗)$/u.test(q))return 'food';
 if(/^(?:你)?(?:今天|最近)?(?:怎么样|好吗|还好吗|过得怎么样)$/u.test(q)&&q!=='怎么样')return 'wellbeing';
 return null;
}
function planLiving(raw,previous,recent,lookupExact){
 const key=livingClean(raw),mood=Object.hasOwn(moods,key)?moods[key]:null,evalData=Object.hasOwn(evaluations,key)?evaluations[key]:null;
 const topic=livingTopic(previous);
 // Subject-explicit self reports are valid without a prior question; bare evaluations are not.
 const data=mood||evalData;
 if(!data||(!mood&&!topic&&!key.startsWith('我')))return null;
 if(!mood&&key.startsWith('我')&&topic&&topic!=='wellbeing')return null;
 const [pinyin,translation,polarity]=data;
 const group=mood?(polarity==='happy'?'wellbeing':polarity):polarity==='positive'?(topic||'wellbeing'):topic==='sleep'?'negativeSleep':topic==='lesson'?'negativeLesson':(!topic||topic==='wellbeing')?(polarity==='negative'?'sad':'neutral'):'negativeOther';
 const options=pools[group];
 if(!options)return null;
 const ranked=options.map(([hanzi,pinyin,ru],index)=>{
   const audio=typeof lookupExact==='function'?lookupExact(hanzi):null;
   return {line:{hanzi,pinyin,ru},audio:typeof audio?.src==='string'&&audio.src?audio:null,last:recent.lastIndexOf(livingClean(hanzi)),index};
 }).sort((a,b)=>a.last-b.last||Number(!!b.audio)-Number(!!a.audio)||a.index-b.index);
 const picked=ranked[0];
 return {kind:'living-reaction',line:picked.line,audio:picked.audio,voiceStatus:picked.audio?'registered-exact':'text-only',
  continuesLearnerTurn:false,toneVerified:false,semantic:{intent:'living-reaction',topic:topic||group,polarity},
  spoken:{known:true,pinyin,translation,toneVerified:false}};
}


const morningQuestions={
 hours:['那就好！你睡了几个小时？','Nà jiù hǎo! Nǐ shuì le jǐ ge xiǎoshí?','Хорошо! Сколько часов ты спал(а)?'],
 wake:['你今天几点起床？','Nǐ jīntiān jǐ diǎn qǐchuáng?','Во сколько ты сегодня встал(а)?'],
 breakfast:['你今天吃早饭了吗？','Nǐ jīntiān chī zǎofàn le ma?','Ты сегодня завтракал(а)?'],
 food:['你早饭吃了什么？','Nǐ zǎofàn chī le shénme?','Что ты ел(а) на завтрак?'],
 drink:['你今天喝咖啡了吗？','Nǐ jīntiān hē kāfēi le ma?','Ты сегодня пил(а) кофе?'],
 next:['你接下来想做什么？','Nǐ jiēxiàlai xiǎng zuò shénme?','Что ты хочешь делать дальше?']
};
const morningNumbers={'一':'yī','两':'liǎng','二':'èr','三':'sān','四':'sì','五':'wǔ','六':'liù','七':'qī','八':'bā','九':'jiǔ','十':'shí','十一':'shíyī','十二':'shí’èr'};
const morningDigits={'一':1,'两':2,'二':2,'三':3,'四':4,'五':5,'六':6,'七':7,'八':8,'九':9,'十':10,'十一':11,'十二':12};
const morningFoods={'鸡蛋':['jīdàn','яйца'],'面包':['miànbāo','хлеб'],'粥':['zhōu','кашу'],'米饭':['mǐfàn','рис'],'面条':['miàntiáo','лапшу']};
const morningActions={'休息':['xiūxi','отдохнуть'],'学中文':['xué Zhōngwén','учить китайский'],'学习中文':['xuéxí Zhōngwén','учить китайский'],'跑步':['pǎobù','побегать'],'去公园':['qù gōngyuán','пойти в парк']};
const capMorning=s=>s[0].toUpperCase()+s.slice(1);
function morningSlot(line){
 const k=livingClean(line);
 if(/^(?:那就好|真不错)?你(?:昨晚)?睡了几个小时$/.test(k))return 'hours';
 if(k==='真不错你几点起床的'||k===livingClean(morningQuestions.wake[0]))return 'wake';
 return ['breakfast','food','drink','next'].find(s=>livingClean(morningQuestions[s][0])===k)||null;
}
function morningLine(tuple,lookupExact,spoken,slot,fact){
 const [hanzi,pinyin,ru]=tuple, audio=typeof lookupExact==='function'?lookupExact(hanzi):null;
 return {kind:'living-reaction',line:{hanzi,pinyin,ru},audio:audio?.src?audio:null,voiceStatus:audio?.src?'registered-exact':'text-only',
  continuesLearnerTurn:false,toneVerified:false,semantic:{intent:'living-reaction',topic:'morning',slot,fact},spoken:{known:true,pinyin:spoken[0],translation:spoken[1],toneVerified:false}};
}
function morningAnswer(raw,slot,facts,lookupExact){
 const k=livingClean(raw);
 if(['不想说','我不想说'].includes(k))return morningLine(['好的。我们聊点别的吧！','Hǎo de. Wǒmen liáo diǎn bié de ba!','Хорошо. Поговорим о другом!'],lookupExact,[k.startsWith('我')?'Wǒ bù xiǎng shuō.':'Bù xiǎng shuō.','Не хочу говорить.'],'stop',null);
 let spoken,fact,next;
 if(slot==='hours'||slot==='wake'){
  const m=slot==='hours'?k.match(/^(我)?(睡了)?(十一|十二|[一两二三四五六七八九十])个小时$/):k.match(/^(我)?(今天)?(十一|十二|[一两二三四五六七八九十])点(起床)?(的)?$/);
  if(!m)return null;
  const n=morningDigits[m[3]],py=morningNumbers[m[3]];
  if(slot==='hours'){
   spoken=[capMorning((m[1]?'wǒ ':'')+(m[2]?'shuì le ':'')+py+' ge xiǎoshí.') , 'Спал(а) '+n+' ч.'];fact=n;next=facts.wake!==undefined?'breakfast':'wake';
  }else{
   spoken=[capMorning((m[1]?'wǒ ':'')+(m[2]?'jīntiān ':'')+py+' diǎn'+(m[4]?' qǐchuáng':'')+(m[5]?' de':'')+'.'),'Встал(а) в '+n+':00.'];fact=n;next='breakfast';
  }
 }else if(slot==='breakfast'||slot==='drink'){
  const food=slot==='breakfast';
  const yes=food?{'吃了':'Chī le.','我吃了早饭':'Wǒ chī le zǎofàn.','吃了早饭':'Chī le zǎofàn.'}:{'喝了':'Hē le.','我喝了咖啡':'Wǒ hē le kāfēi.','喝了咖啡':'Hē le kāfēi.'};
  const no=food?{'没吃':'Méi chī.','我没吃早饭':'Wǒ méi chī zǎofàn.','没吃早饭':'Méi chī zǎofàn.'}:{'没喝':'Méi hē.','我没喝咖啡':'Wǒ méi hē kāfēi.','没喝咖啡':'Méi hē kāfēi.'};
  if(Object.hasOwn(yes,k)){fact=true;spoken=[yes[k],food?'Да, завтракал(а).':'Да, пил(а) кофе.'];}
  else if(Object.hasOwn(no,k)){fact=false;spoken=[no[k],food?'Не завтракал(а).':'Не пил(а) кофе.'];}
  else return null;
  next=food?(fact?'food':'drink'):'next';
 }else if(slot==='food'||slot==='next'){
  const m=slot==='food'?k.match(/^(我)?(吃了)?(鸡蛋|面包|粥|米饭|面条)$/):k.match(/^(我)?(想)?(休息|学中文|学习中文|跑步|去公园)$/);
  if(!m)return null;
  const [py,ru]=(slot==='food'?morningFoods:morningActions)[m[3]];
  spoken=[capMorning((m[1]?'wǒ ':'')+(m[2]?(slot==='food'?'chī le ':'xiǎng '):'')+py+'.'),slot==='food'?'Ел(а) '+ru+'.':'Хочу '+ru+'.'];fact=m[3];next=slot==='food'?'drink':null;
 }else return null;
 const close=slot==='next'&&fact==='休息'?['那你休息一下吧。','Nà nǐ xiūxi yíxià ba.','Тогда немного отдохни.']:['谢谢你介绍你的一天。','Xièxie nǐ jièshào nǐ de yì tiān.','Спасибо, что рассказал(а) о своём дне.'];
 return morningLine(next?morningQuestions[next]:close,lookupExact,spoken,slot,fact);
}


const morningStart={
 '聊聊我的早上吧':['Liáoliao wǒ de zǎoshang ba.','Давай поговорим о моём утре.'],
 '我们聊聊今天早上的事吧':['Wǒmen liáoliao jīntiān zǎoshang de shì ba.','Давай поговорим о сегодняшнем утре.']
};
const morningStoryRequests={
 '说说我的一天':['Shuōshuo wǒ de yì tiān.','Расскажи о моём дне.'],
 '请说说我的一天':['Qǐng shuōshuo wǒ de yì tiān.','Расскажи, пожалуйста, о моём дне.'],
 '你能说说我的一天吗':['Nǐ néng shuōshuo wǒ de yì tiān ma?','Можешь рассказать о моём дне?'],
 '总结一下我的一天':['Zǒngjié yíxià wǒ de yì tiān.','Подведи итог моего дня.']
};
function morningStory(f){
 const rows=[];
 const numbers=['','一','两','三','四','五','六','七','八','九','十','十一','十二'];
 if(Number.isInteger(f?.hours)&&f.hours>=1&&f.hours<=12){
  const n=numbers[f.hours];rows.push(['你睡了'+n+'个小时。','Nǐ shuì le '+(n==='一'?'yí':morningNumbers[n])+' ge xiǎoshí.','Ты спал(а) '+f.hours+' ч.']);
 }
 if(Number.isInteger(f?.wake)&&f.wake>=1&&f.wake<=12){
  const n=f.wake===2?'两':numbers[f.wake];rows.push(['你'+n+'点起床。','Nǐ '+morningNumbers[n]+' diǎn qǐchuáng.','Ты встал(а) в '+f.wake+':00.']);
 }
 if(f?.breakfast===false)rows.push(['你今天没吃早饭。','Nǐ jīntiān méi chī zǎofàn.','Сегодня ты не завтракал(а).']);
 else if(f?.breakfast===true){
  if(Object.hasOwn(morningFoods,f.food)){
   const [py,ru]=morningFoods[f.food];rows.push(['你早饭吃了'+f.food+'。','Nǐ zǎofàn chī le '+py+'.','На завтрак ты ел(а) '+ru+'.']);
  }else rows.push(['你今天吃了早饭。','Nǐ jīntiān chī le zǎofàn.','Сегодня ты завтракал(а).']);
 }
 if(typeof f?.drink==='boolean')rows.push(f.drink?['你今天喝了咖啡。','Nǐ jīntiān hē le kāfēi.','Сегодня ты пил(а) кофе.']:['你今天没喝咖啡。','Nǐ jīntiān méi hē kāfēi.','Сегодня ты не пил(а) кофе.']);
 if(Object.hasOwn(morningActions,f?.next)){
  const [py,ru]=morningActions[f.next];rows.push(['接下来你想'+f.next+'。','Jiēxiàlai nǐ xiǎng '+py+'.','Дальше ты хочешь '+ru+'.']);
 }
 return rows.length?[0,1,2].map(i=>rows.map(r=>r[i]).join(i===0?'':' ')):null;
}


const preferenceHobbies={'跑步':['pǎobù','бегать'],'看书':['kàn shū','читать книги'],'听音乐':['tīng yīnyuè','слушать музыку'],'游泳':['yóuyǒng','плавать'],'看电影':['kàn diànyǐng','смотреть фильмы']};
const preferenceStudy={'声调':['shēngdiào','тоны'],'发音':['fāyīn','произношение'],'语法':['yǔfǎ','грамматику'],'汉字':['Hànzì','иероглифы'],'听力':['tīnglì','понимание на слух'],'口语':['kǒuyǔ','разговорную речь']};
// Bounded vocabulary taken from reviewed beginner introduction/occupation tables.
// Unknown names and places are omitted rather than inventing pronunciation.
const memoryNames={安东:['Āndōng','Антон'],小明:['Xiǎomíng','Сяомин'],小红:['Xiǎohóng','Сяохун'],米沙:['Mǐshā','Миша'],王明:['Wáng Míng','Ван Мин'],李华:['Lǐ Huá','Ли Хуа']};
const memoryCities={莫斯科:['Mòsīkē','Москве'],北京:['Běijīng','Пекине'],上海:['Shànghǎi','Шанхае'],广州:['Guǎngzhōu','Гуанчжоу'],深圳:['Shēnzhèn','Шэньчжэне'],阿姆斯特丹:['Āmǔsītèdān','Амстердаме']};
const memoryJobs={老师:['lǎoshī','учитель'],学生:['xuésheng','студент'],医生:['yīshēng','врач'],工程师:['gōngchéngshī','инженер'],护士:['hùshi','медсестра или медбрат'],老板:['lǎobǎn','руководитель'],经理:['jīnglǐ','менеджер'],司机:['sījī','водитель'],厨师:['chúshī','повар'],服务员:['fúwùyuán','официант'],警察:['jǐngchá','полицейский'],销售员:['xiāoshòuyuán','продавец'],工人:['gōngrén','рабочий'],翻译:['fānyì','переводчик'],演员:['yǎnyuán','актёр'],商人:['shāngrén','предприниматель'],程序员:['chéngxùyuán','программист'],设计师:['shèjìshī','дизайнер']};
const memoryFamily={哥哥:['gēge','старший брат'],姐姐:['jiějie','старшая сестра'],弟弟:['dìdi','младший брат'],妹妹:['mèimei','младшая сестра'],爸爸:['bàba','папа'],妈妈:['māma','мама']};
function memoryFactRows(profile){
 const rows=[];
 if(Object.hasOwn(memoryNames,profile.name)){const [py,ru]=memoryNames[profile.name];rows.push(['你叫'+profile.name+'。','Nǐ jiào '+py+'.','Тебя зовут '+ru+'.']);}
 if(Object.hasOwn(memoryCities,profile.city)){const [py,ru]=memoryCities[profile.city];rows.push(['你住在'+profile.city+'。','Nǐ zhù zài '+py+'.','Ты живёшь в '+ru+'.']);}
 if(Object.hasOwn(memoryJobs,profile.profession)){const [py,ru]=memoryJobs[profile.profession];rows.push(['你是'+profile.profession+'。','Nǐ shì '+py+'.','Ты — '+ru+'.']);}
 for(const [member,[py,ru]] of Object.entries(memoryFamily)){
  const present=profile.family?.[member];
  if(typeof present==='boolean')rows.push(['你'+(present?'有':'没有')+member+'。','Nǐ '+(present?'yǒu':'méiyǒu')+' '+py+'.',(present?'У тебя есть: ':'У тебя нет: ')+ru+'.']);
 }
 return rows;
}
const focusedReview={
 声调:['你想练习第几声？','Nǐ xiǎng liànxí dì jǐ shēng?','Какой тон ты хочешь потренировать?'],
 发音:['哪个字的发音比较难？','Nǎ ge zì de fāyīn bǐjiào nán?','Какой иероглиф труднее произнести?'],
 语法:['你能用因为造句吗？','Nǐ néng yòng yīnwèi zàojù ma?','Можешь составить предложение с 因为?'],
 汉字:['你会写什么汉字？','Nǐ huì xiě shénme Hànzì?','Какие иероглифы ты умеешь писать?'],
 听力:['你想听什么句子？','Nǐ xiǎng tīng shénme jùzi?','Какое предложение хочешь послушать?'],
 口语:['你今天做了什么？','Nǐ jīntiān zuò le shénme?','Что ты сегодня делал(а)?']
};
function preferenceReply(raw,storage,lookupExact,allowWrite,previous){
 if(!storage)return null;
 const key=livingClean(raw),profile=readSharedPandaProfile(storage),enabled=sharedPandaMemoryEnabled(storage);
 const queries={
  '你还记得我的爱好吗':['hobby','Nǐ hái jìde wǒ de àihào ma?','Ты ещё помнишь моё увлечение?'],
  '你记得我想练习什么吗':['studyFocus','Nǐ jìde wǒ xiǎng liànxí shénme ma?','Ты помнишь, что я хочу тренировать?']
 };
 const make=(tuple,spoken,slot)=>{const x=morningLine(tuple,lookupExact,spoken,slot,null);x.kind='living-memory';x.semantic.topic='learning-preference';return x;};
 const summaryRequests={
  '说说我吧':['Shuōshuo wǒ ba.','Расскажи обо мне.'],
  '你能介绍一下我吗':['Nǐ néng jièshào yíxià wǒ ma?','Можешь рассказать обо мне?'],
  '你记得我什么':['Nǐ jìde wǒ shénme?','Что ты обо мне помнишь?']
 };
 if(Object.hasOwn(summaryRequests,key)){
  const rows=enabled?memoryFactRows(profile):[];
  if(enabled&&Object.hasOwn(preferenceHobbies,profile.hobby)){
   const [py,ru]=preferenceHobbies[profile.hobby];
   rows.push(['你喜欢'+profile.hobby+'。','Nǐ xǐhuan '+py+'.','Ты любишь '+ru+'.']);
  }
  if(enabled&&Object.hasOwn(preferenceStudy,profile.studyFocus)){
   const [py,ru]=preferenceStudy[profile.studyFocus];
   rows.push(['你想练习'+profile.studyFocus+'。','Nǐ xiǎng liànxí '+py+'.','Ты хочешь тренировать '+ru+'.']);
  }
  const tuple=rows.length?[0,1,2].map(i=>rows.map(r=>r[i]).join(i===0?'':' ')):['我还不知道。','Wǒ hái bù zhīdào.','У меня пока нет сохранённых фактов.'];
  return make(tuple,summaryRequests[key],'summary');
 }
 if(Object.hasOwn(queries,key)){
  const [field,py,ru]=queries[key],value=profile[field];
  const options=field==='hobby'?preferenceHobbies:preferenceStudy;
  if(enabled&&Object.hasOwn(options,value)){
   const [vp,vr]=options[value];
   return make(field==='hobby'?['记得，你喜欢'+value+'。','Jìde, nǐ xǐhuan '+vp+'.','Помню, ты любишь '+vr+'.']:['记得，你想练习'+value+'。','Jìde, nǐ xiǎng liànxí '+vp+'.','Помню, ты хочешь тренировать '+vr+'.'],[py,ru],'recall');
  }
  return make(['我还不知道。','Wǒ hái bù zhīdào.','У меня пока нет сохранённого ответа.'],[py,ru],'recall');
 }
 if(enabled&&key==='我们复习吧'&&Object.hasOwn(focusedReview,profile.studyFocus)){
  return make(focusedReview[profile.studyFocus],['Wǒmen fùxí ba.','Давай повторим.'],'focused-review');
 }
 if(!enabled||!allowWrite)return null;
 const forgetStudy=key.match(/^我不(?:再)?想(?:练习|学|学习)(声调|发音|语法|汉字|听力|口语)(?:了)?$/u);
 if(forgetStudy&&profile.studyFocus===forgetStudy[1]){
  const [py,ru]=preferenceStudy[forgetStudy[1]];
  if(!updateSharedPandaPreference(storage,'studyFocus',null))return null;
  const verb=key.includes('练习')?'liànxí':key.includes('学习')?'xuéxí':'xué';
  return make(['明白了。','Míngbai le.','Понятно.'],['Wǒ bù '+(key.startsWith('我不再')?'zài ':'')+'xiǎng '+verb+' '+py+(key.endsWith('了')?' le.':'.'),'Я больше не хочу тренировать '+ru+'.'],'forget');
 }
 const correct=key.match(/^我不喜欢(跑步|看书|听音乐|游泳|看电影)(?:了)?$/);
 if(correct&&profile.hobby===correct[1]){
  const [py,ru]=preferenceHobbies[correct[1]];
  if(!updateSharedPandaPreference(storage,'hobby',null))return null;
  return make(['明白了。','Míngbai le.','Понятно.'],['Wǒ bù xǐhuan '+py+(key.endsWith('了')?' le.':'.'),(key.endsWith('了')?'Я больше не люблю ':'Я не люблю ')+ru+'.'],'forget');
 }
 const prior=livingClean(previous);
 const hobby=key.match(/^我喜欢(跑步|看书|听音乐|游泳|看电影)$/)||(/^(?:你有什么爱好|你的爱好是什么)$/u.test(prior)?key.match(/^(跑步|看书|听音乐|游泳|看电影)$/u):null);
 const study=key.match(/^我想练习(声调|发音|语法|汉字|听力|口语)$/)||(/^你最想练习什么$/u.test(prior)?key.match(/^(声调|发音|语法|汉字|听力|口语)$/u):null);
 // Let existing reviewed question chains handle contextual answers.
 if(hobby&&hobby[1]!=='看电影'&&livingClean(previous)==='你有什么爱好')return null;
 if(study&&['你想练习什么','你想学什么'].includes(livingClean(previous)))return null;
 if(!hobby&&!study)return null;
 const field=hobby?'hobby':'studyFocus',value=(hobby||study)[1],[py,ru]=(hobby?preferenceHobbies:preferenceStudy)[value];
 if(!updateSharedPandaPreference(storage,field,value))return null;
 const short=key===value;
 return make(['我记住了。','Wǒ jìzhù le.','Я запомнила.'],short?[py.charAt(0).toUpperCase()+py.slice(1)+'.',ru+'.']:hobby?['Wǒ xǐhuan '+py+'.','Я люблю '+ru+'.']:['Wǒ xiǎng liànxí '+py+'.','Я хочу тренировать '+ru+'.'],'remember');
}


/* Adaptive practice is a bounded, opt-in conversational exercise, not an HSK assessment.
   Progress counts independently understood answers, not tone or speech quality. */
const adaptiveQs={
  enjoy:['你喜欢学中文吗？','Nǐ xǐhuan xué Zhōngwén ma?','Тебе нравится учить китайский?'],
  daily:['你每天学中文吗？','Nǐ měitiān xué Zhōngwén ma?','Ты каждый день учишь китайский?'],
  reason:['你为什么想学中文？','Nǐ wèishénme xiǎng xué Zhōngwén?','Почему ты хочешь учить китайский?'],
  practice:['你想练习什么？','Nǐ xiǎng liànxí shénme?','Что ты хочешь потренировать?'],
  end:['很好！今天先练到这里吧。','Hěn hǎo! Jīntiān xiān liàn dào zhèlǐ ba.','Хорошо! На сегодня закончим тренировку.']
};
const adaptiveStart={'我们练习对话吧':['Wǒmen liànxí duìhuà ba.','Давай потренируем диалог.'],'我们练习简单的对话吧':['Wǒmen liànxí jiǎndān de duìhuà ba.','Давай потренируем простой диалог.']};
const adaptiveHelp={'我不懂':['Wǒ bù dǒng.','Я не понимаю.'],'太难了':['Tài nán le.','Слишком трудно.'],'请说简单一点':['Qǐng shuō jiǎndān yìdiǎn.','Скажи, пожалуйста, попроще.'],'简单一点':['Jiǎndān yìdiǎn.','Попроще.']};
const adaptiveStop={'不想练习了':['Bù xiǎng liànxí le.','Больше не хочу тренироваться.'],'我不想练习了':['Wǒ bù xiǎng liànxí le.','Больше не хочу тренироваться.']};
const adaptiveAnswers={
 enjoy:{'喜欢':['Xǐhuan.','Нравится.'],'我喜欢学中文':['Wǒ xǐhuan xué Zhōngwén.','Мне нравится учить китайский.'],'不喜欢':['Bù xǐhuan.','Не нравится.'],'我不喜欢学中文':['Wǒ bù xǐhuan xué Zhōngwén.','Мне не нравится учить китайский.']},
 daily:{'每天':['Měitiān.','Каждый день.'],'我每天学中文':['Wǒ měitiān xué Zhōngwén.','Я каждый день учу китайский.'],'不是每天':['Bú shì měitiān.','Не каждый день.'],'不是每天都学':['Bú shì měitiān dōu xué.','Учу не каждый день.'],'有时候学':['Yǒu shíhou xué.','Иногда учу.'],'我不是每天都学中文':['Wǒ bú shì měitiān dōu xué Zhōngwén.','Я учу китайский не каждый день.'],'不是':['Bú shì.','Нет.']},
 reason:{'因为我想去中国':['Yīnwèi wǒ xiǎng qù Zhōngguó.','Потому что я хочу поехать в Китай.'],'因为我喜欢中文':['Yīnwèi wǒ xǐhuan Zhōngwén.','Потому что мне нравится китайский.'],'因为工作需要':['Yīnwèi gōngzuò xūyào.','Потому что нужно для работы.'],'我想去中国':['Wǒ xiǎng qù Zhōngguó.','Я хочу поехать в Китай.']},
 practice:{'声调':['Shēngdiào.','Тоны.'],'发音':['Fāyīn.','Произношение.'],'语法':['Yǔfǎ.','Грамматику.'],'汉字':['Hànzì.','Иероглифы.'],'口语':['Kǒuyǔ.','Разговорную речь.']}
};
function adaptiveTurn(raw,session,previous,lookupExact){
 const key=livingClean(raw);
 const make=(tuple,spoken,slot,level,next,help=false)=>{
  const reply=morningLine(tuple,lookupExact,spoken,slot,null);
  reply.kind='living-adaptive';reply.semantic={intent:'living-adaptive',slot,level,help};return {reply,next};
 };
 if(Object.hasOwn(adaptiveStart,key))return make(adaptiveQs.enjoy,adaptiveStart[key],'enjoy','basic',{slot:'enjoy',score:0,helped:false,expected:livingClean(adaptiveQs.enjoy[0])});
 if(!session||session.expected!==livingClean(previous))return null;
 if(Object.hasOwn(adaptiveStop,key))return make(['好的，下次再练吧。','Hǎo de, xià cì zài liàn ba.','Хорошо, потренируемся в следующий раз.'],adaptiveStop[key],'stop','basic',null);
 if(Object.hasOwn(adaptiveHelp,key)){
  const nextSlot=session.slot==='reason'?'practice':session.slot;
  return make(adaptiveQs[nextSlot],adaptiveHelp[key],nextSlot,'basic',{slot:nextSlot,score:0,helped:true,expected:livingClean(adaptiveQs[nextSlot][0])},true);
 }
 const choices=adaptiveAnswers[session.slot];
 const row=choices&&Object.hasOwn(choices,key)?choices[key]:null;
 if(!row)return null;
 const score=session.score+1;
 let nextSlot=session.slot==='enjoy'?'daily':session.slot==='daily'?(score>=2&&!session.helped?'reason':'practice'):session.slot==='reason'?'practice':'end';
 // Do not assume a desire to study if the learner explicitly says no.
 if(session.slot==='enjoy'&&key.includes('不喜欢'))nextSlot='practice';
 const level=nextSlot==='reason'?'extended':'basic';
 return make(adaptiveQs[nextSlot],row,nextSlot,level,nextSlot==='end'?null:{slot:nextSlot,score,helped:session.helped,expected:livingClean(adaptiveQs[nextSlot][0])});
}

// A conversational expression cue, never a pronunciation/HSK assessment.
export function livingExpression(reply){
 const s=reply?.semantic;
 if(reply?.kind==='living-adaptive'&&s?.help)return 'supportive';
 if(reply?.kind!=='living-reaction')return 'neutral';
 if(['positive','happy'].includes(s?.polarity))return 'positive';
 if(['negative','sad','tired'].includes(s?.polarity))return 'supportive';
 return 'neutral';
}
// A short answer is valid in conversation. This optional teaching route models a
// complete sentence only when the immediately preceding question fixes the action.
const fullTimeQuestions={
 '你几点起床':['起床','qǐchuáng','встаю','你早上吃早饭吗？','Nǐ zǎoshang chī zǎofàn ma?','Ты завтракаешь утром?'],
 '你今天几点起床':['起床','qǐchuáng','встаю','你早上吃早饭吗？','Nǐ zǎoshang chī zǎofàn ma?','Ты завтракаешь утром?'],
 '你几点睡觉':['睡觉','shuìjiào','ложусь спать','你每天都这么晚睡觉吗？','Nǐ měitiān dōu zhème wǎn shuìjiào ma?','Ты каждый день так поздно ложишься спать?'],
 '你晚上几点睡觉':['睡觉','shuìjiào','ложусь спать','谢谢你介绍你的一天。','Xièxie nǐ jièshào nǐ de yì tiān.','Спасибо, что рассказал(а) о своём дне.'],
 '你几点去上班':['去上班','qù shàngbān','иду на работу','你晚上几点睡觉？','Nǐ wǎnshang jǐ diǎn shuìjiào?','Во сколько ты ложишься спать вечером?'],
 '你几点上班':['上班','shàngbān','начинаю работать','你今天忙吗？','Nǐ jīntiān máng ma?','Ты сегодня занят(а)?'],
 '你几点吃早饭':['吃早饭','chī zǎofàn','завтракаю','你早饭喜欢吃什么？','Nǐ zǎofàn xǐhuan chī shénme?','Что ты любишь есть на завтрак?']
};
// No inference of morning/evening or action from a clock fragment alone.
const coachHours={'1':['一','yī'],'2':['两','liǎng'],'3':['三','sān'],'4':['四','sì'],'5':['五','wǔ'],'6':['六','liù'],'7':['七','qī'],'8':['八','bā'],'9':['九','jiǔ'],'10':['十','shí'],'11':['十一','shíyī'],'12':['十二','shíèr']};
const timeFragment=s=>{const m=livingClean(s).match(/^(1[012]|[1-9]|十一|十二|[一两二三四五六七八九十])点$/u);if(!m)return null;return Object.hasOwn(coachHours,m[1])?coachHours[m[1]]:Object.values(coachHours).find(x=>x[0]===m[1])||(m[1]==='二'?coachHours['2']:null);};
const vagueTimeContext=new Set(['','你今天做什么','你今天做了什么','你今天有什么计划','你明天有什么计划','你接下来想做什么','你每天做什么','你的一天怎么样','你平时做什么']);
const clarifyTimeActions={
 起床:['起床','qǐchuáng','встаю'],睡觉:['睡觉','shuìjiào','ложусь спать'],
 吃饭:['吃饭','chīfàn','ем'],吃早饭:['吃早饭','chī zǎofàn','завтракаю'],
 上班:['上班','shàngbān','начинаю работать'],去上班:['去上班','qù shàngbān','иду на работу'],
 工作:['工作','gōngzuò','работаю'],学习:['学习','xuéxí','занимаюсь учёбой'],
 学中文:['学中文','xué Zhōngwén','учу китайский']
};
// Match only explicit first-person clock statements; digits are a common Android ASR rendering.
const clockStatement=s=>{
 const m=livingClean(s).match(/^我(1[012]|[1-9]|十一|十二|[一两二三四五六七八九十])点(起床|睡觉|吃早饭|吃饭|去上班|上班|工作|学习|学中文)$/u);
 if(!m)return null;
 const hour=timeFragment(m[1]+'点'),action=clarifyTimeActions[m[2]];
 if(!hour||!action)return null;
 const n=Object.values(coachHours).findIndex(x=>x[0]===hour[0])+1;
 return {hour,action,spoken:['Wǒ '+hour[1]+' diǎn '+action[1]+'.','Я '+action[2]+' в '+n+':00.'],n};
};
const clockQuestions={
 起床:['你几点起床？','Nǐ jǐ diǎn qǐchuáng?','Во сколько ты встаёшь?'],
 睡觉:['你晚上几点睡觉？','Nǐ wǎnshang jǐ diǎn shuìjiào?','Во сколько ты ложишься спать?'],
 吃饭:['你几点吃饭？','Nǐ jǐ diǎn chīfàn?','Во сколько ты ешь?'],
 吃早饭:['你几点吃早饭？','Nǐ jǐ diǎn chī zǎofàn?','Во сколько ты завтракаешь?'],
 去上班:['你几点去上班？','Nǐ jǐ diǎn qù shàngbān?','Во сколько ты идёшь на работу?'],
 上班:['你几点上班？','Nǐ jǐ diǎn shàngbān?','Во сколько ты начинаешь работать?'],
 工作:['你几点工作？','Nǐ jǐ diǎn gōngzuò?','Во сколько ты работаешь?'],
 学习:['你几点学习？','Nǐ jǐ diǎn xuéxí?','Во сколько ты занимаешься учёбой?'],
 学中文:['你几点学中文？','Nǐ jǐ diǎn xué Zhōngwén?','Во сколько ты учишь китайский?']
};
export function createSemanticPilot({enabled=false,lookupExact=null,correctGrammar=null,metadata=null,allowTextOnly=false,livingConversation=false,storage=null,fullAnswerCoach=false}={}){
 let state=initialSemanticState(),pending=false,recent=[],morning=null,expectedMorning=null,adaptive=null,coach=null;
 function coachTurn(raw){
  if(!fullAnswerCoach)return null;
  const key=livingClean(raw),previous=state.lastSpeaker==='panda'?livingClean(state.lastPandaTurn?.hanzi):'';
  const reply=(tuple,spoken,slot)=>{const x=morningLine(tuple,lookupExact,spoken,slot,null);x.kind='living-full-answer';x.semantic.topic='full-answer';return x;};
  const makeModel=(hour,action,spoken)=>{
   const [verb,py,ru,...next]=action;
   const hourNumber=Object.values(coachHours).findIndex(x=>x[0]===hour[0])+1;
   const full=['我'+hour[0]+'点'+verb+'。','Wǒ '+hour[1]+' diǎn '+py+'.','Я '+ru+' в '+hourNumber+':00.'];
   if(!next.length)next.push('你每天都这样吗？','Nǐ měitiān dōu zhèyàng ma?','Ты каждый день так делаешь?');
   if(verb==='睡觉'&&next[0]!=='谢谢你介绍你的一天。')next.splice(0,3,'你每天都在这个时间睡觉吗？','Nǐ měitiān dōu zài zhège shíjiān shuìjiào ma?','Ты каждый день ложишься спать в это время?');
   const model=['请跟我说：'+full[0],'Qǐng gēn wǒ shuō: '+full[1],'Повтори полным предложением: '+full[2]];
   coach={full,model,next,hour:hour[0],hourNumber,action};
   return reply(model,spoken,'repeat');
  };
  if(coach){
   const current=coach;coach=null;
   const statement=clockStatement(raw);
   if(current.clarify&&statement){
    return reply(['你每天都这样吗？','Nǐ měitiān dōu zhèyàng ma?','Ты каждый день так делаешь?'],statement.spoken,'complete');
   }
   if(!current.clarify&&statement&&current.action){
    if(statement.action[0]===current.action[0]){
     // A changed time is an explicit new answer, not a mistake or a fabricated fact.
     return reply(current.next,statement.spoken,'complete');
    }
    const [verb,py,ru]=statement.action;
    const question=clockQuestions[current.action[0]];
    const model=['明白了！你'+statement.hour[0]+'点'+verb+'。'+question[0],
     'Míngbai le! Nǐ '+statement.hour[1]+' diǎn '+py+'. '+question[1],
     'Понятно! Ты '+({起床:'встаёшь',睡觉:'ложишься спать',吃饭:'ешь',吃早饭:'завтракаешь',去上班:'идёшь на работу',上班:'начинаешь работать',工作:'работаешь',学习:'занимаешься учёбой',学中文:'учишь китайский'}[verb])+' в '+statement.n+':00. '+question[2]];
    coach={...current,model,reask:true};
    return reply(model,statement.spoken,'reask');
   }
   if(current.reask){
    const hour=timeFragment(raw);
    if(hour)return makeModel(hour,current.action,[capMorning(hour[1])+' diǎn.','В '+(Object.values(coachHours).findIndex(x=>x[0]===hour[0])+1)+':00.']);
   }
   if(current.clarify){
    if(['跳过','пропустить','我不想练习了','不想练习了'].includes(key)){
     return reply(['好的，我们聊点别的吧！','Hǎo de, wǒmen liáo diǎn bié de ba!','Хорошо, поговорим о другом!'],['','Пропустить.'],'skip');
    }
    const action=Object.hasOwn(clarifyTimeActions,key)?clarifyTimeActions[key]:null;
    if(action)return makeModel(current.clarify,action,[capMorning(action[1])+'.',action[2]+'.']);
    return null; // An unrelated or unrecognized answer must not become a personal fact.
   }
   if(key===livingClean(current.full[0])){
    return reply(current.next,[current.full[1],current.full[2]],'complete');
   }
   if(['跳过','пропустить','我不想练习了','不想练习了'].includes(key)){
    return reply(['好的，我们聊点别的吧！','Hǎo de, wǒmen liáo diǎn bié de ba!','Хорошо, поговорим о другом!'],['','Пропустить.'],'skip');
   }
   // Retry only the same unambiguous fragment; let a new topic go through normally.
   const hour=timeFragment(raw);
   if(hour&&hour[0]===current.hour){
    coach=current;
    return reply(current.model,[hour[1]+' diǎn.','В '+current.hourNumber+':00.'],'repeat');
   }
   return null;
  }
  if(morning||adaptive)return null; // Existing reviewed lesson-like dialogue chains are preserved.
  const hour=timeFragment(raw);
  if(!hour)return null;
  const hourNumber=Object.values(coachHours).findIndex(x=>x[0]===hour[0])+1;
  const spoken=[capMorning(hour[1])+' diǎn.','В '+hourNumber+':00.'];
  if(Object.hasOwn(fullTimeQuestions,previous))return makeModel(hour,fullTimeQuestions[previous],spoken);
  if(!vagueTimeContext.has(previous)||(!previous&&state.lastSpeaker!==null))return null;
  const model=['你'+hour[0]+'点做什么？','Nǐ '+hour[1]+' diǎn zuò shénme?','Что ты делаешь в '+hourNumber+':00?'];
  coach={clarify:hour,model};
  return reply(model,spoken,'clarify');
 }
 function routeLiving(raw,allowMemoryWrite){
  const coached=coachTurn(raw);
  if(coached)return coached;
  const previous=state.lastSpeaker==='panda'?state.lastPandaTurn?.hanzi:null;
  const key=livingClean(raw);
  const exercise=adaptiveTurn(raw,adaptive,previous,lookupExact);
  if(exercise){
   if(allowMemoryWrite&&adaptive?.slot==='practice'&&Object.hasOwn(preferenceStudy,key)&&storage)updateSharedPandaPreference(storage,'studyFocus',key);
   adaptive=exercise.next;morning=null;expectedMorning=null;return exercise.reply;
  }
  adaptive=null;
  if(Object.hasOwn(morningStart,key)){
   morning={};
   const start=morningLine(['你昨晚睡了几个小时？','Nǐ zuówǎn shuì le jǐ ge xiǎoshí?','Сколько часов ты спал(а) прошлой ночью?'],lookupExact,morningStart[key],'start',null);
   expectedMorning=livingClean(start.line.hanzi);return start;
  }
  if(Object.hasOwn(morningStoryRequests,key)){
   const story=morningStory(morning);
   const reply=morningLine(story||['我还不知道。我们先聊聊吧！','Wǒ hái bù zhīdào. Wǒmen xiān liáoliao ba!','Я пока не знаю. Давай сначала поговорим!'],lookupExact,morningStoryRequests[key],'summary',null);
   reply.kind='living-summary';expectedMorning=morning?livingClean(reply.line.hanzi):null;return reply;
  }
  const memory=preferenceReply(raw,storage,lookupExact,allowMemoryWrite,previous);
  if(memory){morning=null;expectedMorning=null;return memory;}
  const slot=morning&&morningSlot(previous);
  let living=slot?morningAnswer(raw,slot,morning,lookupExact):null;
  if(living){
   if(living.semantic.slot==='stop')morning=null;
   else morning={...morning,[slot]:living.semantic.fact};
  }else{
   // An unrelated turn invalidates the narrow chain, never attach a later short answer to it.
   morning=null;
   living=planLiving(raw,previous,recent,lookupExact);
   if(living?.semantic.topic==='sleep'&&morningSlot(living.line.hanzi))morning={};
  }
  expectedMorning=morning&&living?livingClean(living.line.hanzi):null;
  return living;
 }
 return {
  reset(){state=initialSemanticState();pending=false;recent=[];morning=null;expectedMorning=null;adaptive=null;coach=null;},
  observePanda(line,{continuesLearnerTurn=false,legacyFamily=false}={}){
   if(coach&&livingClean(line?.hanzi)!==livingClean(coach.model[0]))coach=null;
   if(adaptive&&livingClean(line?.hanzi)!==adaptive.expected)adaptive=null;
   if(morning&&livingClean(line?.hanzi)!==expectedMorning){morning=null;expectedMorning=null;}
   if(line?.hanzi)recent=[...recent,livingClean(line.hanzi)].slice(-24);
   state=reduceSemanticContext(state,{type:'panda',line,continuesLearnerTurn:pending&&continuesLearnerTurn===true,legacyFamily}).state;pending=false;
  },
  planLiving(raw,{mode='graded',confidence=null,allowMemoryWrite=true}={}){
   if(!enabled||!livingConversation||mode!=='free-chat'||!(confidence===null||(Number.isFinite(confidence)&&confidence>=.85))){coach=null;return null;}
   const living=routeLiving(raw,allowMemoryWrite);
   if(living){state=reduceSemanticContext(state,{type:'learner',raw}).state;pending=false;}
   return living?{...living,expression:livingExpression(living)}:null;
  },
  plan(raw,{mode='graded',confidence=null,allowMemoryWrite=true}={}){
   if(!enabled||mode!=='free-chat'){state=initialSemanticState();pending=false;recent=[];morning=null;expectedMorning=null;adaptive=null;coach=null;return null;}
   if(!(confidence===null||(Number.isFinite(confidence)&&confidence>=.85))){morning=null;expectedMorning=null;adaptive=null;coach=null;}
   if(livingConversation&&(confidence===null||(Number.isFinite(confidence)&&confidence>=.85))){
    const living=routeLiving(raw,allowMemoryWrite);
    if(living){state=reduceSemanticContext(state,{type:'learner',raw}).state;pending=false;return {...living,expression:livingExpression(living)};}
   }
   const oldMemory=state.hobbyMemory,oldTopics=state.topicMemory;
   const c=(confidence===null||(Number.isFinite(confidence)&&confidence>=.85))&&typeof correctGrammar==='function'?correctGrammar(raw,{confidence})?.spoken?.correction:null;
   const inline=c?.category==='grammar'&&!c.uncertain&&c.hanzi&&c.pinyin&&c.ru&&c.why?c:null;
   const effective=inline?inline.hanzi:raw;
   const step=planSemanticConversationTurn(state,effective,{lookupExact});
   const spoken=typeof metadata==='function'?metadata(effective,step.semantic):null;
   state=step.state;pending=!!step.semantic;
   const reply=step.reply;
   const reference=reply?.kind==='repeat-exact'||reply?.kind==='explain-exact';
   if(!reply||!(reply.voiceStatus==='registered-exact'||(allowTextOnly===true&&typeof metadata==='function'&&spoken&&reply.voiceStatus==='text-only'))||(!reference&&!SAFE_REPLIES.has(reply.line.hanzi))||(typeof metadata==='function'&&!spoken)||(inline&&!spoken)){
    // Never create an unconfirmed new fact when the experimental route falls back.
    // An explicit correction, however, must still invalidate the old memory.
    if(step.semantic?.intent!=='correct-hobby-memory')state={...state,hobbyMemory:oldMemory,topicMemory:oldTopics};
    pending=false;
    return null;
   }
   if(livingConversation&&allowMemoryWrite&&!inline&&spoken?.known&&(confidence===null||(Number.isFinite(confidence)&&confidence>=.85))){
    const s=step.semantic;
    if(s?.intent==='answer-open-reviewed'&&s.slot==='hobby')updateSharedPandaPreference(storage,'hobby',s.value);
    if(s?.intent==='answer-open-reviewed'&&s.slot==='study-practice')updateSharedPandaPreference(storage,'studyFocus',s.value);
   }
   return {...reply,semantic:step.semantic,...(spoken?{spoken:inline?{...spoken,known:false,hanzi:String(raw),probable:inline.ru,correction:{...inline,inlineConversation:true,retry:'Продолжай разговор. Исправленный вариант можно повторить позже.'}}:spoken}:{}),inlineCorrection:!!inline};
  },
  snapshot(){return JSON.parse(JSON.stringify(state));},
  morningSnapshot(){return morning?{...morning}:null;},
  adaptiveSnapshot(){return adaptive?{...adaptive}:null;}
 };
}
