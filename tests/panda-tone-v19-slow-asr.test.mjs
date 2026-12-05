import test from 'node:test';
import assert from 'node:assert/strict';
import {createLocalChineseStream,transcribeLocalChinese,disposeLocalChinese,readASRWordTimes} from '../assets/panda-tone-local-asr-v1.mjs';

let created=0;
class SlowRecognizer{
 constructor(){created++;this.handlers={};this.removed=false}
 on(name,callback){this.handlers[name]=callback}
 setWords(){}
 acceptWaveformFloat(){setTimeout(()=>{if(!this.removed)this.handlers.partialresult?.({result:{partial:'早上'}})},2500)}
 retrieveFinalResult(){queueMicrotask(()=>{if(!this.removed)this.handlers.result?.({result:{text:'早上 好',result:[{conf:.96}]}})})}
 remove(){this.removed=true}
}
class Model{
 constructor(){this.KaldiRecognizer=SlowRecognizer}
 on(name,callback){if(name==='load')queueMicrotask(()=>callback({result:true}))}
 terminate(){}
}
const samples=new Float32Array(16000).fill(.05);
test('V19 slow recognizer: streaming and independent batch fallback',async()=>{
 globalThis.Vosk={Model};
 try{
  const stream=createLocalChineseStream();
  stream.push(samples,16000);
  const primary=await transcribeLocalChinese(samples,16000,{allowed:['早上好'],streamedPrimary:stream.finish()});
  assert.equal(primary.text,'早上好');
  assert.equal(primary.timing.streaming,true);
  assert.equal(created,1,'Slow but valid stream must not be discarded');
  const batch=await transcribeLocalChinese(samples,16000,{allowed:['早上好'],streamedPrimary:new Promise(r=>setTimeout(()=>r(null),1500))});
  assert.equal(batch.text,'早上好');
  assert.equal(batch.timing.streaming,false);
  assert.equal(created,2,'Batch must receive its own time budget after the delayed stream');
 }finally{disposeLocalChinese();delete globalThis.Vosk}
});

test('Research timestamps preserve word boundaries and remove batch padding',()=>{
 const rows=readASRWordTimes([{word:'我',start:.375,end:.625,conf:.9},{word:'是',start:.625,end:.875,conf:.8},{word:'学生',start:.875,end:1.375,conf:.95}],{offset:.25,duration:1});
 assert.deepEqual(rows,[{word:'我',start:.125,end:.375,confidence:.9},{word:'是',start:.375,end:.625,confidence:.8},{word:'学生',start:.625,end:1,confidence:.95}]);
 assert.equal(rows.length,3,'Word timings cannot silently become four syllable timings');
 for(const words of [[{word:'是',start:.5,end:.4}],[{word:'是',start:NaN,end:1}],[{word:'是',start:.5,end:1},{word:'学',start:.75,end:1.25}],[{word:'是',start:2,end:3}]])assert.deepEqual(readASRWordTimes(words,{offset:.25,duration:1}),[]);
});

test('V21 research: exact text, confidence and non-overlapping word boundaries are required',async()=>{
 const {analyzeWordConstrainedPrompt}=await import('../assets/panda-tone-validator-v6.mjs');
 const rate=16000;
 const signal=Float32Array.from({length:rate},(_,i)=>.08*Math.sin(2*Math.PI*180*i/rate));
 const buffer={sampleRate:rate,getChannelData:()=>signal};
 const points=Array.from({length:98},(_,i)=>({t:(i+1)/100,hz:180,y:0}));
 const tokens=Array.from('我是学生');
 const words=[{word:'我',start:0,end:.25,confidence:.95},{word:'是',start:.25,end:.5,confidence:.95},{word:'学生',start:.5,end:1,confidence:.95}];
 const result=analyzeWordConstrainedPrompt(buffer,tokens,words,{precomputedPitch:points});
 assert.equal(result.status,'candidate');
 assert.equal(result.grade,null);
 assert.equal(result.syllables.length,4);
 assert.equal(result.syllables[0].end,.25);
 assert.equal(result.syllables[1].start,.25);
 assert.equal(result.syllables[1].end,.5);
 assert.equal(result.syllables[2].start,.5);
 assert.equal(result.syllables[2].end,result.syllables[3].start);
 assert.ok(result.syllables.every(s=>s.contour));
 for(const invalid of [
  [{...words[0],confidence:.84},...words.slice(1)],
  [{...words[0],word:'你'},...words.slice(1)],
  [words[0],{...words[1],start:.2},words[2]],
  [...words.slice(0,2),{...words[2],end:1.2}],
  [words[0],{...words[1],end:.28},words[2]]
 ]){
  const rejected=analyzeWordConstrainedPrompt(buffer,tokens,invalid,{precomputedPitch:points});
  assert.notEqual(rejected.status,'candidate');
  assert.equal(rejected.grade,null);
  assert.deepEqual(rejected.syllables,[]);
 }
 const noPitch=analyzeWordConstrainedPrompt(buffer,tokens,words,{precomputedPitch:[]});
 assert.ok(noPitch.syllables.every(s=>s.contour===null),'No pitch evidence must never create a contour');
 const silence=analyzeWordConstrainedPrompt({sampleRate:rate,getChannelData:()=>new Float32Array(rate)},tokens,words,{precomputedPitch:[]});
 assert.equal(silence.status,'insufficient-signal');
});

