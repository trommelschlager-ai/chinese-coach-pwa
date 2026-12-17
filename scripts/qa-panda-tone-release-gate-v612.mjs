// Machine-readable research gate implementing docs/panda-tone-pro-validation.md.
// Only independently annotated, consented held-out learner data may enter.
// No student audio, personal names, credentials or live grading.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
const validVerdict=x=>x==='correct'||x==='incorrect';
const validPrediction=x=>validVerdict(x)||x==='uncertain';
const percent=(n,d)=>d?n/d:null;
function wilson(n,d){
 if(!d)return null;
 const z=1.96,p=n/d,k=1+z*z/d,center=(p+z*z/(2*d))/k;
 const half=z*Math.sqrt(p*(1-p)/d+z*z/(4*d*d))/k;
 return [Math.max(0,center-half),Math.min(1,center+half)];
}
export function evaluateGate(input){
 const blocked=[],rows=[],ids=new Set(),dev=new Set(input?.developmentSpeakerIds??[]);
 if(!Array.isArray(input?.examples)||!Array.isArray(input?.developmentSpeakerIds))return {ready:false,blocked:['Missing documented held-out dataset and speaker split'],metrics:null};
 for(const e of input.examples){
  if(typeof e.id!=='string'||!e.id||ids.has(e.id)){blocked.push('Missing or duplicate example ID');continue}ids.add(e.id);
  if(typeof e.speakerId!=='string'||!e.speakerId||dev.has(e.speakerId)||e.split!=='holdout'||e.consent!==true||e.sourceType!=='learner'||!['isolated','connected'].includes(e.context)||!validPrediction(e.prediction)){
   blocked.push('Invalid held-out/consent/source metadata: '+e.id);continue;
  }
  const r=e.reviews;
  if(!Array.isArray(r)||r.length!==2||r.some(x=>typeof x.reviewerId!=='string'||!x.reviewerId||!validVerdict(x.verdict)||x.boundariesReviewed!==true)||r[0].reviewerId===r[1].reviewerId){blocked.push('Missing independent reviewed labels: '+e.id);continue;}
  let truth=r[0].verdict;
  if(r[0].verdict!==r[1].verdict){
   const a=e.adjudication;
   if(!a||!validVerdict(a.verdict)||typeof a.reviewerId!=='string'||!a.reviewerId||r.some(x=>x.reviewerId===a.reviewerId)||a.boundariesReviewed!==true){blocked.push('Unresolved reviewer disagreement: '+e.id);continue;}
   truth=a.verdict;
  }
  if(![1,2,3,4].includes(e.surfaceTone)){blocked.push('Neutral/variable tone cannot enter fixed-tone scoring: '+e.id);continue;}
  rows.push({...e,truth});
 }
 function metrics(a){
  const total=a.length,graded=a.filter(x=>x.prediction!=='uncertain').length,correct=a.filter(x=>x.prediction===x.truth).length;
  const actualWrong=a.filter(x=>x.truth==='incorrect').length,actualRight=total-actualWrong;
  const falseAccept=a.filter(x=>x.truth==='incorrect'&&x.prediction==='correct').length,falseReject=a.filter(x=>x.truth==='correct'&&x.prediction==='incorrect').length;
  return {total,graded,uncertain:total-graded,actualWrong,actualRight,falseAccept,falseReject,coverage:percent(graded,total),accuracyAmongGraded:percent(correct,graded),falseAcceptRate:percent(falseAccept,actualWrong),falseRejectRate:percent(falseReject,actualRight),intervals95:{coverage:wilson(graded,total),accuracy:wilson(correct,graded),falseAcceptance:wilson(falseAccept,actualWrong),falseRejection:wilson(falseReject,actualRight)}};
 }
 const m=metrics(rows),speakerCount=new Set(rows.map(x=>x.speakerId)).size;
 if(speakerCount<2)blocked.push('Need multiple independent held-out learners');
 if(!rows.some(x=>x.context==='isolated')||!rows.some(x=>x.context==='connected'))blocked.push('Need isolated and connected speech');
 if(!m.actualWrong||!m.actualRight)blocked.push('Need independently verified correct AND incorrect pronunciations');
 if([1,2,3,4].some(t=>!rows.some(e=>e.surfaceTone===t&&e.truth==='correct')||!rows.some(e=>e.surfaceTone===t&&e.truth==='incorrect')))blocked.push('Need correct and incorrect examples for every scored tone');
 if(m.coverage===null||m.coverage<.8)blocked.push('Coverage below existing 80% pilot target');
 if(m.accuracyAmongGraded===null||m.accuracyAmongGraded<.9)blocked.push('Accuracy below existing 90% pilot target');
 if(m.falseAcceptRate===null||m.falseAcceptRate>.05)blocked.push('False acceptance above existing 5% pilot target');
 // Sample sufficiency and physical Android checks are explicit separate human
 // release reviews; a small perfect dataset must never auto-enable scoring.
 if(input.sampleSufficiencyReviewed!==true)blocked.push('Sample size and confidence intervals not independently approved');
 if(input.androidMicReviewed!==true)blocked.push('Physical Android microphone validation not approved');
 const perTone=Object.fromEntries([1,2,3,4].map(t=>[t,metrics(rows.filter(x=>x.surfaceTone===t))]));
 return {ready:blocked.length===0,blocked,metrics:m,perTone,speakerCount,autoEnable:false};
}
const review=(verdict)=>[{reviewerId:'r1',verdict,boundariesReviewed:true},{reviewerId:'r2',verdict,boundariesReviewed:true}];
const fixture=(i,t,truth,prediction=truth)=>({id:'synthetic-'+i,speakerId:'s'+(i%2),split:'holdout',sourceType:'learner',consent:true,context:i%2?'connected':'isolated',surfaceTone:t,prediction,reviews:review(truth)});
const examples=[1,2,3,4].flatMap(t=>[fixture(t*2,t,'correct'),fixture(t*2+1,t,'incorrect')]);
const input={developmentSpeakerIds:['development'],examples,sampleSufficiencyReviewed:true,androidMicReviewed:true};
assert.equal(evaluateGate(input).ready,true);
assert.equal(evaluateGate(input).autoEnable,false);
assert.equal(evaluateGate({...input,examples:[]}).ready,false);
assert.equal(evaluateGate({...input,developmentSpeakerIds:['s0']}).ready,false);
assert.equal(evaluateGate({...input,examples:examples.map(e=>({...e,prediction:'uncertain'}))}).ready,false);
assert.equal(evaluateGate({...input,examples:examples.map(e=>({...e,prediction:'correct'}))}).ready,false);
assert.equal(evaluateGate({...input,examples:examples.map(e=>({...e,reviews:[e.reviews[0],e.reviews[0]]}))}).ready,false);
assert.equal(evaluateGate({...input,androidMicReviewed:false}).ready,false);
assert.equal(evaluateGate({...input,sampleSufficiencyReviewed:false}).ready,false);
assert.equal(evaluateGate({...input,examples:examples.map(e=>({...e,consent:false}))}).ready,false);
console.log('RELEASE_GATE_SELF_TEST 10/10 synthetic logic checks only');
const file=process.argv[2];
const report=file?evaluateGate(JSON.parse(readFileSync(file,'utf8'))):evaluateGate({developmentSpeakerIds:[],examples:[]});
console.log('RELEASE_GATE '+JSON.stringify(report));
writeFileSync('reports/panda-tone-release-gate-v612.json',JSON.stringify(report,null,2)+'\n');
