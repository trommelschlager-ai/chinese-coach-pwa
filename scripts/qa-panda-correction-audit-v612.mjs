// Research-only aggregate audit. Does not modify inference or release policy.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
export function summarizeMatrix(matrix){
 const fields=['correct','incorrect','uncertain'];
 for(const truth of ['correct','incorrect'])for(const pred of fields){const n=matrix?.[truth]?.[pred];if(!Number.isSafeInteger(n)||n<0)throw Error('Invalid matrix');}
 const a=matrix.correct,b=matrix.incorrect;
 const right=a.correct+a.incorrect+a.uncertain,wrong=b.correct+b.incorrect+b.uncertain;
 const decisions=a.correct+a.incorrect+b.correct+b.incorrect;
 const ratio=(n,d)=>d?n/d:null;
 const ci=(n,d)=>{if(!d)return null;const z=1.96,p=n/d,k=1+z*z/d,c=(p+z*z/(2*d))/k,h=z*Math.sqrt(p*(1-p)/d+z*z/(4*d*d))/k;return [Math.max(0,c-h),Math.min(1,c+h)];};
 const metrics={total:right+wrong,correctLabels:right,incorrectLabels:wrong,decisions,corrections:b.incorrect+a.incorrect,trueCorrections:b.incorrect,falseCorrections:a.incorrect,missedErrors:b.correct+b.uncertain,uncertain:a.uncertain+b.uncertain,correctionPrecision:ratio(b.incorrect,b.incorrect+a.incorrect),errorRecall:ratio(b.incorrect,wrong),falseRejection:ratio(a.incorrect,right),falseAcceptance:ratio(b.correct,wrong),coverage:ratio(decisions,right+wrong),accuracyAmongDecisions:ratio(a.correct+b.incorrect,decisions)};
 const intervals95={correctionPrecision:ci(b.incorrect,b.incorrect+a.incorrect),errorRecall:ci(b.incorrect,wrong),falseRejection:ci(a.incorrect,right)};
 const limits={correctionPrecisionMin:.90,errorRecallMin:.80,falseRejectionMax:.05};
 const failures=[];
 if(metrics.correctionPrecision===null||metrics.correctionPrecision<limits.correctionPrecisionMin)failures.push('correction-precision');
 if(metrics.errorRecall===null||metrics.errorRecall<limits.errorRecallMin)failures.push('error-recall');
 if(metrics.falseRejection===null||metrics.falseRejection>limits.falseRejectionMax)failures.push('false-rejection');
 return {metrics,intervals95,proposedLimits:limits,failures,passesProposedPointTargets:failures.length===0,canGrade:false,note:'Exploratory point targets, not approved release criteria. Wilson intervals are descriptive and ignore within-speaker clustering. Independent human review, existing release gate and Android checks still required.'};
}
const fixtures=[{"matrix":{"correct":{"correct":20,"incorrect":29,"uncertain":290},"incorrect":{"correct":2,"incorrect":9,"uncertain":54}},"p":0.23684210526315788,"rec":0.13846153846153847,"pass":false},{"matrix":{"correct":{"correct":35,"incorrect":34,"uncertain":270},"incorrect":{"correct":3,"incorrect":12,"uncertain":50}},"p":0.2608695652173913,"rec":0.18461538461538463,"pass":false},{"matrix":{"correct":{"correct":95,"incorrect":1,"uncertain":4},"incorrect":{"correct":0,"incorrect":90,"uncertain":10}},"p":0.989010989010989,"rec":0.9,"pass":true},{"matrix":{"correct":{"correct":100,"incorrect":0,"uncertain":0},"incorrect":{"correct":0,"incorrect":0,"uncertain":100}},"p":null,"rec":0,"pass":false}];
for(const e of fixtures){const a=summarizeMatrix(e.matrix);assert.equal(a.metrics.correctionPrecision,e.p);assert.equal(a.metrics.errorRecall,e.rec);assert.equal(a.passesProposedPointTargets,e.pass);assert.equal(a.canGrade,false);}
assert.throws(()=>summarizeMatrix({correct:{correct:-1}}));
console.log('CORRECTION_AUDIT_SELF_TEST 5/5 synthetic logic fixtures');
if(process.argv[2]){const data=JSON.parse(readFileSync(process.argv[2],'utf8'));const methods={...data.methods,...(data.contextExpanded?{contextExpanded:data.contextExpanded}:{})};assert.ok(Object.keys(methods).length);console.log('CORRECTION_AUDIT '+JSON.stringify(Object.fromEntries(Object.entries(methods).map(([k,v])=>[k,summarizeMatrix(v.matrix)]))));}
