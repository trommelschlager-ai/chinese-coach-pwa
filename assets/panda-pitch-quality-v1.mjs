// Research-only presentation guard. Preserve raw frames and never infer tone labels.
export function inspectPitchQuality(points, syllables=[]) {
 const raw=points.filter(p=>Number.isFinite(p.t)&&Number.isFinite(p.hz)&&p.hz>0);
 const sorted=raw.map(p=>p.hz).sort((a,b)=>a-b);
 const center=sorted.length>=20?(sorted[Math.floor((sorted.length-1)/2)]+sorted[Math.floor(sorted.length/2)])/2:null;
 const display=[], flagged=[]; let gap=true;
 for(const p of raw){
  if(center===null||Math.abs(12*Math.log2(p.hz/center))>12){flagged.push({...p,reason:center===null?'insufficient-context':'wide-register-review'});gap=true;continue;}
  display.push({...p,break:gap||p.break===true||p.t-display.at(-1)?.t>.035});gap=false;
 }
 const intervals=syllables.map(s=>{const frames=display.filter(p=>p.t>=s.start&&p.t<s.end);const questionable=flagged.filter(p=>p.t>=s.start&&p.t<s.end).length;const span=frames.length>1?frames.at(-1).t-frames[0].t:0;return {token:s.token,start:s.start,end:s.end,frames:frames.length,questionable,span,alignmentVerified:false,status:questionable?'review-register':frames.length<8||span<(s.end-s.start)*.35?'insufficient-contour':'unverified-boundary'};});
 return {centerHz:center,display,flagged,intervals,grade:null,canAffectProgress:false};
}
