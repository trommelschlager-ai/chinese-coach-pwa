import test from 'node:test';
import assert from 'node:assert/strict';
import {liveDOM} from './panda-live-dom-fixture.mjs';

test('ordinary chat understands a familiar short answer to its real greeting',async()=>{
 const f=await liveDOM(null,{active:true});
 try{
  const b=f.w.PandaApprovedBridge337;
  assert.equal(b.snapshot().history.at(-1).hanzi,'你好吗？');
  b.send('马马虎虎');
  assert.equal(b.snapshot().history.at(-1).hanzi,'明白了。');
  assert.match(b.snapshot().status,/Ответ подходит к вопросу/);
  b.send('马马虎虎');
  assert.doesNotMatch(b.snapshot().status,/Ответ подходит к вопросу/);
 }finally{f.close();}
});

test('guided call accepts a weekday and refuses a weather answer to that question',async()=>{
 const f=await liveDOM(4,{active:true,params:'call=1&from=hsk1-course'});
 try{
  const b=f.w.PandaApprovedBridge337;
  b.callPilot.accept();
  b.callPilot.skipIntro();
  assert.equal(b.snapshot().current.hanzi,'今天星期几？');
  b.send('很冷');
  assert.equal(b.snapshot().current.hanzi,'今天星期几？');
  b.send('星期一');
  assert.equal(b.snapshot().current.hanzi,'你星期几有空？');
 }finally{f.close();}
});

test('a calendar answer does not replace the first call’s student question',async()=>{
 const f=await liveDOM(1,{active:true,params:'call=1&from=hsk1-course'});
 try{
  const b=f.w.PandaApprovedBridge337;
  b.callPilot.accept();
  b.callPilot.skipIntro();
  assert.equal(f.el('phrase').textContent,'你是学生吗？');
  b.send('星期一');
  assert.equal(f.el('phrase').textContent,'你是学生吗？');
  assert.equal(b.callPilot.snapshot().done,false);
  b.send('是的');
  assert.equal(b.callPilot.snapshot().done,true);
 }finally{f.close();}
});
