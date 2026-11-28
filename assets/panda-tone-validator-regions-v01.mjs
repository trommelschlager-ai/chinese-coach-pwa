// Validator: tentative voiced regions from existing dual Praat tracks. These are NOT syllable boundaries.
function proposeVoicedRegions(points,duration,{gapSec=.18,padSec=.04,minFrames=5}={}){
 if(!Array.isArray(points)||!Number.isFinite(duration)||duration<=0||!Number.isFinite(gapSec)||gapSec<=0||!Number.isFinite(padSec)||padSec<0||padSec*2>=gapSec||!Number.isInteger(minFrames)||minFrames<1)throw new TypeError("Invalid input");
 if(points.some((p,i)=>!Array.isArray(p)||p.length!==3||!Number.isFinite(p[0])||p[0]<0||p[0]>duration||(i>0&&p[0]<=points[i-1][0])||p.slice(1).some(x=>x!==null&&(!Number.isFinite(x)||x<=0))))throw new TypeError("Invalid pitch frames");
 const clusters=[];
 for(const p of points){if(p[1]===null&&p[2]===null)continue;const last=clusters.at(-1);if(last&&p[0]-last.last<=gapSec){last.last=p[0];last.frames++;}else clusters.push({first:p[0],last:p[0],frames:1});}
 return clusters.map(c=>({start:Math.max(0,c.first-padSec),end:Math.min(duration,c.last+padSec),frames:c.frames,quality:c.frames>=minFrames?'candidate':'too-few-frames',alignment:'unverified',grade:null,canAffectProgress:false}));
}
function suggestIsolatedSyllables(points,duration,expectedCount,{mode}={}){
 if(!Number.isInteger(expectedCount)||expectedCount<1)throw new TypeError("Expected count required");
 const regions=proposeVoicedRegions(points,duration);
 const match=regions.length===expectedCount&&regions.every(r=>r.quality==='candidate');
 return {regions,status:mode!=='isolated'?'phrase-needs-alignment':match?'review-candidates':'manual-review-required',syllables:mode==='isolated'&&match?regions.map((r,i)=>({...r,expectedIndex:i})):[],grade:null,canAffectProgress:false};
}
export {proposeVoicedRegions,suggestIsolatedSyllables};
