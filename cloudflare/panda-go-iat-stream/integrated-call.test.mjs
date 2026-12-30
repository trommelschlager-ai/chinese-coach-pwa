import test from 'node:test';import assert from 'node:assert/strict';
import {runIntegratedCall} from './integrated-call.mjs';
const pcm=new Uint8Array(8000).fill(12);
const context={question:'你早上吃早饭吗？',history:[]};
const catalog=[{zh:'你能解释一下吗？',pinyin:'Nǐ néng jiěshì yíxià ma?',ru:'Можешь объяснить?',audioBase64:'QUJD'},{zh:'你几点去上班？',pinyin:'Nǐ jǐ diǎn qù shàngbān?',ru:'Во сколько идёшь на работу?',audioBase64:'REVG'}];
function fake(heard,reply){let calls=[];return {calls,ai:{run:async(model,body)=>{calls.push({model,body});return calls.length===1?{text:heard}:{response:reply}}}}}
test('raw heard text passes to free context and exact voice only when matching',async()=>{
 const {ai,calls}=fake('我早上不吃早饭。',{mode:'reply',reply:'你几点去上班？'});
 const x=await runIntegratedCall(ai,pcm,context,catalog);
 assert.equal(x.heard,'我早上不吃早饭。');assert.equal(x.reply,'你几点去上班？');assert.equal(x.voice.audioBase64,'REVG');
 assert.equal(calls[0].model,'@cf/openai/whisper-large-v3-turbo');assert.equal(calls[0].body.initial_prompt,undefined);
 assert.equal(calls[1].body.messages.at(-1).content,'我早上不吃早饭。');assert.match(calls[1].body.messages[0].content,/你几点去上班/);
});
test('novel reply is displayed without claiming unrelated audio',async()=>{
 const {ai}=fake('我傻呀',{mode:'clarify',reply:'你是说刷牙吗？'});
 const x=await runIntegratedCall(ai,pcm,context,catalog);
 assert.equal(x.heard,'我傻呀');assert.equal(x.reply,'你是说刷牙吗？');assert.equal(x.voice,null);
});
test('missing AI reply gives safe approved clarification, not a guessed statement',async()=>{
 const {ai}=fake('我傻呀',null);
 const x=await runIntegratedCall(ai,pcm,context,catalog);assert.equal(x.mode,'clarify');assert.equal(x.reply,'你能解释一下吗？');assert.equal(x.fallback,true);
});
test('no transcription never starts context or plays a synthesized response',async()=>{
 const {ai,calls}=fake('',{mode:'reply',reply:'你几点去上班？'});
 await assert.rejects(()=>runIntegratedCall(ai,pcm,context,catalog),/ASR_EMPTY/);assert.equal(calls.length,1);
});
test('explicit repeat request actually repeats previous spoken line without asking to repeat again',async()=>{
 const {ai,calls}=fake('我没听清楚,请再说一遍。',null);
 const x=await runIntegratedCall(ai,pcm,{question:'你几点去上班？',history:[]},catalog);
 assert.equal(x.reply,'你几点去上班？');assert.equal(x.mode,'reply');assert.equal(x.voice.audioBase64,'REVG');assert.equal(x.fallback,false);assert.equal(calls.length,1);
});
test('voice-informed dialogue requests structured output and a bounded longer generation window',async()=>{
 const {ai,calls}=fake('我九点去上班。',{mode:'reply',reply:'你几点去上班？'});
 await runIntegratedCall(ai,pcm,context,catalog);
 assert.equal(calls[1].body.response_format.type,'json_schema');assert.ok(calls[1].body.max_tokens>=1000);
});
