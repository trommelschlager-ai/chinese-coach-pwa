import test from 'node:test';
import assert from 'node:assert/strict';
import {measure,callYinPitch} from '../assets/panda-go-tone-compare-yin-v1.worker.mjs';
const rate=16000;
function clip(shape,duration=.8){const out=new Float32Array(Math.floor(rate*duration));let phase=0;for(let i=0;i<out.length;i++){const t=i/rate;phase+=2*Math.PI*shape(t)/rate;out[i]=.17*(Math.sin(phase)+.23*Math.sin(2*phase))*Math.min(1,t/.025,(duration-t)/.025);}return out;}
test('lesson pilot measures four acoustic contours, with no grade',()=>{for(const [type,fn] of [['level',t=>180],['rise',t=>110+130*t],['dip',t=>110+800*(t-.4)**2],['fall',t=>240-150*t]]){const r=measure(clip(fn),rate,1);assert(r.pitch.length>40);assert.equal(r.parts.length,1);const y=r.pitch.map(x=>x[1]);if(type==='level')assert(Math.max(...y)-Math.min(...y)<1);if(type==='rise')assert(y.at(-1)-y[0]>3);if(type==='fall')assert(y[0]-y.at(-1)>3);if(type==='dip')assert(y[0]-Math.min(...y)>2&&y.at(-1)-Math.min(...y)>2);assert.equal(r.grade,undefined);}});
test('lesson pilot never invents two syllables in a continuous recording',()=>{const x=clip(t=>180);const one=measure(x,rate,1),two=measure(x,rate,2);assert.deepEqual(one.pitch,two.pitch);assert.equal(two.parts,null);});
test('lesson pilot preserves internal pauses and can show two separate voiced runs',()=>{const x=clip(t=>180);x.fill(0,Math.floor(.29*rate),Math.floor(.51*rate));const r=measure(x,rate,2);assert.equal(r.parts.length,2);assert(r.pitch.some((p,i)=>i>0&&p[2]&&p[0]-r.pitch[i-1][0]>.1));});
test('lesson pilot rejects silence and invalid audio',()=>{assert.equal(measure(new Float32Array(rate),rate,1).reason,'quiet');const x=clip(t=>180);x[42]=NaN;assert.equal(measure(x,rate,1).reason,'invalid');});


/* Course-reference diagnostic only: these are approved playback clips, not an
   independently labelled learner corpus. No tone grade is inferred from F0. */
import {execFileSync} from 'node:child_process';
const courseClips=[
 ['妈','ma1.mp3',1],['麻','ma2.mp3',1],['马','ma3.mp3',1],['骂','ma4.mp3',1],
 ['我','wo-context-rate12-v1.mp3',1],['是','shi.mp3',1],['你','ni.mp3',1],
 ['你好','nihao.mp3',2],['学生','xuesheng.mp3',2],['我是学生','woshixuesheng.mp3',4]
];
const root=new URL('../assets/lesson1-xiaoxiao-v260/',import.meta.url);
function decodeCourseClip(name){
 const bytes=execFileSync('ffmpeg',['-nostdin','-v','error','-i',decodeURIComponent(new URL(name,root).pathname),'-ac','1','-ar','16000','-f','f32le','pipe:1'],{maxBuffer:4*1024*1024});
 assert.equal(bytes.length%4,0);
 const values=new Float32Array(bytes.length/4);
 for(let i=0;i<values.length;i++)values[i]=bytes.readFloatLE(i*4);
 return values;
}
const rounded=n=>Number(n.toFixed(2));
for(const [text,name,count] of courseClips){
 test('course audio diagnostic: '+text, t=>{
  const x=decodeCourseClip(name),result=measure(x,rate,count);
  assert(result.pitch?.length>1,'No measurable pitch: '+result.reason);
  assert(result.pitch.every(p=>p.slice(0,2).every(Number.isFinite)));
  assert(result.pitch.every((p,i)=>i===0||p[0]>result.pitch[i-1][0]));
  assert.equal(result.grade,undefined);
  if(result.parts)assert.equal(result.parts.length,count);
  const y=result.pitch.map(p=>p[1]);
  t.diagnostic(JSON.stringify({text,file:name,duration:rounded(x.length/rate),frames:y.length,
    start:rounded(y[0]),end:rounded(y.at(-1)),low:rounded(Math.min(...y)),high:rounded(Math.max(...y)),
    gaps:result.pitch.filter(p=>p[2]).length,parts:result.parts?.length??null}));
  // A quieter copy must still be measurable; pitch shape should not depend on volume.
  const quieter=measure(Float32Array.from(x,v=>v*.5),rate,count);
  assert(quieter.pitch?.length>1,'Quieter copy: '+quieter.reason);
  assert.equal(quieter.grade,undefined);
 });
}


