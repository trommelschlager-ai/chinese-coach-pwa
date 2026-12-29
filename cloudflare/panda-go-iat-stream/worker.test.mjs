import {test} from 'node:test';
import assert from 'node:assert/strict';
import w,{collect,readPCM} from './worker.mjs';
const cfg={PANDA_IAT_APP_ID:'test',PANDA_IAT_API_KEY:'test',PANDA_IAT_API_SECRET:'test',OWNER_ACCESS_CODE:'x'.repeat(32),QUOTA:{idFromName:()=>1,get:()=>({fetch:async()=>new Response('{"remaining":30}')})}};
const req=(p,o)=>new Request('https://example.com'+p,o);
test('provider corrections replace draft segments',()=>{
 const m=new Map();for(const r of [{sn:1,ws:[{cw:[{w:'你'}]}]},{sn:2,ws:[{cw:[{w:'号'}]}]},{sn:3,pgs:'rpl',rg:[1,2],ws:[{cw:[{w:'你好'}]}]}])collect(m,r);
 assert.deepEqual([...m],[[3,'你好']]);
});
test('not configured, unauthenticated and cross-origin requests fail closed',async()=>{
 assert.equal((await w.fetch(req('/api/status'),{})).status,503);
 assert.equal((await w.fetch(req('/api/status'),cfg)).status,403);
 assert.equal((await w.fetch(req('/api/status',{headers:{origin:'https://other.example',authorization:'Bearer '+cfg.OWNER_ACCESS_CODE}}),cfg)).status,403);
});
test('authorized status never spends usage',async()=>{
 assert.deepEqual(await (await w.fetch(req('/api/status',{headers:{authorization:'Bearer '+cfg.OWNER_ACCESS_CODE}}),cfg)).json(),{remaining:30});
});
test('consent is mandatory',async()=>{
 assert.equal((await w.fetch(req('/api/transcribe',{method:'POST',headers:{authorization:'Bearer '+cfg.OWNER_ACCESS_CODE},body:new Uint8Array(8000)}),cfg)).status,400);
});
test('silence and oversized audio rejected, voiced example accepted',async()=>{
 assert.equal(await readPCM(req('/api/transcribe',{method:'POST',body:new Uint8Array(8000)})),null);
 assert.equal(await readPCM(req('/api/transcribe',{method:'POST',body:new Uint8Array(258000)})),null);
 assert.equal((await readPCM(req('/api/transcribe',{method:'POST',body:new Uint8Array(8000).fill(12)})))?.length,8000);
});
test('accepted audio goes through to the real ASR protocol with no scope for tone analysis',async()=>{
 const saved=globalThis.fetch; let first, closed=false;
 class Fake extends EventTarget {
  accept(){}
  close(){closed=true;}
  send(raw){const f=JSON.parse(raw);if(f.data.status===0)first=f;if(f.data.status===2)this.dispatchEvent(new MessageEvent('message',{data:JSON.stringify({code:0,data:{status:2,result:{sn:1,ws:[{cw:[{w:'我想喝茶。'}]}]}}})}));}
 }
 globalThis.fetch=async (url,opts)=>{assert.match(url,/^https:\/\/iat-api-sg\.xf-yun\.com\/v2\/iat\?/);assert.equal(opts.headers.Upgrade,'websocket');return {webSocket:new Fake()};};
 try{
  const res=await w.fetch(req('/api/transcribe',{method:'POST',headers:{authorization:'Bearer '+cfg.OWNER_ACCESS_CODE,'Content-Type':'application/octet-stream','X-Panda-Consent':'yes'},body:new Uint8Array(8000).fill(12)}),cfg);
  assert.deepEqual(await res.json(),{text:'我想喝茶。',remaining:30,engine:'iflytek'});assert.equal(first.business.domain,'iat');assert(closed);
 }finally{globalThis.fetch=saved;}
});
test('only exact course origin can preflight and only authorized status is readable there',async()=>{
 const origin='https://trommelschlager-ai.github.io',h={origin,'Access-Control-Request-Method':'POST'};
 const pre=await w.fetch(req('/api/transcribe',{method:'OPTIONS',headers:h}),cfg);
 assert.equal(pre.status,204);assert.equal(pre.headers.get('Access-Control-Allow-Origin'),origin);
 const nope=await w.fetch(req('/api/transcribe',{method:'OPTIONS',headers:{...h,origin:origin+'.example'}}),cfg);
 assert.equal(nope.status,403);assert.equal(nope.headers.get('Access-Control-Allow-Origin'),null);
 const unauthorized=await w.fetch(req('/api/status',{headers:{origin}}),cfg);
 assert.equal(unauthorized.status,403);assert.equal(unauthorized.headers.get('Access-Control-Allow-Origin'),origin);
});
test('standalone worker page can connect same-origin while other origins cannot',async()=>{
 const base={Upgrade:'websocket'};
 assert.equal((await w.fetch(req('/api/owner-ws',{headers:{...base,Origin:'https://example.com'}}),{})).status,503);
 assert.equal((await w.fetch(req('/api/owner-ws',{headers:{...base,Origin:'https://malicious.example'}}),{})).status,403);
});
