import test from 'node:test';
import assert from 'node:assert/strict';
import {courseDayToneEnabled,reviewedDayToneReply} from '../assets/panda-tone-course-gate-v1.mjs';
import {dailyQuestions} from '../assets/panda-hsk2-day-coach-v1.mjs';
import {callToneTarget} from '../assets/panda-ai-call-tone-targets-v1.mjs';

const route='call=1&practice=day&from=hsk2-lesson1&tone=1&localasr=1&asr=sherpa34&courseTone=1';
test('HSK2 tone mode is strictly opt-in; legacy routes remain unchanged',()=>{
 assert.equal(courseDayToneEnabled(new URLSearchParams(route)),true);
 for(const key of ['call','practice','from','tone','localasr','asr','courseTone']){
  const p=new URLSearchParams(route);p.delete(key);
  assert.equal(courseDayToneEnabled(p),false,key);
 }
 assert.equal(courseDayToneEnabled(new URLSearchParams(route+'&scenario=hsk2-my-day')),false);
});
const replies=['我每天七点起床','我早上洗脸','我早上吃早饭','我先刷牙，再吃早饭','我晚上常常看书'];
test('each of five reviewed My Day replies has a tone target and is eligible for content acceptance',()=>{
 const questions=dailyQuestions(2);
 for(const [step,text] of replies.entries()){
  const prompt=questions[step].hanzi;
  assert.equal(reviewedDayToneReply({text,step,mini:2,visible:prompt,prompt}),true,text);
  const target=callToneTarget(text);
  assert.ok(target,text);
  assert.equal(target.syllables.map(s=>s.han).join(''),target.zh);
 }
});
test('unrelated, stale, incomplete and impossible-time transcripts cannot advance automatically',()=>{
 const prompt=dailyQuestions(2)[0].hanzi;
 const input={step:0,mini:2,visible:prompt,prompt};
 for(const text of ['你好','七点','我每天二十五点起床','你早上做什么？','我每天七点起床？','']){
  assert.equal(reviewedDayToneReply({...input,text}),false,text);
 }
 for(const change of [{done:true},{resuming:true},{visible:'你好'},{prompt:'你好'},{step:1},{step:-1}]){
  assert.equal(reviewedDayToneReply({...input,text:replies[0],...change}),false,JSON.stringify(change));
 }
});
test('V36 HSK1 example remains unchanged',()=>{
 assert.deepEqual(callToneTarget('你好').syllables.map(s=>s.expected),[2,3]);
});

import {courseHSK1Lesson,reviewedHSK1ToneReply,courseHSK1Hints} from '../assets/panda-tone-course-gate-v1.mjs';
import {CONVERSATIONS,selectConversation} from '../assets/panda-live-lessons.mjs';
import {prepareConversation} from '../assets/panda-live-conversation-v266.mjs';
test('All six remaining HSK1 lessons share V36 only through explicit course routes',()=>{
 for(let id=2;id<=7;id++){
  const p=new URLSearchParams('call=1&tone=1&localasr=1&asr=sherpa34&courseTone=1&lesson='+id+'&from=hsk1-lesson'+id);
  assert.equal(courseHSK1Lesson(p),id);
  assert.equal(selectConversation(p.toString()).id,id);
  for(const key of ['courseTone','tone','localasr','asr','call','from']){
   const q=new URLSearchParams(p);q.delete(key);assert.equal(courseHSK1Lesson(q),0,key);
  }
  const q=new URLSearchParams(p);q.set('scenario','hsk2-my-day');assert.equal(courseHSK1Lesson(q),0);
 }
});
test('Each HSK1 question has accepted, matching, tone-supported examples',()=>{
 for(let id=2;id<=7;id++){
  const c=prepareConversation(CONVERSATIONS.find(x=>x.id===id),new Date(2026,11,5,12));
  for(let step=1;step<c.lines.length;step++){
   const visible=c.lines[step].panda;
   const examples=courseHSK1Hints({conversation:c,step,visible});
   assert.ok(examples.length,'missing examples: lesson '+id+' step '+step);
   for(const e of examples){
    assert.ok(reviewedHSK1ToneReply({lines:c.lines,step,text:e.zh,visible}),e.zh);
    assert.ok(callToneTarget(e.zh),'missing tone target '+e.zh);
    for(const override of [{visible:'你好'},{done:true},{mode:'nonstop'},{fullAnswer:true}]){
     assert.equal(reviewedHSK1ToneReply({lines:c.lines,step,text:e.zh,visible,...override}),false,e.zh);
    }
   }
   assert.equal(reviewedHSK1ToneReply({lines:c.lines,step,text:'完成好',visible}),false);
  }
 }
});
test('Weekday hints use actual date; negative family answers stay valid',()=>{
 for(let day=1;day<=7;day++){
  const c=prepareConversation(CONVERSATIONS.find(x=>x.id===4),new Date(2026,11,day,12));
  const visible=c.lines[1].panda;
  const hints=courseHSK1Hints({conversation:c,step:1,visible});
  assert.equal(hints.length,1);assert.ok(hints[0].zh.includes(c.today.hanzi));
 }
});
