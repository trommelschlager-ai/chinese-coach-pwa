import test from 'node:test';import assert from 'node:assert/strict';import worker from './worker.mjs';
const code='x'.repeat(32),base='https://example.com';
function fixture({limit=false,result={text:'我早上不吃早饭。'}}={}){
 let calls=0,reservations=0,name,params,model,path;
 const env={PANDA_IAT_APP_ID:'a',PANDA_IAT_API_KEY:'b',PANDA_IAT_API_SECRET:'c',OWNER_ACCESS_CODE:code,ASSETS:{fetch:()=>new Response('not found',{status:404})},AI:{run:async(m,p)=>{calls++;model=m;params=p;return result}},QUOTA:{idFromName:id=>{name=id;return id},get:()=>({fetch:async(u,o)=>{path=new URL(u).pathname;if(o?.method==='POST')reservations++;return new Response(JSON.stringify(limit?{error:'LIMIT'}:{remaining:1}),{status:limit?429:200})}})}};
 const submit=(mode='topic',body=new Uint8Array(8000).fill(12),h={})=>worker.fetch(new Request(base+'/api/whisper-context-benchmark?mode='+encodeURIComponent(mode),{method:'POST',headers:{Authorization:'Bearer '+code,'Content-Type':'application/octet-stream','X-Panda-Consent':'yes',...h},body}),env);
 return {submit,stats:()=>({calls,reservations,name,params,model,path})};
}
test('context benchmark rejects unauthorized, silence and unknown modes without inference',async()=>{
 const {submit,stats}=fixture();assert.equal((await submit('topic',undefined,{Authorization:'Bearer wrong'})).status,403);
 assert.equal((await submit('topic',undefined,{'X-Panda-Consent':'no'})).status,400);
 assert.equal((await submit('topic',new Uint8Array(8000))).status,400);
 assert.equal((await submit('我早上刷牙。')).status,400);assert.equal(stats().calls,0);assert.equal(stats().reservations,0);
});
test('topic context is fixed vocabulary, result remains actual ASR, separate quota',async()=>{
 const {submit,stats}=fixture();const r=await submit();assert.equal(r.status,200);assert.equal((await r.json()).text,'我早上不吃早饭。');
 const s=stats();assert.equal(s.name,'panda-whisper-context-owner-v1');assert.equal(s.path,'/wcontext-reserve');assert.equal(s.model,'@cf/openai/whisper-large-v3-turbo');
 assert.match(s.params.initial_prompt,/日常生活/);assert.match(s.params.initial_prompt,/刷牙/);assert.ok(!s.params.initial_prompt.includes('我早上刷牙'));assert.ok(!s.params.initial_prompt.includes('我早上不吃早饭'));assert.equal(s.params.language,'zh');assert.equal(s.calls,1);
});
test('plain comparison keeps identical model and no prompt',async()=>{const {submit,stats}=fixture();const r=await submit('plain');assert.equal(r.status,200);assert.equal(stats().params.initial_prompt,undefined);});
test('context benchmark cap cannot be bypassed',async()=>{const {submit,stats}=fixture({limit:true});assert.equal((await submit()).status,429);assert.equal(stats().calls,0);});