test('V22 partial evidence never becomes a grade or fabricates a contour',async()=>{
 const {partialVoicedEvidence}=await import('../assets/panda-tone-validator-v6.mjs');
 const points=Array.from({length:8},(_,i)=>({t:.1+i*.01,hz:180-i*5}));
 const sample={status:'candidate',points,syllables:[{token:'是',start:0,end:.23,contour:null}]};
 const [fragment]=partialVoicedEvidence(sample);
 assert.equal(fragment.status,'partial-voiced-fragment');
 assert.equal(fragment.grade,null);
 assert.equal(fragment.canAffectProgress,false);
 assert.equal(fragment.points.length,8);
 assert.deepEqual(fragment.points,points);
 assert.equal(sample.syllables[0].contour,null);
 assert.deepEqual(partialVoicedEvidence({...sample,points:[]}),[null]);
 assert.deepEqual(partialVoicedEvidence({...sample,points:points.slice(0,7)}),[null]);
 assert.deepEqual(partialVoicedEvidence({...sample,points:points.map((p,i)=>({...p,break:i===4}))}),[null]);
 assert.deepEqual(partialVoicedEvidence({...sample,syllables:[{...sample.syllables[0],contour:{shape:[0,1,2]}}]}),[null]);
});

test('V27 streaming normalization preserves raw microphone PCM and bounds gain',async()=>{
 const {createStreamingASRGain}=await import('../assets/panda-tone-local-asr-v1.mjs');
 const normalize=createStreamingASRGain();
 const input=Float32Array.from({length:4096},(_,i)=>.04*Math.sin(i*.08));
 const original=Float32Array.from(input);
 const output=normalize(input);
 assert.deepEqual(input,original);
 assert.ok(Math.max(...output)>.119&&Math.max(...output)<=.121);
 assert.ok(normalize(new Float32Array(4096)).every(x=>x===0));
 const loud=Float32Array.from([-.7,.7,.1]);
 assert.deepEqual(normalize(loud),loud);
 const tiny=createStreamingASRGain()(Float32Array.from([.0001,-.0001]));
 assert.ok(Math.abs(tiny[0]-.0001)<1e-8);
});
test('V27 quiet streamed PCM is amplified before it reaches the recognizer',async()=>{
 const {createLocalChineseStream,disposeLocalChinese}=await import('../assets/panda-tone-local-asr-v1.mjs');
 let observed=0;
 class Recorder{
  constructor(){this.handlers={}}
  on(n,cb){this.handlers[n]=cb}
  setWords(){}
  acceptWaveformFloat(s){observed=Math.max(observed,...s.map(Math.abs));queueMicrotask(()=>this.handlers.partialresult?.({result:{partial:'早上'}}))}
  retrieveFinalResult(){queueMicrotask(()=>this.handlers.result?.({result:{text:'早上 好',result:[{conf:.95}]}}))}
  remove(){}
 }
 globalThis.Vosk={Model:class{constructor(){this.KaldiRecognizer=Recorder}on(n,cb){if(n==='load')queueMicrotask(()=>cb({result:true}))}terminate(){}}};
 try{const stream=createLocalChineseStream();stream.push(Float32Array.from({length:4096},(_,i)=>.04*Math.sin(i*.08)),16000);const result=await stream.finish();assert.equal(result.text,'早上好');assert.ok(observed>.119&&observed<=.121);assert.ok(result.peak<.041,'raw diagnostics must not report amplified peak');}finally{disposeLocalChinese();delete globalThis.Vosk}
});