/* Independent acoustic diagnostic against Praat autocorrelation. Matching pitch
   frames do not establish correct Mandarin tones or syllable boundaries. */
const praatPython = [
 'import sys,json,numpy as np,parselmouth',
 'x=np.frombuffer(sys.stdin.buffer.read(),dtype="<f4").astype(np.float64)',
 'sound=parselmouth.Sound(x,sampling_frequency=16000)',
 'pitch=sound.to_pitch_ac(time_step=0.01,pitch_floor=65,pitch_ceiling=550)',
 'print(json.dumps([[float(t),float(f)] for t,f in zip(pitch.xs(),pitch.selected_array["frequency"]) if f>0]))'
].join('\n');
test('independent Praat F0 comparison on course recordings',{skip:process.env.PANDA_PRAAT_REPLAY!=='1'},t=>{
 let totalRef=0,totalYin=0,totalMatched=0,totalWithin=0,totalGross=0;
 for(const [text,name] of courseClips){
  const x=decodeCourseClip(name);
  const ref=JSON.parse(execFileSync('python',['-c',praatPython],{input:Buffer.from(x.buffer,x.byteOffset,x.byteLength),encoding:'utf8',maxBuffer:1024*1024}));
  const peak=x.reduce((p,v)=>Math.max(p,Math.abs(v)),0);
  const gain=Math.max(1,Math.min(8,.11/peak));
  const input=gain===1?x:Float32Array.from(x,v=>v*gain);
  const yin=callYinPitch({sampleRate:rate,getChannelData:()=>input});
  assert(ref.length>0,'Praat reference unavailable: '+text);
  assert(yin.length>0,'YIN unavailable: '+text);
  // Match each reference frame with at most one YIN frame on the same time axis.
  const used=new Set(), errors=[];
  for(const [time,hz] of ref){
   let best=-1,dist=.006;
   for(let i=0;i<yin.length;i++){
    if(used.has(i))continue;
    const d=Math.abs(yin[i].t-time);
    if(d<=dist){best=i;dist=d;}
   }
   if(best<0)continue;
   used.add(best);
   errors.push(Math.abs(12*Math.log2(yin[best].hz/hz)));
  }
  assert(errors.length>0,'No overlapping F0 frames: '+text);
  const within=errors.filter(e=>e<=1).length,gross=errors.filter(e=>e>3).length;
  const sorted=[...errors].sort((a,b)=>a-b);
  totalRef+=ref.length;totalYin+=yin.length;totalMatched+=errors.length;totalWithin+=within;totalGross+=gross;
  t.diagnostic(JSON.stringify({text,referenceFrames:ref.length,yinFrames:yin.length,matched:errors.length,
   referenceCoverage:rounded(errors.length/ref.length),withinOneSemitone:within,grossOverThreeSemitones:gross,
   medianAbsSemitones:rounded(sorted[Math.floor(sorted.length/2)])}));
 }
 t.diagnostic(JSON.stringify({summary:'Praat vs YIN; acoustic only',totalRef,totalYin,totalMatched,totalWithin,totalGross,
   coverage:rounded(totalMatched/totalRef),withinOneSemitone:rounded(totalWithin/totalMatched)}));
});


/* Exploratory same-syllable contrast: distances only, no classifier or release
   threshold. Existing clean ma2/ma3 files are a second voice, not a held-out
   learner corpus. Do not treat wrong-reference pairs as actual learner errors. */
