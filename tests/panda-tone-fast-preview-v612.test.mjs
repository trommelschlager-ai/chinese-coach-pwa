import assert from 'node:assert/strict';
import {displayRuns,measurePreview,plotDomain} from '../assets/panda-tone-fast-preview-v612.mjs';
const samples=new Float32Array(16000);
for(let i=0;i<samples.length;i++){if(i<6000||i>9500)samples[i]=.1*Math.sin(2*Math.PI*180*i/16000);}
const p=measurePreview(samples,16000);
assert.equal(p.status,'measured');assert.equal(p.grade,null);assert.equal(p.canAffectProgress,false);
assert.ok(p.runs.length>=2);assert.ok(p.runs.every(r=>r.every(([t,y],i)=>Number.isFinite(y)&&t>=0&&t<=1&&(!i||t-r[i-1][0]<=.0251))));
assert.equal(measurePreview(new Float32Array(16000),16000).status,'unavailable');
const bad=samples.slice();bad[0]=NaN;assert.equal(measurePreview(bad,16000).status,'unavailable');
assert.deepEqual(displayRuns([],1),[]);
const points=[.1,.11,.12,.13,.14,.5,.51,.52,.53,.54].map(t=>({t,hz:180}));assert.equal(displayRuns(points,1).length,2);
assert.deepEqual(plotDomain({duration:1,runs:[[[.1,2],[.2,3]]]}, {duration:2.3,runs:[[[.1,-8],[.2,2]]]}),{seconds:2.5,semitones:8});
console.log('Fast preview: 7 display/safety checks passed.');
