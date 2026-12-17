// Research only. No live grading, no audio export. Compare measured F0
// on estimated syllables and MFA-derived intervals. NEVER infer the spoken
// tone from the forced dictionary phone label or use it as a grade.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {analyzePrompt,analyzeAlignedPrompt} from '../assets/panda-tone-validator-v6.mjs';
import {prepareCallToneAudio} from '../assets/panda-ai-call-tone-targets-v1.mjs';
import {performance} from 'node:perf_hooks';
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
const original=JSON.parse(readFileSync('reports/panda-tone-contrast-v612.json','utf8'));
const manifest=JSON.parse(readFileSync('reports/panda-alignment-corpus-v612.json','utf8'));
const aligned=JSON.parse(readFileSync('reports/panda-mfa-alignment-v612.json','utf8'));
const rows=[];
for(const a of aligned.rows){
 if(a.status!=='mfa-unreviewed')continue;
 const c=manifest.clips.find(x=>x.id===a.id);
 const old=original.connected.find(x=>x.file===c.source);
 assert.ok(old&&old.zh===c.transcript&&a.syllables.length===c.syllables.length);
 const wav=readFileSync('reports/panda-alignment-corpus-v612/'+c.id+'.wav');
 // Decode the same 16 kHz PCM file with ffmpeg so WAV headers never become samples.
 const {execFileSync}=await import('node:child_process');
 const raw=execFileSync('ffmpeg',['-v','error','-i','pipe:0','-f','f32le','-ac','1','-ar','16000','pipe:1'],{input:wav,maxBuffer:8*1024*1024});
 const samples=new Float32Array(raw.length/4);
 for(let i=0;i<samples.length;i++)samples[i]=raw.readFloatLE(i*4);
 const prepared=prepareCallToneAudio(samples);
 const buffer={sampleRate:16000,getChannelData:()=>prepared.samples};
 const tokens=a.syllables.map(s=>s.han),duration=samples.length/16000;
 const clamp=s=>({token:s.token??s.han,start:Math.max(0,s.start),end:Math.min(duration,s.end)});
 const start=performance.now();
 const ordinary=analyzePrompt(buffer,tokens);
 const whole=analyzeAlignedPrompt(buffer,tokens,a.syllables.map(clamp));
 const vowels=a.syllables.map(nucleus);
 const vowelResults=vowels.map((v,i)=>v?analyzeAlignedPrompt(buffer,[tokens[i]],[clamp(v)]).syllables?.[0]?.contour?.shape??null:null);
 const measurementsMs=Math.round(performance.now()-start);
 const syllables=a.syllables.map((s,i)=>{
  const expected=c.expectedSurfaceTones[i],baseline=ordinary.syllables?.[i]?.contour?.shape??null,full=whole.syllables?.[i]?.contour?.shape??null,vowel=vowelResults[i];
  return {han:s.han,expected,baseline:contextCandidate(baseline,expected),mfaFull:contextCandidate(full,expected),mfaVowel:contextCandidate(vowel,expected),baselineShape:baseline,mfaFullShape:full,mfaVowelShape:vowel,nucleusDurationMs:vowels[i]?Math.round((vowels[i].end-vowels[i].start)*1000):null,reviewed:false,canGrade:false};
 });
 const row={zh:c.transcript,id:c.id,measurementsMs,syllables};rows.push(row);console.log('MFA_F0 '+JSON.stringify(row));
}
function tally(field){
 const result={match:0,mismatch:0,uncertain:0,excluded:0,measured:0,perTone:{}};
 for(const row of rows)for(const s of row.syllables){
  if(s[field+'Shape']?.filter(Number.isFinite).length>=4)result.measured++;
  if(![1,2,3,4].includes(s.expected)){result.excluded++;continue}
  const key=s[field]===null?'uncertain':s[field]===s.expected?'match':'mismatch';
  result[key]++;const t=result.perTone[s.expected]??={match:0,mismatch:0,uncertain:0};t[key]++;
 }
 return result;
}
assert.equal(rows.length,aligned.summary.aligned);
const summary={recordings:rows.length,baseline:tally('baseline'),mfaFull:tally('mfaFull'),mfaVowel:tally('mfaVowel'),humanReviewed:0,canGrade:false,note:'Same pitch engine and frozen candidate rules; differences are estimates only. MFA dictionary supplies expected labels, not observed tone. Short vowel windows may have too little F0 evidence.'};
console.log('MFA_F0_SUMMARY '+JSON.stringify(summary));
writeFileSync('reports/panda-mfa-f0-v612.json',JSON.stringify({summary,rows},null,2)+'\n');
