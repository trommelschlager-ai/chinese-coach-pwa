import test from 'node:test';
import assert from 'node:assert/strict';
import {validateInput,validateOutput,tutor} from './teacher.mjs';
import worker from './worker.mjs';
const request={text:'她又漂亮又聪明。',source:'typed',level:2};
const good={status:'correct',learner:{hanzi:request.text,pinyin:'Tā yòu piàoliang yòu cōngming.',ru:'Она и красивая, и умная.'},reply:{hanzi:'你也这么觉得吗？',pinyin:'Nǐ yě zhème juéde ma?',ru:'Ты тоже так считаешь?'},construction:'又…又…',explanationRu:'Два качества.',corrected:null,example:null};
const checked=validateInput(request);
test('valid reply retains text and disables tone claims',()=>{const r=validateOutput({...good,toneVerified:true},checked);assert.equal(r.toneVerified,false);assert.equal(r.audioPolicy,'approved-exact-only')});
test('reject changed learner sentence',()=>assert.equal(validateOutput({...good,learner:{...good.learner,hanzi:'她很漂亮。'}},checked),null));
test('reject invalid JSON',()=>assert.equal(validateOutput('not json',checked),null));
test('reject unsafe markup',()=>assert.equal(validateOutput({...good,explanationRu:'<script>test</script>'},checked),null));
test('reject bad source and overlong history',()=>{assert.equal(validateInput({...request,source:'fake'}),null);assert.equal(validateInput({...request,history:Array(7).fill({role:'learner',text:'你好'})}),null)});
test('reject invalid confidence',()=>assert.equal(validateInput({...request,confidence:2}),null));
test('reject corrections without explanation or actual change',()=>assert.equal(validateOutput({...good,status:'correction',corrected:good.learner},checked),null));
test('low confidence speech cannot be corrected definitively',()=>{const x={...good,status:'correction',corrected:{hanzi:'她很聪明。',pinyin:'Tā hěn cōngming.',ru:'Она умная.'}};assert.equal(validateOutput(x,validateInput({...request,source:'speech',confidence:.5})),null)});
test('model request bounded and system separated from learner',async()=>{const r=await tutor(request,async(model,params)=>{assert.equal(model,'@cf/qwen/qwen3.8-27b');assert.equal(params.messages[0].role,'system');assert.equal(params.messages[1].role,'user');assert.equal(params.store,false);assert.equal(params.max_completion_tokens,1000);return {choices:[{message:{content:JSON.stringify(good)}}]}});assert.equal(r.ok,true)});
test('model outage and malformed reply degrade safely',async()=>{assert.equal((await tutor(request,async()=>{throw Error('quota')})).ok,false);assert.equal((await tutor(request,async()=>({response:'broken'}))).ok,false)});
const token='a'.repeat(40);
const env={PANDA_PILOT_TOKEN:token,AI:{run:async()=>({response:JSON.stringify(good)})}};
const req=(body=request,auth=token)=>new Request('https://example.test/tutor',{method:'POST',headers:{'Authorization':'Bearer '+auth,'Content-Type':'application/json'},body:JSON.stringify(body)});
test('worker fails closed without secret',async()=>assert.equal((await worker.fetch(req(),{})).status,503));
test('unauthorized caller rejected before model invocation',async()=>{let calls=0;const r=await worker.fetch(req(request,'wrong'),{...env,AI:{run:async()=>{calls++}}});assert.equal(r.status,401);assert.equal(calls,0)});
test('authorized worker returns validated response without storage',async()=>{const r=await worker.fetch(req(),env);assert.equal(r.status,200);assert.equal(r.headers.get('Cache-Control'),'no-store');assert.equal((await r.json()).answer.toneVerified,false)});
test('invalid input and oversized body never call model',async()=>{let calls=0;const e={...env,AI:{run:async()=>{calls++}}};assert.equal((await worker.fetch(req({text:'x',source:'typed'}),e)).status,400);assert.equal((await worker.fetch(req({text:'猫'.repeat(4000),source:'typed'}),e)).status,413);assert.equal(calls,0)});

