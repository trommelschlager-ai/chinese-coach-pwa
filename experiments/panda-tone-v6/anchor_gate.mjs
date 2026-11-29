// Offline V6 experiment: token emission anchors are NOT syllable boundaries.
function equal(a,b){return Array.isArray(a)&&Array.isArray(b)&&a.length>0&&a.length===b.length&&a.every((v,i)=>typeof v==="string"&&v.length&&v===b[i]);}

function anchorGate(row){
 const deny=reason=>({accepted:false,reason,grade:null});
 if(row?.signal!==true)return deny("no-signal");
 const {expected:e,primary:p,secondary:s,mfa,duration}=row;
 if(!e||!p||!s||p.unprompted!==true||s.unprompted!==true||!p.model||!s.model||p.model===s.model)return deny("missing-independent-evidence");
 const n=e.text?.length;
 if(!Array.isArray(e.text)||!e.text.length||!e.text.every(c=>typeof c==="string"&&/^\p{Script=Han}$/u.test(c)))return deny("unsupported-prompt");
 if(!equal(e.text,s.text))return deny("secondary-text-disagreement");
 const exact=equal(e.text,p.text);
 if(!exact&&(!Array.isArray(p.text)||p.text.length!==n||!p.text.every(c=>typeof c==="string"&&/^\p{Script=Han}$/u.test(c))||
   !Array.isArray(e.phones)||e.phones.length!==n||!e.phones.every(c=>typeof c==="string"&&/^[a-zü]+$/.test(c))||!equal(e.phones,p.phones)))return deny("primary-sequence-disagreement");
 if(s.timingKind!=="token-emission"||!equal(s.text,s.timedTokens)||!Array.isArray(s.anchors)||s.anchors.length!==n||
   !Number.isFinite(duration)||duration<=0||!Array.isArray(mfa)||mfa.length!==n)return deny("missing-timing");
 for(let i=0;i<n;i++){
   const x=mfa[i],t=s.anchors[i];
   if(!x||x.token!==e.text[i]||!Number.isFinite(x.start)||!Number.isFinite(x.end)||x.start<0||x.end<=x.start||x.end>duration||
      (i&&x.start<mfa[i-1].end)||!Number.isFinite(t)||t<0||t>duration||(i&&t<=s.anchors[i-1]))return deny("invalid-timing");
   // Anchor containment only. Never infer syllable start/end from a token timestamp.
   if(t<x.start||t>=x.end)return deny("anchor-outside-segment");
 }
 return {accepted:true,reason:exact?"confirmed-exact":"recovered-phonetic",grade:null};
}

function paired(rows){
 const classes=["correct","omitted","repeated","substituted","mixed","unknown"];
 const groups=Object.fromEntries(classes.map(c=>[c,{total:0,baselineAccepted:0,candidateAccepted:0,recovered:0,newlyBlocked:0}]));
 const ids=new Set(),reasons={};
 for(const r of rows){
   if(typeof r.id!=="string"||!r.id||ids.has(r.id))throw Error("Missing/duplicate id");ids.add(r.id);
   const k=r.reviewed===true&&classes.includes(r.truth)?r.truth:"unknown",g=groups[k],a=r.signal===true&&equal(r.expected?.text,r.primary?.text),result=anchorGate(r),b=result.accepted;
   g.total++;g.baselineAccepted+=+a;g.candidateAccepted+=+b;g.recovered+=+(!a&&b);g.newlyBlocked+=+(a&&!b);reasons[result.reason]=(reasons[result.reason]??0)+1;
 }
 return {total:ids.size,groups,reasons,grade:null};
}

function selfTest(){
 const text=["他","来"],phones=["ta","lai"],row={id:"base",signal:true,expected:{text,phones},primary:{text,phones,model:"A",unprompted:true},secondary:{text,model:"B",unprompted:true,timingKind:"token-emission",timedTokens:text,anchors:[.2,.5]},duration:1,mfa:[{token:"他",start:.1,end:.3},{token:"来",start:.4,end:.6}],reviewed:true,truth:"correct"};
 const fixtures=[["exact",row,true],["homophone",{...row,primary:{...row.primary,text:["她","来"]}},true],["unknown-phone",{...row,expected:{text,phones:[null,"lai"]},primary:{...row.primary,text:["她","来"]}},false],["omit",{...row,primary:{...row.primary,text:["他"],phones:["ta"]}},false],["repeat",{...row,primary:{...row.primary,text:["他","他","来"],phones:["ta","ta","lai"]}},false],["replace",{...row,primary:{...row.primary,text:["他","去"],phones:["ta","qu"]}},false],["wrong-second",{...row,secondary:{...row.secondary,text:["他","去"]}},false],["missing",{...row,secondary:{...row.secondary,anchors:[]}},false],["wrong-kind",{...row,secondary:{...row.secondary,timingKind:"syllable-boundary"}},false],["outside",{...row,secondary:{...row.secondary,anchors:[.35,.5]}},false],["duplicate-time",{...row,secondary:{...row.secondary,anchors:[.2,.2]}},false],["nan",{...row,secondary:{...row.secondary,anchors:[NaN,.5]}},false],["wrong-token",{...row,mfa:[{...row.mfa[0],token:"她"},row.mfa[1]]},false],["silence",{...row,signal:false},false],["same-model",{...row,secondary:{...row.secondary,model:"A"}},false],["prompted",{...row,secondary:{...row.secondary,unprompted:false}},false]];
 for(const [name,r,pass] of fixtures){const got=anchorGate(r);if(got.accepted!==pass||got.grade!==null)throw Error(name);}
 const stats=paired(fixtures.map(([id,r])=>({...r,id,reviewed:id!=="unknown-phone",truth:id==="omit"?"omitted":id==="repeat"?"repeated":id==="replace"?"substituted":"correct"})));
 if(stats.groups.correct.recovered!==1||stats.groups.unknown.total!==1||stats.groups.omitted.candidateAccepted!==0)throw Error("paired");
 let failed=false;try{paired([row,row]);}catch{failed=true;}if(!failed)throw Error("duplicate");
 return {passed:18,syntheticOnly:true};
}
export {anchorGate,paired,selfTest};
