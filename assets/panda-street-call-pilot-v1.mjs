/* Lesson-one call pilot. This is not a tone validator or a course unlock. */
export const STREET_CALL_TURNS=Object.freeze([
 {prompt:{zh:'哈喽！最近怎么样？',py:'Hālou! Zuìjìn zěnmeyàng?',ru:'Привет! Как дела в последнее время?'},model:{zh:'挺好的！',py:'Tǐng hǎo de!',ru:'Вполне хорошо!'},audio:'挺好的！',answers:/^(?:哈喽|嗨|你好)?(?:我)?(?:最近|今天)?(?:挺好的?|好|还行吧?|还好|很好|不错|凑合吧?|还是老样子|老样子|一般般?|不太好|不好|有点[儿]?累|很累|太累了|累|有点[儿]?忙|很忙|忙|还不错|还可以|挺不错的|不怎么样|不开心|心情不好)(?:(?:你|您)呢)?$/},
 {prompt:{zh:'最近忙啥呢？',py:'Zuìjìn máng shá ne?',ru:'Чем занят в последнее время?'},model:{zh:'我有点忙。',py:'Wǒ yǒudiǎn máng.',ru:'Я немного занят.'},audio:'我有点忙。',answers:/^(?:(?:我)?(?:最近|今天|现在)?(?:有点忙|很忙|没啥(?:安排)?|没什么(?:安排)?|不忙|忙着(?:工作|学习)|在(?:工作|学习)|工作|学习|上班|上学|没事[儿]?))(?:呢)?$/},
 {prompt:{zh:'先走啦！',py:'Xiān zǒu la!',ru:'Ну, я пошёл!'},model:{zh:'回头聊！',py:'Huítóu liáo!',ru:'Потом поболтаем!'},audio:'回头聊！',answers:/^(?:好[啊的]?)?(?:回头聊|拜拜|再见|改天聊|下次聊|明天见)(?:拜拜)?$/}
]);
const clean=text=>String(text??'').normalize('NFC').replace(/[\s\p{P}]/gu,'');
// Help commands never count as answers or advance practice.
function helpIntent(value){
 if(/^(?:请|麻烦你)?(?:你)?(?:能不能|能|可以)?(?:说慢一点[儿]?|说慢一些|慢一点[儿]?说|慢一点[儿]?|慢点[儿]?说|慢点[儿]?|说得慢一点[儿]?)(?:吗|吧|好吗)?$/.test(value))return 'slow';
 if(/^(?:请|麻烦你)?(?:你)?(?:能不能|能|可以)?(?:再说一遍|再说一次|重复一遍|重复一下|重复一次|再说一下)(?:吗|吧|好吗)?$/.test(value))return 'repeat';
 if(/^(?:请)?(?:你)?(?:能|可以)?(?:正常速度|恢复正常速度|说快一点[儿]?)(?:吗|吧)?$/.test(value))return 'normal';
 return null;
}
// These reviewed branches keep the question tied to the learner's meaning.
const tiredTurn={
 prompt:{zh:'你今天为什么这么累？',py:'Nǐ jīntiān wèishénme zhème lèi?',ru:'Почему ты сегодня так устал?'},
 model:{zh:'工作太忙了。',py:'Gōngzuò tài máng le.',ru:'Слишком много работы.'},
 answers:/^(?:(?:因为)?(?:我)?(?:今天)?(?:工作|学习|上班|上学)(?:太忙了|很忙|太累了|很累|了)?|没睡好|睡得不好|没休息好|不知道|不想说)$/
};
const badTurn={
 prompt:{zh:'怎么了？',py:'Zěnme le?',ru:'Что случилось?'},
 model:{zh:'我有点儿累。',py:'Wǒ yǒudiǎnr lèi.',ru:'Я немного устал.'},
 answers:/^(?:(?:我)?(?:今天)?(?:不开心|心情不好|有点[儿]?累|很累|很忙|工作太忙了|生病了)|没什么|没事[儿]?|不想说|不知道|工作|学习)$/
};
// Optional themed sessions. Keep the original three-turn call as the default.
const turn=(zh,py,ru,mzh,mpy,mru,answers)=>({prompt:{zh,py,ru},model:{zh:mzh,py:mpy,ru:mru},audio:mzh,answers});
export const STREET_CALL_TOPICS=Object.freeze({
 intro:Object.freeze([
  turn('我叫小明，你呢？','Wǒ jiào Xiǎomíng, nǐ ne?','Меня зовут Сяомин, а тебя?','我叫小明。','Wǒ jiào Xiǎomíng.','Меня зовут Сяомин.',/^(?:(?:我叫|我的名字叫|我的名字是|叫我)[\p{Script=Han}]{1,12}|安东|小明|小红|安娜|大卫|李明|王芳|张伟)$/u),
  turn('你哪儿人啊？','Nǐ nǎr rén a?','Ты откуда?','我是俄罗斯人。','Wǒ shì Éluósī rén.','Я из России.',/^(?:我)?(?:是|来自|从)?(?:俄罗斯|中国|吉尔吉斯斯坦|哈萨克斯坦|乌兹别克斯坦|白俄罗斯|乌克兰|德国|法国|美国|英国|日本|韩国|荷兰|蒙古|印度|泰国|越南|北京|上海|莫斯科)(?:人|来的|来)?$/),
  turn('你住在哪里？','Nǐ zhù zài nǎlǐ?','Где ты живёшь?','我住在北京。','Wǒ zhù zài Běijīng.','Я живу в Пекине.',/^(?:我)?(?:住在|住|在)?(?:俄罗斯|中国|吉尔吉斯斯坦|哈萨克斯坦|乌兹别克斯坦|白俄罗斯|乌克兰|德国|法国|美国|英国|日本|韩国|荷兰|北京|上海|广州|深圳|杭州|成都|莫斯科|圣彼得堡|比什凯克|奥什|家里|学校附近)(?:市)?$/),
  turn('你学中文吗？','Nǐ xué Zhōngwén ma?','Ты учишь китайский?','我学中文。','Wǒ xué Zhōngwén.','Я учу китайский.',/^(?:我)?(?:正在学中文|在学中文|学中文|学|学汉语|是的|对|不学|没学|还没学|刚学|刚开始学|学了一点[儿]?)$/),
  STREET_CALL_TURNS[2]
 ]),

 daily:Object.freeze([
  turn('你吃饭了吗？','Nǐ chīfàn le ma?','Ты уже поел?','吃了。','Chī le.','Уже поел.',/^(?:吃了|吃过了?|还没(?:吃)?|没吃|没有|已经吃了|我(?:已经)?吃了|我还没吃)$/),
  turn('你早上做什么？','Nǐ zǎoshang zuò shénme?','Что ты делаешь утром?','我早上上班。','Wǒ zǎoshang shàngbān.','Утром я иду на работу.',/^(?:我)?(?:早上)?(?:吃早饭|吃饭|喝茶|喝咖啡|起床|睡觉|上班|工作|学习|上学|跑步|运动|看书|做饭|休息|什么也不做)(?:了)?$/),
  turn('你晚上做什么？','Nǐ wǎnshang zuò shénme?','Что ты делаешь вечером?','没啥。','Méi shá.','Ничего особенного.',/^(?:我)?(?:晚上)?(?:看电视|看书|睡觉|吃饭|吃晚饭|做饭|回家|休息|下班|上班|工作|学习|运动|散步|玩手机|没啥|没什么|什么也不做)(?:了)?$/),
  STREET_CALL_TURNS[2]
 ]),
 work:Object.freeze([
  turn('你做什么工作？','Nǐ zuò shénme gōngzuò?','Кем ты работаешь?','我是老师。','Wǒ shì lǎoshī.','Я учитель.',/^(?:我)?(?:是|当|做)?(?:老师|医生|学生|工人|司机|工程师|服务员|经理|厨师|销售|程序员|护士|老板|警察|会计|没有工作|没工作|不工作|退休了?)$/),
  turn('你晚上有什么计划？','Nǐ wǎnshang yǒu shénme jìhuà?','Какие у тебя планы на вечер?','没啥。','Méi shá.','Ничего особенного.',/^(?:我)?(?:晚上)?(?:想|要|打算|准备)?(?:休息|睡觉|看书|看电视|回家|吃饭|做饭|学习|工作|上班|运动|散步|没啥|没什么|没有计划|没计划)$/),
  STREET_CALL_TURNS[2]
 ])
});

