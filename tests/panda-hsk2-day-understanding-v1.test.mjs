import test from 'node:test';
import assert from 'node:assert/strict';
import {replyHSK2} from '../assets/panda-hsk2-brain-v1.mjs';
import {checkDayAnswer} from '../assets/panda-hsk2-day-coach-v1.mjs';
import {understandDayAnswer as understand} from '../assets/panda-hsk2-day-understanding-v1.mjs';

const cases=[
 ['我每天七点起床',0,'accepted'],['七点半',0,'accepted'],['我早上六点起床',0,'accepted'],
 ['我大概八点起床',0,'accepted'],['我起得很早',0,'clarify'],['我九点去上班',0,'clarify'],
 ['我二十五点起床',0,'clarify'],['24:00',0,'clarify'],['09:30',0,'accepted'],
 ['睡觉',1,'accepted'],['我睡觉',1,'accepted'],
 ['我起床以后睡觉',1,'accepted'],['我起床以后又睡了',1,'accepted'],
 ['我起床以后再睡一会儿',1,'accepted'],['睡个回笼觉',1,'accepted'],
 ['睡觉',4,'clarify'],['我晚上睡觉',4,'clarify'],['十点睡觉',4,'accepted'],
 ['睡觉',2,'clarify'],['睡觉',3,'clarify'],
 ['我起床以后刷牙',1,'accepted'],['我起床以后喝咖啡',1,'accepted'],
 ['我先刷牙再洗脸',1,'accepted'],['我起床以后上厕所',1,'accepted'],
 ['我想刷牙',1,'clarify'],['我下班以后刷牙',1,'clarify'],
 ['我早上吃早饭',2,'accepted'],['我不吃早饭',2,'accepted'],
 ['不吃',2,'accepted'],['我今天没吃早饭',2,'accepted'],
 ['我有时候吃早餐',2,'accepted'],['我喝水',2,'clarify'],
 ['我吃早饭吗',2,'unconfirmed'],['我不想吃早饭',2,'clarify'],
 ['我八点去上班',3,'accepted'],['九点',3,'accepted'],
 ['我不上班',3,'accepted'],['我在家工作',3,'accepted'],
 ['我周末不用上班',3,'accepted'],['我去八点上班',3,'correct'],
 ['我上夜班',3,'clarify'],['我早上二十五点去上班',3,'clarify'],
 ['他七点起床',0,'clarify'],['我哥哥早上吃早饭',2,'clarify'],['她不上班',3,'clarify'],
 ['我晚上十点睡觉',4,'accepted'],['十一点半',4,'accepted'],
 ['我凌晨一点睡觉',4,'accepted'],['我睡得很晚',4,'clarify'],
 ['我想十一点睡觉',4,'clarify'],
 ['你喜欢什么？',1,'other-question'],['你叫什么名字？',2,'other-question'],
 ['为什么不吃早饭？',0,'other-question'],['Как дела?',3,'other-question'],
 ['你每天几点起床？',4,'user-question'],
 ['你早上吃早饭吗？',1,'user-question'],
 ['你几点去上班？',0,'user-question']
];

test('HSK2 My Day responds to known spoken variations and avoids fake correction',()=>{
 for(const [utterance,index,expected] of cases){
  const response=understand(utterance,index);
  assert.equal(response.kind,expected,JSON.stringify({utterance,index,response}));
  if(expected==='accepted')assert(response.value?.endsWith('。'),utterance);
  if(expected==='user-question')assert(Number.isInteger(response.questionIndex));
 }
});

test('No ASR text is misrepresented as measured pronunciation',()=>{
 for(const [utterance,index] of cases){
  const response=understand(utterance,index);
  assert(!('toneVerified' in response),'No tone verification claimed: '+utterance);
 }
});

test('My Day preserves time qualifiers and checks whose actions are described', () => {
 assert.equal(understand('晚上八点左右',0).value,'我晚上八点左右起床。');
 assert.equal(understand('8点',0).value,'我8点起床。');
 assert.equal(understand('先刷牙，再洗脸',1).kind,'accepted');
 assert.equal(understand('我们家只有弟弟刷牙',1).kind,'clarify');
 assert.equal(understand('我刷牙刷牙',1).kind,'clarify');
 assert.equal(understand('我吃午饭，妈妈吃早饭',2).kind,'clarify');
 assert.equal(understand('我做早餐但没吃',2).kind,'accepted');
});

test('HSK2 short replies use the question and reject invalid time or place', () => {
 for(const [text,topic,index,kind] of [
  ['我是俄罗斯人',101,0,'variant'],['我是香蕉人',101,0,'unknown'],
  ['看书',104,0,'variant'],['不太喜欢',104,2,'variant'],
  ['三点一刻见面吧',105,1,'variant'],['晚上25点见面吧',105,1,'unknown'],
  ['没去过',106,2,'variant'],['因为工作需要',107,2,'variant'],
  ['蓝色',108,1,'variant'],['能试试吗？',108,2,'social'],
  ['就在门口',110,2,'variant'],['我们在昨天见面吧',110,2,'unknown']
 ]) assert.equal(replyHSK2(text,topic,index).kind,kind,text);
 assert.equal(replyHSK2('在家',103,0).spoken.ru,'Работаю дома.');
 assert.equal(replyHSK2('在家',103,1).spoken.ru,'Учусь дома.');
 assert.equal(replyHSK2('我没发烧，但是头疼',109,1).spoken.ru,'Температуры нет, но болит голова.');
});

test('My Day distinguishes an activity question from a time question across entry points', () => {
 assert.equal(understand('8点',0).kind,'accepted');
 const activity=checkDayAnswer('8点',0,2);
 assert.equal(activity.ok,false);
 assert.match(activity.message,/做什么/);
 assert.equal(checkDayAnswer('先刷牙，再洗脸',1,2).ok,true);
 assert.equal(checkDayAnswer('我晚上十一点睡觉',4,2).ok,true);
 assert.equal(checkDayAnswer('我晚上二十五点睡觉',4,2).ok,false);
});