test('V28 slow worker: coalesce backlog, retain all PCM, finalize only after all acknowledgements',async()=>{
 const {createLocalChineseStream,disposeLocalChinese}=await import('../assets/panda-tone-local-asr-v1.mjs');
 let messages=0,frames=0,inFlight=0,maxInFlight=0,finalized=false;
 let first;const started=new Promise(resolve=>{first=resolve});
 class Recorder{
  constructor(){this.handlers={}}
  on(n,cb){this.handlers[n]=cb}
  setWords(){}
  acceptWaveformFloat(s){
   messages++;frames+=s.length;inFlight++;maxInFlight=Math.max(maxInFlight,inFlight);first();
   setTimeout(()=>{inFlight--;this.handlers.partialresult?.({result:{partial:'早上'}})},40);
  }
  retrieveFinalResult(){assert.equal(inFlight,0);assert.equal(frames,4096*6);finalized=true;queueMicrotask(()=>this.handlers.result?.({result:{text:'早上 好',result:[{conf:.95}]}}))}
  remove(){}
 }
 globalThis.Vosk={Model:class{constructor(){this.KaldiRecognizer=Recorder}on(n,cb){if(n==='load')queueMicrotask(()=>cb({result:true}))}terminate(){}}};
 try{
  const stream=createLocalChineseStream();const pcm=Float32Array.from({length:4096},(_,i)=>.04*Math.sin(i*.08));
  stream.push(pcm,16000);await started;
  for(let i=0;i<5;i++)stream.push(pcm,16000);
  const result=await stream.finish();
  assert.equal(result.text,'早上好');assert.equal(messages,2);assert.equal(maxInFlight,1);assert.equal(finalized,true);
 }finally{disposeLocalChinese();delete globalThis.Vosk}
});

test('V29 preserves short observed fragments and real gaps without a tone verdict',async()=>{
 const {partialVoicedEvidenceV29}=await import('../assets/panda-tone-validator-v6.mjs');
 const run=(start,n,hz=180)=>Array.from({length:n},(_,i)=>({t:start+i*.01,hz:hz+i,break:i===0}));
 const points=[...run(.05,5),...run(.18,5,190)];
 const analysis={status:'candidate',points,syllables:[{token:'学',start:0,end:.3,contour:null}]};
 const [fragment]=partialVoicedEvidenceV29(analysis);
 assert.equal(fragment.status,'partial-voiced-fragment');
 assert.equal(fragment.points.length,10);
 assert.deepEqual(fragment.points.filter(p=>p.break).map(p=>p.t),[.05,.18]);
 assert.deepEqual(fragment.points.map(p=>[p.t,p.hz]),points.map(p=>[p.t,p.hz]));
 assert.ok(Math.abs(fragment.coverage-.08/.3)<1e-8);
 assert.equal(fragment.grade,null);
 assert.equal(fragment.canAffectProgress,false);
 assert.deepEqual(partialVoicedEvidenceV29({...analysis,points:run(.05,4)}),[null]);
 assert.deepEqual(partialVoicedEvidenceV29({...analysis,points:[]}),[null]);
 assert.deepEqual(partialVoicedEvidenceV29({...analysis,syllables:[{...analysis.syllables[0],contour:{shape:[0,1,2,3,4]}}]}),[null]);
});

