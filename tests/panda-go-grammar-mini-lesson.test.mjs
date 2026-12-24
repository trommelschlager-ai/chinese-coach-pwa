import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {liveDOM} from './panda-live-dom-fixture.mjs';

test('Grammar opens a lesson with a written Russian explanation, written examples and Chinese dialogue',async()=>{
 const f=await liveDOM(null,{active:true});
 try{
  f.w.eval(fs.readFileSync(new URL('../assets/hsk2-grammar-review.js',import.meta.url),'utf8'));
  globalThis.MutationObserver=f.w.MutationObserver;
  globalThis.getComputedStyle=f.w.getComputedStyle.bind(f.w);
  globalThis.ResizeObserver=class{observe(){}disconnect(){}};
  await import('../assets/panda-hsk2-preview-ui-v1.mjs?mini-lesson');
  f.el('pg346-topics-btn').click();
  f.w.document.querySelector('[data-topic-group="grammar"] .pg346-topic-group-toggle').click();
  const lesson=f.w.document.querySelector('[data-topic-group="grammar"] [data-grammar-lessons]');
  assert.ok(lesson);
  lesson.click();
  const panel=f.el('panda-go-grammar-coach');
  assert.equal(panel.open,true);
  assert.match(panel.textContent,/Уроки по грамматике/);
  const click=label=>[...panel.querySelectorAll('button')].find(x=>x.textContent===label).click();
  click('Открыть урок 又…又…');
  assert.match(panel.textContent,/1 из 3 · Объяснение/);
  assert.equal([...panel.querySelectorAll('button')].some(x=>x.textContent==='Послушать объяснение'),false);
  click('К примерам');
  assert.match(panel.textContent,/2 из 3 · Примеры/);
  assert.match(panel.textContent,/这个包又便宜又好看/);
  click('К разговору');
  assert.match(panel.textContent,/3 из 3 · Практика/);
  click('Поговорить с Пандой');
  assert.equal(panel.open,false);
  assert.equal(f.el('pg346-topics').hidden,true);
  const bridge=f.w.PandaApprovedBridge337;
  assert.equal(bridge.snapshot().history.at(-1).hanzi,'这件衣服怎么样？');
  bridge.send('这件衣服又好看又舒服');
  assert.match(bridge.snapshot().history.at(-1).ru,/Тренировка завершена/);
  bridge.send('Грамматика');
  click('Уроки по грамматике');
  click('Открыть урок 又…又…');
  assert.equal([...panel.querySelectorAll('button')].some(x=>x.textContent==='Послушать объяснение'),false);
 }finally{f.close()}
});
