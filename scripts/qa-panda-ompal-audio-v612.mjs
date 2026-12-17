// Frozen research-only acoustic comparison against public expert correctness.
// No speaker data, audio or per-syllable report exported. All abstentions
// counted in class denominators; automatic alignment/targets are provisional.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,readdirSync,existsSync} from 'node:fs';
import {join,basename} from 'node:path';
import {execFileSync} from 'node:child_process';
import {analyzePrompt,analyzeAlignedPrompt} from '../assets/panda-tone-validator-v6.mjs';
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

const prepared=JSON.parse(readFileSync('reports/panda-ompal-prepared-v612.json','utf8'));
const outDir='reports/panda-ompal-aligned-v612';
function files(dir){return readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?files(join(dir,e.name)):[join(dir,e.name)]);}
const outputs=existsSync(outDir)?files(outDir).filter(p=>p.endsWith('.json')):[];
function bounds(data,row){
 const tiers=Object.entries(data?.tiers??{}).filter(([k])=>k==='words'||k.endsWith(' - words'));
 if(tiers.length!==1)return null;
 const entries=tiers[0][1]?.entries?.filter(x=>x[2]?.trim());
 if(!Array.isArray(entries)||entries.length!==row.tokens.length)return null;
 if(entries.some((x,i)=>x[2]!==row.tokens[i]||!Number.isFinite(x[0])||!Number.isFinite(x[1])||x[0]<0||x[1]<=x[0]||x[1]>row.duration+.03||(i&&x[0]<entries[i-1][1]-.001)))return null;
 return entries.map(([start,end,token])=>({start,end,token}));
}
const stats=()=>({correct:{correct:0,incorrect:0,uncertain:0},incorrect:{correct:0,incorrect:0,uncertain:0}});
const totals={energy:stats(),mfa:stats()},toneStats=Object.fromEntries([1,2,3,4].map(t=>[t,{energy:stats(),mfa:stats()}]));
const reasons={};let aligned=0,processed=0,eligible=0;
// Diagnostic only: account for every label and every abstention without changing any decision.
const stageCounts={energy:{correct:{},incorrect:{}},mfa:{correct:{},incorrect:{}}};
function stage(k,truth,name){const bucket=stageCounts[k][truth];bucket[name]=(bucket[name]??0)+1;}
const reason=x=>{reasons[x]=(reasons[x]??0)+1;};
for(const row of prepared.rows){
 let baseline=null,mfa=null;
 if(row.status==='prepared'){
  const paths=outputs.filter(p=>basename(p)===row.id+'.json');
  const intervals=paths.length===1?bounds(JSON.parse(readFileSync(paths[0],'utf8')),row):null;
  const raw=execFileSync('ffmpeg',['-v','error','-i',row.wav,'-f','f32le','-ac','1','-ar','16000','pipe:1'],{maxBuffer:8*1024*1024});
  const samples=new Float32Array(raw.length/4);
  for(let i=0;i<samples.length;i++)samples[i]=raw.readFloatLE(i*4);
  const buffer={sampleRate:16000,getChannelData:()=>prepareCallToneAudio(samples).samples};
  baseline=analyzePrompt(buffer,row.tokens);processed++;
  if(intervals){mfa=analyzeAlignedPrompt(buffer,row.tokens,intervals.map(x=>({...x,end:Math.min(x.end,samples.length/16000)})));if(mfa.status==='candidate')aligned++;}
 }
 for(const label of row.labels){
  const truth=label.verdict,i=label.wordIndex,t=row.targets?.[i];
  if(row.status!=='prepared')reason(row.reason??'not-prepared');
  else if(![1,2,3,4].includes(t))reason('provisional-tone-ambiguous');
  else eligible++;
  for(const [k,analysis] of [['energy',baseline],['mfa',mfa]]){
   const syllable=analysis?.syllables?.[i];
   const decision=syllable?.token===row.tokens?.[i]?contextCandidate(syllable?.contour?.shape,t):null;
   const prediction=decision===null?'uncertain':decision===t?'correct':'incorrect';
   const shape=syllable?.contour?.shape;
   const cause=decision!==null?'decision:'+prediction:
     row.status!=='prepared'?'input:'+ (row.reason??'not-prepared'):
     ![1,2,3,4].includes(t)?'target:ambiguous':
     analysis?.status!=='candidate'?'analysis:'+(analysis?.status??'missing'):
     syllable?.token!==row.tokens?.[i]?'syllable:missing-or-mismatch':
     !Array.isArray(shape)||shape.length!==5||!shape.every(Number.isFinite)?'contour:incomplete':
     'classifier:abstained';
   stage(k,truth,cause);
   totals[k][truth][prediction]++;
   if(toneStats[t])toneStats[t][k][truth][prediction]++;
  }
 }
}
const metrics=matrix=>{
 const a=matrix.correct,b=matrix.incorrect,right=a.correct+a.incorrect+a.uncertain,wrong=b.correct+b.incorrect+b.uncertain;
 const graded=a.correct+a.incorrect+b.correct+b.incorrect;
 return {matrix,total:right+wrong,graded,coverage:graded/(right+wrong),accuracyAmongGraded:graded?(a.correct+b.incorrect)/graded:null,falseAcceptance:wrong?b.correct/wrong:null,falseRejection:right?a.incorrect/right:null,wrongDetected:wrong?b.incorrect/wrong:null};
};
const expectedCounts=Object.fromEntries(['correct','incorrect'].map(k=>[k,prepared.rows.flatMap(r=>r.labels).filter(l=>l.verdict===k).length]));
assert.equal(totals.energy.correct.correct+totals.energy.correct.incorrect+totals.energy.correct.uncertain,expectedCounts.correct);
assert.equal(totals.energy.incorrect.correct+totals.energy.incorrect.incorrect+totals.energy.incorrect.uncertain,expectedCounts.incorrect);
for(const k of ['energy','mfa'])for(const truth of ['correct','incorrect']){
 const stages=stageCounts[k][truth],matrix=totals[k][truth];
 assert.equal(Object.values(stages).reduce((a,b)=>a+b,0),Object.values(matrix).reduce((a,b)=>a+b,0));
 assert.equal(stages['decision:correct']??0,matrix.correct);
 assert.equal(stages['decision:incorrect']??0,matrix.incorrect);
}
const summary={source:'OMPAL (Hsieh et al., Interspeech 2025, DOI 10.21437/Interspeech.2025-983), CC BY 4.0',selected:prepared.rows.length,processed,aligned,eligible,abstentionReasons:reasons,stageCounts,energy:metrics(totals.energy),mfa:metrics(totals.mfa),perTone:toneStats,canGrade:false,note:'Speaker-disjoint check relative to the current development pilot, all selected speakers’ utterances, not population accuracy. Expert tone acceptability is independent, but expected surface targets and automatic phonetic boundaries are unreviewed. Missing/ambiguous labels remain abstentions. No learner audio or per-speaker results exported.'};
console.log('OMPAL_AUDIO_SUMMARY '+JSON.stringify(summary));
writeFileSync('reports/panda-ompal-audio-v612.json',JSON.stringify(summary,null,2)+'\n');
