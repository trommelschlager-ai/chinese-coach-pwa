import test from 'node:test';
import assert from 'node:assert/strict';
import {basicChatTurn} from '../assets/panda-basic-chat-v1.mjs';
const cases=[
 ['我想跟你聊天','chat'],['我想说中文','practice'],['看电影','movie'],['我想工作','work'],['我想睡觉','sleep'],['我想画画','drawing'],
 ['我现在想和你聊天。','chat'],['我今天想去睡觉','sleep'],['我喜欢看电影','movie'],['我想练习中文','practice']
];
for(const [input,kind] of cases)test(input,()=>{
 const r=basicChatTurn(input);
 assert.equal(r.kind,kind);
 assert.equal(r.spoken.known,true);
 assert.equal(r.spoken.toneVerified,false);
 assert.ok(r.spoken.pinyin&&r.spoken.translation&&r.reply.hanzi&&r.reply.pinyin&&r.reply.ru);
 assert.equal(r.autoplay,false);
});
test('unrelated, negative, and question forms stay on normal routes',()=>{
 for(const s of ['我不想睡觉','我想睡觉吗','你想画画','我想工作吗？','我想','我叫Visa','俄罗斯'])assert.equal(basicChatTurn(s),null);
});
test('audio is exact; contextual alternative if registered',()=>{
 const r=basicChatTurn('我想画画',{lookupExact:s=>s==='你经常做这件事吗？'});
 assert.equal(r.reply.hanzi,'你经常做这件事吗？');
 assert.equal(r.autoplay,true);
 assert.equal(basicChatTurn('我想睡觉',{lookupExact:()=>true}).autoplay,true);
});
test('work question is not repeated verbatim',()=>{
 assert.notEqual(basicChatTurn('我想工作',{previous:'你想做什么工作？'}).reply.hanzi,'你想做什么工作？');
});
