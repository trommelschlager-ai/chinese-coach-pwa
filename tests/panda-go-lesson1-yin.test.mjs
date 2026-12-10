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
