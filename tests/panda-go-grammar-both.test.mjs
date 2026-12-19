import {test} from 'node:test';
import assert from 'node:assert/strict';
import {liveDOM} from './panda-live-dom-fixture.mjs';
import {lookupPandaVoiceClip} from '../assets/panda-hsk2-preview-audio-v1.mjs?v=546';

test('Panda explains 又…又… before launching a voice-backed turn and checks both positions',async()=>{
 const f=await liveDOM(null,{active:true});
 try{
  const b=f.w.PandaApprovedBridge337;
  b.send('Объясни 又…又…');
  const panel=f.el('panda-go-grammar-coach');
  assert.match(panel.textContent,/поставь 又 перед каждым качеством/);
  assert.match(panel.textContent,/这个包又便宜又好看/);
  const start=panel.querySelector('[data-grammar-dialogue="both"]');
  assert.ok(start);
  start.click();
  assert.equal(panel.open,false);
  const last=()=>b.snapshot().history.at(-1);
  assert.equal(last().hanzi,'这件衣服怎么样？');
  assert.ok(lookupPandaVoiceClip(last().hanzi));
  b.send('这件衣服又好看便宜');
  assert.equal(last().hanzi,'这件衣服怎么样？');
  assert.match(last().ru,/перед каждым/);
  b.send('又好看又好看');
  assert.equal(last().hanzi,'这件衣服怎么样？');
  assert.match(last().ru,/разных/);
  b.send('这件衣服又好看又舒服');
  assert.equal(last().hanzi,'很好！');
  assert.match(last().ru,/Тренировка завершена/);
 }finally{f.close()}
});
