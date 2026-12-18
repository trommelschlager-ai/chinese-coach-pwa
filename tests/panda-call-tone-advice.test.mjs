import test from 'node:test';
import assert from 'node:assert/strict';
import {analyzePrompt} from '../assets/panda-tone-validator-v6.mjs';
import {toneAdvice,movementThreshold} from '../assets/panda-call-tone-advice.mjs';
const down={shape:[2,1,0,-1,-2]};
test('third tone distinguishes dip and contextual low ending',()=>{
 assert.match(toneAdvice({shape:[1,0,-2,0,2]},3,true,1.5),/изгиб/);
 assert.match(toneAdvice(down,3,false,1.5),/низко/);
 assert.match(toneAdvice(down,3,true,1.5),/подними/);
 assert.match(toneAdvice(down,2,false,1.5),/Подними/);
 assert.match(toneAdvice({shape:down.shape.toReversed()},4,false,1.5),/Опусти/);
});
test('ignore gaps and jumps, bound short-term range adaptation',()=>{
 for(const shape of [[1,0,null,1,2],[0,0,12,0,1]])assert.equal(toneAdvice({shape},3,true,1.5),'');
 assert.equal(movementThreshold([down,null]),1.5);
 assert.equal(movementThreshold([down,down,down]),1.6);
 assert.equal(movementThreshold(Array(3).fill({shape:[0,0,0,0,0]})),1.1);
});
for(const base of [125,235])test('unequal syllables and long pause at '+base+' Hz',()=>{
 const samples=new Float32Array(16000);
 let phase=0;
 for(let i=0;i<samples.length;i++){
  const t=i/16000;
  if(t>=.19&&t<.59)continue;
  const hz=base*2**((t<.19?0:Math.abs(t-.795)*30-3)/12);
  phase+=2*Math.PI*hz/16000;
  samples[i]=.3*Math.sin(phase);
 }
 const buffer={sampleRate:16000,getChannelData:()=>samples};
 const a=analyzePrompt(buffer,['你','好'],{preferPauses:true});
 assert.equal(a.boundarySource,'pauses');
 assert.equal(a.syllables[0].end,.19);
 assert.equal(a.syllables[1].start,.59);
 assert.match(toneAdvice(a.syllables[1].contour,3,true,1.5),/изгиб/);
 assert.equal(analyzePrompt(buffer,['我','很','好'],{preferPauses:true}).boundarySource,'energy');
});
