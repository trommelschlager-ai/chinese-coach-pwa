import {test} from 'node:test';
import assert from 'node:assert/strict';
import {phrases,scenes,dialogues,matchReply} from '../assets/panda-street-emotions.mjs';
test('ten distinct emotional phrases with pinyin and contextual examples',()=>{
 assert.equal(phrases.length,10);assert.equal(new Set(phrases.map(p=>p.zh)).size,10);
 for(const p of phrases){assert.match(p.zh,/死了！$/);assert.ok(p.py&&p.ru&&p.example&&p.examplePy&&p.exampleRu);}
});
test('context problems have distinct choices and valid answers',()=>{
 assert.equal(scenes.length,4);for(const s of scenes){assert.equal(new Set(s.options).size,3);assert.ok(s.options.includes(s.target));for(const id of s.options)assert.ok(phrases.some(p=>p.id===id))}
});
test('four guided turns accept intended answers but not unrelated expressions',()=>{
 assert.equal(dialogues.length,4);for(const d of dialogues){assert.equal(matchReply(d.model,d),true);assert.equal(matchReply('',d),false);assert.equal(matchReply('你好',d),false);assert.equal(matchReply('我不知道',d),false)}
});
test('target matching accepts punctuation but rejects explicit negation',()=>{
 const d=dialogues[0];assert.equal(d.target,'hungry');assert.equal(matchReply('哎呀，我饿死了！',d),true);assert.equal(matchReply('我没有饿死了',d),false);assert.equal(matchReply('我一点儿也不饿',d),false)
});
