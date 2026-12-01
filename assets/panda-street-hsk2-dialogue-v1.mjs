// Topic-scoped routing for lesson 1. The shared Street brain supplies optional
// feedback for unknown text; only explicit, recognized facts enter the recap.
const line=(zh,py,ru)=>({zh,py,ru});
export const OPEN=line('最近怎么样？','Zuìjìn zěnmeyàng?','Как дела в последнее время?');
const BASE_Q={busy:line('你在忙什么呢？','Nǐ zài máng shénme ne?','Чем ты занят?'),tired:line('为什么有点累？','Wèishénme yǒudiǎn lèi?','Почему немного устал?'),good:line('最近有什么好事吗？','Zuìjìn yǒu shénme hǎoshì ma?','Есть что-нибудь хорошее в последнее время?'),neutral:line('最近工作怎么样？','Zuìjìn gōngzuò zěnmeyàng?','Как работа в последнее время?'),rest:line('你想休息一下吗？','Nǐ xiǎng xiūxi yíxià ma?','Хочешь немного отдохнуть?'),end:line('好，我们下次再聊吧！','Hǎo, wǒmen xiàcì zài liáo ba!','Хорошо, поболтаем в следующий раз!'),back:line('我挺好的，谢谢！','Wǒ tǐng hǎo de, xièxie!','У меня всё хорошо, спасибо!')};
const clean=s=>String(s??'').trim().replace(/[\s，。！？、,.?!]/g,'');
const streetMoods=[
 ['忙死了','busy',line('忙死了！','Máng sǐ le!','Просто завал дел!')],
 ['累死我了','tired',line('累死我了！','Lèi sǐ wǒ le!','Устал до смерти!')],
 ['累死了','tired',line('累死了！','Lèi sǐ le!','Устал до смерти!')],
 ['马马虎虎','neutral',line('马马虎虎。','Mǎmǎhūhū.','Так себе.')],
 ['还凑合','neutral',line('还凑合。','Hái còuhe.','Более-менее.')],
 ['老样子','neutral',line('老样子。','Lǎo yàngzi.','Всё по-старому.')],
 ['没啥事儿','neutral',line('没啥事儿。','Méi shá shìr.','Ничего особенного.')],
 ['没啥事','neutral',line('没啥事。','Méi shá shì.','Ничего особенного.')],
 ['没什么事','neutral',line('没什么事。','Méi shénme shì.','Ничего особенного.')],
 ['别提了','neutral',null]
];
const streetMood=s=>streetMoods.find(x=>s===x[0]||s==='我'+x[0]);
const moods=[
 [/^(?:我)?(?:最近|今天)?(?:有点|很|太|挺|不太)?忙(?:了|啊|呀|呢|吧)?$/, 'busy',line('我最近很忙。','Wǒ zuìjìn hěn máng.','В последнее время я занят.')],
 [/^(?:我)?(?:最近|今天)?(?:有点|很|太|挺)?累(?:了|啊|呀|呢|吧)?$/, 'tired',line('我最近有点累。','Wǒ zuìjìn yǒudiǎn lèi.','В последнее время я немного устал.')],
 [/^(?:我)?(?:最近)?(?:很好|挺好(?:的)?|不错|还不错|还好|还行)(?:啊|呀|吧)?$/, 'good',line('我最近还不错。','Wǒ zuìjìn hái búcuò.','В последнее время у меня всё неплохо.')],
 [/^(?:我)?(?:最近)?(?:一般|就那样|不太好|不好)(?:吧|啊)?$/, 'neutral',null]
];
export function createLessonConversation({brain=null,nonStop=false,voiced=false}={}){
 const Q=voiced?{...BASE_Q,busy:line('最近忙啥呢？','Zuìjìn máng shá ne?','Чем занят в последнее время?'),tired:line('最近忙啥呢？','Zuìjìn máng shá ne?','Чем занят в последнее время?'),good:line('你晚上有什么计划？','Nǐ wǎnshang yǒu shénme jìhuà?','Какие планы на вечер?'),neutral:line('你今天怎么样？','Nǐ jīntiān zěnmeyàng?','Как у тебя дела сегодня?'),rest:line('你晚上做什么？','Nǐ wǎnshang zuò shénme?','Что делаешь вечером?'),back:line('挺好的！','Tǐng hǎo de!','Всё хорошо!'),end:line('拜拜！','Báibái!','Пока!')}:BASE_Q;
 const meal=line('你吃饭了吗？','Nǐ chīfàn le ma?','Ты уже поел?');
 const work=line('你做什么工作？','Nǐ zuò shénme gōngzuò?','Кем работаешь?');
 const follow=[Q.busy,Q.good,Q.rest,meal,Q.neutral,work];
 let prompt=OPEN, facts=[],turns=0,ended=false;
 const keep=(id,f)=>{const i=facts.findIndex(x=>x.id===id);if(i<0)facts.push({id,line:f});else facts[i]={id,line:f};};
 function reset(){prompt=OPEN;facts=[];turns=0;ended=false;brain?.setPrompt?.(OPEN);return prompt}
 function reply(raw){
  const s=clean(raw).replace(/有点儿/g,'有点');if(!s)return {kind:'empty',message:'Напиши ответ по-китайски.',prompt};
  if(ended)return {kind:'ended',message:'Разговор завершён. Начни новый.'};
  if(nonStop&&/^(?:喂|你好|哈喽|嗨|谢谢|多谢|好的|嗯)$/.test(s))return {kind:'answer',panda:prompt,prompt,accepted:true,message:'Продолжаем разговор.'};
  if(/^(?:你呢|你怎么样|你最近怎么样|你最近咋样|你咋样|你好吗)$/.test(s))return {kind:'question',panda:Q.back,prompt,message:'Встречный вопрос принят.',accepted:true};
  if(/^(?:我)?(?:不明白|没听懂|听不懂|不知道|请再说一遍|再说一遍)$/.test(s))return {kind:'help',prompt,message:'Посмотри перевод вопроса. Можно ответить коротко.'};
  if(/^(?:再见|拜拜|下次聊)$/.test(s)){ended=true;return {kind:'end',panda:Q.end,accepted:true};}
  let next=null,matched=false;
  // Split only a trailing, explicit reciprocal question; never treat arbitrary text as a fact.
  const combined=String(raw).trim().match(/^(.+?)[，。！？、,.?!\s]*(你呢|你怎么样|你最近怎么样|你咋样|你最近咋样)[？?。]?$/);
  if(combined&&clean(combined[1])){const first=reply(combined[1]);if(first.accepted)return {...first,reciprocal:Q.back,message:'Ответ и встречный вопрос приняты.'};return first;}
  if(voiced&&[Q.good,Q.rest].includes(prompt)&&/^(?:我)?(?:晚上)?(?:想|要|打算|准备|会)?(?:休息(?:一下)?|睡觉|吃饭|看电视|学中文|工作|上班|加班|回家|没计划|没什么|不想休息)(?:了)?$/.test(s)){matched=true;next=meal;if(/^(?:我)?想休息(?:一下)?$/.test(s))keep('rest',line('我想休息一下。','Wǒ xiǎng xiūxi yíxià.','Я хочу немного отдохнуть.'));}
  else if(voiced&&prompt===meal&&/^(?:我)?(?:吃了|吃过了|吃饭了|还没吃|没吃|没有|是|对|吃了饭)$/.test(s)){matched=true;next=Q.neutral;}
  else if(voiced&&prompt===work&&/^(?:我)?(?:是)?(?:老师|医生|学生|工程师|司机|工人|服务员|销售|经理|厨师|在工作|工作)$/.test(s)){matched=true;next=Q.good;}
  else if(voiced&&[Q.busy,Q.tired].includes(prompt)&&/^(?:因为)?(?:我)?(?:没睡好|睡得不好|睡得太晚)$/.test(s)){matched=true;next=Q.good;}
  else if(prompt===Q.rest&&/^(?:想|想休息|我想休息|是|对|好|好啊|不想|不想休息|我不想休息)$/.test(s)){
   matched=true; if(/^(?:我)?想(?:休息)?$/.test(s))keep('rest',line('我想休息一下。','Wǒ xiǎng xiūxi yíxià.','Я хочу немного отдохнуть.'));next=Q.end;
  }else if([Q.busy,Q.tired,Q.neutral].includes(prompt)&&/^(?:因为)?(?:我)?(?:最近|今天)?(?:工作(?:很|太|有点)?忙|上班|在上班|在工作|工作|加班)$/.test(s)){
   matched=true; const time=s.includes('最近')?'最近':s.includes('今天')?'今天':'',tp=time==='最近'?'Zuìjìn ':time==='今天'?'Jīntiān ':'',tr=time==='最近'?'В последнее время ':time==='今天'?'Сегодня ':'';
   const work=s.match(/工作(很|太|有点)?忙$/);
   if(work){const intensity=work[1]||'',ip={'很':'hěn ','太':'tài ','有点':'yǒudiǎn ','':''}[intensity],ir={'很':'много работы','太':'слишком много работы','有点':'немного занят работой','':'много дел на работе'}[intensity];keep('work',line((time||'')+'工作'+intensity+'忙。',tp+(tp?'gōngzuò':'Gōngzuò')+' '+ip+'máng.',(tr+ir).replace(/^./,c=>c.toUpperCase())+'.'))}
   else if(/加班/.test(s))keep('work',line((time||'我')+'加班。',(tp||'Wǒ ')+'jiābān.',(tr||'Я ')+'работаю сверхурочно.'));
   else if(/(?:在工作|在上班|上班)$/.test(s))keep('work',line((time||'我')+'在工作。',(tp||'Wǒ ')+'zài gōngzuò.',(tr||'Я ')+'работаю.'));
   next=Q.rest;
  }else{
   const colloquial=streetMood(s);
   if(colloquial){matched=true;next=prompt===OPEN?Q[colloquial[1]]:Q.rest;if(colloquial[2])keep('mood',colloquial[2]);}
   const mood=moods.find(x=>x[0].test(s));
   if(!colloquial&&mood){matched=true;next=prompt===OPEN?Q[mood[1]]:Q.rest;
    // Keep literal meaning rather than upgrading intensity or inventing timing.
    const normalized=s.replace(/^(?:我)?(?:最近|今天)?/,'').replace(/[了啊呀呢吧]$/,'');
    const dict={'忙':line('我忙。','Wǒ máng.','Я занят.'),'有点忙':line('我有点忙。','Wǒ yǒudiǎn máng.','Я немного занят.'),'很忙':line('我很忙。','Wǒ hěn máng.','Я очень занят.'),'累':line('我累。','Wǒ lèi.','Я устал.'),'有点累':line('我有点累。','Wǒ yǒudiǎn lèi.','Я немного устал.'),'很累':line('我很累。','Wǒ hěn lèi.','Я очень устал.'),'还行':line('我还行。','Wǒ hái xíng.','У меня всё нормально.'),'不错':line('我不错。','Wǒ búcuò.','У меня всё неплохо.'),'还不错':line('我还不错。','Wǒ hái búcuò.','У меня всё неплохо.'),'挺好的':line('我挺好的。','Wǒ tǐng hǎo de.','У меня всё хорошо.'),'很好':line('我很好。','Wǒ hěn hǎo.','У меня всё хорошо.')};
    Object.assign(dict,{'太忙':line('我太忙。','Wǒ tài máng.','Я слишком занят.'),'不太忙':line('我不太忙。','Wǒ bú tài máng.','Я не очень занят.'),'太累':line('我太累。','Wǒ tài lèi.','Я слишком устал.'),'挺忙':line('我挺忙。','Wǒ tǐng máng.','Я довольно занят.'),'挺累':line('我挺累。','Wǒ tǐng lèi.','Я довольно устал.'),'还好':line('我还好。','Wǒ hái hǎo.','У меня всё нормально.'),'一般':line('一般。','Yìbān.','Так себе.'),'就那样':line('就那样吧。','Jiù nàyàng ba.','Да так, как обычно.'),'不太好':line('我不太好。','Wǒ bú tài hǎo.','У меня дела не очень.'),'不好':line('我不好。','Wǒ bù hǎo.','У меня дела плохо.'),'挺好':line('我挺好。','Wǒ tǐng hǎo.','У меня всё хорошо.')});
    if(dict[normalized]){const v=dict[normalized],time=s.includes('最近')?'最近':s.includes('今天')?'今天':'';if(time&&v.zh.startsWith('我'))keep('mood',line('我'+time+v.zh.slice(1),'Wǒ '+(time==='最近'?'zuìjìn':'jīntiān')+v.py.slice(2),(time==='最近'?'В последнее время: ':'Сегодня: ')+v.ru));else keep('mood',v)}
    if(normalized==='不太忙')next=Q.neutral;
   }
  }
  if(!matched){
   let feedback;try{brain?.setPrompt?.(prompt);feedback=brain?.answer?.(raw,{mode:'short'})}catch{}
   return {kind:'clarify',prompt,message:feedback?.kind==='correction'&&feedback.correction?'Проверь формулировку: '+feedback.correction.zh:'Пока не удалось уверенно понять ответ. Попробуй сказать проще или используй подсказку.',accepted:false};
  }
  turns++;if(nonStop&&(next===Q.end||next===prompt||!next)){next=follow.find((v,i)=>i>=turns%follow.length&&v.zh!==prompt.zh)||follow.find(v=>v.zh!==prompt.zh)||OPEN;}
  if(!nonStop&&(next===Q.end||turns>=4)){ended=true;return {kind:'end',panda:Q.end,accepted:true,message:'Ответ принят.'}}
  prompt=next;brain?.setPrompt?.(prompt);return {kind:'answer',panda:prompt,prompt,accepted:true,message:'Ответ по смыслу принят.'};
 }
 return {reset,reply,summary:()=>facts.map(x=>({...x.line})),getState:()=>({prompt,turns,ended})};
}

