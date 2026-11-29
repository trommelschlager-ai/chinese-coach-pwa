import test from 'node:test';
import assert from 'node:assert/strict';
import {HSK2_TOPICS} from '../assets/panda-hsk2-brain-data-v1.mjs';
import {liveDOM} from './panda-live-dom-fixture.mjs';

for (const topic of HSK2_TOPICS) {
  test('Direct entry starts with a question: '+topic.name, async () => {
    const f=await liveDOM(null,{active:true,params:'topic='+(topic.id-100)});
    try {
      const expected=topic.questions.find(q=>/[？?]\s*$/.test(q.q))||topic.questions[0];
      const snap=f.w.PandaApprovedBridge337.snapshot();
      assert.equal(snap.current.hanzi,expected.q);
      assert.equal(snap.history.length,1);
      assert.equal(snap.history[0].hanzi,expected.q);
    } finally {f.close()}
  });
}
for (const params of ['topic=1&from=hsk2-about-me','lesson=1&from=hsk2-about-me']) {
  test('About Me opens directly, including legacy lesson link: '+params, async () => {
    const f=await liveDOM(null,{active:true,params});
    try {
      const bridge=f.w.PandaApprovedBridge337;
      assert.equal(bridge.snapshot().current.hanzi,'你来自哪里？');
      assert.equal(bridge.snapshot().history[0].hanzi,'你来自哪里？');
      assert.ok(f.clips.some(a=>a.src.includes('about13.mp3')),'Expected exact recorded question');
      f.send('我来自俄罗斯。');
      assert.equal(bridge.snapshot().current.hanzi,'你现在住在哪里？');
    } finally {f.close()}
  });
}
test('General Panda AI entry retains greeting', async () => {
  const f=await liveDOM(null,{active:true});
  try {assert.equal(f.w.PandaApprovedBridge337.snapshot().history[0].hanzi,'你好！')}
  finally {f.close()}
});

test('About Me expands an origin fragment and waits before the next question', async () => {
  const f=await liveDOM(null,{active:true,params:'topic=1&from=hsk2-about-me'});
  try {
    const bridge=f.w.PandaApprovedBridge337;
    f.send('俄罗斯');
    assert.equal(bridge.snapshot().current.hanzi,'我来自俄罗斯。');
    assert.equal(bridge.snapshot().awaitingFullAnswer,true);
    f.send('俄罗斯');
    assert.equal(bridge.snapshot().awaitingFullAnswer,true);
    f.send('我来自俄罗斯。');
    assert.equal(bridge.snapshot().current.hanzi,'你现在住在哪里？');
    assert.equal(bridge.snapshot().awaitingFullAnswer,false);
  } finally {f.close()}
});

const fragmentCases = [
  [101,0,'Россия','俄罗斯','我来自俄罗斯。'],
  [102,0,'Восемь','八','我每天八点起床。'],
  [103,0,'Компания','公司','我在公司工作。'],
  [104,0,'Чтение','看书','我喜欢看书。'],
  [105,2,'Кофе','喝咖啡','我们一起喝咖啡吧。'],
  [106,0,'Фильм','看电影','我昨天看了电影。'],
  [107,0,'Китайский','学中文','我打算学中文。'],
  [108,0,'Одежда','衣服','我想买一件衣服。'],
  [109,1,'Голова','头疼','我头疼。'],
  [110,2,'Кафе','咖啡馆','在咖啡馆见面吧。']
];
for(const [id,index,label,fragment,expected] of fragmentCases){
  test('Interprets a short answer in the active course question: '+label,async()=>{
    const f=await liveDOM(null,{active:true,params:'topic='+(id-100)});
    try{
      const topic=HSK2_TOPICS.find(t=>t.id===id);
      const bridge=f.w.PandaApprovedBridge337;
      const first=topic.questions.findIndex(q=>/[？?]\s*$/u.test(q.q));
      for(let i=Math.max(0,first);i<index;i++) f.send(topic.questions[i].options[0][0]);
      assert.equal(bridge.snapshot().current.hanzi,topic.questions[index].q);
      f.send(fragment);
      assert.equal(bridge.snapshot().current.hanzi,expected);
      assert.equal(bridge.snapshot().awaitingFullAnswer,true);
      f.send(expected);
      assert.equal(bridge.snapshot().awaitingFullAnswer,false);
    } finally {f.close()}
  });
}

