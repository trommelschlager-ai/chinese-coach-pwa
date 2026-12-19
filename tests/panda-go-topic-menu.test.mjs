import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {liveDOM} from './panda-live-dom-fixture.mjs';

test('All Topics opens three exclusive sections, preserves recordings, and routes to grammar by level',async()=>{
 const f=await liveDOM(null,{active:true});
 try{
  f.w.eval(fs.readFileSync(new URL('../assets/hsk2-grammar-review.js',import.meta.url),'utf8'));
  globalThis.MutationObserver=f.w.MutationObserver;
  globalThis.getComputedStyle=f.w.getComputedStyle.bind(f.w);
  globalThis.ResizeObserver=class{observe(){} disconnect(){}};
  await import('../assets/panda-hsk2-preview-ui-v1.mjs?topic-menu-test');
  f.el('pg346-topics-btn').click();
  const menu=f.el('pg346-topics');
  assert.equal(menu.hidden,false);
  const groups=[...menu.querySelectorAll('[data-topic-group]')];
  assert.deepEqual(groups.map(g=>g.dataset.topicGroup),['hsk1','hsk2','grammar']);
  const button=g=>g.querySelector('button');
  const expanded=()=>groups.map(g=>button(g).getAttribute('aria-expanded'));
  assert.deepEqual(expanded(),['false','false','false']);
  assert.ok(groups.every(g=>g.querySelector('.pg346-topic-grid').hidden));
  button(groups[0]).click();
  assert.deepEqual(expanded(),['true','false','false']);
  assert.equal(groups[0].querySelectorAll('.pg346-topic-grid button').length,7);
  button(groups[1]).click();
  assert.deepEqual(expanded(),['false','true','false']);
  assert.equal(groups[1].querySelectorAll('.pg346-topic-grid button').length,10);
  groups[1].querySelector('.pg346-topic-grid button').click();
  assert.match(f.el('pg374-topic-details').textContent,/Вопросы для разговора/);
  f.el('pg374-topics-back').click();
  assert.deepEqual(expanded(),['false','true','false']);
  button(groups[2]).click();
  assert.deepEqual(expanded(),['false','false','true']);
  const grammar=[...groups[2].querySelectorAll('.pg346-topic-grid button:not([data-grammar-lessons])')];
  assert.deepEqual(grammar.map(x=>x.textContent),['HSK 1','HSK 2']);
  grammar[1].click();
  const dialog=f.el('panda-go-grammar-coach');
  assert.ok(dialog.open);
  assert.match(dialog.textContent,/HSK 2 · Урок/);
  assert.doesNotMatch(dialog.textContent,/HSK 1 · Урок/);
  dialog.querySelector('[data-coach-close]').click();
  assert.equal(menu.hidden,false);
  const recordings=[...menu.querySelectorAll('.pg374-day-entry')];
  assert.deepEqual(recordings.map(x=>x.textContent),['🎧 Мой день · 20 записей','🎧 Все записи · 165']);
  recordings.forEach((x,i)=>{
   x.click();
   assert.equal(f.el('pg374-topic-details').querySelectorAll('.pg374-audio-phrase').length,[20,165][i]);
   f.el('pg374-topics-back').click();
  });
  f.el('pg346-topics-close').click();
  assert.deepEqual(expanded(),['false','false','false']);
 }finally{f.close();}
});