import {createUnknownPhraseBridge,createTutorTransport} from './unknown-phrase-bridge.mjs';
const unsupported={kind:'unsupported'};
const turn={local:unsupported,input:request,onlineConsent:true};
test('bridge preserves local replies and scored lessons without external calls',async()=>{
 let calls=0;const b=createUnknownPhraseBridge({requestTutor:async()=>{calls++;return {ok:true,answer:good}}});
 assert.equal((await b.resolve({...turn,local:{kind:'handled'}})).kind,'local');
 assert.equal((await b.resolve({...turn,mode:'lesson'})).kind,'local');assert.equal(calls,0);
});
test('bridge requires online consent and reliable transcript',async()=>{
 let calls=0;const b=createUnknownPhraseBridge({requestTutor:async()=>{calls++;return {ok:true,answer:good}}});
 assert.equal((await b.resolve({...turn,onlineConsent:false})).reason,'online-unavailable');
 assert.equal((await b.resolve({...turn,online:false})).reason,'online-unavailable');
 assert.equal((await b.resolve({...turn,input:{...request,source:'speech',confidence:.4}})).reason,'confirm-transcript');
 assert.equal(calls,0);
});
test('reviewed library works offline and avoids external request',async()=>{
 let calls=0;const b=createUnknownPhraseBridge({lookupReviewed:async()=>({reviewed:true,answer:good}),requestTutor:async()=>{calls++}});
 const r=await b.resolve({...turn,online:false,onlineConsent:false});assert.equal(r.kind,'reviewed');assert.equal(r.answer.origin,'reviewed-library');assert.equal(calls,0);
});
test('unreviewed entries do not silently enter the reviewed library',async()=>{
 const b=createUnknownPhraseBridge({lookupReviewed:async()=>({reviewed:false,answer:good})});
 assert.equal((await b.resolve({...turn,online:false})).kind,'local');
});
test('model fallback stages only eligible explicitly consented candidates',async()=>{
 const candidates=[];const b=createUnknownPhraseBridge({requestTutor:async()=>({ok:true,answer:good}),onCandidate:async(x)=>candidates.push(x)});
 let r=await b.resolve(turn);assert.equal(r.kind,'model');assert.equal(r.answer.toneVerified,false);assert.equal(candidates.length,0);
 r=await b.resolve({...turn,saveConsent:true});assert.equal(r.kind,'model');assert.equal(candidates.length,1);assert.equal(candidates[0].reviewStatus,'pending');assert.equal(candidates[0].reply,undefined);
});
test('bridge rejects bad answers and handles timeouts',async()=>{
 const a=createUnknownPhraseBridge({requestTutor:async()=>({ok:true,answer:{...good,learner:{...good.learner,hanzi:'你好'}}})});
 assert.equal((await a.resolve(turn)).reason,'model-unavailable');
 const b=createUnknownPhraseBridge({requestTutor:()=>new Promise(()=>{}),timeoutMs:10});
 assert.equal((await b.resolve(turn)).reason,'timeout');
});
test('new chat turn cancels previous pending request',async()=>{
 let staged=0;const b=createUnknownPhraseBridge({requestTutor:()=>new Promise(resolve=>setTimeout(()=>resolve({ok:true,answer:good}),30)),onCandidate:async()=>{staged++}});
 const old=b.resolve({...turn,saveConsent:true});await b.resolve({...turn,online:false});
 assert.equal((await old).reason,'cancelled');await new Promise(r=>setTimeout(r,40));assert.equal(staged,0);
});
test('transport uses only same-origin endpoint without pilot bearer token',async()=>{
 assert.throws(()=>createTutorTransport({path:'https://example.com/tutor'}));
 const transport=createTutorTransport({fetchImpl:async(path,options)=>{
  assert.equal(path,'/api/panda/tutor');assert.equal(options.credentials,'same-origin');assert.equal(options.headers.Authorization,undefined);
  return {ok:true,json:async()=>({ok:true,answer:good})};
 }});
 assert.equal((await transport(request)).ok,true);
});

import {runBenchmark,cloudflareRunner} from './live-benchmark.mjs';
test('live benchmark distinguishes schema success from linguistic accuracy',async()=>{
 const r=await runBenchmark({cases:[{text:request.text,expected:'correct',note:'fixture'}],run:async()=>({response:JSON.stringify(good)})});
 assert.equal(r.attempted,1);assert.equal(r.contractPassed,1);assert.equal(r.linguisticAccuracy,null);assert.equal(r.rows[0].linguisticReview,'pending');
});
test('benchmark stops immediately on provider quota rejection',async()=>{
 let calls=0;const run=cloudflareRunner({account:'a'.repeat(32),token:'mock',fetchImpl:async()=>{calls++;return {ok:false,status:429}}});
 const r=await runBenchmark({cases:Array(3).fill({text:request.text,expected:'correct'}),run});
 assert.equal(calls,1);assert.equal(r.rows[0].failure,'quota');assert.equal(r.contractPassed,0);
});
test('live benchmark validates limit and credentials before network use',async()=>{
 assert.throws(()=>cloudflareRunner({account:'invalid',token:'mock'}));
 await assert.rejects(runBenchmark({cases:[],run:async()=>{},limit:30}));
});

