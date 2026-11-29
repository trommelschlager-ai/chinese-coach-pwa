// Panda Tone V6 offline candidate; no production imports or scoring.
// Evidence schema and limits: see PR #302.
function same(a,b) { return Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.length>0&&a.every((x,i)=>typeof x==="string"&&x.length>0&&x===b[i]); }

function validIntervals(items, count, duration) {
 return Array.isArray(items)&&items.length===count&&count>0&&Number.isFinite(duration)&&duration>0&&items.every((x,i)=>x&&Number.isFinite(x.start)&&Number.isFinite(x.end)&&x.start>=0&&x.end>x.start&&x.end<=duration&&(!i||x.start>=items[i-1].end));
}

function baseline(row) { return row?.signal===true&&same(row.expected?.text,row.primary?.text); }

function gate(row) {
 // This is an offline research candidate. Inputs must be generated from the same
 // audio by unprompted, distinct models. Metadata alone cannot prove independence.
 const deny=reason=>({accepted:false,reason,grade:null});
 if(row?.signal!==true)return deny("no-signal");
 const e=row.expected,p=row.primary,s=row.secondary;
 if(!e||!p||!s||p.unprompted!==true||s.unprompted!==true||
    typeof p.model!=="string"||!p.model.trim()||typeof s.model!=="string"||!s.model.trim()||p.model===s.model)
   return deny("missing-independent-evidence");
 const n=e.text?.length;
 // Restrict to one explicitly disambiguated, toneless Pinyin syllable per token.
 // Unknown or polyphonic unresolved tokens must be null; do not guess.
 if(!Array.isArray(e.text)||!e.text.length||!e.text.every(x=>typeof x==="string"&&/^\p{Script=Han}$/u.test(x))||
    !Array.isArray(e.phones)||e.phones.length!==n||!e.phones.every(x=>typeof x==="string"&&/^[a-zü]+$/.test(x))||
    !Array.isArray(p.text)||p.text.length!==n||!p.text.every(x=>typeof x==="string"&&/^\p{Script=Han}$/u.test(x))||
    !same(e.phones,p.phones)||!same(e.phones,s.phones)||!same(e.text,s.text))
   return deny("sequence-disagreement");
 if(!validIntervals(row.mfa,n,row.duration)||!validIntervals(s.intervals,n,row.duration))
   return deny("invalid-timing");
 // Fixed exploratory cutoff, not tuned or validated. All boundaries must agree.
 if(row.mfa.some((x,i)=>Math.abs(x.start-s.intervals[i].start)>.050000001||
                         Math.abs(x.end-s.intervals[i].end)>.050000001))
   return deny("timing-disagreement");
 return {accepted:true,reason:baseline(row)?"confirmed-exact":"recovered-phonetic",grade:null};
}

function evaluate(rows) {
 const groups=["correct","omitted","repeated","substituted","mixed","unknown"];
 const out=Object.fromEntries(groups.map(k=>[k,{total:0,baselineAccepted:0,candidateAccepted:0,recovered:0,newlyBlocked:0}]));
 const ids=new Set(),reasons={};
 for(const row of rows){
   if(typeof row.id!=="string"||!row.id||ids.has(row.id))throw Error("Missing/duplicate clip id");
   ids.add(row.id);
   // No ground truth from ASR, prompt, or OMPAL tone labels.
   const label=row.reviewed===true&&groups.includes(row.truth)?row.truth:"unknown";
   const x=out[label],a=baseline(row),g=gate(row),b=g.accepted;
   x.total++;x.baselineAccepted+=+a;x.candidateAccepted+=+b;x.recovered+=+(!a&&b);x.newlyBlocked+=+(a&&!b);
   reasons[g.reason]=(reasons[g.reason]??0)+1;
 }
 return {total:ids.size,groups:out,reasons,grade:null};
}

