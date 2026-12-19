import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {liveDOM} from './panda-live-dom-fixture.mjs';

test('Panda AI opens three separate collapsed grammar blocks; opening one folds the previous',async()=>{
 const f=await liveDOM(null,{params:'garden=0',active:true});
 try{
  f.w.eval(fs.readFileSync(new URL('../assets/hsk2-grammar-review.js',import.meta.url),'utf8'));
  const send=x=>f.w.PandaApprovedBridge337.send(x);
  send('Грамматика');
  const d=f.w.document.querySelector('#panda-go-grammar-coach');
  assert.equal(d.open,true);
  const blocks=[...d.querySelectorAll('details[data-coach-block]')];
  assert.deepEqual(blocks.map(x=>x.dataset.coachBlock),['hsk1','hsk2','grammar']);
  assert.deepEqual(blocks.map(x=>x.open),[false,false,false]);
  const [hsk1,hsk2,grammar]=blocks;
  assert.equal(hsk1.querySelectorAll('details').length,25);
  assert.equal(hsk2.querySelectorAll('details').length,23);
  hsk1.querySelector('summary').click();
  assert.equal(hsk1.open,true);
  hsk2.querySelector('summary').click();
  assert.deepEqual(blocks.map(x=>x.open),[false,true,false]);
  grammar.querySelector('summary').click();
  assert.deepEqual(blocks.map(x=>x.open),[false,false,true]);
  grammar.querySelector('button').click();
  assert.match(d.textContent,/他总是迟到/);
  d.querySelector('button[data-coach-close]').click();
  send('Дай пример с 以后');
  assert.match(d.textContent,/我起床以后刷牙/);
 }finally{f.close()}
});