export function assessChallenge(raw){const text=String(raw??'').trim();const parts=text.split(/[，。！？、,.?!]+/).map(x=>x.trim()).filter(Boolean);let mood=false,reciprocal=false,reason=false;const unknown=[];for(let part of parts){let s=clean(part);const tail=s.match(/^(.*?)(你呢|你最近怎么样|你怎么样|你咋样|你最近咋样)$/);if(tail){reciprocal=true;s=tail[1];if(!s)continue}if(streetMood(s)||moods.some(x=>x[0].test(s.replace(/有点儿/g,'有点')))){mood=true;continue}if(/^(?:因为)?(?:我)?(?:最近|今天)?(?:工作(?:很|太|有点)?忙|加班|没睡好|睡得不好)$/.test(s)){reason=true;continue}const combo=s.match(/^(.+?)因为(.+)$/);if(combo&&(streetMood(combo[1])||moods.some(x=>x[0].test(combo[1].replace(/有点儿/g,'有点'))))&&/^(?:我)?(?:最近|今天)?(?:工作(?:很|太|有点)?忙|加班|没睡好)$/.test(combo[2])){mood=true;reason=true;continue}unknown.push(part)}return {mood,reciprocal,reason,unknown,complete:mood&&reciprocal&&unknown.length===0};}
