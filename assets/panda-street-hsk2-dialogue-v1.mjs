// Topic-scoped routing for lesson 1. The shared Street brain supplies optional
// feedback for unknown text; only explicit, recognized facts enter the recap.
const line=(zh,py,ru)=>({zh,py,ru});
export const OPEN=line('最近怎么样？','Zuìjìn zěnmeyàng?','Как дела в последнее время?');
const Q={busy:line('你在忙什么呢？','Nǐ zài máng shénme ne?','Чем ты занят?'),tired:line('为什么有点累？','Wèishénme yǒudiǎn lèi?','Почему немного устал?'),good:line('最近有什么好事吗？','Zuìjìn yǒu shénme hǎoshì ma?','Есть что-нибудь хорошее в последнее время?'),neutral:line('最近工作怎么样？','Zuìjìn gōngzuò zěnmeyàng?','Как работа в последнее время?'),rest:line('你想休息一下吗？','Nǐ xiǎng xiūxi yíxià ma?','Хочешь немного отдохнуть?'),end:line('好，我们下次再聊吧！','Hǎo, wǒmen xiàcì zài liáo ba!','Хорошо, поболтаем в следующий раз!'),back:line('我挺好的，谢谢！','Wǒ tǐng hǎo de, xièxie!','У меня всё хорошо, спасибо!')};
const clean=s=>String(s??'').trim().replace(/[\s，。！？、,.?!]/g,'');
const moods=[
 [/^(?:我)?(?:最近|今天)?(?:有点|很|太|挺|不太)?忙(?:了|啊|呀|呢|吧)?$/, 'busy',line('我最近很忙。','Wǒ zuìjìn hěn máng.','В последнее время я занят.')],
 [/^(?:我)?(?:最近|今天)?(?:有点|很|太|挺)?累(?:了|啊|呀|呢|吧)?$/, 'tired',line('我最近有点累。','Wǒ zuìjìn yǒudiǎn lèi.','В последнее время я немного устал.')],
 [/^(?:我)?(?:最近)?(?:很好|挺好(?:的)?|不错|还不错|还好|还行)(?:啊|呀|吧)?$/, 'good',line('我最近还不错。','Wǒ zuìjìn hái búcuò.','В последнее время у меня всё неплохо.')],
 [/^(?:我)?(?:最近)?(?:一般|就那样|不太好|不好)(?:吧|啊)?$/, 'neutral',null]
];
export function createLessonConversation({brain=null}={}){
 let prompt=OPEN, facts=[],turns=0,ended=false;
 const keep=(id,f)=>{if(!facts.some(x=>x.id===id))facts.push({id,line:f});};
 function reset(){prompt=OPEN;facts=[];turns=0;ended=false;brain?.setPrompt?.(OPEN);return prompt}
 function reply(raw){
  const s=clean(raw);if(!s)return {kind:'empty',message:'Напиши ответ по-китайски.',prompt};
  if(ended)return {kind:'ended',message:'Разговор завершён. Начни новый.'};
  if(/^(?:你呢|你怎么样|你最近怎么样|你好吗)$/.test(s))return {kind:'question',panda:Q.back,prompt,message:'Встречный вопрос принят.',accepted:true};
  if(/^(?:我)?(?:不明白|没听懂|听不懂|不知道|请再说一遍|再说一遍)$/.test(s))return {kind:'help',prompt,message:'Посмотри перевод вопроса. Можно ответить коротко.'};
  if(/^(?:再见|拜拜|下次聊)$/.test(s)){ended=true;return {kind:'end',panda:Q.end,accepted:true};}
  let next=null,matched=false;
  if(prompt===Q.rest&&/^(?:想|想休息|我想休息|是|对|好|好啊|不想|不想休息|我不想休息)$/.test(s)){
   matched=true; if(/^(?:我)?想(?:休息)?$/.test(s))keep('rest',line('我想休息一下。','Wǒ xiǎng xiūxi yíxià.','Я хочу немного отдохнуть.'));next=Q.end;
  }else if([Q.busy,Q.tired,Q.neutral].includes(prompt)&&/^(?:因为)?(?:我)?(?:最近|今天)?(?:工作(?:很|太|有点)?忙|上班|在上班|在工作|工作|加班)$/.test(s)){
   matched=true; if(/工作(?:很|太|有点)?忙/.test(s))keep('work',line('最近工作很忙。','Zuìjìn gōngzuò hěn máng.','В последнее время много работы.'));else if(/加班/.test(s))keep('work',line('我加班。','Wǒ jiābān.','Я работаю сверхурочно.'));else keep('work',line('我在工作。','Wǒ zài gōngzuò.','Я работаю.'));next=Q.rest;
  }else{
   const mood=moods.find(x=>x[0].test(s));
   if(mood){matched=true;next=prompt===OPEN?Q[mood[1]]:Q.rest;
    // Keep literal meaning rather than upgrading intensity or inventing timing.
    const normalized=s.replace(/^(?:我)?(?:最近|今天)?/,'').replace(/[了啊呀呢吧]$/,'');
    const dict={'忙':line('我忙。','Wǒ máng.','Я занят.'),'有点忙':line('我有点忙。','Wǒ yǒudiǎn máng.','Я немного занят.'),'很忙':line('我很忙。','Wǒ hěn máng.','Я очень занят.'),'累':line('我累。','Wǒ lèi.','Я устал.'),'有点累':line('我有点累。','Wǒ yǒudiǎn lèi.','Я немного устал.'),'很累':line('我很累。','Wǒ hěn lèi.','Я очень устал.'),'还行':line('我还行。','Wǒ hái xíng.','У меня всё нормально.'),'不错':line('我不错。','Wǒ búcuò.','У меня всё неплохо.'),'还不错':line('我还不错。','Wǒ hái búcuò.','У меня всё неплохо.'),'挺好的':line('我挺好的。','Wǒ tǐng hǎo de.','У меня всё хорошо.'),'很好':line('我很好。','Wǒ hěn hǎo.','У меня всё хорошо.')};
    if(dict[normalized])keep('mood',dict[normalized]);
   }
  }
  if(!matched){
   let feedback;try{brain?.setPrompt?.(prompt);feedback=brain?.answer?.(raw,{mode:'short'})}catch{}
   return {kind:'clarify',prompt,message:feedback?.kind==='correction'&&feedback.correction?'Проверь формулировку: '+feedback.correction.zh:'Пока не удалось уверенно понять ответ. Попробуй сказать проще или используй подсказку.',accepted:false};
  }
  turns++;if(next===Q.end||turns>=4){ended=true;return {kind:'end',panda:Q.end,accepted:true,message:'Ответ принят.'}}
  prompt=next;brain?.setPrompt?.(prompt);return {kind:'answer',panda:prompt,prompt,accepted:true,message:'Ответ по смыслу принят.'};
 }
 return {reset,reply,summary:()=>facts.map(x=>({...x.line})),getState:()=>({prompt,turns,ended})};
}
