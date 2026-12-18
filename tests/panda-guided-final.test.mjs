import test from 'node:test';
import assert from 'node:assert/strict';
import {wellbeingMood,lessonCallQuestions,acceptsLessonReply} from '../assets/panda-ai-lesson-call-v1.mjs';
import {courseHintsFor} from '../assets/panda-go-call-hints-v1.mjs';

for(const [lesson,index,yes,no] of [
 [2,1,['是的，我是老师','不是，我是学生','我不是','我是医生'],['我是苹果','我是','我不是苹果']],
 [5,0,['明天是2月29日','十二月三十一号','十月一号'],['13月99号','二月三十日','四月三十一号','0月1日','1.2月3号']],
 [5,1,['二十九天','这个月有31天','28天'],['1天','32天','二二天','2.8天']],
 [7,0,['有点儿冷','今天不冷也不热','今天是晴天','不太冷'],['冷热','很下雨','很晴天','我很冷']]
])test('guided final '+lesson+' / '+index,()=>{
 const q=lessonCallQuestions({level:1,lesson})[index];
 for(const text of [...yes,...no])assert.equal(acceptsLessonReply(q,text),yes.includes(text),text);
});
test('all reviewed lesson answers remain valid',()=>{
 for(const route of [...Array.from({length:6},(_,i)=>({level:1,lesson:i+2})),...Array.from({length:11},(_,i)=>({level:2,group:i+2})),{level:2,about:true}]){
  for(const q of lessonCallQuestions(route))for(const a of [q.example,...courseHintsFor(q.hanzi,q.level)])assert.ok(acceptsLessonReply(q,a.zh),q.hanzi+a.zh);
 }
});
test('opening distinguishes mood before replying',()=>{
 for(const reply of ['我不好，你呢？','我今天很累','不太好','有点儿忙'])assert.equal(wellbeingMood(reply),'negative');
 for(const reply of ['我很好，谢谢你，你呢？','挺好的','你好！我非常好'])assert.equal(wellbeingMood(reply),'positive');
 assert.equal(wellbeingMood('马马虎虎'),'neutral');
 for(const reply of ['你好吗','我','我喜欢喝茶',''])assert.equal(wellbeingMood(reply),null);
});
