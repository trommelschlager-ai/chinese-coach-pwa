import test from 'node:test';
import assert from 'node:assert/strict';
import {attachOwnerSocket} from './owner-ws.mjs';
import {streamToVendor} from './stream.mjs';
import {collect} from './worker.mjs';
class Fake extends EventTarget{
 sent=[]; accepts=0; closed=false; accept(){this.accepts++} close(){this.closed=true}
 send(x){const p=JSON.parse(x);this.sent.push(p);if(p.data.status===2)queueMicrotask(()=>this.dispatchEvent(new MessageEvent('message',{data:JSON.stringify({code:0,data:{status:2,result:{sn:0,ws:[{cw:[{w:'我今天很好。'}]}]}}})})))}
}
class Owner extends EventTarget{
 sent=[];closed=false;
 send(s){this.sent.push(JSON.parse(s))}
 close(){this.closed=true}
 async message(data){this.dispatchEvent(new MessageEvent('message',{data}));await new Promise(r=>setImmediate(r))}
}
test('the owner socket sends every byte of a 12-second PCM answer and one final marker',async()=>{
 const owner=new Owner(),sock=new Fake();let reserved=0;
 const session=attachOwnerSocket(owner,{PANDA_IAT_APP_ID:'test'},{authorize:async x=>x==='owner',reserve:async()=>{reserved++;return 2},open:async()=>sock,collect,stream:(req,env,opts)=>streamToVendor(req,env,{...opts,interval:0})});
 await owner.message(JSON.stringify({type:'start',consent:true,code:'owner'}));
 const payload=new Int16Array(16000*12);payload.fill(800);
 for(let i=0;i<payload.length;i+=2048){await owner.message(payload.slice(i,i+2048).buffer);if(owner.closed)break}
 await owner.message('end');for(let i=0;i<30&&!owner.closed;i++)await new Promise(r=>setImmediate(r));
 assert.deepEqual(owner.sent.at(-1),{type:'result',text:'我今天很好。',remaining:2});
 const voiced=sock.sent.filter(x=>x.data.status!==2);
 assert.equal(voiced.reduce((n,x)=>n+atob(x.data.audio).length,0),payload.byteLength);
 assert.equal(sock.sent.filter(x=>x.data.status===2).length,1);assert.equal(reserved,1);
 session.cancel();
});
