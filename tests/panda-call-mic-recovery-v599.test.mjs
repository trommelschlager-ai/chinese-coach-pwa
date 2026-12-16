import test from 'node:test';
import assert from 'node:assert/strict';
import {prepareBeginnerAsrInput} from '../assets/panda-ai-beginner-speech-v1.mjs';
import {readFileSync} from 'node:fs';
test('quiet recorded speech is amplified only in ASR copy',()=>{
 const a=Float32Array.from({length:16000},(_,i)=>.025*Math.sin(i*.08));const before=a.slice();
 const r=prepareBeginnerAsrInput(a,16000);assert.equal(r.gain,8);assert.deepEqual(a,before);assert.ok(Math.max(...r.samples)>.19);assert.equal(r.offset,0);
});
test('silence stays rejected, normal speech unchanged',()=>{
 assert.equal(prepareBeginnerAsrInput(new Float32Array(16000),16000),null);
 const a=Float32Array.from({length:16000},(_,i)=>.4*Math.sin(i*.08));assert.equal(prepareBeginnerAsrInput(a,16000).samples,a);
});
test('trimmed ASR copy retains original time offset',()=>{
 const a=new Float32Array(32000);for(let i=12000;i<22000;i++)a[i]=.03*Math.sin(i*.08);
 const r=prepareBeginnerAsrInput(a,16000,{trimShortReply:true});assert.ok(r.offset>.4&&r.offset<.6);assert.ok(r.samples.length<a.length);
});
test('first call treats greeting as greeting and green button does not turn off held mic',()=>{
 const c=readFileSync('assets/panda-hsk2-preview-core-v1.mjs','utf8');assert.match(c,/if\(isBeginnerGreeting\(input\)\)\{\s*learner\(input,null\);voiceTurn\+\+;askWellbeing\(\)/);
 const ui=readFileSync('assets/panda-ai-call-pilot-v1.mjs','utf8');const click=ui.slice(ui.indexOf("q('.pgc-speak').onclick="),ui.indexOf("q('.pgc-text summary').addEventListener"));
 assert.ok(click.includes('p.finishVoice()'));assert.ok(!click.includes('pauseListening()'));
});
