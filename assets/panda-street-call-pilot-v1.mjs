/* Lesson-one call pilot. This is not a tone validator or a course unlock. */
export const STREET_CALL_TURNS=Object.freeze([
 {prompt:{zh:'哈喽！最近怎么样？',py:'Hālou! Zuìjìn zěnmeyàng?',ru:'Привет! Как дела в последнее время?'},model:{zh:'我最近挺好的。',py:'Wǒ zuìjìn tǐng hǎo de.',ru:'У меня в последнее время всё хорошо.'},audio:'挺好的！',answers:/^(?:哈喽|嗨|你好)?(?:我)?(?:最近|今天)?(?:挺好的?|还行吧?|还好|很好|不错|凑合吧?|还是老样子|老样子|一般般?|不太好)(?:你呢)?$/},
 {prompt:{zh:'最近忙啥呢？',py:'Zuìjìn máng shá ne?',ru:'Чем занят в последнее время?'},model:{zh:'我有点忙。',py:'Wǒ yǒudiǎn máng.',ru:'Я немного занят.'},audio:'我有点忙。',answers:/^(?:(?:我)?(?:最近|今天|现在)?(?:有点忙|很忙|没啥(?:安排)?|没什么(?:安排)?|不忙|忙着(?:工作|学习)|在(?:工作|学习))|工作|学习)(?:呢)?$/},
 {prompt:{zh:'先走啦！',py:'Xiān zǒu la!',ru:'Ну, я пошёл!'},model:{zh:'回头聊！',py:'Huítóu liáo!',ru:'Потом поболтаем!'},audio:'回头聊！',answers:/^(?:好[啊的]?)?(?:回头聊|拜拜|再见|改天聊|下次聊|明天见)(?:拜拜)?$/}
]);
const clean=text=>String(text??'').normalize('NFC').replace(/[\s\p{P}]/gu,'');
export function createStreetCall(){
 let state='ringing',index=0,voiceTurns=0,review=false;
 const snapshot=()=>({state,index,total:STREET_CALL_TURNS.length,voiceTurns,turn:STREET_CALL_TURNS[index]||null,review});
 return Object.freeze({snapshot,
  accept(){if(state==='ringing')state='active';return snapshot()},
  end(){if(state!=='complete')state='ended';return snapshot()},
  answer(text,{fromSpeech=false,confidence=null}={}){
   if(state!=='active')return {kind:'inactive',...snapshot()};
   const value=clean(text);
   if(!value||(fromSpeech&&Number.isFinite(confidence)&&confidence<.85))return {kind:'uncertain',...snapshot()};
   const current=STREET_CALL_TURNS[index];
   if(!current.answers.test(value)){review=true;return {kind:'retry',...snapshot()}}
   index++;review=false;if(fromSpeech)voiceTurns++;
   if(index===STREET_CALL_TURNS.length){state='complete';return {kind:'complete',...snapshot()}}
   return {kind:'next',...snapshot()};
  }
 });
}
