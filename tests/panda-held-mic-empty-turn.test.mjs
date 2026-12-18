import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source=fs.readFileSync(new URL('../assets/panda-hsk2-preview-core-v1.mjs',import.meta.url),'utf8');
const behavior=source.slice(source.indexOf('function retryQuietHeldTurn('),source.indexOf('const canHoldMic=()=>'));

test('first miss clears the stale transcript and rearms; the second offers manual recovery',()=>{
 const reasons=[];
 const state={callSpeechLast:'很好',emptyTurns:0,voiceTurn:2,heldVoiceFailure:r=>reasons.push(r),note:()=>{}};
 vm.runInNewContext(behavior+'\nretryQuietHeldTurn("empty");',state);
 assert.equal(state.callSpeechLast,'');
 assert.equal(state.voiceTurn,3);
 assert.deepEqual(reasons,[]);
 vm.runInNewContext('retryQuietHeldTurn("silent");',state);
 assert.equal(state.voiceTurn,3);
 assert.deepEqual(reasons,['silent']);
});

test('both an empty recording and an empty transcript use the same retry budget',()=>{
 assert.match(source,/retryQuietHeldTurn\('silent'\)/);
 assert.match(source,/else retryQuietHeldTurn\('empty'\)/);
 assert.match(source,/function clearVoiceHelp\(\)\{voiceHelp='';emptyTurns=0;\}/);
});

const timing=source.slice(source.indexOf('async function localSpeechResult('),source.indexOf('async function startLocalCallVoice('));
function simulate(){
 const timers=new Map();
 const run=vm.runInNewContext(timing+';localSpeechResult',{
  setTimeout(fn,ms){timers.set(ms,fn);return ms},
  clearTimeout(id){timers.delete(id)}
 });
 return {run,timers};
}
test('cold model has its own deadline, followed by the normal recognition deadline',async()=>{
 const {run,timers}=simulate();
 let load,decode;
 const task=run(new Promise(r=>load=r),()=>new Promise(r=>decode=r),()=>true,true);
 assert.deepEqual([...timers.keys()],[30000]);
 load(true);
 await new Promise(setImmediate);
 assert.deepEqual([...timers.keys()],[5200]);
 decode('不忙');
 assert.equal((await task).text,'不忙');
 assert.equal(timers.size,0);
});
test('late model cannot decode cancelled or timed out recordings',async()=>{
 for(const cancelled of [true,false]){
  const {run,timers}=simulate();
  let load,decoded=false;
  const task=run(new Promise(r=>load=r),()=>{decoded=true},()=>!cancelled,true);
  if(!cancelled)timers.get(30000)();
  else load(true);
  assert.equal((await task).failure,cancelled?undefined:'loading');
  load(true);
  await new Promise(setImmediate);
  assert.equal(decoded,false);
  assert.equal(timers.size,0);
 }
});
