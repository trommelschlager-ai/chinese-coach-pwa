import test from 'node:test';
import assert from 'node:assert/strict';
import * as streaming from './stream.mjs';
import {collect} from './worker.mjs';
import {readContext,generateContext} from './context-turn.mjs';

const packet=(sn,words,patch={})=>({sn,ws:words.map(cs=>({cw:cs.map(w=>({w,sc:0}))})),...patch});
const request=(x)=>new Request('https://test.example/api/context-turn',{method:'POST',headers:{'Content-Type':'application/json','X-Panda-Text-Consent':'yes'},body:JSON.stringify(x)});
const payload=new Uint8Array(6400);new Int16Array(payload.buffer).fill(800);
class Vendor extends EventTarget {
  first=null;
  accept(){}
  close(){}
  send(raw){
    const m=JSON.parse(raw);
    if(m.data.status===0)this.first=m;
    if(m.data.status===2)queueMicrotask(()=>{
      for(const [status,result] of [[1,packet(0,[['我是','我刷']])],[1,packet(1,[['哎呀','牙']])],[2,packet(2,[['我'],['傻呀。','刷牙。']],{pgs:'rpl',rg:[0,1]})]])
        this.dispatchEvent(new MessageEvent('message',{data:JSON.stringify({code:0,data:{status,result}})}));
    });
  }
}
async function run(choices){
  const sock=new Vendor(),signal=new AbortController().signal;
  const body=new ReadableStream({start(c){c.enqueue(payload);c.close()}});
  const result=await streaming.streamToVendor({body,signal},{PANDA_IAT_APP_ID:'test'},{open:async()=>sock,collect,interval:0,alternatives:choices});
  return {result,business:sock.first.business};
}
test('opt-in requests word alternatives, preserves top transcript and discards replaced candidates',async()=>{
  const {result,business}=await run(true);
  assert.equal(business.wbest,3);assert.equal(business.dwa,'wpgs');
  assert.deepEqual(result,{text:'我傻呀。',alternatives:['我刷牙。']});
});
test('default stream remains top-one and unchanged on wire',async()=>{
  const {result,business}=await run(false);
  assert.equal(business.wbest,undefined);assert.equal(result,'我傻呀。');
});
test('one hypothesis yields no invented alternatives; duplicates and unusable scores ignored',()=>{
  const parts=new Map();
  streaming.collectCandidates(parts,packet(0,[['我很好。','我很好。','']]));
  assert.deepEqual(streaming.finalCandidates(parts,'我很好。'),[]);
});
test('candidates are bounded, distinct and substitutions retain original slots',()=>{
  const parts=new Map();
  streaming.collectCandidates(parts,packet(0,[['我','你','他','她','它'],['刷牙','吃饭','喝水','跑步','洗脸']]));
  const alts=streaming.finalCandidates(parts,'我刷牙');
  assert.equal(alts.length,4);assert.equal(new Set(alts).size,4);
  assert.ok(alts.every(x=>x!=='我刷牙'));
});
test('context transports unconfirmed alternatives without replacing heard text',async()=>{
  const raw={question:'你早上做了什么？',heard:'我傻呀。',alternatives:['我刷牙。','我傻呀。','我刷牙。'],history:[]};
  const data=await readContext(request(raw));
  assert.deepEqual(data.alternatives,['我刷牙。']);assert.equal(data.heard,raw.heard);
  const calls=[];
  const ai={run:async(_,body)=>{calls.push(body.messages);return {response:{mode:'clarify',reply:'你是说你刷牙了吗？'}}}};
  assert.deepEqual(await generateContext(ai,data),{mode:'clarify',reply:'你是说你刷牙了吗？'});
  const last=JSON.parse(calls[0].at(-1).content);
  assert.deepEqual(last,{heard:raw.heard,alternatives:['我刷牙。']});
  assert.match(calls[0][0].content,/unconfirmed/i);
});
test('invalid candidate arrays rejected before any model call',async()=>{
  const base={question:'你好吗？',heard:'你好',history:[]};
  for(const alternatives of ['你好',[1],['x'.repeat(321)],Array(5).fill('你好')])
    assert.equal(await readContext(request({...base,alternatives})),null);
});

import {attachOwnerSocket} from './owner-ws.mjs';
import {createSocket} from './public/speech-v6-client.mjs';
test('authorized owner opt-in passes alternatives from vendor to phone without changing raw text',async()=>{
 class Owner extends EventTarget{
  sent=[];send(x){this.sent.push(JSON.parse(x))}close(){}
  async message(data){this.dispatchEvent(new MessageEvent('message',{data}));await new Promise(r=>setImmediate(r))}
 }
 const owner=new Owner(), vendor=new Vendor();let reserves=0;
 const s=attachOwnerSocket(owner,{PANDA_IAT_APP_ID:'test'},{authorize:async()=>true,reserve:async()=>{reserves++;return 0},open:async()=>vendor,collect,stream:(req,env,options)=>streaming.streamToVendor(req,env,{...options,interval:0})});
 await owner.message(JSON.stringify({type:'start',code:'sample',consent:true,alternatives:true}));
 await owner.message(payload.buffer);await owner.message('end');
 for(let i=0;i<30&&owner.sent.at(-1)?.type!=='result';i++)await new Promise(r=>setImmediate(r));
 s.cancel();
 assert.equal(reserves,1);assert.equal(vendor.first.business.wbest,3);
 assert.deepEqual(owner.sent.at(-1),{type:'result',text:'我傻呀。',alternatives:['我刷牙。'],remaining:0});
});
test('opt-in client transmits request flag and exposes hypotheses separately',async()=>{
 let init;class Socket{
   constructor(){this.bufferedAmount=0;queueMicrotask(()=>this.onopen())}
   send(x){if(typeof x==='string'&&x.startsWith('{')){init=JSON.parse(x);queueMicrotask(()=>this.onmessage({data:'{"type":"ready"}'}));}if(x==='end')queueMicrotask(()=>this.onmessage({data:'{"type":"result","text":"我傻呀。","alternatives":["我刷牙。"],"remaining":0}'}))}
   close(){}
 }
 const client=createSocket('sample',{WebSocketImpl:Socket,alternatives:true});
 await client.ready;client.end();const r=await client.result;
 assert.equal(init.alternatives,true);assert.equal(r.text,'我傻呀。');assert.deepEqual(r.alternatives,['我刷牙。']);
});
test('clear confirmation, negation and topic change are still separate raw user turns',async()=>{
 const history=[{role:'assistant',text:'你是说你刷牙了吗？'}];
 for(const heard of ['对，我刷牙了。','不，我吃早饭了。','我喜欢猫。']){
  const data=await readContext(request({question:history[0].text,heard,history}));
  const ai={run:async(_,body)=>{assert.equal(body.messages.at(-1).content,heard);assert.equal(body.messages.at(-2).content,history[0].text);return {response:{mode:'reply',reply:'好的。'}}}};
  assert.equal((await generateContext(ai,data)).mode,'reply');
 }
});