const learnWhy=turn('你为什么想学中文？','Nǐ wèishénme xiǎng xué Zhōngwén?','Почему ты хочешь учить китайский?','我想去中国。','Wǒ xiǎng qù Zhōngguó.','Я хочу поехать в Китай.',/^(?:因为)?(?:我)?(?:想去中国|想去中国旅游|想在中国工作|想和中国人聊天|喜欢中文|喜欢汉语|喜欢中国|工作需要|为了工作|为了学习|为了旅游|旅游|工作|兴趣|有兴趣|好玩|不知道|不想说)$/);

// An isolated clarification retains the original question and does not count as a completed turn.
const timeOnly=/^(?:早上|上午|中午|下午|晚上)?(?:[零〇一二两三四五六七八九十]{1,3}|\d{1,2})点(?:半|(?:[零一二两三四五六七八九十]{1,3}|\d{1,2})分?)?$/;
const timedActivity=/^(?:我)?(?:早上|上午|中午|下午|晚上)?(?:[零〇一二两三四五六七八九十]{1,3}|\d{1,2})点(?:半|(?:[零一二两三四五六七八九十]{1,3}|\d{1,2})分?)?/;
const reciprocalReply={zh:'挺好的！',py:'Tǐng hǎo de!',ru:'Вполне хорошо!'};
const clarifyActivity={zh:'你是起床、上班，还是做别的事？',py:'Nǐ shì qǐchuáng, shàngbān, háishi zuò bié de shì?',ru:'Ты встаёшь, идёшь на работу или делаешь что-то другое?'};
const clarifyEvening={zh:'你是下班、睡觉，还是做别的事？',py:'Nǐ shì xiàbān, shuìjiào, háishi zuò bié de shì?',ru:'Ты заканчиваешь работу, ложишься спать или делаешь что-то другое?'};

