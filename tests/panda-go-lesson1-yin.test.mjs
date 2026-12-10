import test from 'node:test';
import assert from 'node:assert/strict';
import {measure,callYinPitch} from '../assets/panda-go-tone-compare-yin-v1.worker.mjs';
const rate=16000;
function clip(shape,duration=.8){const out=new Float32Array(Math.floor(rate*duration));let phase=0;for(let i=0;i<out.length;i++){const t=i/rate;phase+=2*Math.PI*shape(t)/rate;out[i]=.17*(Math.sin(phase)+.23*Math.sin(2*phase))*Math.min(1,t/.025,(duration-t)/.025);}return out;}
test('lesson pilot measures four acoustic contours, with no grade',()=>{for(const [type,fn] of [['level',t=>180],['rise',t=>110+130*t],['dip',t=>110+800*(t-.4)**2],['fall',t=>240-150*t]]){const r=measure(clip(fn),rate,1);assert(r.pitch.length>40);assert.equal(r.parts.length,1);const y=r.pitch.map(x=>x[1]);if(type==='level')assert(Math.max(...y)-Math.min(...y)<1);if(type==='rise')assert(y.at(-1)-y[0]>3);if(type==='fall')assert(y[0]-y.at(-1)>3);if(type==='dip')assert(y[0]-Math.min(...y)>2&&y.at(-1)-Math.min(...y)>2);assert.equal(r.grade,undefined);}});
test('lesson pilot never invents two syllables in a continuous recording',()=>{const x=clip(t=>180);const one=measure(x,rate,1),two=measure(x,rate,2);assert.deepEqual(one.pitch,two.pitch);assert.equal(two.parts,null);});
test('lesson pilot preserves internal pauses and can show two separate voiced runs',()=>{const x=clip(t=>180);x.fill(0,Math.floor(.29*rate),Math.floor(.51*rate));const r=measure(x,rate,2);assert.equal(r.parts.length,2);assert(r.pitch.some((p,i)=>i>0&&p[2]&&p[0]-r.pitch[i-1][0]>.1));});
test('lesson pilot rejects silence and invalid audio',()=>{assert.equal(measure(new Float32Array(rate),rate,1).reason,'quiet');const x=clip(t=>180);x[42]=NaN;assert.equal(measure(x,rate,1).reason,'invalid');});
