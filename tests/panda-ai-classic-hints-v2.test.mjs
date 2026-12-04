import test from 'node:test';
import assert from 'node:assert/strict';
import {CLASSIC_HINTS,classicHintsFor,matchClassicHint,withClassicStudentPractice} from '../assets/panda-ai-classic-hints-v2.mjs';
import {dailyQuestions,checkDayAnswer} from '../assets/panda-hsk2-day-coach-v1.mjs';
import {GREETINGS} from '../assets/panda-live-greetings.mjs';
import {PILOT_LINES} from '../assets/panda-voice-pilot-engine.mjs';
import {createCallRinger} from '../assets/panda-ai-call-ringer-v1.mjs';
test('all eleven supported prompts have six distinct fully translated graded examples',()=>{
 assert.equal(Object.keys(CLASSIC_HINTS).length,12);
 for(const [question,rows] of Object.entries(CLASSIC_HINTS)){
  if(question==='你是学生吗'){assert.equal(rows.length,1);assert.equal(rows[0].level,'Простой');assert.equal(rows[0].zh,'我是学生。');continue;}
  assert.equal(rows.length,6);assert.equal(new Set(rows.map(r=>r.zh)).size,6);
  assert.deepEqual(rows.map(r=>r.level),['Простой','Простой','Средний','Средний','Сложный','Сложный']);
  for(const row of rows){assert.match(row.zh,/\p{Script=Han}/u);assert.match(row.py,/[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]/u);assert.match(row.ru,/\p{Script=Cyrillic}/u)}
 }
});
for(const [i,q] of dailyQuestions(2).entries())test('day examples accepted by existing coach: '+q.hanzi,()=>{
 for(const r of classicHintsFor(q.hanzi))assert.ok(checkDayAnswer(r.zh,i,2).ok,r.zh);
});
test('HSK1 examples are matched only to their own current question',()=>{
 for(const q of [...PILOT_LINES,...GREETINGS]){
  const rows=classicHintsFor(q.panda);assert.equal(rows.length,6);
  for(const r of rows)assert.equal(matchClassicHint(q.panda,r.zh)?.zh,r.zh);
 }
 assert.equal(matchClassicHint('你好吗？','你好！'),null);
 assert.equal(matchClassicHint('早上好！','晚上好！'),null);
 assert.deepEqual(classicHintsFor('未知问题？'),[]);
});
test('ringer stops vibration and does not create sound context if disabled',()=>{
 const patterns=[];
 const r=createCallRinger({soundEnabled:()=>false,AudioContextClass:class{constructor(){throw Error('disabled')}},vibrate:p=>patterns.push(p)});
 try{r.start();assert.equal(r.isActive(),true);assert.ok(patterns.some(Array.isArray))}
 finally{r.stop()}
 assert.equal(r.isActive(),false);assert.equal(patterns.at(-1),0);
});

