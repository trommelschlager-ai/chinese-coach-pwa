// Offline evaluation only. Never converts measurement quality into pronunciation correctness.
function evaluationSummary(rows,{developmentSpeakers=[]}={}){
 if(!Array.isArray(rows)||!Array.isArray(developmentSpeakers))throw new TypeError("Invalid input");
 const ids=new Set(),dev=new Set(developmentSpeakers);
 const counts={total:0,correct:0,incorrect:0,acceptedCorrect:0,rejectedCorrect:0,acceptedIncorrect:0,rejectedIncorrect:0,abstainedCorrect:0,abstainedIncorrect:0,excluded:0};
 for(const r of rows){
  if(!r||typeof r.id!=="string"||!r.id||ids.has(r.id))throw Error("Duplicate or missing ID");ids.add(r.id);
  if(r.split!=="held-out"||r.source!=="human"||r.consent!==true||typeof r.speakerId!=="string"||!r.speakerId||dev.has(r.speakerId)||r.boundariesReviewed!==true||r.lexicalMatch!==true||!Array.isArray(r.reviews)||r.reviews.length!==2||!r.reviews.every(x=>x&&typeof x.reviewerId==="string"&&x.reviewerId&&["correct","incorrect"].includes(x.label))||r.reviews[0].reviewerId===r.reviews[1].reviewerId||r.reviews[0].label!==r.reviews[1].label){counts.excluded++;continue;}
  if(!["accept","reject","abstain"].includes(r.prediction))throw Error("Missing prediction");
  const actual=r.reviews[0].label;
  counts.total++;counts[actual]++;
  const field=({accept:"accepted",reject:"rejected",abstain:"abstained"})[r.prediction]+(actual==="correct"?"Correct":"Incorrect");
  counts[field]++;
 }
 const graded=counts.total-counts.abstainedCorrect-counts.abstainedIncorrect,ratio=(a,b)=>b?a/b:null;
 return {counts,graded,coverage:ratio(graded,counts.total),accuracyAmongGraded:ratio(counts.acceptedCorrect+counts.rejectedIncorrect,graded),falseAcceptAllIncorrect:ratio(counts.acceptedIncorrect,counts.incorrect),falseRejectAllCorrect:ratio(counts.rejectedCorrect,counts.correct),falseAcceptAmongGradedIncorrect:ratio(counts.acceptedIncorrect,counts.acceptedIncorrect+counts.rejectedIncorrect),falseRejectAmongGradedCorrect:ratio(counts.rejectedCorrect,counts.acceptedCorrect+counts.rejectedCorrect),releaseAuthorized:false};
}
export {evaluationSummary};