function boundaryMetrics(rows) {
 const errors=[],clipIds=new Set();let unmatched=0,total=0;
 for(const row of rows){
   if(typeof row.id!=="string"||!row.id||clipIds.has(row.id))throw Error("Missing/duplicate clip id");
   clipIds.add(row.id);
   if(row.manualReviewed!==true)throw Error("Manual boundary review required");
   const n=row.manual?.length;
   if(!validIntervals(row.manual,n,row.duration)||!row.manual.every(x=>typeof x.token==="string"&&x.token))throw Error("Invalid manual intervals");
   // Evaluate starts and ends, including both sides of any pause; these are
   // endpoint observations, not unique internal boundaries.
   total+=2*n;
   if(!validIntervals(row.mfa,n,row.duration)||row.mfa.some((x,i)=>x.token!==row.manual[i].token)){unmatched+=2*n;continue;}
   for(let i=0;i<n;i++)for(const key of ["start","end"])errors.push(1000*Math.abs(row.mfa[i][key]-row.manual[i][key]));
 }
 errors.sort((a,b)=>a-b);
 const avg=errors.length?errors.reduce((a,b)=>a+b,0)/errors.length:null;
 return {clips:clipIds.size,endpoints:total,matched:errors.length,unmatched,maeMs:avg,
   p95Ms:errors.length?errors[Math.ceil(errors.length*.95)-1]:null,
   within20ms:errors.filter(x=>x<=20+1e-8).length,within50ms:errors.filter(x=>x<=50+1e-8).length};
}

function selfTest(){
 const expected={text:["他","来"],phones:["ta","lai"]};
 const intervals=[{start:.1,end:.3},{start:.4,end:.6}];
 const row={id:"base",signal:true,expected,primary:{...expected,model:"A",unprompted:true},
 secondary:{...expected,model:"B",unprompted:true,intervals},mfa:intervals,duration:1,reviewed:true,truth:"correct"};
 const fixtures=[
 ["exact",row,true,true],
 ["homophone",{...row,primary:{...row.primary,text:["她","来"]}},false,true],
 ["omission",{...row,primary:{...row.primary,text:["他"],phones:["ta"]}},false,false],
 ["repeat",{...row,primary:{...row.primary,text:["他","他","来"],phones:["ta","ta","lai"]}},false,false],
 ["substitution",{...row,primary:{...row.primary,text:["他","去"],phones:["ta","qu"]}},false,false],
 ["secondary-disagrees",{...row,secondary:{...row.secondary,text:["他","去"]}},true,false],
 ["same-model",{...row,secondary:{...row.secondary,model:"A"}},true,false],
 ["prompted",{...row,secondary:{...row.secondary,unprompted:false}},true,false],
 ["missing-secondary",{...row,secondary:null},true,false],
 ["silence",{...row,signal:false},false,false],
 ["ambiguous",{...row,expected:{...expected,phones:[null,"lai"]}},true,false],
 ["time-shift",{...row,secondary:{...row.secondary,intervals:[{start:.17,end:.3},intervals[1]]}},true,false],
 ["overlap",{...row,mfa:[intervals[0],{start:.2,end:.6}]},true,false],
 ["out-of-bounds",{...row,mfa:[intervals[0],{start:.4,end:1.1}]},true,false],
 ["NaN",{...row,mfa:[intervals[0],{start:.4,end:NaN}]},true,false]
 ];
 for(const [name,r,a,b] of fixtures)if(baseline(r)!==a||gate(r).accepted!==b||gate(r).grade!==null)throw Error(name);
 const summary=evaluate(fixtures.map(([id,r])=>({...r,id,truth:id==="omission"?"omitted":id==="repeat"?"repeated":id==="substitution"?"substituted":"correct",reviewed:id!=="ambiguous"})));
 if(summary.groups.correct.recovered!==1||summary.groups.unknown.total!==1||summary.groups.omitted.candidateAccepted!==0)throw Error("summary");
 let duplicate=false;try{evaluate([row,row]);}catch{duplicate=true;}if(!duplicate)throw Error("duplicate");
 const manual=intervals.map((x,i)=>({...x,token:expected.text[i]}));
 const b=boundaryMetrics([{id:"a",manualReviewed:true,manual,mfa:manual,duration:1},{id:"b",manualReviewed:true,manual,mfa:[],duration:1}]);
 if(b.maeMs!==0||b.matched!==4||b.unmatched!==4||b.within20ms!==4)throw Error("boundaries");
 return {passed:18,syntheticOnly:true};
}

export {baseline,gate,evaluate,boundaryMetrics,selfTest};
