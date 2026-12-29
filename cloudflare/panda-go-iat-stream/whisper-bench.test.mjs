import test from 'node:test';import assert from 'node:assert/strict';import w from './worker.mjs';
const code='x'.repeat(32),base='https://example.com';
function fixture(limit=false,output={text:'我早上不吃早饭。'}){
 let reserved=0,calls=0,name,params,model;
 const env={PANDA_IAT_APP_ID:'test',PANDA_IAT_API_KEY:'test',PANDA_IAT_API_SECRET:'test',OWNER_ACCESS_CODE:code,ASSETS:{fetch:()=>new Response('not found',{status:404})},AI:{run:async(m,p)=>{calls++;model=m;params=p;return output}},QUOTA:{idFromName:id=>{name=id;return id},get:()=>({fetch:async(url,o)=>{if(o?.method==='POST')reserved++;return new Response(JSON.stringify(limit?{error:'LIMIT'}:{remaining:1}),{status:limit?429:200})}})}};
 const submit=(body=new Uint8Array(8000).fill(12),h={})=>w.fetch(new Request(base+'/api/whisper-benchmark',{method:'POST',headers:{Authorization:'Bearer '+code,'Content-Type':'application/octet-stream','X-Panda-Consent':'yes',...h},body}),env);
 return {submit,stats:()=>({reserved,calls,name,params,model})};
}
test('owner consent and input speech required before reserving or calling Whisper',async()=>{
 const {submit,stats}=fixture();
 assert.equal((await submit(undefined,{Authorization:'Bearer wrong'})).status,403);
 assert.equal((await submit(undefined,{'X-Panda-Consent':'no'})).status,400);
 assert.equal((await submit(undefined,{Origin:'https://other.com'})).status,403);
 assert.equal((await submit(new Uint8Array(8000))).status,400);
 assert.equal(stats().calls,0);assert.equal(stats().reserved,0);
});
test('bounded existing audio goes through AI binding once, with WAV and unprompted Mandarin',async()=>{
 const {submit,stats}=fixture();const response=await submit();assert.equal(response.status,200);
 const result=await response.json();assert.equal(result.text,'我早上不吃早饭。');assert.equal(result.remaining,1);
 const s=stats();assert.equal(s.name,'panda-whisper-bench-owner-v1');assert.equal(s.reserved,1);assert.equal(s.calls,1);
 assert.equal(s.model,'@cf/openai/whisper-large-v3-turbo');assert.equal(s.params.language,'zh');assert.equal(s.params.initial_prompt,undefined);
 const wav=Buffer.from(s.params.audio,'base64');assert.equal(wav.toString('ascii',0,4),'RIFF');assert.equal(wav.length,8044);
});
test('separate benchmark quota exhausted refuses inference',async()=>{const {submit,stats}=fixture(true);assert.equal((await submit()).status,429);assert.equal(stats().calls,0)});
test('missing model response does not fabricate a transcript',async()=>{const {submit}=fixture(false,{text:' '});assert.equal((await submit()).status,502)});

test('Whisper learner benchmark accepts 12 seconds but rejects beyond 16 seconds; prior iFLYTEK length unchanged',async()=>{
 const {submit,stats}=fixture();const r=await submit(new Uint8Array(384000).fill(12));assert.equal(r.status,200);assert.equal(stats().calls,1);
 assert.equal((await submit(new Uint8Array(512002).fill(12))).status,400);assert.equal(stats().calls,1);
});