test('V30 proposes a detached noise tail only when there is sufficient preceding pitch evidence',async()=>{
 const {analyzePrompt,analyzeDetachedTailPrompt,analyzeCallPromptV30}=await import('../assets/panda-tone-validator-v6.mjs');
 const rate=16000,tokens=Array.from('早上好');
 const samples=new Float32Array(rate*2);
 let seed=123456;
 for(let i=0;i<samples.length;i++){
  const t=i/rate;
  if((t>=.1&&t<.35)||(t>=.4&&t<.65)||(t>=.7&&t<.95))samples[i]=.08*Math.sin(2*Math.PI*180*t);
  if(t>=1.35&&t<1.85){seed=(Math.imul(seed,1664525)+1013904223)>>>0;samples[i]=.1*(seed/4294967296-.5);}
 }
 const original=Float32Array.from(samples);
 const points=[.1,.4,.7].flatMap(start=>Array.from({length:23},(_,i)=>({t:start+.01+i*.01,hz:180})));
 const buffer={sampleRate:rate,getChannelData:()=>samples};
 const base=analyzePrompt(buffer,tokens,{precomputedPitch:points});
 const result=analyzeDetachedTailPrompt(buffer,tokens,{precomputedPitch:points});
 assert.equal(base.status,'candidate');
 assert.equal(result.tailExcluded,true);
 assert.ok(Math.abs(result.proposedEnd-.95)<.021);
 assert.ok(result.originalEnd>1.8);
 assert.equal(result.syllables.length,3);
 assert.ok(result.syllables.every(s=>s.contour));
 assert.strictEqual(result.points,points);
 assert.deepEqual(samples,original);
 assert.equal(result.grade,null);
 assert.equal(result.canAffectProgress,false);
 const selected=analyzeCallPromptV30(buffer,tokens,{precomputedPitch:points});
 assert.equal(selected.syllables.filter(s=>s.contour).length,3);
 assert.equal(selected.boundarySource,'detached-tail-estimated');
 assert.equal(selected.grade,null);
 assert.equal(selected.canAffectProgress,false);
 assert.deepEqual(samples,original);
 const late=[...points,...Array.from({length:20},(_,i)=>({t:1.4+i*.01,hz:150}))];
 assert.equal(analyzeDetachedTailPrompt(buffer,tokens,{precomputedPitch:late}).tailExcluded,false);
 assert.deepEqual(analyzeCallPromptV30(buffer,tokens,{precomputedPitch:late}),analyzePrompt(buffer,tokens,{precomputedPitch:late}));
 assert.equal(analyzeDetachedTailPrompt(buffer,tokens,{precomputedPitch:points.slice(0,10)}).tailExcluded,false);
 const noTail=Float32Array.from(samples,(v,i)=>i>=rate*1.1?0:v);
 assert.equal(analyzeDetachedTailPrompt({sampleRate:rate,getChannelData:()=>noTail},tokens,{precomputedPitch:points}).tailExcluded,false);
 const cleanBuffer={sampleRate:rate,getChannelData:()=>noTail};
 assert.deepEqual(analyzeCallPromptV30(cleanBuffer,tokens,{precomputedPitch:points}),analyzePrompt(cleanBuffer,tokens,{precomputedPitch:points}));
});

test('V31 diagnostic counts actual measured points and retains missing/partial distinction',async()=>{
 const {describeToneEvidence}=await import('../assets/panda-tone-validator-v6.mjs');
 const points=[...Array.from({length:5},(_,i)=>({t:.05+.01*i,hz:180})),...Array.from({length:9},(_,i)=>({t:.31+.01*i,hz:200}))];
 const a={status:'candidate',boundarySource:'detached-tail-estimated',tailExcluded:true,originalEnd:1.5,proposedEnd:.9,points,syllables:[{token:'早',start:0,end:.3,contour:null},{token:'上',start:.3,end:.6,contour:{shape:[0,0,0,0,0]}},{token:'好',start:.6,end:.9,contour:null}]};
 const e=describeToneEvidence(a);
 assert.equal(e.frames,14);
 assert.deepEqual(e.syllables.map(s=>[s.token,s.frames,s.spanMs,s.state]),[['早',5,40,'partial'],['上',9,80,'full'],['好',0,0,'missing']]);
 assert.equal(e.originalEndMs,1500);
 assert.equal(e.proposedEndMs,900);
 assert.equal(e.tailExcluded,true);
 assert.equal(e.syllables[0].maxGapMs,10);
 assert.deepEqual(describeToneEvidence({status:'unavailable'}).syllables,[]);
});

test('V33 fixed student reply suggestion is not a recognition or acceptance',async()=>{
 const {suggestFixedReplyFromSuffix}=await import('../assets/panda-tone-local-asr-v1.mjs');
 const allowed=['我是学生。'];
 for(const text of ['只学生','学生','是学生','我学生'])assert.deepEqual(suggestFixedReplyFromSuffix({text},allowed),{text:'我是学生',confidence:null,source:'fixed-reply-suffix'});
 for(const text of ['我不是学生','你是学生','他是学生','学生吗','医生','我是学生',''])assert.equal(suggestFixedReplyFromSuffix({text},allowed),null);
 assert.equal(suggestFixedReplyFromSuffix({text:'只学生'},['我是学生','我不是学生']),null);
 assert.equal(suggestFixedReplyFromSuffix({text:'只学生'},[]),null);
});
