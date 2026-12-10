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
