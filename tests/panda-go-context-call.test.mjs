import {test} from 'node:test';
import assert from 'node:assert/strict';
import {reviewedBeginnerReply} from '../assets/panda-call-beginner-replies-v1.mjs';
import {wellbeingMood} from '../assets/panda-ai-lesson-call-v1.mjs';
test('the student question accepts natural short, negative and full answers',()=>{
 for(const answer of ['是。','是的','对','对，我是学生','不是','我不是学生','不，我不是学生','我是学生']){
  const result=reviewedBeginnerReply('你是学生吗？',answer);
  assert.ok(result,answer);
 }
 assert.equal(reviewedBeginnerReply('你是学生吗？','不是').ru,'Нет.');
});
test('the same sounds do not count across questions or for unrelated speech',()=>{
 for(const answer of ['你好','很好','星期一','狼','是的不是','你是学生吗','是不是',''])assert.equal(reviewedBeginnerReply('你是学生吗？',answer),null,answer);
 assert.equal(reviewedBeginnerReply('你好吗？','是的'),null);
 assert.equal(wellbeingMood('很好'),'positive');
 assert.equal(wellbeingMood('我不太好'),'negative');
});
