// Direct port of the v0.2 report's diagnostic metrics, not a new tone classifier.
// This adapter expects already measured dual Praat frames; it does not run Praat in a browser.
function median(v){v=[...v].sort((a,b)=>a-b);return (v[Math.floor((v.length-1)/2)]+v[Math.floor(v.length/2)])/2}
function stats(points,a,b){const p=points.filter(x=>x[0]>=a&&x[0]<=b),v=p.filter(x=>x[1]!=null).map(x=>x[1]),both=p.filter(x=>x[1]!=null&&x[2]!=null);if(v.length<9)return {q:'insufficient',frames:v.length};let k=Math.max(3,Math.floor(v.length/4)),start=median(v.slice(0,k)),end=median(v.slice(-k)),coverage=v.length/p.length,paired=both.length/v.length,agree=both.filter(x=>Math.abs(12*Math.log2(x[1]/x[2]))<=1).length/Math.max(1,both.length);return {q:v.length>=12&&coverage>=.45&&paired>=.7&&agree>=.85?'usable':'uncertain',frames:v.length,start,end,delta:12*Math.log2(end/start),coverage,agree,paired}}
function validateDiagnostic({points,start,end,duration,alignment='manual',textVerified=false}={}){
 if(!Array.isArray(points)||!Number.isFinite(duration)||duration<=0||!Number.isFinite(start)||!Number.isFinite(end)||start<0||end>duration||start>=end)throw new TypeError('Invalid diagnostic interval');
 if(!['manual','expected-order','verified'].includes(alignment))throw new TypeError('Invalid alignment');
 if(points.some((p,i)=>!Array.isArray(p)||p.length!==3||!Number.isFinite(p[0])||p[0]<0||p[0]>duration||(i&&p[0]<=points[i-1][0])||p.slice(1).some(x=>x!==null&&(!Number.isFinite(x)||x<=0))))throw new TypeError('Invalid dual Praat frames');
 const acoustic=stats(points,start,end);
 return {acoustic,alignment,textVerified:textVerified===true,grade:null,isToneGrade:false,canAffectProgress:false,reason:acoustic.q!=='usable'?'insufficient-or-unstable-signal':alignment!=='verified'||textVerified!==true?'unverified-syllable':'native-speaker-validation-pending'};
}
export const ABOUT_ME_TARGETS=Object.freeze([{"zh":"来自","py":"láizì","tones":[2,4]},{"zh":"现在","py":"xiànzài","tones":[4,4]},{"zh":"住在","py":"zhù zài","tones":[4,4]},{"zh":"工作","py":"gōngzuò","tones":[1,4]},{"zh":"爱好","py":"àihào","tones":[4,4]},{"zh":"学习","py":"xuéxí","tones":[2,2]}].map(x=>Object.freeze({...x,tones:Object.freeze(x.tones)})));
export {validateDiagnostic};
