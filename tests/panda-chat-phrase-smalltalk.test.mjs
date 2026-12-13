import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as phrases from '../assets/panda-chat-personal-phrases-v1-phrase-preview-dec13.mjs';
test('responds to the actual screenshot compliment and the natural version',()=>{
 for(const text of ['你怎么这么很漂亮？','你怎么这么漂亮？','你好漂亮！']){
  const t=phrases.reviewedPersonalSmalltalk(text);
  assert.equal(t.reply.hanzi,'谢谢你！我很开心！');assert.equal(t.spoken.known,true);
 }
 assert.equal(phrases.reviewedPersonalSmalltalk('你不漂亮。'),null);
});
test('answers how-are-you directly without turning it into an exercise',()=>{
 assert.equal(phrases.reviewedPersonalSmalltalk('你最近怎么样？').reply.hanzi,'我很好，你呢？');
 assert.equal(phrases.reviewedPersonalSmalltalk('你最近在哪里？'),null);
});