import {CLASSIC_HINT_AUDIO,lookupClassicHintAudio} from '../assets/panda-ai-call-hint-audio-v1.mjs';
import {lookupApprovedPandaVoice} from '../assets/panda-approved-voice-registry-v516.mjs';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import vm from 'node:vm';
test('37 exact imported Xiaoxiao clips, matching Git blob checksums and non-empty audio',()=>{
 const plan=JSON.parse(readFileSync(new URL('../assets/panda-ai-call-hint-voice-20261204/recording-plan.json',import.meta.url),'utf8'));
 assert.equal(CLASSIC_HINT_AUDIO.length,37);
 for(const c of plan.clips){const clip=lookupClassicHintAudio(c.zh);assert.equal(clip?.src,c.src);const bytes=readFileSync(new URL('../'+clip.src.slice(2),import.meta.url));assert.ok(bytes.length>1000);assert.equal(createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex'),c.git_blob_sha);}
});
test('every example in all eleven classic call prompt groups has exact audio',()=>{
 const ctx={window:{}};vm.runInNewContext(readFileSync(new URL('../assets/hsk2-lesson1-voice-v459.js',import.meta.url),'utf8'),ctx);
 const previous=globalThis.PandaGoHSK2Lesson1NativeAudioV459;globalThis.PandaGoHSK2Lesson1NativeAudioV459=ctx.window.PandaGoHSK2Lesson1NativeAudioV459;
 try{let count=0;for(const [q,rows] of Object.entries(CLASSIC_HINTS)){for(const r of rows){const clip=lookupClassicHintAudio(r.zh)||lookupApprovedPandaVoice(r.zh);assert.ok(clip?.src,q+': '+r.zh);count++;}}assert.equal(count,67);}finally{if(previous===undefined)delete globalThis.PandaGoHSK2Lesson1NativeAudioV459;else globalThis.PandaGoHSK2Lesson1NativeAudioV459=previous;}
});

import {verifyAnswerFor} from '../assets/panda-voice-pilot-engine.mjs';
test('lesson one call appends the student role-play and uses the exact existing Xiaoxiao hint',()=>{
 const c=withClassicStudentPractice({id:1,lines:PILOT_LINES});const n=c.lines.length-1;
 assert.equal(n,PILOT_LINES.length);assert.equal(c.lines[n].panda,'你是学生吗？');
 assert.ok(verifyAnswerFor(c.lines,n,'我是学生。').ok);assert.equal(verifyAnswerFor(c.lines,n,'我学生').ok,false);assert.equal(verifyAnswerFor(c.lines,n,'学生').ok,false);
 assert.equal(matchClassicHint('你是学生吗？','我是学生。')?.zh,'我是学生。');
 const q=lookupApprovedPandaVoice('你是学生吗？');assert.ok(q?.src);
 const clip=lookupClassicHintAudio('我是学生。');assert.equal(clip.src,'./assets/lesson1-xiaoxiao-v260/woshixuesheng.mp3');
 const bytes=readFileSync(new URL('../'+clip.src.slice(2),import.meta.url));assert.equal(createHash('sha256').update(bytes).digest('hex'),'7514ec17a051415644b73b65d12011905ebfcb1fa3ce7f5c66af12196203c1ee');
});

import {callToneTarget,callToneResult,callToneGuide,prepareCallToneAudio} from '../assets/panda-ai-call-tone-targets-v1.mjs';
import {analyzePrompt} from '../assets/panda-tone-validator-v6.mjs';
import {createCallToneCapture} from '../assets/panda-ai-call-tone-capture-v1.mjs';
test('HSK1 tone pilot has the original reviewed phrases and four greetings, including sandhi and neutral tone',()=>{
 assert.deepEqual(callToneTarget('你好！').syllables.map(x=>x.expected),[2,3]);
 assert.deepEqual(callToneTarget('我很好。').syllables.map(x=>x.expected),[null,2,3]);
 assert.deepEqual(callToneTarget('我是学生。').syllables.map(x=>x.expected),[3,4,2,0]);
 assert.deepEqual(callToneTarget('中午好').syllables.map(x=>x.expected),[1,2,3]);
 assert.deepEqual(callToneTarget('下午好').syllables.map(x=>x.expected),[4,2,3]);
 assert.ok(callToneTarget('早上好')&&callToneTarget('晚上好'));
 assert.equal(callToneTarget('我爱你'),null);
});
test('V6 call diagnostics never award a grade, including silence and approximate boundaries',()=>{
 const t=callToneTarget('你好');const a=analyzePrompt({sampleRate:16000,getChannelData:()=>new Float32Array(16000)},['你','好']);
 const result=callToneResult(t,a);assert.equal(result.status,'unavailable');assert.equal(result.grade,null);assert.equal(result.canAffectProgress,false);
 const candidate=callToneResult(t,{status:'candidate',syllables:[{token:'你',contour:{shape:[-2,-1,0,1,2]}},{token:'好',contour:null}]});
 assert.equal(candidate.status,'measured');assert.equal(candidate.boundaries,'estimated');assert.equal(candidate.grade,null);assert.equal(candidate.syllables[1].shape,null);
});
test('disabled tone capture cannot request the microphone or grade an answer',async()=>{
 const c=createCallToneCapture();assert.equal(c.setEnabled(false),false);assert.equal(await c.begin(),false);assert.equal(c.snapshot().grade,null);assert.equal(c.hasCapture(),false);
});

test('tone guides represent sandhi and context without inventing measured pitch or grades',()=>{
 const target=callToneTarget('你好'),r=callToneResult(target,{status:'candidate',points:[{},{}],syllables:[{token:'你',contour:{shape:[-2,-1,0,1,2]}},{token:'好',contour:null}]});
 assert.deepEqual(r.syllables[0].guide,[-3,-2,0,2,3]);assert.equal(r.syllables[0].lexical,3);assert.equal(r.syllables[0].expected,2);assert.equal(r.syllables[1].shape,null);assert.equal(r.syllables[0].grade,null);assert.equal(r.voicedFrames,2);
 assert.equal(callToneGuide(callToneTarget('我很好').syllables[0],0,3),null);
 assert.equal(callToneGuide(callToneTarget('我是学生').syllables[3],3,4),null);
 const silent=callToneResult(target,{status:'insufficient-signal',points:[],syllables:[]});assert.equal(silent.reason,'insufficient-signal');assert.ok(silent.syllables.every(s=>s.shape===null));
});

test('quiet call recording gain is bounded and does not invent a signal',()=>{
 const silent=new Float32Array(16000);assert.equal(prepareCallToneAudio(silent).gain,1);
 const quiet=Float32Array.from([0,.015,-.015,0]);const adjusted=prepareCallToneAudio(quiet);assert.ok(adjusted.gain>7&&adjusted.gain<9);assert.ok(Math.abs(adjusted.samples[1]-.12)<1e-6);assert.ok(Math.abs(adjusted.samples[2]+.12)<1e-6);assert.ok(Math.abs(quiet[1]-.015)<1e-6);assert.equal(prepareCallToneAudio(Float32Array.from([0,.0001])).gain,1);
});

import {createToneEndpoint,trimToneMargins} from '../assets/panda-tone-endpoint-v1.mjs';
test('one-mic endpoint waits for real speech, then ends after a pause',()=>{
 const endpoint=createToneEndpoint();for(let t=0;t<1000;t+=50)assert.equal(endpoint(.0001,t),false);
 for(let t=1000;t<=1500;t+=50)assert.equal(endpoint(.02,t),false);
 for(let t=1550;t<2350;t+=50)assert.equal(endpoint(.0001,t),false);
 assert.equal(endpoint(.0001,2350),true);assert.equal(endpoint(.0001,2400),false);
 const quiet=createToneEndpoint();for(let t=0;t<10000;t+=50)assert.equal(quiet(.0001,t),false);
});
test('local ASR trims only external silent margins',()=>{
 const input=new Float32Array(16000*6);for(let i=16000;i<32000;i++)input[i]=Math.sin(i*.05)*.1;const output=trimToneMargins(input,16000);
 assert.ok(output.length>=16000&&output.length<29000);assert.equal(trimToneMargins(new Float32Array(1600),16000).length,1600);
});

import {toneGrammar,chooseContextCandidate,prepareLocalASR} from '../assets/panda-tone-local-asr-v1.mjs';
test('contextual ASR disagreement stays a candidate, not an accepted answer',()=>{
 assert.ok(toneGrammar(['我很好']).includes('[unk]'));assert.ok(toneGrammar(['我很好']).includes('我 很 好'));
 assert.equal(chooseContextCandidate({text:'我着'},{text:'我很好',confidence:.5},['我很好']),null);
 assert.equal(chooseContextCandidate({text:'我着'},{text:'不对',confidence:.9},['我很好']),null);
 assert.deepEqual(chooseContextCandidate({text:'我着'},{text:'我 很 好',confidence:.9},['我很好']),{text:'我很好',confidence:.9});
 assert.equal(chooseContextCandidate({text:'你好'},{text:'你 好',confidence:.9},['你好']),null);
 assert.equal(prepareLocalASR(new Float32Array(16000),16000).length,24000);
});

test('all classic HSK1 call suggestions have complete tone guides and contextual ASR alternatives',()=>{
 for(const q of ['你好','早上好','中午好','下午好','晚上好','你好吗','你是学生吗']){
  for(const hint of classicHintsFor(q)){
   const target=callToneTarget(hint.zh);
   assert.ok(target, hint.zh);
   assert.equal(target.syllables.length,Array.from(target.zh).length);
   assert.ok(target.syllables.every(s=>Number.isInteger(s.lexical)&&s.lexical>=0&&s.lexical<=4));
   assert.ok(toneGrammar([hint.zh]).length>1,hint.zh);
   assert.equal(callToneResult(target,{status:'insufficient-signal',points:[],syllables:[]}).grade,null);
  }
 }
});

 test('adaptive endpoint stops with moderate background noise but preserves a slow learner pause',()=>{
 const noisy=createToneEndpoint();for(let t=0;t<=500;t+=50)assert.equal(noisy(.09,t),false);
 for(let t=550;t<1350;t+=50)assert.equal(noisy(.006,t),false);
 assert.equal(noisy(.006,1350),true);
 const slow=createToneEndpoint();for(let t=0;t<=250;t+=50)assert.equal(slow(.05,t),false);
 for(let t=300;t<=850;t+=50)assert.equal(slow(.001,t),false);
 for(let t=900;t<=1150;t+=50)assert.equal(slow(.02,t),false);
 for(let t=1200;t<2000;t+=50)assert.equal(slow(.001,t),false);
 assert.equal(slow(.001,2000),true);
 });

import {wordPitch} from '../assets/panda-pitch-v5-fusion.mjs';
test('parallel pitch precomputation preserves the exact V6 contour and boundaries',()=>{
 const sampleRate=16000,samples=Float32Array.from({length:16000},(_,i)=>i<500||i>15500?0:.1*Math.sin(2*Math.PI*180*i/sampleRate));
 const buffer={sampleRate,getChannelData:()=>samples};const tokens=['你','好'];
 assert.deepEqual(analyzePrompt(buffer,tokens,{precomputedPitch:wordPitch(buffer)}),analyzePrompt(buffer,tokens));
});

import {needsContextRetry,isKnownTonePhrase} from '../assets/panda-tone-local-asr-v1.mjs';
test('recognized known phrase receives tone graph without redundant contextual decoding',()=>{
 const allowed=['下午好'];
 assert.equal(needsContextRetry({text:'我很好',confidence:.9},allowed,isKnownTonePhrase),false);
 assert.equal(needsContextRetry({text:'我很好',confidence:.5},allowed,isKnownTonePhrase),true);
 assert.equal(needsContextRetry({text:'未知',confidence:.9},allowed,isKnownTonePhrase),true);
 assert.equal(needsContextRetry({text:'下午好',confidence:.3},allowed,isKnownTonePhrase),false);
});

test('tone vocabulary covers every curated curriculum word, lesson example and all 67 call hints',()=>{
 const source=readFileSync(new URL('../assets/hsk1-foundations-data-v152.js',import.meta.url),'utf8');
 const ctx={window:{}};vm.runInNewContext(source,ctx);
 const entries=ctx.window.PANDA_HSK1_FOUNDATIONS.flatMap(t=>[
  ...t.words.map(w=>w[0]),...t.rules.map(r=>r[2]),...t.dialogue.map(r=>r[1]),...t.builds.map(b=>b.target.join('')),t.speech.hz,...t.listen.items.map(i=>i[0])
 ]);
 for(const zh of [...entries,...Object.values(CLASSIC_HINTS).flatMap(rows=>rows.map(r=>r.zh))]){
  const target=callToneTarget(zh);assert.ok(target,zh);
  assert.equal(target.syllables.length,Array.from(target.zh).length,zh);
  assert.ok(target.syllables.every(s=>Number.isInteger(s.lexical)&&s.lexical>=0&&s.lexical<=4),zh);
 }
 assert.deepEqual(callToneTarget('学生').syllables.map(s=>s.expected),[2,0]);
 assert.deepEqual(callToneTarget('不是').syllables.map(s=>s.expected),[2,4]);
 assert.deepEqual(callToneTarget('我叫小明').syllables.map(s=>s.expected),[3,4,3,2]);
 assert.deepEqual(callToneTarget('十一月').syllables.map(s=>s.expected),[2,1,4]);
 assert.equal(callToneTarget('未知词汇'),null);
});
