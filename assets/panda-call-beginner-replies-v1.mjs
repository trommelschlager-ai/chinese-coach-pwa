const key=text=>String(text??'').normalize('NFKC').replace(/[\p{P}\s]/gu,'').replace(/妳/g,'你');
const forms={
 '还行':['Hái xíng.','Нормально.'],
 '挺好':['Tǐng hǎo.','Довольно хорошо.'],
 '我挺好':['Wǒ tǐng hǎo.','У меня всё хорошо.'],
 '我还好':['Wǒ hái hǎo.','У меня всё нормально.'],
 '还好':['Hái hǎo.','Нормально.'],
 '不太好':['Bú tài hǎo.','Не очень.'],
 '我不太好':['Wǒ bú tài hǎo.','У меня не очень.'],
 '很好谢谢':['Hěn hǎo, xièxie.','Хорошо, спасибо.']
};
export function reviewedBeginnerReply(prompt,value){
 if(key(prompt)!=='你好吗')return null;
 const zh=key(value),row=Object.hasOwn(forms,zh)?forms[zh]:null;
 return row?{zh,py:row[0],ru:row[1]}:null;
}
export function chooseReviewedAlternative(result, expected) {
 const top=result?.[0];
 if(!top?.transcript||expected(top.transcript))return null;
 if(Number.isFinite(top.confidence)&&top.confidence>=.75)return null;
 const alt=Array.from(result).slice(1,5).find(a=>a?.transcript&&expected(a.transcript)&&
  (!Number.isFinite(a.confidence)||a.confidence===0||a.confidence>=.34));
 if(!alt)return null;
 // Preserve the actual browser alternative. The learner must confirm it.
 return {text:alt.transcript.trim(),original:top.transcript,confidence:alt.confidence>0?alt.confidence:null,recovered:true,exactGreeting:false};
}

// Open-ended why questions are conversational, not a single-answer exercise.
// Never rewrite the actual transcript or infer a pronunciation grade.
export function classifyStudyReason(value){
 const s=key(value);
 if(!s||/[?？]/u.test(String(value))||/(?:为什么|怎么|是不是|吗|呢)$/u.test(s))return null;
 if(/^(?:我)?(?:不知道|不清楚|不想说|没有原因|没什么原因|不为什么)$/u.test(s))return 'skip';
 if(/^(?:因为|为了)[\p{Script=Han}]{2,}$/u.test(s))return 'reason';
 if(/^(?:我)?(?:很|特别|非常|真的|比较)?(?:喜欢|爱|想|希望|需要|必须|打算|要)[\p{Script=Han}]{1,}$/u.test(s))return 'reason';
 if(/^(?:工作|学习|兴趣|旅游|旅行|留学|生意|生活|交朋友|好玩|有意思|中文很有意思|中文很重要|中国文化|工作需要|学习需要|对中文感兴趣|我对中文感兴趣)$/u.test(s))return 'reason';
 if(/^(?:我)?(?:对中文|对中国文化|对汉语)(?:很|非常)?感兴趣$/u.test(s))return 'reason';
 return null;
}
