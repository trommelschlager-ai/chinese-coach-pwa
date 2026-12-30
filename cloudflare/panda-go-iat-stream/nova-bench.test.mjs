import test from 'node:test';import assert from 'node:assert/strict';import worker from './worker.mjs';
const code='x'.repeat(32),base='https://example.com';
function fixture({limit=false,result={results:{channels:[{alternatives:[{transcript:'我早上刷牙。',confidence:.96}]}]}}}={}){
 let calls=0,reservations=0,name,params,model,path;
 const env={PANDA_IAT_APP_ID:'a',PANDA_IAT_API_KEY:'b',PANDA_IAT_API_SECRET:'c',OWNER_ACCESS_CODE:code,ASSETS:{fetch:()=>new Response('not found',{status:404})},AI:{run:async(m,p)=>{calls++;model=m;params=p;return result}},QUOTA:{idFromName:id=>{name=id;return id},get:()=>({fetch:async(u,o)=>{path=new URL(u).pathname;if(o?.method==='POST')reservations++;return new Response(JSON.stringify(limit?{error:'LIMIT'}:{remaining:1}),{status:limit?429:200})}})}};
 const submit=(body=new Uint8Array(8000).fill(12),h={})=>worker.fetch(new Request(base+'/api/nova-benchmark',{method:'POST',headers:{Authorization:'Bearer '+code,'Content-Type':'application/octet-stream','X-Panda-Consent':'yes',...h},body}),env);
 return {submit,stats:()=>({calls,reservations,name,params,model,path})};
}
test('Nova benchmark requires owner consent, origin and voiced bounded PCM before any inference',async()=>{
 const {submit,stats}=fixture();
 assert.equal((await submit(undefined,{Authorization:'Bearer wrong'})).status,403);
 assert.equal((await submit(undefined,{'X-Panda-Consent':'no'})).status,400);
 assert.equal((await submit(undefined,{Origin:'https://other.com'})).status,403);
 assert.equal((await submit(new Uint8Array(8000))).status,400);
 assert.equal((await submit(new Uint8Array(256002).fill(12))).status,400);
 assert.equal(stats().calls,0);assert.equal(stats().reservations,0);
});
test('Nova passes actual WAV and Mandarin without target text and keeps model transcript',async()=>{
 const {submit,stats}=fixture();const r=await submit();assert.equal(r.status,200);const j=await r.json();assert.equal(j.text,'我早上刷牙。');assert.equal(j.confidence,.96);
 const s=stats();assert.equal(s.name,'panda-nova-bench-owner-v1');assert.equal(s.path,'/nova-reserve');assert.equal(s.model,'@cf/deepgram/nova-3');assert.equal(s.calls,1);assert.equal(s.reservations,1);
 assert.equal(s.params.language,'zh');assert.equal(s.params.keyterm,undefined);assert.equal(s.params.audio.contentType,'audio/wav');const bytes=Buffer.from(await new Response(s.params.audio.body).arrayBuffer());assert.equal(bytes.toString('ascii',0,4),'RIFF');assert.equal(bytes.length,8044);
});
test('Nova refuses when its own quota exhausted',async()=>{let {submit,stats}=fixture({limit:true});assert.equal((await submit()).status,429);assert.equal(stats().calls,0)});
test('Nova empty output is an error, not substituted text',async()=>{let {submit}=fixture({result:{results:{channels:[]}}});assert.equal((await submit()).status,502)});
test('Nova exposes safe vendor code and classifies language rejection rather than hiding cause',async()=>{
 const code='x'.repeat(32);
 const env={PANDA_IAT_APP_ID:'a',PANDA_IAT_API_KEY:'b',PANDA_IAT_API_SECRET:'c',OWNER_ACCESS_CODE:code,AI:{run:async()=>{throw Error('5007: Language zh is not available for this model.')}} ,QUOTA:{idFromName:n=>n,get:()=>({fetch:async()=>new Response(JSON.stringify({remaining:0}))})}};
 const r=await worker.fetch(new Request(base+'/api/nova-benchmark',{method:'POST',headers:{Authorization:'Bearer '+code,'Content-Type':'application/octet-stream','X-Panda-Consent':'yes'},body:new Uint8Array(8000).fill(12)}),env);
 assert.equal(r.status,502);const j=await r.json();assert.equal(j.error,'LANGUAGE_UNSUPPORTED');assert.equal(j.vendorCode,'5007');
});
