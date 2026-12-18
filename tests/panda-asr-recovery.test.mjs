import test from 'node:test';
import assert from 'node:assert/strict';
import {lessonCallQuestions,cleanLocalReply,acceptsLessonReply} from '../assets/panda-ai-lesson-call-v1.mjs';
const work=lessonCallQuestions({level:2,group:2})[0];
test('repair repeated multi-character tails only on reviewed local answers',()=>{
 for(const t of ['我在学校工作工作','我在学校工作，工作。'])assert.equal(cleanLocalReply(work,t),'我在学校工作');
 assert.equal(cleanLocalReply(work,'我在公司工作公司工作'),'我在公司工作');
});
test('keep intentional repeats, negation, counts and unrelated text intact',()=>{
 for(const t of ['我不工作不工作','我在学校工作不工作','我在家工作吗','我想看看','我想学习学习','我在学校工作，休息','我在公司工作。','我在学校工工作','我在学校工作工作工作']){
  assert.equal(cleanLocalReply(work,t),t);
 }
 for(const q of [null,lessonCallQuestions({level:2,group:2})[1]])assert.equal(cleanLocalReply(q,'我在学校工作工作'),'我在学校工作工作');
});
test('remove an internal echo only when the complete reviewed phrase survives',()=>{
 const q=lessonCallQuestions({level:1,lesson:7})[0];
 assert.equal(cleanLocalReply(q,'今天天天天气很好'),'今天天气很好');
 assert.equal(cleanLocalReply(q,'今天天气很好'),'今天天气很好');
 assert.equal(cleanLocalReply(q,'今天不冷也不热'),'今天不冷也不热');
});
test('never infer missing days, times or negations',()=>{
 const monday=lessonCallQuestions({level:1,lesson:4})[0];
 const time=lessonCallQuestions({level:2,group:8})[1];
 assert.equal(cleanLocalReply(monday,'今天星期'),'今天星期');
 assert.equal(cleanLocalReply(time,'下午三点半吧'),'下午三点半吧');
 assert.equal(cleanLocalReply(time,'下午三点三点吧'),'下午三点三点吧');
 assert.equal(cleanLocalReply(work,'我现在不工作不工作'),'我现在不工作不工作');
});
test('weather synonym is valid, a similar-sounding name is not evidence for no wind',()=>{
 const [weather,wind]=lessonCallQuestions({level:1,lesson:7});
 assert.ok(acceptsLessonReply(weather,'寒冷'));
 assert.equal(acceptsLessonReply(wind,'梅峰'),false);
});
