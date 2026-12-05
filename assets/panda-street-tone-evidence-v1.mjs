// Research gate. Independent exact text agreement is necessary but never
// sufficient for phonetic alignment or a tone grade. No course progress writes.
const normalize=s=>String(s??'').normalize('NFC').replace(/[\p{P}\s]/gu,'');
export function prepareStreetASR(samples){
 if(!(samples instanceof Float32Array)||!samples.length||!samples.every(Number.isFinite))return null;
 let peak=0;for(const x of samples)peak=Math.max(peak,Math.abs(x));
 const gain=peak>=.001&&peak<.12?Math.min(16,.12/peak):1;
 return {samples:Float32Array.from(samples,x=>x*gain),gain,peak};
}
export function streetToneEvidence({expected,primary,secondary,analysis,reviewedIntervals,recordingId}={}){
 const target=normalize(expected),tokens=Array.from(target);
 const result=(status,extra={})=>({status,grade:null,canAffectProgress:false,...extra});
 if(!target||!/^\p{Script=Han}+$/u.test(target)||!recordingId)return result('invalid-target');
 if(!primary||!secondary||primary.engine!=='sherpa-zipformer-zh-14m'||secondary.engine!=='vosk-cn-0.22'||primary.recordingId!==recordingId||secondary.recordingId!==recordingId||primary.unprompted!==true||secondary.unprompted!==true)return result('text-unverified');
 if(normalize(primary.text)!==target||normalize(secondary.text)!==target)return result('text-mismatch');
 if(analysis?.status!=='candidate'||analysis.recordingId!==recordingId||!Array.isArray(analysis.syllables)||analysis.syllables.length!==tokens.length||analysis.syllables.some((s,i)=>s.token!==tokens[i]))return result('measurement-unavailable');
 const evidence=analysis.syllables.map(s=>({token:s.token,coverage:s.contour?'measured':'insufficient',grade:null}));
 // No per-syllable graph labels are asserted as true without reviewed timing.
 const valid=Array.isArray(reviewedIntervals)&&reviewedIntervals.length===tokens.length&&reviewedIntervals.every((r,i)=>r.recordingId===recordingId&&r.reviewed===true&&r.token===tokens[i]&&Number.isFinite(r.start)&&Number.isFinite(r.end)&&r.start>=0&&r.end>r.start&&(i===0||r.start>=reviewedIntervals[i-1].end)&&Math.abs(r.start-analysis.syllables[i].start)<=.02&&Math.abs(r.end-analysis.syllables[i].end)<=.02);
 if(!valid)return result('text-confirmed-boundaries-unverified',{boundarySource:'estimated',evidence});
 return result('reviewed-diagnostic-only',{boundarySource:'reviewed',evidence});
}
