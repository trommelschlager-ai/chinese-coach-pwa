// Compare engines on fixed MFA intervals; no grade or reviewed alignment.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {analyzePrompt} from '../assets/panda-tone-validator-v6.mjs';
import {prepareCallToneAudio} from '../assets/panda-ai-call-tone-targets-v1.mjs';
function candidate(shape){
 if(!Array.isArray(shape)||shape.length!==5||!shape.every(Number.isFinite))return null;
 const [a,b,c,d,e]=shape,range=Math.max(...shape)-Math.min(...shape),net=e-a;
 const valley=Math.min(b,c,d);
 const dip=Math.min(a-valley,e-valley);
 if(dip>=.8&&range>=1.2&&Math.abs(net)<=Math.max(2.5,range*.55))return 3;
 if(net>=2.5&&net>=range*.65&&e>=d-.4)return 2;
 if(net<=-2.5&&-net>=range*.65&&e<=d+.4)return 4;
 if(range<=2.5&&dip<.8)return 1;
 return null;
}
function candidateV2(shape){
 if(!Array.isArray(shape)||shape.length!==5||!shape.every(Number.isFinite))return null;
 if(shape.some((v,i)=>i>0&&Math.abs(v-shape[i-1])>8))return null;
 const [a,b,c,d,e]=shape,settled=[b,c,d,e];
 const settledRange=Math.max(...settled)-Math.min(...settled);
 // Initial phonation movement followed by a flat vowel is not a sustained rise.
 if(b-a>=.8&&settledRange<=1.25)return 1;
 // A fourth-tone peak may arrive after phonation onset. Require the subsequent
 // measured bins to fall, rather than treating the onset as the entire contour.
 if(b>=a&&b>=c&&c>=d-.4&&d>=e-.4&&b-e>=3&&b-e>=settledRange*.85)return 4;
 return candidate(shape);
}

function contextCandidate(shape,expected){
 if(![1,2,3,4].includes(expected))return null;
 const decision=candidateV2(shape);
 // Nonfinal or final low/falling third tones may overlap fourth tone.
 // A centered contour alone cannot resolve the register distinction.
 if(expected===3&&(decision===4||decision===1))return null;
 return decision;
}
// The presence of a tone diacritic selects a vowel nucleus ONLY; its value
// does not enter the pitch classifier. Include no adjacent unvoiced onset.
function nucleus(s){
 const p=s.phones.filter(p=>/[˥˦˧˨˩]/u.test(p.label));
 return p.length===1?{token:s.han,start:p[0].start,end:p[0].end}:null;
}
assert.deepEqual(nucleus({han:'你',phones:[{label:'ɲ',start:0,end:.1},{label:'i˨˩˦',start:.1,end:.25}]}),{token:'你',start:.1,end:.25});
assert.deepEqual(nucleus({han:'你',phones:[{label:'i˥˩',start:.1,end:.25}]}),{token:'你',start:.1,end:.25});
assert.equal(nucleus({han:'你',phones:[{label:'ɲ',start:0,end:.1}]}),null);

