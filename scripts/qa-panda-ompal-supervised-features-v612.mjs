// Research feature extraction only. No audio or individual rows uploaded.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,readdirSync} from 'node:fs';
import {join,basename} from 'node:path';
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

// Short-syllable fallback: interpolate features only within observed voiced
// time, never fill an unvoiced gap >15 ms or repair octave jumps. Preserve the
// original vector verbatim whenever it is available.
function shortShape(points,start,end){
 const v=points.filter(p=>p.t>=start&&p.t<end&&Number.isFinite(p.hz)&&p.hz>0);
 if(v.length<5)return null;
 const span=v.at(-1).t-v[0].t;
 if(span<.025-1e-9||span<(end-start)*.35)return null;
 const levels=v.map(p=>12*Math.log2(p.hz));
 for(let i=1;i<v.length;i++)if(v[i].t<=v[i-1].t||v[i].t-v[i-1].t>.015+1e-9||Math.abs(levels[i]-levels[i-1])>4)return null;
 const bins=Array.from({length:5},(_,j)=>{
  const t=v[0].t+span*j/4;
  const k=v.findIndex(p=>p.t>=t-1e-10);
  if(k<=0)return levels[k===0?0:levels.length-1];
  const w=Math.max(0,Math.min(1,(t-v[k-1].t)/(v[k].t-v[k-1].t)));
  return levels[k-1]+w*(levels[k]-levels[k-1]);
 });
 const center=median(bins);
 return bins.map(x=>x-center);
}
const shortFixture=Array.from({length:7},(_,i)=>({t:i*.005,hz:200}));
assert.equal(shape(shortFixture,0,.031),null);
assert.deepEqual(shortShape(shortFixture,0,.031),[0,0,0,0,0]);
assert.equal(shortShape(shortFixture.slice(0,4),0,.031),null);
assert.equal(shortShape(shortFixture.map((p,i)=>({...p,hz:i===3?400:200})),0,.031),null);
assert.equal(shortShape(shortFixture.map((p,i)=>({...p,t:p.t+(i>=3?.03:0)})),0,.07),null);
function features(points,n,s,index,count,t,allowShort=false){
 if(!n||![1,2,3,4].includes(t)||n.end<=n.start)return null;
 let sh=shape(points,n.start,n.end);
 if(!sh||!sh.every(Number.isFinite)){
  if(!allowShort)return null;
  sh=shortShape(points,n.start,n.end);
 }
 if(!sh||!sh.every(Number.isFinite)||sh.some((v,i)=>i&&Math.abs(v-sh[i-1])>8))return null;
 const reg=register(points,s.start,s.end);
 const duration=n.end-n.start;
 const voiced=points.filter(p=>p.t>=n.start&&p.t<n.end);
 const span=voiced.at(-1).t-voiced[0].t;
 const base=[...sh,sh[4]-sh[0],Math.max(...sh)-Math.min(...sh),Math.min(...sh.slice(1,4))-Math.min(sh[0],sh[4]),Math.log(duration),Math.min(1,span/duration),index/Math.max(1,count-1),reg?Math.max(-1,Math.min(2,reg.center)):0,reg?Math.max(-1,Math.min(2,reg.max)):0,reg?1:0];
 const one=[1,2,3,4].map(x=>+(x===t));
 return [...one,...base,...one.flatMap(x=>base.map(y=>x*y))];
}
assert.equal(features([],null,{},0,1,1),null);
const rows=[];
const exclusionAudit=Object.fromEntries(['train','test'].map(split=>[split,Object.fromEntries(['correct','incorrect'].map(t=>[t,{}]))]));
const byTarget=Object.fromEntries(['train','test'].map(split=>[split,{}]));
for(const row of prepared.rows){
 assert.equal(row.split,'train','No held-out speaker may be used for this development run');
 const paths=outputs.filter(p=>basename(p)===row.id+'.json');
 const alignment=paths.length===1?JSON.parse(readFileSync(paths[0],'utf8')):null;
 const intervals=alignment?bounds(alignment,row):null;
 const points=tracks.get(row.id)??[];
 for(const l of row.labels){
  const i=l.wordIndex,t=contextTargets.get(row.id)?.[i]??null,s=intervals?.[i];
  const n=s?nucleus(alignment,s.start,s.end):null;
  const vector=s?features(points,n,s,i,row.tokens.length,t):null;
  let stage;
  if(row.status!=='prepared')stage='input:'+ (row.reason??'unavailable');
  else if(![1,2,3,4].includes(t))stage='target:unresolved';
  else if(!s)stage='alignment:missing';
  else if(!n)stage='nucleus:missing';
  else if(vector)stage='usable';
  else {
   const voiced=points.filter(p=>p.t>=n.start&&p.t<n.end);
   const span=voiced.length?voiced.at(-1).t-voiced[0].t:0;
   const sh=shape(points,n.start,n.end);
   stage=voiced.length<8?'pitch:too-few-frames':span<.05||span<(n.end-n.start)*.35?'pitch:short-span':!sh||!sh.every(Number.isFinite)?'pitch:incomplete-bins':'pitch:jump';
  }
  assert.equal(stage==='usable',vector!==null);
  const audit=exclusionAudit[row.split][l.verdict];
  audit[stage]=(audit[stage]??0)+1;
  const bucket=byTarget[row.split][t??'unresolved']??={correct:{total:0,usable:0},incorrect:{total:0,usable:0}};
  bucket[l.verdict].total++;if(vector)bucket[l.verdict].usable++;
  const shortVector=vector??(s?features(points,n,s,i,row.tokens.length,t,true):null);
  rows.push({speaker:row.speaker,split:row.split,truth:l.verdict,target:t,features:vector,shortFeatures:shortVector});
 }
}
assert.equal(rows.length,prepared.rows.reduce((a,r)=>a+r.labels.length,0));
assert.ok(rows.every(r=>!r.features||JSON.stringify(r.features)===JSON.stringify(r.shortFeatures)));
writeFileSync('reports/panda-ompal-supervised-features-v612.json',JSON.stringify(rows));
const ceilings={};
for(const split of ['train','test']){
 for(const truth of ['correct','incorrect']){
  const labels=rows.filter(r=>r.split===split&&r.truth===truth);
  assert.equal(Object.values(exclusionAudit[split][truth]).reduce((a,b)=>a+b,0),labels.length);
  assert.equal(exclusionAudit[split][truth].usable??0,labels.filter(r=>r.features!==null).length);
 }
 const errors=rows.filter(r=>r.split===split&&r.truth==='incorrect');
 const usable=errors.filter(r=>r.features!==null).length;
 ceilings[split]={errors:errors.length,usableErrors:usable,maxPossibleRecall:errors.length?usable/errors.length:null};
}
const auditReport={exclusionAudit,byTarget,ceilings,canGrade:false,note:'Diagnostic only: original feature vector and selection unchanged. Maximum recall assumes perfect classification of every usable error; does not establish actual accuracy.'};
console.log('SUPERVISED_EXCLUSION_AUDIT '+JSON.stringify(auditReport));
writeFileSync('reports/panda-ompal-supervised-exclusions-v612.json',JSON.stringify(auditReport,null,2)+'\n');
console.log('SUPERVISED_FEATURE_COUNTS '+JSON.stringify(Object.fromEntries(['train','test'].map(k=>[k,{labels:rows.filter(r=>r.split===k).length,usable:rows.filter(r=>r.split===k&&r.features).length}]))));