// Personality is independent of grading and speech speed. Only exact approved clips may be played by UI.
export const STREET_CALL_PERSONALITIES=Object.freeze({
 friendly:Object.freeze({label:'Дружелюбная',greeting:Object.freeze({zh:'你今天怎么样？',py:'Nǐ jīntiān zěnmeyàng?',ru:'Как ты сегодня?'})}),
 formal:Object.freeze({label:'Формальная',greeting:Object.freeze({zh:'您好！您最近怎么样？',py:'Nín hǎo! Nín zuìjìn zěnmeyàng?',ru:'Здравствуйте! Как вы поживаете?'})}),
 street:Object.freeze({label:'Уличная',greeting:STREET_CALL_TURNS[0].prompt}),
 assertive:Object.freeze({label:'Дерзкая',greeting:Object.freeze({zh:'喂，最近怎么样？',py:'Wèi, zuìjìn zěnmeyàng?',ru:'Эй, ну как дела?'})}),
 humorous:Object.freeze({label:'Юмористическая',greeting:Object.freeze({zh:'哟！最近怎么样？',py:'Yō! Zuìjìn zěnmeyàng?',ru:'Ого! Как поживаешь?'})})
});
const resolvePersonality=(requested,rng)=>{
 if(requested==='random'){
  const keys=Object.keys(STREET_CALL_PERSONALITIES);
  const n=Number(rng());return keys[Math.min(keys.length-1,Math.max(0,Number.isFinite(n)?Math.floor(n*keys.length):0))];
 }
 return Object.hasOwn(STREET_CALL_PERSONALITIES,requested)?requested:'street';
};

