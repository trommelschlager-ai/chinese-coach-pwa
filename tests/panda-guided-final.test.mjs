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

const contextualCases=[
 [1,3,0,['没有','一个也没有','我有两三个朋友','三个'],['我要两个','我有三本书','十十个']],
 [1,3,1,['一本也没有','没','两本'],['四个朋友','一百百本']],
 [1,4,0,['今天是礼拜天','周日'],['星期八','明天星期一']],
 [1,4,1,['我周五下午有空','星期天有时间'],['我星期一上班']],
 [1,6,0,['我们家有四口人','我们家三个人'],['我们家有三本书']],
 [1,6,1,['有一个','我没有妹妹','我有两个妹妹'],['我有一个姐姐','我有个个妹妹']],
 [1,7,1,['今天风很小','一点风也没有','没有'],['今天下雨','昨天有风']],
 [2,2,0,['我在医院上班','我没有工作','我还在上学'],['我在看电影','我在吃饭']],
 [2,2,1,['会一点儿','我不太会','我还不会用电脑'],['我会游泳']],
 [2,2,2,['今天没时间','我今天休息','上午忙，下午不忙','我有点儿忙','不忙'],['明天很忙','我妈妈很忙','我会用电脑']],
 [2,6,0,['一碗面条','我不饿','我想吃米饭'],['我想要一杯茶','我想喝水','我要上班']],
 [2,6,1,['一杯茶','我想喝一杯咖啡','我不渴','我想喝椰子水'],['我想要一碗面条','我想喝米饭','我要上班']],
 [2,8,1,['三点半','下午3点15分','晚上八点见','15:30','九点一刻','零点零五分','23:59'],['25点','三点七十分','下午十三点','15:90','点半','24:00','12:60']],
 [2,9,1,['没有','我昨天没去上班','昨天休息了'],['明天上班']],
 [2,9,2,['没有','去过两次','我没去过上海'],['我去过北京']]
];
for(const [level,group,index,yes,no] of contextualCases){
 const q=lessonCallQuestions({level,group,lesson:group})[index];
 test('context '+q.hanzi,()=>{
  for(const text of [...yes,...no])assert.equal(acceptsLessonReply(q,text),yes.includes(text),text);
 });
}
