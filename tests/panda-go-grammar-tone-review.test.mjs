import {test} from 'node:test';
import assert from 'node:assert/strict';
import {callWordPitch} from '../assets/panda-pitch-v5-fusion.mjs';
import {analyzePrompt} from '../assets/panda-tone-validator-v6.mjs';
import {callToneTarget,callToneResult,prepareCallToneAudio} from '../assets/panda-ai-call-tone-targets-v1.mjs';
import {pitchPaths} from '../assets/panda-call-pitch-path.mjs';
import {readFileSync} from 'node:fs';

function recording(gain=1){
 const sampleRate=16000,samples=new Float32Array(sampleRate*1.1);
 let phase=0;
 for(let i=0;i<samples.length;i++){
  const t=i/sampleRate;
  const hz=t<.5?132+160*t:240-130*(t-.55);
  phase+=2*Math.PI*hz/sampleRate;
  if(t>.08&&t<.43||t>.58&&t<1.02)samples[i]=gain*.16*(Math.sin(phase)+.35*Math.sin(phase*2));
 }
 return {sampleRate,samples};
}
test('F0 consensus and pause alignment keep two actual syllable windows even with quiet audio',()=>{
 for(const gain of [1,.06]){
  const {sampleRate,samples}=recording(gain);
  const buffer={sampleRate,getChannelData:()=>prepareCallToneAudio(samples).samples};
  const a=analyzePrompt(buffer,['你','好'],{preferPauses:true,pitchDetector:callWordPitch});
  assert.equal(a.boundarySource,'pauses');
  assert.equal(a.syllables.length,2);
  assert.ok(a.syllables[0].end<=.45&&a.syllables[1].start>=.56);
  const r=callToneResult(callToneTarget('你好'),a,{gradeEligible:true});
  assert.equal(r.status,'measured');
  assert.ok(r.syllables.every(s=>s.trace?.length>=8&&s.grade==='uncertain'));
  assert.equal(r.canAffectProgress,false);
  assert.ok(!a.points.some(p=>p.t>.47&&p.t<.54));
 }
});
test('silence is not a tone and gaps remain disconnected inside a syllable',()=>{
 const sampleRate=16000,samples=new Float32Array(sampleRate);
 assert.deepEqual(callWordPitch({sampleRate,getChannelData:()=>samples}),[]);
 const points=[...Array.from({length:12},(_,i)=>({t:.02+i*.01,hz:180+i})),...Array.from({length:12},(_,i)=>({t:.24+i*.01,hz:195-i,break:i===0}))];
 const a={status:'candidate',boundarySource:'energy',points,syllables:[{token:'去',start:0,end:.4,contour:{shape:[3,2,0,-2,-3]}}]};
 const r=callToneResult(callToneTarget('去'),a,{gradeEligible:true});
 assert.equal(r.syllables[0].trace.filter(p=>p[1]===null).length,1);
 assert.equal(r.syllables[0].grade,'uncertain');
 const [,blue]=pitchPaths([3,2,0,-2,-3],r.syllables[0].trace,{minExtent:5});
 assert.equal((blue.match(/M/g)||[]).length,2);
});
test('neutral tone and ambiguous sandhi remain ungraded; shared scale does not stretch each cell',()=>{
 const target=callToneTarget('我去过上海');
 assert.equal(target.syllables[2].expected,0);
 const [green,blue]=pitchPaths(null,[[0,1],[1,1]],{minExtent:5});
 assert.equal(green,'');
 assert.match(blue,/44\.40/);
});
test('separate preview keeps existing gate and has no data bindings or production worker name',()=>{
 const config=JSON.parse(readFileSync(new URL('../wrangler.grammar-tone-review.jsonc',import.meta.url),'utf8'));
 assert.equal(config.name,'panda-grammar-tone-review');
 assert.equal(config.main,'./preview/grammar-worker.mjs');
 assert.equal(config.assets.run_worker_first,true);
 assert.equal(config.preview_urls,false);
 assert.deepEqual(config.previews,{});
 assert.equal(config.d1_databases,undefined);
});
