import test from 'node:test';
import assert from 'node:assert/strict';
import {createVoiceEngine,PROFILES} from '../assets/panda-voice-engine-v1.mjs';
const audio=()=>new Blob(['sample'],{type:'audio/mpeg'});
const fixture=(extra={})=>{
 let calls=[];
 let provider={id:'mock-v1',async synthesize(x){calls.push(x);return audio()}};
 let engine=createVoiceEngine({provider,enableGeneration:true,...extra});
 return {engine,calls};
};
test('profiles exactly match owner-approved Edge TTS presets',()=>{
 assert.deepEqual(PROFILES.classic,{voice:'zh-CN-XiaoxiaoNeural',rate:'-20%',volume:'+0%',pitch:'+0Hz',version:1});
 assert.deepEqual(PROFILES.street,{voice:'zh-CN-YunjianNeural',rate:'-15%',volume:'+10%',pitch:'+0Hz',version:1});
 assert.ok(Object.isFrozen(PROFILES.classic));
});
test('existing approved recordings win and preserve clip boundaries',async()=>{
 const {engine,calls}=fixture({approved:{classic:()=>({src:'./assets/approved.mp3',start:1,end:3})}});
 const r=await engine.resolve({mode:'classic',text:'你好！',allowCache:true});
 assert.equal(r.origin,'approved');assert.equal(r.end,3);assert.equal(calls.length,0);
});
test('generation disabled by default',async()=>{
 const {engine,calls}=fixture({enableGeneration:false});
 assert.equal((await engine.resolve({mode:'classic',text:'你好'})).status,'missing');assert.equal(calls.length,0);
});
test('same cacheable phrase only generated once',async()=>{
 const {engine,calls}=fixture();const q={mode:'classic',text:'你好！',allowCache:true};
 assert.equal((await engine.resolve(q)).origin,'generated');assert.equal((await engine.resolve(q)).origin,'cache');assert.equal(calls.length,1);
});
test('characters never share cached audio',async()=>{
 const {engine,calls}=fixture();
 for(const mode of ['classic','street'])await engine.resolve({mode,text:'你好！',allowCache:true});
 assert.deepEqual(calls.map(c=>c.profile.voice),['zh-CN-XiaoxiaoNeural','zh-CN-YunjianNeural']);
});
test('punctuation is preserved in generated cache keys',async()=>{
 const {engine,calls}=fixture();for(const text of ['你好！','你好？'])await engine.resolve({mode:'classic',text,allowCache:true});
 assert.equal(calls.length,2);
});
test('simultaneous duplicate requests coalesce',async()=>{
 const {engine,calls}=fixture();const q={mode:'classic',text:'你好！',allowCache:true};
 await Promise.all([engine.resolve(q),engine.resolve(q),engine.resolve(q)]);assert.equal(calls.length,1);
});
test('personal conversation not cached without opt-in',async()=>{
 const {engine,calls}=fixture();const q={mode:'classic',text:'我的名字是小明。'};
 await engine.resolve(q);await engine.resolve(q);assert.equal(calls.length,2);
});
test('provider failures cannot fall back to another character or system voice',async()=>{
 const {engine}=fixture({provider:{id:'failure',async synthesize(){throw Error('offline')}}});
 assert.equal((await engine.resolve({mode:'street',text:'你好'})).status,'unavailable');
});
test('invalid inputs and long texts rejected without provider call',async()=>{
 const {engine,calls}=fixture({maxChars:3});
 for(const q of [{mode:'bad',text:'你好'},{mode:'toString',text:'你好'},{mode:'classic',text:'  '}])assert.equal((await engine.resolve(q)).status,'invalid');
 assert.equal((await engine.resolve({mode:'classic',text:'一二三四'})).status,'too-long');assert.equal(calls.length,0);
});
test('invalid provider audio is not cached',async()=>{
 const cache=new Map();const {engine}=fixture({cache,provider:{id:'bad',async synthesize(){return new Blob(['oops'],{type:'text/html'})}}});
 assert.equal((await engine.resolve({mode:'classic',text:'你好',allowCache:true})).status,'unavailable');assert.equal(cache.size,0);
});
test('memory cache bounded',async()=>{
 const cache=new Map();const {engine}=fixture({cache,maxCache:2});
 for(const text of ['一','二','三'])await engine.resolve({mode:'street',text,allowCache:true});
 assert.equal(cache.size,2);
});