import {createPendingPhraseQueue,createReviewedLookup} from './phrase-memory.mjs';
import {PANDA_MEMORY_SAMPLES_V1} from '../../assets/panda-memory-reviewed-samples-v1.mjs';
const localStorageFixture=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)}};
test('private pending queue preserves learner phrase only and deduplicates',()=>{
 const storage=localStorageFixture();let consent=false;
 const q=createPendingPhraseQueue({storage,ownerId:'device-test',hasConsent:()=>consent});
 const item={learner:good.learner,construction:good.construction,reviewStatus:'pending',reply:good.reply,approved:true};
 assert.equal(q.stage(item).status,'disabled');consent=true;
 assert.equal(q.stage(item).status,'pending');
 assert.equal(q.stage({...item,learner:{...item.learner,hanzi:item.learner.hanzi.replace(/。$/,'')}}).status,'duplicate');
 assert.equal(q.list().length,1);assert.equal(q.list()[0].reply,undefined);assert.equal(q.list()[0].approved,undefined);
 const reopened=createPendingPhraseQueue({storage,ownerId:'device-test'});
 assert.equal(reopened.list().length,1);
 assert.equal(createPendingPhraseQueue({storage,ownerId:'other-device'}).list().length,0);
 reopened.clear();assert.equal(q.list().length,0);
});
test('queue rejects unapproved status and aborted writes',()=>{
 const q=createPendingPhraseQueue({storage:localStorageFixture(),ownerId:'device-test',hasConsent:()=>true});
 assert.equal(q.stage({learner:good.learner,construction:'',reviewStatus:'approved'}).status,'invalid');
 const c=new AbortController();c.abort();
 assert.equal(q.stage({learner:good.learner,construction:'',reviewStatus:'pending'},{signal:c.signal}).status,'disabled');
 assert.equal(q.list().length,0);
});
test('reviewed lookup only serves exact context and never calls model offline',async()=>{
 const lookupReviewed=createReviewedLookup({catalog:PANDA_MEMORY_SAMPLES_V1,topic:'movies'});
 let calls=0;const b=createUnknownPhraseBridge({lookupReviewed,requestTutor:async()=>{calls++}});
 const input={text:'我想看喜剧片。',source:'typed',level:2,history:[]};
 const r=await b.resolve({...turn,input,online:false});
 assert.equal(r.kind,'reviewed');assert.equal(r.answer.reply.hanzi,'我喜欢喜剧片。');
 assert.equal((await b.resolve({...turn,input:{...input,history:[{role:'panda',text:'你好吗？'}]},online:false})).kind,'local');
 assert.equal((await b.resolve({...turn,input:{...input,text:'我想看喜剧片？'},online:false})).kind,'local');
 assert.equal(calls,0);
});
test('unknown phrase bridge persists candidate for later review only',async()=>{
 const storage=localStorageFixture();const q=createPendingPhraseQueue({storage,ownerId:'device-test',hasConsent:()=>true});
 const b=createUnknownPhraseBridge({requestTutor:async()=>({ok:true,answer:good}),onCandidate:q.stage});
 assert.equal((await b.resolve({...turn,saveConsent:true})).kind,'model');assert.equal(q.list().length,1);
 assert.equal((await b.resolve({...turn,online:false,saveConsent:true})).kind,'local');
});

import {createChatIntegration} from './chat-integration.mjs';
const flushPilot=()=>new Promise(r=>setTimeout(r,10));
test('private chat adapter does not intercept known, scored or uncertain speech',()=>{
 let asks=0;const c=createChatIntegration({enabled:true,askOnline:()=>{asks++;return true}});
 const x={text:request.text,source:'typed',mode:'free-chat',unsupported:true};
 assert.equal(c.start({...x,unsupported:false}),false);
 assert.equal(c.start({...x,mode:'lesson'}),false);
 assert.equal(c.start({...x,source:'speech',confidence:null}),false);
 assert.equal(asks,0);
});
test('private chat adapter applies actual structured result once and asks consent once',async()=>{
 let asks=0,applied=0,fallbacks=0;const c=createChatIntegration({enabled:true,askOnline:()=>{asks++;return true},requestTutor:async()=>({ok:true,answer:good})});
 const x={text:request.text,source:'typed',mode:'free-chat',unsupported:true,isCurrent:()=>true,apply:()=>{applied++},fallback:()=>{fallbacks++}};
 assert.equal(c.start(x),true);await flushPilot();assert.equal(applied,1);
 assert.equal(c.start(x),true);await flushPilot();assert.equal(applied,2);assert.equal(asks,1);assert.equal(fallbacks,0);
});
test('private chat adapter preserves local path on denied consent, failure and stale response',async()=>{
 const x={text:request.text,source:'typed',mode:'free-chat',unsupported:true,isCurrent:()=>true,apply:()=>assert.fail('Unexpected response'),fallback:()=>{}};
 assert.equal(createChatIntegration({enabled:false}).start(x),false);
 assert.equal(createChatIntegration({enabled:true,askOnline:()=>false}).start(x),false);
 let fallback=0;const c=createChatIntegration({enabled:true,askOnline:()=>true,requestTutor:async()=>({ok:false})});
 c.start({...x,fallback:()=>fallback++});await flushPilot();assert.equal(fallback,1);
 const d=createChatIntegration({enabled:true,askOnline:()=>true,requestTutor:async()=>({ok:true,answer:good})});
 d.start({...x,isCurrent:()=>false,fallback:()=>assert.fail('Stale fallback')});await flushPilot();
});
