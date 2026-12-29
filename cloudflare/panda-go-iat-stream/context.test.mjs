import test from 'node:test';
import assert from 'node:assert/strict';
import app from './worker.mjs';
const key='x'.repeat(32);
function setup({aiResponse={choices:[{message:{content:JSON.stringify({mode:"clarify",reply:"你是说你刷牙了吗？"})}}]},limit=false}={}){
 let modelCalls=0,quotaCalls=0,quotaName,modelInput;
 const env={PANDA_IAT_APP_ID:'test',PANDA_IAT_API_KEY:'test',PANDA_IAT_API_SECRET:'test',OWNER_ACCESS_CODE:key,AI:{run:async(m,input)=>{modelCalls++;modelInput=input;return aiResponse}},QUOTA:{idFromName:x=>{quotaName=x;return x},get:()=>({fetch:async(u,o)=>{quotaCalls++;return new Response(JSON.stringify(limit?{error:'LIMIT'}:{remaining:11}),{status:limit?429:200})}})},ASSETS:{fetch:()=>new Response('not found',{status:404})}};
 const send=(data,opts={})=>app.fetch(new Request('https://example.com/api/context-turn',{method:'POST',body:JSON.stringify(data),headers:{'Authorization':'Bearer '+key,'Content-Type':'application/json','X-Panda-Text-Consent':'yes',...opts}}),env);
 return {send,stats:()=>({modelCalls,quotaCalls,quotaName,modelInput})};
}
test('context route preserves raw transcription and distinguishes clarification from text reply',async()=>{
 const {send,stats}=setup();
 const r=await send({question:'你早上做了什么？',heard:'我傻呀。',history:[]});assert.equal(r.status,200); const data=await r.json();
 assert.equal(data.heard,'我傻呀。');assert.equal(data.mode,'clarify');assert.equal(data.reply,'你是说你刷牙了吗？');
 assert.equal(stats().quotaName,'panda-context-owner-v1');assert.equal(stats().modelCalls,1);
 assert.ok(JSON.stringify(stats().modelInput.messages).includes('我傻呀。'));
});
test('missing authorization, consent, and malformed or large text never spend model calls',async()=>{
 const {send,stats}=setup();const body={question:'你好吗？',heard:'我很好',history:[]};
 assert.equal((await send(body,{Authorization:'Bearer wrong'})).status,403);
 assert.equal((await send(body,{'X-Panda-Text-Consent':'no'})).status,400);
 assert.equal((await send({...body,heard:'x'.repeat(1000)})).status,400);
 assert.equal((await send({...body,history:[{role:'system',text:'x'}]})).status,400);
 assert.equal(stats().quotaCalls,0);assert.equal(stats().modelCalls,0);
});
test('preserves history for real model and keeps an unambiguous negative answer intact',async()=>{
 const {send,stats}=setup({aiResponse:{choices:[{message:{content:'{"mode":"reply","reply":"哦，你没刷牙。今天很忙吗？"}'}}]}});
 const r=await send({question:'你刷牙了吗？',heard:'没有，我没刷牙。',history:[{role:'assistant',text:'你今天几点起床？'},{role:'user',text:'七点。'}]});
 assert.equal(r.status,200);assert.equal((await r.json()).heard,'没有，我没刷牙。');
 assert.ok(JSON.stringify(stats().modelInput.messages).includes('七点。'));
});
test('model output that contains no valid reply does not fabricate a success',async()=>{
 const {send}=setup({aiResponse:{output:[{type:'reasoning',summary: [{text:'private analysis'}]}]}});
 const r=await send({question:'你好吗？',heard:'你好',history:[]});assert.equal(r.status,502);assert.equal((await r.json()).error,'AI_RESPONSE');
});
test('context quota exhausted does not call model or speech provider',async()=>{
 const {send,stats}=setup({limit:true});
 const r=await send({question:'你好吗？',heard:'你好',history:[]});
 assert.equal(r.status,429);assert.equal(stats().modelCalls,0);
});
test('latest heard utterance is always a separate final user message, not mixed into history',async()=>{
 const {send,stats}=setup();
 await send({question:'你是说你刷牙了吗？',heard:'对，我刷牙了。',history:[{role:'assistant',text:'你早上做了什么？'},{role:'user',text:'我傻呀。'}]});
 const msgs=stats().modelInput.messages;
 assert.equal(msgs.at(-1).role,'user');
 assert.ok(msgs.at(-1).content.includes('我刷牙了'));
 assert.ok(!msgs.at(-1).content.includes('我傻呀'));
 assert.equal(msgs.at(-2).role,'assistant');
 assert.equal(msgs.at(-2).content,'你是说你刷牙了吗？');
});
test('accept a safe structured or marked final answer; never expose reasoning',async()=>{
 const body={question:'你今天干什么？',heard:'我试着买菜。',history:[]};
 let f=setup({aiResponse:{response:{mode:'clarify',reply:'你是说你去买菜了吗'}}});
 let r=await f.send(body);assert.equal(r.status,200);assert.equal((await r.json()).reply,'你是说你去买菜了吗？');
 f=setup({aiResponse:{choices:[{message:{content:'C|你是说去买菜吗？'}}]}});
 r=await f.send(body);assert.equal(r.status,200);assert.equal((await r.json()).mode,'clarify');
});
