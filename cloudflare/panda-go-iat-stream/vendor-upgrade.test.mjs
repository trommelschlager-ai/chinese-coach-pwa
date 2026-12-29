import test from 'node:test';
import assert from 'node:assert/strict';
import {openVendorSocket} from './vendor-upgrade.mjs';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
test('handshake timeout is disarmed as soon as the socket was upgraded',async()=>{
 const c=new AbortController();let closed=false;const socket={close(){closed=true}};
 const out=await openVendorSocket('https://example.test/',c.signal,{timeoutMs:20,fetchImpl:async (_,opts)=>{opts.signal.addEventListener('abort',()=>socket.close());return {webSocket:socket}}});
 assert.equal(out,socket);await sleep(45);assert.equal(closed,false);
});
test('slow handshake times out without an upstream socket',async()=>{
 const c=new AbortController();
 await assert.rejects(openVendorSocket('https://example.test/',c.signal,{timeoutMs:10,fetchImpl:async (_,opts)=>new Promise((_,reject)=>opts.signal.addEventListener('abort',()=>reject(Error('handshake timeout'))))}),/timeout/);
});
