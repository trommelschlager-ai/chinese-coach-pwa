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
