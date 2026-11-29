// Alignment candidates only. A matching transcript does not validate acoustic boundaries.
function prepareAlignment(row){
 if(typeof row?.text!=="string"||!Array.isArray(row.words)||!row.words.length)return {status:"unsupported"};
 const tokens=row.words.map(w=>Array.isArray(w?.text)&&w.text.length===1&&typeof w.text[0]==="string"&&/^\p{Script=Han}$/u.test(w.text[0])?w.text[0]:null);
 if(tokens.some(t=>t===null)||tokens.join("")!==row.text)return {status:"unsupported"};
 return {status:"candidate",tokens,transcript:tokens.join(" "),verified:false};
}
function checkAlignment(candidate,intervals,duration){
 const reject=reason=>({status:"rejected",reason,verified:false,grade:null});
 if(candidate?.status!=="candidate"||!Array.isArray(candidate.tokens)||!Array.isArray(intervals)||!Number.isFinite(duration)||duration<=0)return reject("invalid-input");
 const words=intervals.filter(x=>x?.label!=="");
 if(words.length!==candidate.tokens.length)return reject("count-mismatch");
 let end=0;
 for(let i=0;i<intervals.length;i++){
  const x=intervals[i];
  if(typeof x?.label!=="string"||!Number.isFinite(x.start)||!Number.isFinite(x.end)||x.start<end||x.end<=x.start||x.end>duration)return reject("invalid-boundary");
  end=x.end;
 }
 if(words.some((x,i)=>x.label!==candidate.tokens[i]))return reject("text-mismatch");
 return {status:"candidate",intervals:words.map(x=>[x.start,x.end]),verified:false,grade:null};
}
export {prepareAlignment,checkAlignment};
