import test from 'node:test';
import assert from 'node:assert/strict';
import {createLessonConversation,OPEN,assessChallenge} from '../assets/panda-street-hsk2-dialogue-v1.mjs';
test("short tired",()=>{const m={createLessonConversation,OPEN};assert.ok((()=>{let x=m.createLessonConversation();return x.reply("累").panda.zh==="为什么有点累？"})());});
test("short busy",()=>{const m={createLessonConversation,OPEN};assert.ok((()=>m.createLessonConversation().reply("忙").panda.zh==="你在忙什么呢？")());});
test("neutral",()=>{const m={createLessonConversation,OPEN};assert.ok((()=>m.createLessonConversation().reply("就那样吧").accepted)());});
test("follow up",()=>{const m={createLessonConversation,OPEN};assert.ok((()=>{let x=m.createLessonConversation();x.reply("有点累");return x.reply("工作很忙").panda.zh==="你想休息一下吗？"})());});
test("question",()=>{const m={createLessonConversation,OPEN};assert.ok((()=>{let x=m.createLessonConversation();return x.reply("你呢？").accepted&&x.getState().turns===0})());});
test("unknown",()=>{const m={createLessonConversation,OPEN};assert.ok((()=>{let x=m.createLessonConversation();return x.reply("火星").accepted===false&&x.summary().length===0})());});
test("recap",()=>{const m={createLessonConversation,OPEN};assert.ok((()=>{let x=m.createLessonConversation();x.reply("有点累");x.reply("工作很忙");x.reply("想");return x.summary().map(v=>v.zh).join("")==="我有点累。工作很忙。我想休息一下。"})());});
test("negative rest",()=>{const m={createLessonConversation,OPEN};assert.ok((()=>{let x=m.createLessonConversation();x.reply("累");x.reply("工作很忙");x.reply("不想休息");return x.summary().length===2})());});
test("empty",()=>{const m={createLessonConversation,OPEN};assert.ok((()=>m.createLessonConversation().reply("").kind==="empty")());});
test("help",()=>{const m={createLessonConversation,OPEN};assert.ok((()=>m.createLessonConversation().reply("没听懂").kind==="help")());});
test("reset",()=>{const m={createLessonConversation,OPEN};assert.ok((()=>{let x=m.createLessonConversation();x.reply("累");x.reset();return x.summary().length===0&&x.getState().turns===0})());});
test("no invented intensity",()=>{const m={createLessonConversation,OPEN};assert.ok((()=>m.createLessonConversation().reply("太忙").accepted===true)());});

test('combined reciprocal question',()=>{let x=createLessonConversation();let a=x.reply('我有点累，你呢？');assert.equal(a.reciprocal.zh,'我挺好的，谢谢！');assert.equal(x.summary()[0].zh,'我有点累。')});
test('recap preserves explicit time and degree',()=>{let x=createLessonConversation();x.reply('有点累');x.reply('今天工作有点忙');assert.equal(x.summary()[1].zh,'今天工作有点忙。')});
test('negative mood preserved',()=>{let x=createLessonConversation();x.reply('不太忙');assert.equal(x.summary()[0].zh,'我不太忙。')});
test('challenge complete with natural short answer',()=>assert.equal(assessChallenge('还行。你呢？').complete,true));
test('challenge optional cause',()=>{let x=assessChallenge('我有点累，因为工作很忙。你呢？');assert.equal(x.complete,true);assert.equal(x.reason,true)});
test('challenge rejects unsupported content without marking it wrong',()=>{let x=assessChallenge('我很忙。火星。你呢？');assert.equal(x.complete,false);assert.deepEqual(x.unknown,['火星'])});
test('challenge partial answer',()=>{let x=assessChallenge('累');assert.equal(x.mood,true);assert.equal(x.complete,false)});
test('challenge reciprocal without mood',()=>assert.equal(assessChallenge('你呢？').complete,false));
test('challenge unknown text cannot pass',()=>assert.equal(assessChallenge('火星，你呢？').complete,false));

test('voiced non-stop call continues past four turns',()=>{const x=createLessonConversation({nonStop:true,voiced:true});for(const s of ['累','工作很忙','想休息','吃了','还行','谢谢','有点忙']){const r=x.reply(s);assert.equal(r.accepted,true,s);assert.equal(x.getState().ended,false,s)}assert.equal(x.reply('拜拜').kind,'end')});
test('voiced call accepts greeting without ending',()=>{const x=createLessonConversation({nonStop:true,voiced:true});assert.equal(x.reply('喂').prompt.zh,OPEN.zh);assert.equal(x.reply('累').prompt.zh,'最近忙啥呢？')});
