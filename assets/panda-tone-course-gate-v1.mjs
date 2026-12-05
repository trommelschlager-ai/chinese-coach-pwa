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
