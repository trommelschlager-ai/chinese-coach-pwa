// Opt-in HSK2 course rollout; do not broaden existing production routes.
import {dailyQuestions,checkDayAnswer} from './panda-hsk2-day-coach-v1.mjs?v=398';
const normalize=s=>String(s??'').normalize('NFC').replace(/[\p{P}\s]/gu,'');
export function courseDayToneEnabled(params){
 return params.get('call')==='1'&&!params.has('scenario')&&params.get('practice')==='day'&&params.get('from')==='hsk2-lesson1'&&params.get('tone')==='1'&&params.get('localasr')==='1'&&params.get('asr')==='sherpa34'&&params.get('courseTone')==='1';
}
// Only a reviewed, currently displayed question can admit a transcript.
// Acceptance is of the content only; no acoustic confidence or tone grade.
export function reviewedDayToneReply({text,step,mini=0,visible,prompt,done=false,resuming=false}={}){
 if(done||resuming||!Number.isInteger(step)||step<0)return false;
 const question=dailyQuestions(mini)[step];
 const expected=normalize(question?.hanzi);
 if(!expected||normalize(visible)!==expected||normalize(prompt)!==expected)return false;
 const said=String(text??'').trim();
 if(!said||!/^\p{Script=Han}+[\p{Script=Han}\p{P}\s0-9]*$/u.test(said)||/[?？]/u.test(said))return false;
 return checkDayAnswer(said,step,mini).ok===true;
}

// HSK1 course URLs must explicitly select the new isolated rollout.
// The approved lesson 1 URL continues to use its original logic.
import {verifyAnswerFor} from './panda-voice-pilot-engine.mjs?v=live6';
export const COURSE_HSK1_BACK=Object.freeze({2:'hsk1-second-v203.html',3:'hsk1-third-v212.html',4:'hsk1-fourth-v214.html',5:'hsk1-fifth-v227.html',6:'hsk1-family-v231.html',7:'hsk1-weather-v231.html'});
export function courseHSK1Lesson(params){
 const id=Number(params.get('lesson'));
 return Object.hasOwn(COURSE_HSK1_BACK,id)&&params.get('from')==='hsk1-lesson'+id&&params.get('call')==='1'&&!params.has('scenario')&&!params.has('practice')&&params.get('tone')==='1'&&params.get('localasr')==='1'&&params.get('asr')==='sherpa34'&&params.get('courseTone')==='1'?id:0;
}
export function reviewedHSK1ToneReply({lines,step,text,visible,done=false,fullAnswer=false,mode='short'}={}){
 if(done||fullAnswer||mode!=='short'||!Array.isArray(lines)||!Number.isInteger(step)||step<0)return false;
 const question=lines[step];
 const expected=normalize(question?.panda||question?.hanzi);
 if(!expected||expected!==normalize(visible))return false;
 const said=String(text??'').trim();
 if(!said||!/^\p{Script=Han}+[\p{Script=Han}\p{P}\s0-9]*$/u.test(said)||/[?？]/u.test(said))return false;
 return verifyAnswerFor(lines,step,said).ok===true;
}
// Native-script examples only, verified against the actual lesson's current answer set.
// Weekday examples use the phone date, never a hard-coded Monday.
const EXAMPLES=Object.freeze({
 2:[['我是老师。','Wǒ shì lǎoshī.','Я учитель.'],['我是学生。','Wǒ shì xuésheng.','Я студент.'],['不是，我是学生。','Bú shì, wǒ shì xuésheng.','Нет, я студент.']],
 3:[['我二十五岁。','Wǒ èrshíwǔ suì.','Мне 25 лет.'],['我十八岁。','Wǒ shíbā suì.','Мне 18 лет.']],
 5:[['今天三月五号。','Jīntiān sān yuè wǔ hào.','Сегодня 5 марта.']],
 6:[['我有哥哥。','Wǒ yǒu gēge.','У меня есть старший брат.'],['我没有哥哥。','Wǒ méiyǒu gēge.','У меня нет старшего брата.'],['我没有哥哥，我有妹妹。','Wǒ méiyǒu gēge, wǒ yǒu mèimei.','У меня нет старшего брата, но есть младшая сестра.']],
 7:[['今天很冷。','Jīntiān hěn lěng.','Сегодня холодно.'],['今天很热。','Jīntiān hěn rè.','Сегодня жарко.'],['今天下雨。','Jīntiān xià yǔ.','Сегодня идёт дождь.'],['明天很冷。','Míngtiān hěn lěng.','Завтра холодно.'],['明天下雨。','Míngtiān xià yǔ.','Завтра будет дождь.']]
});
export function courseHSK1Hints({conversation,step,visible}={}){
 const id=conversation?.id,lines=conversation?.lines;
 if(!Object.hasOwn(COURSE_HSK1_BACK,id)||!lines||step===0)return [];
 const today=conversation.today;
 const examples=id===4&&today?[[`今天星期${today.hanzi}。`,`Jīntiān xīngqī ${today.py}.`,`Сегодня ${today.ru}.`]]:EXAMPLES[id]||[];
 return examples.filter(([text])=>reviewedHSK1ToneReply({lines,step,text,visible})).map(([zh,py,ru],i)=>({zh,py,ru,level:i<2?'Простой':'Средний'}));
}
