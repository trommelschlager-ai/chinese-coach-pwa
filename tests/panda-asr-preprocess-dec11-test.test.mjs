import test from 'node:test';
import assert from 'node:assert/strict';
import {prepareAsrSpeech} from '../assets/panda-ai-asr-preprocess-dec11-test.mjs';
import {callToneTarget} from '../assets/panda-ai-call-tone-targets-dec11-test.mjs';
import {readFileSync} from 'node:fs';
test('trim outer silence without deleting quiet consonants or internal pause',()=>{
 const rate=16000,clip=new Float32Array(rate*4);
 for(let i=rate;i<rate*1.1;i++)clip[i]=.003*Math.sin(i*.1);
 for(let i=Math.floor(rate*1.1);i<rate*1.6;i++)clip[i]=.1*Math.sin(i*.1);
 for(let i=rate*2;i<rate*2.5;i++)clip[i]=.08*Math.sin(i*.1);
 for(let i=rate*2.5;i<rate*2.6;i++)clip[i]=.003*Math.sin(i*.1);
 const original=clip.slice(),trimmed=prepareAsrSpeech(clip,rate);
 assert.ok(trimmed&&trimmed.length<clip.length);
 // Find the original retained voiced samples, without allowing a changed waveform.
 assert.ok(trimmed.includes(clip[rate+10]));
 assert.ok(trimmed.includes(clip[Math.round(rate*2.5)+10]));
 assert.ok(trimmed.some((v,i)=>v===0&&i>rate*.7&&i<rate*1.1));
 assert.deepEqual(clip,original);
});
test('reject digital silence and invalid samples',()=>{
 assert.equal(prepareAsrSpeech(new Float32Array(16000),16000),null);
 const bad=new Float32Array(16000);bad[42]=NaN;
 assert.equal(prepareAsrSpeech(bad,16000),null);
});
test('reviewed reply targets do not silently rewrite unexpected recognized text',()=>{
 assert.equal(callToneTarget('我很好，谢谢！').syllables.length,5);
 assert.equal(callToneTarget('我很好谢谢爷爷'),null);
 assert.equal(callToneTarget('我很好谢谢爷爷',{fallback:true}).rawOnly,true);
});
test('isolated call keeps original recording for tone pass and loads new speech module',()=>{
 const core=readFileSync(new URL('../assets/panda-hsk2-preview-core-dec11-test.mjs',import.meta.url),'utf8');
 const html=readFileSync(new URL('../panda-go-tone-dec11-test.html',import.meta.url),'utf8');
 assert.match(core,/panda-ai-beginner-speech-dec11-test\.mjs/);
 assert.match(core,/fromSamples\(recording,target\?\.syllables/);
 assert.match(html,/panda-hsk2-preview-core-dec11-test\.mjs\?v=4/);
});
