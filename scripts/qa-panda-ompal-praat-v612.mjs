// Paired pitch-engine comparison. No production changes, no per-recording output.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,readdirSync} from 'node:fs';
import {join,basename} from 'node:path';
import {execFileSync} from 'node:child_process';
import {analyzeAlignedPrompt} from '../assets/panda-tone-validator-v6.mjs';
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


function median(v){const s=[...v].sort((a,b)=>a-b);return (s[Math.floor((s.length-1)/2)]+s[Math.floor(s.length/2)])/2;}
function shape(points,start,end){
 const voiced=points.filter(p=>p.t>=start&&p.t<end);
 if(voiced.length<8)return null;
 const span=voiced.at(-1).t-voiced[0].t;
 if(span<.05||span<(end-start)*.35)return null;
 const bins=Array.from({length:5},()=>[]);
 for(const p of voiced)bins[Math.min(4,Math.floor(5*(p.t-voiced[0].t)/span))].push(12*Math.log2(p.hz));
 const levels=bins.map(b=>b.length?median(b):null);
 if(levels[0]===null||levels[4]===null||levels.filter(v=>v!==null).length<4)return null;
 const center=median(levels.filter(v=>v!==null));return levels.map(v=>v===null?null:v-center);
}
assert.equal(shape([],0,.1),null);
assert.deepEqual(shape(Array.from({length:21},(_,i)=>({t:i*.005,hz:200})),0,.101),[0,0,0,0,0]);
const read=p=>JSON.parse(readFileSync('reports/'+p,'utf8'));
const prepared=read('panda-ompal-prepared-v612.json'),independent=read('panda-ompal-praat-tracks-v612.json');
const previous=read('panda-ompal-audio-v612.json');
const tracks=new Map(independent.tracks.map(r=>[r.id,r.points]));
const contextTargets=new Map(independent.contextTargets.map(r=>[r.id,r.targets]));
function files(dir){return readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?files(join(dir,e.name)):[join(dir,e.name)]);}
const outputs=files('reports/panda-ompal-aligned-v612').filter(p=>p.endsWith('.json'));
function bounds(data,row){
 const tiers=Object.entries(data?.tiers??{}).filter(([k])=>k==='words'||k.endsWith(' - words'));
 if(tiers.length!==1)return null;
 const entries=tiers[0][1]?.entries?.filter(x=>x[2]?.trim());
 if(!Array.isArray(entries)||entries.length!==row.tokens.length)return null;
 if(entries.some((x,i)=>x[2]!==row.tokens[i]||!Number.isFinite(x[0])||!Number.isFinite(x[1])||x[0]<0||x[1]<=x[0]||x[1]>row.duration+.03||(i&&x[0]<entries[i-1][1]-.001)))return null;
 return entries.map(([start,end,token])=>({start,end,token}));
}

