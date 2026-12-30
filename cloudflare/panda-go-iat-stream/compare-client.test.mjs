import test from 'node:test';import assert from 'node:assert/strict';
import {compareWhisper} from './public/whisper-context-compare-core.mjs';
test('one identical PCM buffer goes once to each ordered live mode, outputs kept separate',async()=>{
 const clip=new Uint8Array([1,2,3,4]);const seen=[];
 const result=await compareWhisper(clip,async(mode,bytes)=>{seen.push([mode,bytes]);return {text:mode==='plain'?'我傻呀':'我刷牙'}});
 assert.deepEqual(seen,[['plain',clip],['topic',clip]]);assert.deepEqual(result,[{mode:'plain',text:'我傻呀'},{mode:'topic',text:'我刷牙'}]);
});
test('failed first response does not waste the second request',async()=>{
 const seen=[];const r=await compareWhisper(new Uint8Array([1,2]),async(mode)=>{seen.push(mode);return {error:'LIMIT'}});
 assert.deepEqual(seen,['plain']);assert.equal(r[0].error,'LIMIT');
});
