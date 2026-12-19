import {test} from 'node:test';
import assert from 'node:assert/strict';
import {liveDOM} from './panda-live-dom-fixture.mjs';
import {lookupPandaVoiceClip} from '../assets/panda-hsk2-preview-audio-v1.mjs?v=546';

test('the HSK 1 有/没有 rule opens a spoken Panda dialogue with feedback and two turns',async()=>{
 const f=await liveDOM(null,{active:true});
 try{
   const b=f.w.PandaApprovedBridge337;
   b.send('Грамматика');
   const d=f.el('panda-go-grammar-coach');
   d.querySelector('[data-coach-block="hsk1"] summary').click();
   const row=[...d.querySelectorAll('details[data-coach-block="hsk1"] details')].find(x=>x.querySelector('summary')?.textContent.endsWith('Есть / нет'));
   assert.ok(row);
   row.querySelector('summary').click();
   const start=row.querySelector('[data-grammar-dialogue]');
   assert.ok(start);
   start.click();
   assert.equal(d.open,false);
   let reply=()=>b.snapshot().history.at(-1);
   assert.equal(reply().hanzi,'你有哥哥吗？');
   assert.ok(lookupPandaVoiceClip(reply().hanzi));
   b.send('我不有哥哥');
   assert.equal(reply().hanzi,'你有哥哥吗？');
   assert.match(reply().ru,/没有/);
   b.send('我有妹妹');
   assert.equal(reply().hanzi,'你有哥哥吗？');
   b.send('我没有哥哥');
   assert.equal(reply().hanzi,'你有姐姐吗？');
   assert.ok(lookupPandaVoiceClip(reply().hanzi));
   b.send('我有一个姐姐');
   assert.equal(reply().hanzi,'很好！');
   assert.match(reply().ru,/Тренировка завершена/);
   b.send('Грамматика');
   d.querySelector('[data-grammar-dialogue]').click();
   b.send('стоп');
   b.send('Грамматика');
   assert.equal(d.open,true);
 }finally{f.close()}
});

test('the existing microphone passes a confident transcript into grammar practice',async()=>{
 const f=await liveDOM(null,{active:true});
 try{
  const b=f.w.PandaApprovedBridge337;
  assert.equal(b.startGrammarDialogue('hsk1-have'),true);
  b.mic();
  assert.equal(f.el("speech-dialog").open,true);
  f.el("speech-allow").click();
  for(let i=0;i<20&&!f.sessions.length;i++)await new Promise(r=>setTimeout(r,10));
  assert.ok(f.sessions.length);
  f.sessions.at(-1).emit('我没有哥哥',.96);
  assert.equal(b.snapshot().history.at(-1).hanzi,'你有姐姐吗？');
  assert.equal(b.snapshot().speechSignal.toneVerified,false);
 }finally{f.close()}
});
