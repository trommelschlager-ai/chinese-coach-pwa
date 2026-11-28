import test from 'node:test';
import assert from 'node:assert/strict';
import {validateDiagnostic,ABOUT_ME_TARGETS} from '../assets/panda-tone-validator-bridge-v02.mjs';
const points=Array.from({length:20},(_,i)=>[i*.01,100+i,100+i]);
const base={points,start:0,end:.2,duration:.2};
test('measurement quality is not a tone grade',()=>{for(const alignment of ['manual','expected-order','verified']){const r=validateDiagnostic({...base,alignment,textVerified:true});assert.equal(r.acoustic.q,'usable');assert.equal(r.grade,null);assert.equal(r.canAffectProgress,false);assert.equal(r.isToneGrade,false);}});
test('unreliable and missing frames never count as a pronunciation error',()=>{const r=validateDiagnostic({...base,points:points.map(p=>[p[0],p[1],p[2]*2])});assert.equal(r.acoustic.q,'uncertain');assert.equal(r.grade,null);const s=validateDiagnostic({...base,points:points.map(p=>[p[0],null,null])});assert.equal(s.acoustic.q,'insufficient');assert.equal(s.canAffectProgress,false);});
test('invalid interval and data are rejected',()=>{assert.throws(()=>validateDiagnostic({...base,end:1}));assert.throws(()=>validateDiagnostic({...base,points:[[0,-1,100]]}));});
test('lesson target metadata uses the existing six expressions',()=>{assert.deepEqual(ABOUT_ME_TARGETS.map(x=>x.tones),[[2,4],[4,4],[4,4],[1,4],[4,4],[2,2]]);});
