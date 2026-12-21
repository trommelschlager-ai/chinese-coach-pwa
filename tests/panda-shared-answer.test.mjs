import test from 'node:test';
import assert from 'node:assert/strict';
import * as engine from '../assets/panda-ai-lesson-call-v1.mjs';

const days=engine.lessonCallQuestions({level:1,lesson:4})[0];
const weather=engine.lessonCallQuestions({level:1,lesson:7})[0];
test('chat and call use the same contextual interpretation for days and weather',()=>{
 assert.equal(typeof engine.interpretPandaAnswer,'function','a shared answer interpreter is required');
 for(const [question,good,bad] of [[days,'星期一','很冷'],[weather,'很冷','星期一']]){
  const chat=engine.interpretPandaAnswer(question.hanzi,good);
  const call=engine.interpretPandaAnswer(question,good);
  assert.ok(chat);
  assert.deepEqual(chat,call);
  assert.equal(engine.interpretPandaAnswer(question.hanzi,bad),null);
  assert.equal(engine.interpretPandaAnswer(question,bad),null);
  assert.equal(engine.interpretPandaAnswer(question.hanzi,question.hanzi),null);
 }
});
test('short yes/no replies keep their polarity and belong to the student question',()=>{
 assert.equal(typeof engine.interpretPandaAnswer,'function');
 assert.equal(engine.interpretPandaAnswer('你是学生吗？','是的').spoken.translation,'Да.');
 assert.equal(engine.interpretPandaAnswer('你是学生吗？','不是').spoken.translation,'Нет.');
 assert.equal(engine.interpretPandaAnswer(days.hanzi,'是的'),null);
 assert.equal(engine.interpretPandaAnswer('', '是的'),null);
});
test('chat does not turn a learner question into a validated answer',()=>{
 assert.equal(typeof engine.interpretPandaAnswer,'function');
 assert.equal(engine.interpretPandaAnswer(days.hanzi,'星期一？'),null);
 assert.equal(engine.interpretPandaAnswer('你是学生吗？','是的？'),null);
});