export function createStreetCall({assessReply=null,topic='greeting',personality='street',rng=Math.random}={}){
 let state='ringing',index=0,voiceTurns=0,review=false,speed=1,feedback='',example=null,clarification=null,aside=null;
 const sessionFacts={};
 const selectedTopic=Object.hasOwn(STREET_CALL_TOPICS,topic)?topic:'greeting';
 const turns=(selectedTopic==='greeting'?STREET_CALL_TURNS:STREET_CALL_TOPICS[selectedTopic]).slice();
 const selectedPersonality=resolvePersonality(personality,rng);
 if(selectedTopic==='greeting'&&selectedPersonality!=='street')turns[0]={...turns[0],prompt:STREET_CALL_PERSONALITIES[selectedPersonality].greeting};
 const snapshot=()=>({state,index,topic:selectedTopic,personality:selectedPersonality,total:turns.length,voiceTurns,turn:turns[index]?(clarification?{...turns[index],prompt:clarification}:turns[index]):null,aside,review,speed,feedback,example,sessionFacts:{...sessionFacts}});
 return Object.freeze({snapshot,
  accept(){if(state==='ringing')state='active';return snapshot()},
  end(){if(state!=='complete')state='ended';return snapshot()},
  answer(text,{fromSpeech=false,confidence=null}={}){
   if(state!=='active')return {kind:'inactive',...snapshot()};
   const value=clean(text);
   if(!value||(fromSpeech&&Number.isFinite(confidence)&&confidence<.85))return {kind:'uncertain',...snapshot()};
   const current=turns[index],help=helpIntent(value);
   aside=null;
   if(help){
     if(help==='slow')speed=.8;
     if(help==='normal')speed=1;
     return {kind:'help',help,...snapshot()};
   }
   if(/^(?:我)?(?:听不懂|没听懂|不明白|不懂|什么意思|这是什么意思)$/.test(value)){
     review=true;example=current.model;feedback='Вот пример ответа и перевод вопроса. Можно ответить коротко.';
     return {kind:'hint',...snapshot()};
   }
   if(selectedTopic==='greeting'&&index===0&&/^(?:你|您)呢$/.test(value)){
     aside=reciprocalReply;review=false;feedback='';example=null;
     return {kind:'reciprocal',...snapshot()};
   }
   const activityQuestion=selectedTopic==='daily'&&(index===1||index===2);
   if(activityQuestion&&timeOnly.test(value)){
     clarification=index===1?clarifyActivity:clarifyEvening;
     review=false;feedback='';example=null;
     return {kind:'clarify',...snapshot()};
   }
   const candidate=activityQuestion?value.replace(timedActivity,''):value;
   let assessment=null;
   try{assessment=assessReply?.(text,current.prompt)||null}catch{}
   if(!current.answers.test(candidate)){
     review=true;example=current.model;
     if(assessment?.correction?.zh&&current.answers.test(clean(assessment.correction.zh))){
       example=assessment.correction;feedback='Попробуй исправить предложение и повторить.';
     }else{
       feedback=assessment?.known?'Я понял фразу, но сейчас нужен ответ на этот вопрос.':'Пока не уверен, что понял ответ. Попробуй сказать, например:';
     }
     return {kind:'retry',...snapshot()};
   }
   if(selectedTopic==='greeting'&&index===0){
     if(/累/.test(value))turns[1]=tiredTurn;
     else if(/不太好|不好|不怎么样|不开心|心情不好/.test(value))turns[1]=badTurn;
   }
   if(selectedTopic==='greeting'&&index===0&&/(?:你|您)呢$/.test(value))aside=reciprocalReply;
   if(selectedTopic==='intro'){
     if(index===0){sessionFacts.name=value.replace(/^(?:我叫|我的名字叫|我的名字是|叫我)/,'');aside={zh:'很高兴认识你！',py:'Hěn gāoxìng rènshi nǐ!',ru:'Очень приятно познакомиться!'};}
     if(index===1)sessionFacts.origin=value;
     if(index===2)sessionFacts.residence=value;
     if(index===3){
       sessionFacts.chineseStudy=value;
       if(!/不学|没学/.test(value)&&!/^(?:我)?不学/.test(value))turns.splice(index+1,0,learnWhy);
     }
   }
   clarification=null;index++;review=false;feedback='';example=null;if(fromSpeech)voiceTurns++;
   if(index===turns.length){state='complete';return {kind:'complete',learner:assessment?.learner||null,...snapshot()}}
   return {kind:'next',learner:assessment?.learner||null,...snapshot()};
  }
 });
}
