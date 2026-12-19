import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {grammarPilotRequest,grammarCoachingCards,pandaGrammarReference} from '../assets/panda-ai-grammar-coach-v1.mjs';
import {liveDOM} from './panda-live-dom-fixture.mjs';
test('reviewed grammar lookups do not confuse lesson answers with questions',()=>{
 for(const [input,id] of [['总是','always'],['Что значит 总是?','always'],['Как использовать 又……又……?','both'],['又...又...','both'],['请解释总是','always']]){
  assert.equal(grammarPilotRequest(input)?.id,id,input);
 }
 for(const input of ['我总是喝茶。','这是一个又便宜又好看的包。','你好吗','Что значит 星期一?'])assert.equal(grammarPilotRequest(input),null,input);
 assert.equal(grammarPilotRequest('Разбери фразу','这个包又便宜又好看。').id,'both');
 assert.equal(grammarPilotRequest('Разбери фразу','你好吗？').id,'catalog');
 assert.equal(grammarCoachingCards.every(c=>c.examples.length===2&&c.practice.choices.length===2),true);
});
test('grammar interlude preserves the active question and ordinary reply in Panda Go',async()=>{
 const f=await liveDOM(1,{params:'call=1&from=hsk1-course',active:true});
 const bridge=f.w.PandaApprovedBridge337, call=bridge.callPilot;
 const handled=new Set();
 const step=()=>f.el('step').textContent,phrase=()=>f.el('phrase').textContent;
 try{
  call.accept();
  for(let i=0;i<120&&phrase()!=='你好吗？';i++){
   for(const audio of f.clips)if(!handled.has(audio)){handled.add(audio);audio.playing();audio.onended?.();}
   await new Promise(resolve=>setTimeout(resolve,12));
  }
  assert.equal(phrase(),'你好吗？');
  const previous=step(),url=f.w.location.href;
  bridge.send('Что значит 总是?');
  const modal=f.w.document.querySelector('#panda-go-grammar-coach');
  assert.equal(modal.open,true);
  assert.match(modal.textContent,/他总是迟到/);
  modal.querySelector('button[data-answer="1"]').click();
  assert.match(modal.querySelector('[role="status"]').textContent,/Верно/);
  modal.querySelector('button[data-coach-close]').click();
  assert.equal(call.snapshot().connected,true);
  assert.equal(f.w.location.href,url);
  assert.equal(phrase(),'你好吗？');assert.equal(step(),previous);
  bridge.send('很好');
  assert.notEqual(phrase(),'你好吗？');
 }finally{f.close();}
});

test('chat opens the same coaching card and exposes the actual two course lists',async()=>{
 const f=await liveDOM(null,{params:'garden=0',active:true});
 try{
  f.w.eval(fs.readFileSync(new URL('../assets/hsk2-grammar-review.js',import.meta.url),'utf8'));
  const rows=pandaGrammarReference(f.w.PANDA_HSK1_FOUNDATIONS,f.w.PandaHSK2GrammarReview);
  assert.equal(rows.length,48);assert.equal(new Set(rows.map(r=>r.level)).size,2);
  assert.ok(rows.every(r=>r.zh&&r.py&&r.ru&&r.rule&&r.title));
  const bridge=f.w.PandaApprovedBridge337;
  bridge.send('Объясни 又…又…');
  const modal=f.w.document.querySelector('#panda-go-grammar-coach');
  assert.equal(modal.open,true);
  assert.match(modal.textContent,/这个包又便宜又好看/);
  Array.from(modal.querySelectorAll('button')).find(b=>b.textContent==='Правила HSK 1–2').click();
  assert.equal(modal.querySelectorAll('details details').length,48);
 }finally{f.close();}
});
