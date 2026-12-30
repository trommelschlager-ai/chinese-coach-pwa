import test from 'node:test';import assert from 'node:assert/strict';import worker from './worker.mjs';
const code='x'.repeat(32),base='https://example.com';
function fixture(){
 let calls=0,reserved=0;
 const env={PANDA_IAT_APP_ID:'a',PANDA_IAT_API_KEY:'b',PANDA_IAT_API_SECRET:'c',OWNER_ACCESS_CODE:code,ASSETS:{fetch:()=>new Response('not found',{status:404})},AI:{run:async model=>{calls++;return model.includes('whisper')?{text:'我早上不吃早饭。'}:{response:{mode:'reply',reply:'你几点去上班？'}}}},QUOTA:{idFromName:x=>x,get:()=>({fetch:async(u,o)=>{if(o?.method==='POST')reserved++;return Response.json({remaining:2})}})}};
 const h={Authorization:'Bearer '+code,'Content-Type':'application/octet-stream','X-Panda-Consent':'yes','X-Panda-Call-Context':encodeURIComponent(JSON.stringify({question:'你早上吃早饭吗？',history:[]}))};
 const submit=(headers={},body=new Uint8Array(8000).fill(12))=>worker.fetch(new Request(base+'/api/integrated-call-turn',{method:'POST',headers:{...h,...headers},body}),env);
 return {submit,env,stats:()=>({calls,reserved})};
}
test('integrated call endpoint is owner-only, validates consent and context before quota',async()=>{
 const {submit,stats,env}=fixture();
 assert.equal((await submit({Authorization:'Bearer wrong'})).status,403);
 assert.equal((await submit({'X-Panda-Consent':'no'})).status,400);
 assert.equal((await submit({'X-Panda-Call-Context':'bad'})).status,400);
 assert.equal((await submit({},new Uint8Array(8000))).status,400);
 assert.equal((await worker.fetch(new Request(base+'/api/integrated-call-status'),env)).status,403);
 assert.deepEqual(stats(),{calls:0,reserved:0});
});
test('one protected audio turn returns unchanged transcript, exact approved voice, one reservation',async()=>{
 const {submit,stats}=fixture();const r=await submit();assert.equal(r.status,200);const d=await r.json();assert.equal(d.heard,'我早上不吃早饭。');assert.equal(d.reply,'你几点去上班？');assert.equal(d.voice.zh,d.reply);assert.ok(d.voice.audioBase64.length>1000);assert.deepEqual(stats(),{calls:2,reserved:1});
});

test('optional Luvvoice is visible only for owner and never called unless opted in',async t=>{
 const {submit,stats,env}=fixture();
 Object.assign(env,{PANDA_LUVVOICE_PILOT:'yes',PANDA_LUVVOICE_API_TOKEN:'test-token',PANDA_LUVVOICE_RATE:'-20',PANDA_LUVVOICE_PITCH:'0',PANDA_LUVVOICE_VOLUME:'0'});
 env.AI.run=async model=>model.includes('whisper')?{text:'我刷牙'}:{response:{mode:'reply',reply:'你刷完牙后会洗脸吗？'}};
 const audio=Buffer.from([255,251,144,100,...Array(413).fill(0)]).toString('base64');
 const fetchMock=t.mock.method(globalThis,'fetch',async(url,opts)=>Response.json({success:true,audio_data:audio}));
 const status=await worker.fetch(new Request(base+'/api/integrated-call-status',{headers:{Authorization:'Bearer '+code}}),env);
 assert.equal((await status.json()).ttsAvailable,true);
 const no=await (await submit()).json();assert.equal(no.voice,null);assert.equal(fetchMock.mock.callCount(),0);
 const bad=await submit({Authorization:'Bearer wrong','X-Panda-TTS-Consent':'yes'});assert.equal(bad.status,403);assert.equal(fetchMock.mock.callCount(),0);
 const yes=await (await submit({'X-Panda-TTS-Consent':'yes'})).json();
 assert.equal(yes.heard,'我刷牙');assert.equal(yes.voice.zh,'你刷完牙后会洗脸吗？');assert.equal(yes.voice.origin,'luvvoice-pilot');assert.equal(fetchMock.mock.callCount(),1);
});
