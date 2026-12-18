import test from 'node:test';
import assert from 'node:assert/strict';
import {requestsRepeat,wellbeingMood,lessonCallQuestions,acceptsLessonReply} from '../assets/panda-ai-lesson-call-v1.mjs';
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

const everyday=[
 [3,0,'看电影','我没有什么爱好','我喜欢什么'],
 [3,1,'我喜欢在家看书','周末我常常去公园','我喜欢周一'],
 [3,2,'挺好看的','还可以','我喜欢跑步'],
 [4,0,'学校旁边','在公园对面','在吃饭'],
 [4,1,'右边','就在银行旁边','我在家'],
 [4,2,'不远，很近','离学校很远','学校很大'],
 [5,0,'地铁','我每天坐公交车去上班','我坐'],
 [5,1,'骑自行车','我从家走路去公司','我开会'],
 [5,2,'我想坐地铁去','坐出租车吧','我坐下'],
 [6,2,'北京烤鸭','我最喜欢宫保鸡丁','我喜欢看电影'],
 [7,0,'一百块','99元','十十块'],
 [7,1,'有点儿贵','挺漂亮的','我想吃饭'],
 [7,2,'不喜欢','我很喜欢这件衣服','我喜欢看电影'],
 [8,0,'星期六我没空','周六可以','星期天有空'],
 [8,2,'一起去看电影吧','我们去公园吧','我们去'],
 [9,0,'昨天我在家休息','我昨天没做什么','我没'],
 [10,0,'下个月我想去北京','还没想好','我想'],
 [10,1,'因为工作需要','为了去中国旅游','因为'],
 [10,2,'明天我准备上班','我还没想好','我明天打算'],
 [11,0,'我头有点儿疼','我胃疼','我想看电影'],
 [11,1,'休息一下','我想去医院','我昨天上班'],
 [12,0,'好啊','这周末不行','我喜欢打篮球'],
 [12,1,'学校门口','我们在咖啡店见吧','在看电影'],
 [13,0,'俄罗斯','我是中国人','我住在北京'],
 [13,1,'在北京','我现在住在上海','我来自中国']
];
for(const [group,index,a,b,wrong] of everyday){
 const q=lessonCallQuestions({level:2,group,about:group===13})[index];
 test('HSK2 '+q.hanzi,()=>{
  for(const text of [a,b])assert.ok(acceptsLessonReply(q,text),text);
  for(const text of [wrong,q.hanzi,'请再说一遍','我没听懂'])assert.equal(acceptsLessonReply(q,text),false,text);
 });
}

test('repeat requests are distinct from negative answers',()=>{
 for(const t of ['请再说一遍','我没听懂','我没有听清楚','你能再说一次吗？','对不起，我没听清'])assert.ok(requestsRepeat(t),t);
 for(const t of ['我不会','我不忙','昨天没听音乐','我没去过上海','再见'])assert.equal(requestsRepeat(t),false,t);
});
