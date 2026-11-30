/* Lesson-one call pilot. This is not a tone validator or a course unlock. */
export const STREET_CALL_TURNS=Object.freeze([
 {prompt:{zh:'哈喽！最近怎么样？',py:'Hālou! Zuìjìn zěnmeyàng?',ru:'Привет! Как дела в последнее время?'},model:{zh:'挺好的！',py:'Tǐng hǎo de!',ru:'Вполне хорошо!'},audio:'挺好的！',answers:/^(?:哈喽|嗨|你好)?(?:我)?(?:最近|今天)?(?:挺好的?|好|还行吧?|还好|很好|不错|凑合吧?|还是老样子|老样子|一般般?|不太好|不好|有点[儿]?累|很累|太累了|有点[儿]?忙|很忙|忙)(?:你呢)?$/},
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
export function createStreetCall({assessReply=null}={}){
 let state='ringing',index=0,voiceTurns=0,review=false,speed=1,feedback='',example=null;
 const turns=STREET_CALL_TURNS.slice();
 const snapshot=()=>({state,index,total:turns.length,voiceTurns,turn:turns[index]||null,review,speed,feedback,example});
 return Object.freeze({snapshot,
  accept(){if(state==='ringing')state='active';return snapshot()},
  end(){if(state!=='complete')state='ended';return snapshot()},
  answer(text,{fromSpeech=false,confidence=null}={}){
   if(state!=='active')return {kind:'inactive',...snapshot()};
   const value=clean(text);
   if(!value||(fromSpeech&&Number.isFinite(confidence)&&confidence<.85))return {kind:'uncertain',...snapshot()};
   const current=turns[index],help=helpIntent(value);
   if(help){
     if(help==='slow')speed=.8;
     if(help==='normal')speed=1;
     return {kind:'help',help,...snapshot()};
   }
   let assessment=null;
   try{assessment=assessReply?.(text,current.prompt)||null}catch{}
   if(!current.answers.test(value)){
     review=true;example=current.model;
     if(assessment?.correction?.zh&&current.answers.test(clean(assessment.correction.zh))){
       example=assessment.correction;feedback='Попробуй исправить предложение и повторить.';
     }else{
       feedback=assessment?.known?'Я понял фразу, но сейчас нужен ответ на этот вопрос.':'Пока не уверен, что понял ответ. Попробуй сказать, например:';
     }
     return {kind:'retry',...snapshot()};
   }
   if(index===0){
     if(/累/.test(value))turns[1]=tiredTurn;
     else if(/不太好|不好/.test(value))turns[1]=badTurn;
   }
   index++;review=false;feedback='';example=null;if(fromSpeech)voiceTurns++;
   if(index===turns.length){state='complete';return {kind:'complete',learner:assessment?.learner||null,...snapshot()}}
   return {kind:'next',learner:assessment?.learner||null,...snapshot()};
  }
 });
}