const read=p=>JSON.parse(readFileSync('reports/'+p,'utf8'));
const tracks=read('panda-praat-tracks-v612.json');
const aligned=read('panda-mfa-alignment-v612.json');
const manifest=read('panda-alignment-corpus-v612.json');
const previous=read('panda-mfa-f0-v612.json');
function median(values){const a=values.slice().sort((a,b)=>a-b);return (a[Math.floor((a.length-1)/2)]+a[Math.floor(a.length/2)])/2;}
function shape(points,start,end){
 const p=points.filter(x=>x.t>=start&&x.t<end);
 if(p.length<8)return null;
 const span=p.at(-1).t-p[0].t;if(span<.05||span<(end-start)*.35)return null;
 const bins=Array.from({length:5},()=>[]);
 for(const x of p)bins[Math.min(4,Math.floor(5*(x.t-p[0].t)/span))].push(12*Math.log2(x.hz));
 const levels=bins.map(b=>b.length?median(b):null);
 if(levels[0]===null||levels[4]===null||levels.filter(Number.isFinite).length<4)return null;
 const mid=median(levels.filter(Number.isFinite));return levels.map(x=>x===null?null:x-mid);
}
assert.equal(shape([],0,.1),null);
const steady=Array.from({length:21},(_,i)=>({t:i*.005,hz:200}));
assert.deepEqual(shape(steady,0,.101),[0,0,0,0,0]);
const rows=[];
for(const a of aligned.rows.filter(x=>x.status==='mfa-unreviewed')){
 const c=manifest.clips.find(x=>x.id===a.id),track=tracks.find(x=>x.id===a.id);
 const old=previous.rows.find(x=>x.id===a.id);
 assert.ok(c&&track&&old);
 const raw=execFileSync('ffmpeg',['-v','error','-i','reports/panda-alignment-corpus-v612/'+c.id+'.wav','-f','f32le','-ac','1','-ar','16000','pipe:1']);
 const samples=new Float32Array(raw.length/4);for(let i=0;i<samples.length;i++)samples[i]=raw.readFloatLE(i*4);
 const buffer={sampleRate:16000,getChannelData:()=>prepareCallToneAudio(samples).samples};
 const fusion=analyzePrompt(buffer,a.syllables.map(s=>s.han)).points??[];
 const syllables=a.syllables.map((s,i)=>{
  const expected=c.expectedSurfaceTones[i],v=nucleus(s);
  const full=shape(track.points,s.start,s.end),vowel=v?shape(track.points,v.start,v.end):null;
  const local=shape(fusion,s.start,s.end);
  const pairs=fusion.filter(p=>p.t>=s.start&&p.t<s.end).map(p=>{
   let nearest=null;for(const q of track.points)if(Math.abs(q.t-p.t)<=.008&&(!nearest||Math.abs(q.t-p.t)<Math.abs(nearest.t-p.t)))nearest=q;
   return nearest?Math.abs(12*Math.log2(p.hz/nearest.hz)):null;
  }).filter(Number.isFinite);
  return {han:s.han,expected,local:contextCandidate(local,expected),praatFull:contextCandidate(full,expected),praatVowel:contextCandidate(vowel,expected),localShape:local,praatFullShape:full,praatVowelShape:vowel,localFrames:fusion.filter(p=>p.t>=s.start&&p.t<s.end).length,praatFrames:track.points.filter(p=>p.t>=s.start&&p.t<s.end).length,pairedFrames:pairs.length,medianAbsDifferenceSt:pairs.length?median(pairs):null,octaveDisagreements:pairs.filter(x=>x>=10&&x<=14).length,reviewed:false,canGrade:false};
 });
 rows.push({id:a.id,zh:c.transcript,praatMs:track.ms,syllables});
 console.log('PRAAT_COMPARISON '+JSON.stringify(rows.at(-1)));
}
function tally(field){
 const out={match:0,mismatch:0,uncertain:0,excluded:0,measured:0};
 for(const r of rows)for(const s of r.syllables){
  if(s[field+'Shape']?.filter(Number.isFinite).length>=4)out.measured++;
  if(![1,2,3,4].includes(s.expected)){out.excluded++;continue}
  out[s[field]===null?'uncertain':s[field]===s.expected?'match':'mismatch']++;
 }return out;
}
const summary={recordings:rows.length,local:tally('local'),praatFull:tally('praatFull'),praatVowel:tally('praatVowel'),humanReviewed:0,canGrade:false,note:'Praat is an independent pitch estimator, not human ground truth. Same fixed automatic boundaries and frozen tone rules. Timing excludes MFA and is CI only.'};
console.log('PRAAT_SUMMARY '+JSON.stringify(summary));
writeFileSync('reports/panda-mfa-praat-v612.json',JSON.stringify({summary,rows},null,2)+'\n');
