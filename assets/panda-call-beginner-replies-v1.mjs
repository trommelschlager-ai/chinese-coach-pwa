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
// These answers are valid for this question only. They are never ASR corrections.
const studentForms={
 '是':['Shì.','Да.'],
 '是的':['Shì de.','Да.'],
 '对':['Duì.','Да, верно.'],
 '对的':['Duì de.','Да, верно.'],
 '我是学生':['Wǒ shì xuésheng.','Я студент.'],
 '是我是学生':['Shì, wǒ shì xuésheng.','Да, я студент.'],
 '是的我是学生':['Shì de, wǒ shì xuésheng.','Да, я студент.'],
 '对我是学生':['Duì, wǒ shì xuésheng.','Да, я студент.'],
 '不':['Bù.','Нет.'],
 '不是':['Bú shì.','Нет.'],
 '我不是学生':['Wǒ bú shì xuésheng.','Я не студент.'],
 '不我不是学生':['Bù, wǒ bú shì xuésheng.','Нет, я не студент.'],
 '不是我不是学生':['Bú shì, wǒ bú shì xuésheng.','Нет, я не студент.']
};
export function reviewedBeginnerReply(prompt,value){
 const question=key(prompt);
 const bank=question==='你好吗'?forms:question==='你是学生吗'?studentForms:null;
 if(!bank)return null;
 const zh=key(value),row=Object.hasOwn(bank,zh)?bank[zh]:null;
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
