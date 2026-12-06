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

const petCases=[
 ['我要两只狗','pet-wish','Wǒ yào liǎng zhī gǒu.','Хочу двух собак.'],
 ['我的猫很可爱','pet-description',"Wǒ de māo hěn kě'ài.",'Моя кошка очень милая.'],
 ['我要两只猫','pet-wish','Wǒ yào liǎng zhī māo.','Хочу двух кошек.'],
 ['你有没有狗','pet-question','Nǐ yǒu méiyǒu gǒu?','У тебя есть собака?'],
 ['我要一只狗','pet-wish','Wǒ yào yì zhī gǒu.','Хочу одну собаку.']
];
for(const [input,kind,py,ru] of petCases)test('Android pet case '+input,()=>{
 const r=basicChatTurn(input);
 assert.equal(r.kind,kind);assert.equal(r.spoken.pinyin,py);assert.equal(r.spoken.translation,ru);
 assert.equal(r.spoken.toneVerified,false);assert.equal(r.autoplay,false);
});
test('pet grammar combines reviewed animals, numerals and verbs',()=>{
 for(const n of ['狗','猫','小狗','小猫','兔子','鸟']){
  for(const num of ['一','两','三','四','五','六','七','八','九','十']){
   for(const v of ['要','想要','想养','有'])assert.ok(basicChatTurn('我'+v+num+'只'+n)?.spoken.known);
  }
  for(const adj of ['可爱','漂亮','聪明','大','小'])assert.equal(basicChatTurn('我的'+n+'很'+adj).kind,'pet-description');
  assert.equal(basicChatTurn('你有没有'+n+'？').kind,'pet-question');
  assert.equal(basicChatTurn('我没有'+n).kind,'pet-negative');
 }
});
test('pet questions and unsupported classifiers are not interpreted as wishes',()=>{
 for(const s of ['我要两本狗','我要两只狗吗','我要两只狗？','我的猫很可爱吗','我要两只龙'])assert.equal(basicChatTurn(s),null);
});
test('pet reply audio uses exact registration only',()=>{
 assert.equal(basicChatTurn('我要一只狗',{lookupExact:s=>s==='你喜欢什么样的狗？'}).autoplay,true);
 assert.equal(basicChatTurn('我要一只狗',{lookupExact:s=>s==='你喜欢什么样的猫？'}).autoplay,false);
});

test('film preference and intention remain distinct',()=>{
 assert.equal(basicChatTurn('我喜欢看电影').reply.hanzi,'你经常做这件事吗？');
 assert.equal(basicChatTurn('我想看电影').reply.hanzi,'你想看什么电影？');
});
