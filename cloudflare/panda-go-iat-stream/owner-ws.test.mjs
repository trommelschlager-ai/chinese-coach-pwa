import test from 'node:test';
import assert from 'node:assert/strict';
import {attachOwnerSocket} from './owner-ws.mjs';
class Fake{
 handlers=new Map();sent=[];closed=false;
 addEventListener(k,f){this.handlers.set(k,f)}
 send(s){this.sent.push(JSON.parse(s))}
 close(){this.closed=true}
 async message(data){await this.handlers.get('message')({data})}
}
const tick=()=>new Promise(r=>setTimeout(r,0));
function fixture({allowed=true,limit=false}={}){
 const s=new Fake();let calls=0,bytes=0;
 const session=attachOwnerSocket(s,{},{
  authorize:async code=>allowed&&code==='owner',
  reserve:async()=>{calls++;if(limit)throw Error('LIMIT');return 29},
  stream:async ({body})=>{for await(const chunk of body)bytes+=chunk.length;return '你好'},
  open:()=>{},collect:()=>{}
 });
 return {s,session,stats:()=>({calls,bytes})}
}
const start=s=>s.message(JSON.stringify({type:'start',consent:true,code:'owner'}));
const pcm=()=>{const a=new Int16Array(3200);a.fill(1000);return a.buffer};
test('unauthenticated audio never uses quota',async()=>{const {s,stats}=fixture();await s.message(pcm());assert.equal(s.sent.at(-1).code,'UNAUTHORIZED');assert.equal(stats().calls,0)});
test('no consent never uses quota',async()=>{const {s,stats}=fixture();await s.message(JSON.stringify({type:'start',consent:false,code:'owner'}));assert.equal(s.sent.at(-1).code,'UNAUTHORIZED');assert.equal(stats().calls,0)});
test('silent utterance never uses quota',async()=>{const {s,stats}=fixture();await start(s);await s.message(new ArrayBuffer(6400));await s.message('end');assert.equal(s.sent.at(-1).code,'AUDIO_TOO_SHORT_OR_QUIET');assert.equal(stats().calls,0)});
test('two chunks and end preserve PCM and reserve once',async()=>{const {s,stats}=fixture();await start(s);assert.equal(s.sent[0].type,'ready');await s.message(pcm());await s.message(pcm());await s.message('end');await tick();assert.deepEqual(stats(),{calls:1,bytes:12800});assert.deepEqual(s.sent.at(-1),{type:'result',text:'你好',remaining:29});assert.equal(s.closed,true)});
test('quota limit returns error without vendor call',async()=>{const {s,stats}=fixture({limit:true});await start(s);await s.message(pcm());await tick();assert.equal(s.sent.at(-1).code,'LIMIT');assert.deepEqual(stats(),{calls:1,bytes:0})});
test('odd PCM bytes rejected',async()=>{const {s,stats}=fixture();await start(s);await s.message(new ArrayBuffer(3));assert.equal(s.sent.at(-1).code,'AUDIO_FORMAT');assert.equal(stats().calls,0)});
test('cancel closes without quota before audio',async()=>{const {s,session,stats}=fixture();await start(s);session.cancel();assert.equal(s.closed,true);assert.equal(stats().calls,0)});