// Exploratory variants: nucleus boundaries alone; then register as a separate
// variable. The phone's tone mark locates the nucleus, never provides its tone.
// Relative register is not a validated speaker normalization.
function nucleus(data,start,end){
 const tiers=Object.entries(data?.tiers??{}).filter(([k])=>k==='phones'||k.endsWith(' - phones'));
 if(tiers.length!==1||!Array.isArray(tiers[0][1]?.entries))return null;
 const found=tiers[0][1].entries.filter(p=>Array.isArray(p)&&Number.isFinite(p[0])&&Number.isFinite(p[1])&&p[0]>=start-.001&&p[1]<=end+.001&&p[1]>p[0]&&typeof p[2]==='string'&&/[˥˦˧˨˩]/u.test(p[2]));
 return found.length===1?{start:Math.max(start,found[0][0]),end:Math.min(end,found[0][1])}:null;
}
function register(points,start,end){
 const st=points.filter(p=>p.t<start||p.t>=end).map(p=>12*Math.log2(p.hz)).filter(Number.isFinite).sort((a,b)=>a-b);
 if(st.length<80)return null;
 const lo=st[Math.floor(.1*(st.length-1))],hi=st[Math.floor(.9*(st.length-1))];
 if(hi-lo<4)return null;
 const values=points.filter(p=>p.t>=start&&p.t<end).map(p=>12*Math.log2(p.hz)).filter(Number.isFinite);
 if(values.length<8)return null;
 return {center:(median(values)-lo)/(hi-lo),max:(Math.max(...values)-lo)/(hi-lo)};
}
function registerCandidate(sh,reg,expected){
 if(!Array.isArray(sh)||sh.length!==5||!sh.every(Number.isFinite)||sh.some((v,i)=>i&&Math.abs(v-sh[i-1])>8))return null;
 if(reg&&reg.center<=.35&&reg.max<=.55&&sh[4]-sh[0]<=.5&&sh[4]-Math.min(...sh)<=1.5)return 3;
 return contextCandidate(sh,expected);
}
assert.deepEqual(nucleus({tiers:{phones:{entries:[[0,.05,'n'],[.05,.2,'i˨˩˦']]}}},0,.2),{start:.05,end:.2});
assert.equal(nucleus({tiers:{phones:{entries:[[0,.2,'n']]}}},0,.2),null);
assert.equal(registerCandidate([0,0,0,0,0],{center:.2,max:.3},3),3);
assert.equal(registerCandidate([0,0,0,0,0],{center:.8,max:.9},3),null);
const stats=()=>({correct:{correct:0,incorrect:0,uncertain:0},incorrect:{correct:0,incorrect:0,uncertain:0}});
const totals={panda:stats(),praat:stats(),consensus:stats(),pandaVowel:stats(),praatVowel:stats(),praatVowelRegister:stats()};
const paired={correct:{},incorrect:{}};
const contextMatrix=stats(),recoveredMatrix=stats();
let contextEligible=0;
const byTone=Object.fromEntries([1,2,3,4].map(t=>[t,Object.fromEntries(Object.keys(totals).map(k=>[k,stats()]))]));
let nucleusAvailable=0,registerAvailable=0;
const deltas=[];let matched=0,octave=0,eligible=0,pandaFrames=0,praatFrames=0;
function verdict(d,t){return d===null?'uncertain':d===t?'correct':'incorrect';}
for(const row of prepared.rows){
 let mfa=null,points=[],alignment=null;
 if(row.status==='prepared'){
  const paths=outputs.filter(p=>basename(p)===row.id+'.json');
  alignment=paths.length===1?JSON.parse(readFileSync(paths[0],'utf8')):null;
  const intervals=alignment?bounds(alignment,row):null;
  const raw=execFileSync('ffmpeg',['-v','error','-i',row.wav,'-f','f32le','-ac','1','-ar','16000','pipe:1'],{maxBuffer:8*1024*1024});
  const samples=new Float32Array(raw.length/4);
  for(let i=0;i<samples.length;i++)samples[i]=raw.readFloatLE(i*4);
  if(intervals)mfa=analyzeAlignedPrompt({sampleRate:16000,getChannelData:()=>prepareCallToneAudio(samples).samples},row.tokens,intervals.map(x=>({...x,end:Math.min(x.end,samples.length/16000)})));
  assert.ok(tracks.has(row.id));points=tracks.get(row.id);
 }
 for(const label of row.labels){
  const t=row.targets?.[label.wordIndex],truth=label.verdict,s=mfa?.syllables?.[label.wordIndex];
  let a=null,b=null,pv=null,qv=null,qr=null;
  if([1,2,3,4].includes(t)&&s&&s.token===row.tokens?.[label.wordIndex]){
   eligible++;
   a=contextCandidate(s.contour?.shape,t);b=contextCandidate(shape(points,s.start,s.end),t);
   const n=nucleus(alignment,s.start,s.end);
   if(n){
    nucleusAvailable++;
    pv=contextCandidate(shape(mfa.points,n.start,n.end),t);
    const vshape=shape(points,n.start,n.end),reg=register(points,s.start,s.end);
    qv=contextCandidate(vshape,t);
    if(reg)registerAvailable++;
    qr=registerCandidate(vshape,reg,t);
   }
   const local=mfa.points.filter(p=>p.t>=s.start&&p.t<s.end);
   const ext=points.filter(p=>p.t>=s.start&&p.t<s.end);
   pandaFrames+=local.length;praatFrames+=ext.length;
   for(const p of local){let q=null;for(const e of ext)if(Math.abs(e.t-p.t)<=.008&&(!q||Math.abs(e.t-p.t)<Math.abs(q.t-p.t)))q=e;
    if(q){const d=Math.abs(12*Math.log2(p.hz/q.hz));if(Number.isFinite(d)){matched++;deltas.push(d);if(d>=10&&d<=14)octave++;}}
   }
  }
  const choices={panda:verdict(a,t),praat:verdict(b,t),consensus:verdict(a!==null&&a===b?a:null,t),pandaVowel:verdict(pv,t),praatVowel:verdict(qv,t),praatVowelRegister:verdict(qr,t)};
  const expanded=contextTargets.get(row.id)?.[label.wordIndex];
  let contextChoice=choices.pandaVowel;
  if([1,2,3,4].includes(t))assert.equal(expanded,t);
  else if([1,2,4].includes(expanded)){
   contextEligible++;
   const n=s&&s.token===row.tokens?.[label.wordIndex]?nucleus(alignment,s.start,s.end):null;
   const decision=n?contextCandidate(shape(mfa.points,n.start,n.end),expanded):null;
   contextChoice=verdict(decision,expanded);
   recoveredMatrix[truth][contextChoice]++;
  }
  contextMatrix[truth][contextChoice]++;
  const key=choices.panda+'->'+choices.praat;paired[truth][key]=(paired[truth][key]??0)+1;
  for(const [k,v] of Object.entries(choices)){totals[k][truth][v]++;if(byTone[t])byTone[t][k][truth][v]++;}
 }
}
// Identical baseline on the very same run, or refuse the comparison.
assert.deepEqual(totals.panda,previous.mfa.matrix);
const expectedCounts=Object.fromEntries(['correct','incorrect'].map(k=>[k,prepared.rows.flatMap(r=>r.labels).filter(l=>l.verdict===k).length]));
for(const matrix of Object.values(totals)){assert.equal(Object.values(matrix.correct).reduce((a,b)=>a+b,0),expectedCounts.correct);assert.equal(Object.values(matrix.incorrect).reduce((a,b)=>a+b,0),expectedCounts.incorrect);}
const metrics=matrix=>{
 const a=matrix.correct,b=matrix.incorrect,right=a.correct+a.incorrect+a.uncertain,wrong=b.correct+b.incorrect+b.uncertain;
 const graded=a.correct+a.incorrect+b.correct+b.incorrect;
 return {matrix,total:right+wrong,graded,coverage:graded/(right+wrong),accuracyAmongGraded:graded?(a.correct+b.incorrect)/graded:null,falseAcceptance:wrong?b.correct/wrong:null,falseRejection:right?a.incorrect/right:null,wrongDetected:wrong?b.incorrect/wrong:null};
};