for (const [lesson,previous,fragment,expected] of [
  [1,[],'好','我很好。'],
  [2,[1],'老师','我是老师。'],
  [3,[1,2],'二十','我二十岁。'],
  [4,[1,2,3],'一','今天星期一。'],
  [5,[1,2,3,4],'三月五号','今天三月五号。'],
  [6,[1,2,3,4,5],'没有','我没有哥哥。'],
  [7,[1,2,3,4,5,6],'冷','今天很冷。']
]){
  test('HSK1 expands short response in lesson '+lesson,async()=>{
    const f=await liveDOM(lesson,{active:true,completed:previous});
    try{
      const bridge=f.w.PandaApprovedBridge337;
      f.send('你好');
      f.send(fragment);
      assert.equal(bridge.snapshot().current.hanzi,expected);
      assert.equal(bridge.snapshot().awaitingFullAnswer,true);
      f.send(expected);
      assert.equal(bridge.snapshot().awaitingFullAnswer,false);
    } finally {f.close()}
  });
}

test('Short-answer retry explains the expected response and accepts another complete answer',async()=>{
 const f=await liveDOM(null,{active:true,params:'topic=3'});
 try{
  const bridge=f.w.PandaApprovedBridge337;
  f.send('公司');
  f.send('公司');
  assert.equal(bridge.snapshot().awaitingFullAnswer,true);
  assert.match(bridge.snapshot().status,/我在公司工作/);
  f.send('家');
  assert.equal(bridge.snapshot().current.hanzi,'我在家工作。');
  f.send('我现在不工作。');
  assert.equal(bridge.snapshot().awaitingFullAnswer,false);
  assert.equal(bridge.snapshot().current.hanzi,'你在学校学习吗？');
 } finally {f.close()}
});

test('Non-Stop preserves movie context and plays the recorded full sentence',async()=>{
 const f=await liveDOM(null,{active:true});
 try{
  const bridge=f.w.PandaApprovedBridge337;
  bridge.setMode('nonstop');
  f.send('我很无聊');
  assert.match(bridge.snapshot().current.hanzi,/你喜欢看电影吗/);
  f.send('喜欢');
  assert.equal(bridge.snapshot().current.hanzi,'我喜欢看电影。');
  assert.equal(bridge.snapshot().audioAvailable,true);
  assert.match(f.clips.at(-1).src,/hobby14\.mp3/);
  f.send('我喜欢看电影');
  assert.equal(bridge.snapshot().current.hanzi,'你想看什么电影？');
 } finally {f.close()}
});

const clockNumbers=['零','一','两','三','四','五','六','七','八','九','十','十一','十二','十三','十四','十五','十六','十七','十八','十九','二十','二十一','二十二','二十三'];
for(const [hour,hanzi] of clockNumbers.entries()){
 test('Non-Stop recognizes all four bedtime forms for hour '+hour,async()=>{
  for(const fragment of [String(hour),hanzi,hour+'点',hanzi+'点']){
   const f=await liveDOM(null,{active:true});
   try{
    const bridge=f.w.PandaApprovedBridge337;
    bridge.setMode('nonstop');
    f.send('睡觉');
    assert.equal(bridge.snapshot().current.hanzi,'你晚上几点睡觉？');
    f.send(fragment);
    const period=hour>=1&&hour<=12?'晚上':'';
    const display=hour<=12||fragment.startsWith(hanzi)?hanzi:String(hour);
    assert.equal(bridge.snapshot().current.hanzi,'我'+period+display+'点睡觉。');
    assert.equal(bridge.snapshot().awaitingFullAnswer,true);
    f.send('我晚上10点睡觉');
    assert.equal(bridge.snapshot().current.hanzi,'你早上吃早饭吗？');
   } finally {f.close()}
  }
 });
}
test('Non-Stop rejects hours outside the supported bedtime range',async()=>{
 for(const invalid of ['24','25点','二十五点']){
  const f=await liveDOM(null,{active:true});
  try{
   const bridge=f.w.PandaApprovedBridge337;
   bridge.setMode('nonstop');
   f.send('睡觉');
   f.send(invalid);
   assert.equal(bridge.snapshot().awaitingFullAnswer,false);
  }finally{f.close()}
 }
});
