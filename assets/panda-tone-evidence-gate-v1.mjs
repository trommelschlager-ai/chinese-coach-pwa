// Research-only evidence gate; never changes PCM, pitch points, ASR or progress.
// Reuse the existing frozen register guard. A flag means review, not a tone error.
import {inspectPitchQuality} from './panda-pitch-quality-v1.mjs';
export function describeContourEvidence(analysis) {
 const empty={status:'unavailable',syllables:[],grade:null,canAffectProgress:false};
 if(analysis?.status!=='candidate'||!Array.isArray(analysis.points)||!Array.isArray(analysis.syllables)||!analysis.syllables.length)return empty;
 const points=analysis.points, syllables=analysis.syllables;
 if(points.some((p,i)=>!Number.isFinite(p?.t)||!Number.isFinite(p?.hz)||p.hz<=0||(i&&p.t<=points[i-1].t))||
 syllables.some((s,i)=>!Number.isFinite(s?.start)||!Number.isFinite(s?.end)||s.start<0||s.end<=s.start||(i&&s.start<syllables[i-1].end)))return empty;
 const q=inspectPitchQuality(points,syllables);
 return {status:'diagnostic-only',grade:null,canAffectProgress:false,
  syllables:syllables.map((s,i)=>{
   const info=q.intervals[i],local=points.filter(p=>p.t>=s.start&&p.t<s.end);
   // Large adjacent jump across near-contiguous voiced frames: review only.
   // One octave is the same pre-existing 12-semitone register guard scale.
   const jumps=local.slice(1).filter((p,j)=>p.t-local[j].t<=.035&&Math.abs(12*Math.log2(p.hz/local[j].hz))>=12-1e-9).length;
   const state=!s.contour?'insufficient':info.questionable||jumps?'review':'contour-only';
   return {token:s.token,start:s.start,end:s.end,state,flaggedFrames:info.questionable,jumps,
    rawFrames:local.length,displayFrames:info.frames,alignmentVerified:false,grade:null,isToneGrade:false,canAffectProgress:false};
  })};
}