for(const truth of ['correct','incorrect']){
 assert.equal(Object.values(contextMatrix[truth]).reduce((a,b)=>a+b,0),Object.values(totals.pandaVowel[truth]).reduce((a,b)=>a+b,0));
 for(const k of ['correct','incorrect'])assert.equal(contextMatrix[truth][k],totals.pandaVowel[truth][k]+recoveredMatrix[truth][k]);
 assert.equal(Object.values(recoveredMatrix[truth]).reduce((a,b)=>a+b,0),independent.contextCounts[truth]['context-recovered']??0);
}
const summary={contextCounts:independent.contextCounts,contextEligible,contextExpanded:metrics(contextMatrix),contextRecoveredOnly:recoveredMatrix,targetReasons:independent.targetReasons,eligibleAligned:eligible,nucleusAvailable,registerAvailable,methods:Object.fromEntries(Object.entries(totals).map(([k,m])=>[k,metrics(m)])),paired,byTone,pitch:{pandaFrames,praatFrames,matched,medianAbsDifferenceSt:deltas.length?median(deltas):null,octaveDisagreements:octave},canGrade:false,note:'Same provisional targets and automatic MFA boundaries. Independent F0 does not establish correct pronunciation; consensus and new vowel/register variants are frozen exploratory rules on speakers disjoint from the current development pilot; historical overlap not audited. Register thresholds are hypotheses, not validated cutoffs. No audio or per-recording data exported.'};
console.log('OMPAL_PRAAT_SUMMARY '+JSON.stringify(summary));
writeFileSync('reports/panda-ompal-praat-v612.json',JSON.stringify(summary,null,2)+'\n');
