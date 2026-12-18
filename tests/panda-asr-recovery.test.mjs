import test from 'node:test';
import assert from 'node:assert/strict';
import {voiceClarification,lessonCallQuestions,cleanLocalReply,acceptsLessonReply} from '../assets/panda-ai-lesson-call-v1.mjs';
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

test('homophones only resolve against the exact guided prompt',()=>{
 const walk=lessonCallQuestions({level:2,group:8})[2];
 assert.equal(cleanLocalReply(work,'我在加工作'),'我在家工作');
 assert.equal(cleanLocalReply(walk,'去散布。'),'去散步');
 assert.equal(cleanLocalReply(walk,'我在加工作'),'我在加工作');
 assert.equal(cleanLocalReply(work,'我不在加工作'),'我不在加工作');
 assert.equal(cleanLocalReply(work,'去散布'),'去散布');
});
test('missing weekday, count and wind polarity request clarification without guessing',async()=>{
 const q=n=>lessonCallQuestions({level:1,lesson:n});
 for(const [prompt,raw,reason] of [[q(4)[0],'今天星期','weekday'],[q(6)[0],'我口人','count'],[q(7)[1],'梅峰','wind'],[q(4)[0],'今天星期五',''],[q(7)[1],'没风',''],[work,'我口人','workPlace']]){
  assert.equal(await voiceClarification(prompt,raw,()=>assert.fail('unexpected retry')),reason);
 }
});
test('conflicting meeting times stay unresolved and other answers require no second pass',async()=>{
 const meeting=lessonCallQuestions({level:2,group:8})[1];
 for(const [other,reason] of [['下午三点吧','time'],['下午五点半','time'],['','time'],['我们下午三点半见面。','']]){
  assert.equal(await voiceClarification(meeting,'下午三点半吧',async()=>other),reason);
 }
 assert.equal(await voiceClarification(meeting,'下午三点吧',()=>assert.fail()),'');
 assert.equal(await voiceClarification(work,'下午三点半吧',()=>assert.fail()),'workPlace');
});

test('work fragments prompt instead of advancing or treating a greeting as a place',async()=>{
 for(const [t,reason] of [['好','workPlace'],['没有','workNegative'],['我没有','workNegative'],['我在','workPlace'],['在工作','workPlace']]){
  assert.equal(acceptsLessonReply(work,t),false,t);
  assert.equal(await voiceClarification(work,t),reason,t);
 }
 for(const t of ['公司','在家','我在家工作','学校','我没有工作','我现在不工作','我暂时没有工作','我是学生']){
  assert.equal(acceptsLessonReply(work,t),true,t);
  assert.equal(await voiceClarification(work,t),'',t);
 }
 assert.equal(await voiceClarification(work,'请再说一遍'),'');
 assert.equal(acceptsLessonReply(lessonCallQuestions({level:1,lesson:7})[1],'没有'),true);
});

test('repair 眼脑 only in complete spoken computer replies without changing polarity',()=>{
 const computer=lessonCallQuestions({level:2,group:2})[1];
 for(const [raw,expected] of [['我不会用眼脑','我不会用电脑'],['我会用眼脑。','我会用电脑'],['不会用眼脑','不会用电脑'],['我还不会用眼脑','我还不会用电脑']]){
  assert.equal(cleanLocalReply(computer,raw),expected);
  assert.ok(acceptsLessonReply(computer,expected));
  assert.equal(cleanLocalReply(work,raw),raw);
  assert.equal(acceptsLessonReply(computer,raw),false);
 }
 for(const raw of ['眼脑','用眼脑','我不会用手机','你会用眼脑吗','我会不会用眼脑','我不会用电脑'])assert.equal(cleanLocalReply(computer,raw),raw);
});

const prompt=(level,n,i)=>lessonCallQuestions({level,group:n,lesson:n})[i];
const slips=[
 [1,2,1,'我不是老是','我不是老师'],
 [1,7,0,'今天下宇','今天下雨'],
 [2,2,0,'我在公私工作','我在公司工作'],
 [2,2,1,'我不会用店脑','我不会用电脑'],
 [2,3,0,'我的爱好是听音音乐','我的爱好是听音乐'],
 [2,3,0,'我喜欢听因乐','我喜欢听音乐'],
 [2,3,0,'我喜欢游永','我喜欢游泳'],
 [2,3,1,'我周末喜欢看输','我周末喜欢看书'],
 [2,8,2,'去公元','去公园'],
 [2,9,0,'我昨天看了电应','我昨天看了电影'],
 [2,11,1,'我想休西','我想休息'],
 [2,11,0,'我头滕','我头疼']
];
for(const [level,n,i,raw,want] of slips)test('contextual spelling '+raw,()=>{
 const q=prompt(level,n,i);
 assert.equal(cleanLocalReply(q,raw),want);
 assert.equal(acceptsLessonReply(q,want),true);
 assert.equal(cleanLocalReply(q,want),want);
 assert.equal(cleanLocalReply(prompt(1,3,0),raw),raw);
});
test('no guessing from ambiguous, unrelated, numerical or incomplete speech',()=>{
 for(const [q,raw] of [[work,'我在公私工做'],[work,'我不在公私工作'],[work,'我在公私工作吗'],[prompt(2,8,1),'下午三点半吧'],[prompt(1,7,1),'梅峰'],[prompt(1,4,0),'星期'],[prompt(2,3,0),'听'],[prompt(2,8,2),'去公元2020年']]){
  assert.equal(cleanLocalReply(q,raw),raw);
 }
});
test('a bare work statement may have lost 不 and must not imply a workplace',async()=>{
 for(const raw of ['我现在工作','现在我工作','我上班']){
  assert.equal(cleanLocalReply(work,raw),raw);
  assert.equal(acceptsLessonReply(work,raw),false);
  assert.equal(await voiceClarification(work,raw),'workDetail');
 }
 assert.equal(await voiceClarification(work,'我现在不工作'),'');
 assert.equal(await voiceClarification(work,'我在公司工作'),'');
});
