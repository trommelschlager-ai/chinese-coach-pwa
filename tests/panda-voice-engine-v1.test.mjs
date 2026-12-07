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

test('429 pauses new network calls but keeps approved and cached audio available',async()=>{
 let now=1000,calls=0;const cache=new Map();const provider={id:'limited',async synthesize({text}){calls++;if(text==='限流')throw Object.assign(Error('limited'),{status:429,retryAfterMs:90000});return audio();}};
 const engine=createVoiceEngine({provider,cache,clock:()=>now,enableGeneration:true,approved:{classic:t=>t==='原声'?{src:'approved.mp3'}:null}});
 const q=text=>({mode:'classic',text,allowCache:true});
 assert.equal((await engine.resolve(q('缓存'))).origin,'generated');assert.equal((await engine.resolve(q('限流'))).status,'unavailable');
 assert.equal((await engine.resolve(q('新句子'))).reason,'cooldown');assert.equal((await engine.resolve(q('缓存'))).origin,'cache');assert.equal((await engine.resolve(q('原声'))).origin,'approved');assert.equal(calls,2);assert.equal(engine.stats().cooldownMs,90000);
 now+=90001;assert.equal((await engine.resolve(q('新句子'))).origin,'generated');assert.equal(calls,3);assert.equal(engine.stats().blocked,1);
});
test('403 prevents repeated requests for five minutes without changing voice',async()=>{
 let calls=0;const engine=createVoiceEngine({enableGeneration:true,clock:()=>1000,provider:{id:'denied',async synthesize(){calls++;throw Object.assign(Error('denied'),{status:403})}}});
 await engine.resolve({mode:'classic',text:'一'});assert.equal((await engine.resolve({mode:'street',text:'二'})).reason,'cooldown');assert.equal(calls,1);assert.equal(engine.stats().cooldownMs,300000);
});
test('limits simultaneous different utterances while duplicates share a job',async()=>{
 let finish,calls=0;const engine=createVoiceEngine({enableGeneration:true,maxConcurrent:1,provider:{id:'slow',synthesize(){calls++;return new Promise(r=>finish=r)}}});
 const q={mode:'classic',text:'你好'};const a=engine.resolve(q),b=engine.resolve(q);assert.equal((await engine.resolve({mode:'street',text:'你好'})).reason,'busy');finish(audio());await Promise.all([a,b]);assert.equal(calls,1);assert.equal(engine.stats().active,0);
});

test('approved listening reference remains identical to engine voice settings',async()=>{
 const {readFile}=await import('node:fs/promises');
 const approval=JSON.parse(await readFile(new URL('../docs/panda-voice-approved-reference-20261207.json',import.meta.url),'utf8'));
 assert.deepEqual(PROFILES,approval.profiles);
 assert.equal(approval.provider,'edge-tts');
 assert.equal(approval.samples.length,4);
 assert.equal(approval.archives.reduce((sum,a)=>sum+a.recordings,0),12);
 for(const a of [...approval.samples,...approval.archives])assert.match(a.sha256,/^[a-f0-9]{64}$/);
});