function decodeOtherClip(relative){
 const bytes=execFileSync('ffmpeg',['-nostdin','-v','error','-i',decodeURIComponent(new URL(relative,import.meta.url).pathname),'-ac','1','-ar','16000','-f','f32le','pipe:1'],{maxBuffer:4*1024*1024});
 assert.equal(bytes.length%4,0);
 const x=new Float32Array(bytes.length/4);
 for(let i=0;i<x.length;i++)x[i]=bytes.readFloatLE(i*4);
 return x;
}
function comparableShape(x){
 const result=measure(x,rate,1);
 if(!result.pitch?.length)return null;
 const points=result.pitch;
 const shape=Array.from({length:21},(_,i)=>{
  const t=.1+.8*i/20;
  let right=points.findIndex(p=>p[0]>=t);
  if(right<=0)return null;
  const a=points[right-1],b=points[right];
  if(b[2]||b[0]-a[0]>.12)return null;
  return a[1]+(b[1]-a[1])*(t-a[0])/(b[0]-a[0]);
 });
 return shape;
}
function contourDistance(a,b){
 if(!a||!b)return null;
 const pairs=a.flatMap((v,i)=>Number.isFinite(v)&&Number.isFinite(b[i])?[[v,b[i]]]:[]);
 if(pairs.length<15)return null;
 const center=col=>{const sorted=pairs.map(p=>p[col]).sort((x,y)=>x-y);return sorted[Math.floor(sorted.length/2)];};
 const ca=center(0),cb=center(1);
 return rounded(Math.sqrt(pairs.reduce((sum,[x,y])=>sum+(x-ca-y+cb)**2,0)/pairs.length));
}
test('same-syllable course tone contrast diagnostic; no grading',t=>{
 const examples=[1,2,3,4].map(tone=>({tone,voice:'course',samples:decodeCourseClip('ma'+tone+'.mp3')}));
 for(const tone of [2,3])examples.push({tone,voice:'alternate',samples:decodeOtherClip('../assets/hsk1-tone-clean-v202/ma'+tone+'.mp3')});
 for(const e of examples)e.shape=comparableShape(e.samples);
 const refs=examples.slice(0,4);
 for(const e of examples){
  const distances=refs.map(r=>contourDistance(e.shape,r.shape));
  const finite=distances.map((d,i)=>({tone:i+1,d})).filter(p=>Number.isFinite(p.d)).sort((a,b)=>a.d-b.d);
  const nearest=finite.length===4&&finite[0].d<finite[1].d?finite[0].tone:null;
  const quieter=comparableShape(Float32Array.from(e.samples,v=>v*.5));
  const amplitudeDistance=contourDistance(e.shape,quieter);
  if(amplitudeDistance!==null)assert(amplitudeDistance<.25,'Volume invariance: '+e.voice+' '+e.tone);
  t.diagnostic(JSON.stringify({toneContrast:e.voice,expectedTone:e.tone,distances,nearest,amplitudeDistance}));
 }
 // Exact identical curves have zero distance. Missing/fragmented measurements
 // cannot be used to create a red error label.
 assert.equal(contourDistance(Array(21).fill(0),Array(21).fill(0)),0);
 assert.equal(contourDistance(null,Array(21).fill(0)),null);
 assert.equal(contourDistance(Array(21).fill(null),Array(21).fill(0)),null);
});


import {readFileSync} from 'node:fs';
test('YIN pilot palette is scoped and never claims a pronunciation error',()=>{
 const moduleText=readFileSync(new URL('../assets/panda-go-tone-compare-yin-v1.mjs',import.meta.url),'utf8');
 const css=readFileSync(new URL('../assets/panda-go-tone-compare-v1.css',import.meta.url),'utf8');
 assert.match(moduleText,/dataset\.tonePalette='yin'/);
 assert.match(moduleText,/Образец · схема тона/);
 assert.match(moduleText,/Твой голос · запись/);
 assert.match(css,/\[data-tone-palette="yin"\] \.pg-tone-guide\{stroke:#22c55e/);
 assert.match(css,/\[data-tone-palette="yin"\] \.pg-tone-voice\{stroke:#60a5fa/);
 assert.doesNotMatch(moduleText,/classifyCallTone|gradeEligible|pg-tone-error/);
});
