import test from 'node:test';
import assert from 'node:assert/strict';
import {hasBeginnerSpeechEvidence} from '../assets/panda-ai-beginner-speech-v1.mjs';
import {readFileSync} from 'node:fs';
const rate=16000;
test('silence, steady noise and isolated click are not submitted',()=>{
 assert.equal(hasBeginnerSpeechEvidence(new Float32Array(rate*5),rate),false);
 const noise=Float32Array.from({length:rate*5},(_,i)=>.007*Math.sin(i*2.31));
 assert.equal(hasBeginnerSpeechEvidence(noise,rate),false);
 noise[rate]=.6;assert.equal(hasBeginnerSpeechEvidence(noise,rate),false);
});
test('short voiced reply with quiet margins remains eligible',()=>{
 const a=new Float32Array(rate*2);
 for(let i=rate/2;i<rate*.68;i++)a[i]=.015*Math.sin(i*.07);
 assert.equal(hasBeginnerSpeechEvidence(a,rate),true);
});
test('speech after a five second pause remains eligible',()=>{
 const a=new Float32Array(rate*7);
 for(let i=rate*5;i<rate*5.5;i++)a[i]=.03*Math.sin(i*.09);
 assert.equal(hasBeginnerSpeechEvidence(a,rate),true);
});
test('held microphone requires signal evidence, and no weak-frame bypass',()=>{
 const core=readFileSync('assets/panda-hsk2-preview-core-v1.mjs','utf8');
 const speech=readFileSync('assets/panda-ai-beginner-speech-v1.mjs','utf8');
 assert.ok(core.includes('requireSpeechEvidence:!!sharedStream'));assert.ok(!speech.includes('weakFrames'));
});
test('non-question acknowledgement offers continuation choices',()=>{
 const ui=readFileSync('assets/panda-ai-call-pilot-v1.mjs','utf8');
 assert.ok(ui.includes("replyKey(text)==='不客气'?"));assert.ok(ui.includes('Как продолжить разговор.'));
});

test('decoded noise is a quiet window, not an unsuccessful spoken turn', async()=>{
 const {beginnerDecodedSpeechInput}=await import('../assets/panda-ai-beginner-speech-v1.mjs');
 const noise=Float32Array.from({length:rate*5},(_,i)=>.007*Math.sin(i*2.31));
 let quiet=0;
 assert.equal(beginnerDecodedSpeechInput(noise,rate,{requireSpeechEvidence:true,onQuiet:()=>quiet++}),null);
 assert.equal(quiet,1);
 for(let i=rate*4.5;i<rate*4.8;i++)noise[i]+=.025*Math.sin(i*.09);
 assert.ok(beginnerDecodedSpeechInput(noise,rate,{requireSpeechEvidence:true,onQuiet:()=>quiet++}));
 assert.equal(quiet,1);
});

test('hands-free quiet input rearms before any speech retry and does not reset quiet count',()=>{
 const core=readFileSync('assets/panda-hsk2-preview-core-v1.mjs','utf8');
 const local=core.slice(core.indexOf('async function startLocalCallVoice'),core.indexOf('function cancelStandaloneTone'));
 assert.match(local,/onQuiet:\(\)=>\{quietAudio=true;\}/);
 assert.match(local,/if\(quietAudio&&sharedStream&&resumeQuietWindow\(\)\)return;/);
 assert.match(local,/if\(!quietAudio&&sharedStream&&micAlive\(heldMic\)\)/);
 assert.ok(local.indexOf('if(quietAudio&&sharedStream&&resumeQuietWindow())return;')<local.indexOf("recoverContinuousVoice(limitHit?'timeout':'empty')"));
});
