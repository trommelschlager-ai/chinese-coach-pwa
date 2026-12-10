// Research only. Uses isolated-syllable YIN contours, not text recognition.
// Fixed rules before replay; never imported by production lessons.
import {measure} from '../../assets/panda-go-tone-compare-yin-v1.worker.mjs';
import {execFileSync} from 'node:child_process';
import {readdirSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
const median=xs=>{const a=[...xs].sort((x,y)=>x-y);return(a[(a.length-1)>>1]+a[a.length>>1])/2};
export function isolatedTone(parts){
 if(parts?.length!==1)return null;
 const p=parts[0];
 if(p.length<16||p.slice(1).some((x,i)=>x[2]||x[0]-p[i][0]>.12))return null;
 const regions=[[.10,.25],[.30,.45],[.45,.60],[.60,.75],[.75,.90]];
 const windows=regions.map(([a,b])=>p.filter(x=>x[0]>=a&&x[0]<=b).map(x=>x[1]));
 if(windows.some(w=>w.length<2))return null;
 const y=windows.map(median),first=y[0],last=y[4],low=Math.min(...y.slice(1,4)),span=Math.max(...y)-Math.min(...y);
 const rise=last-first,down=first-low,up=last-low;
 // Third tone only when a distinct fall-rise is actually present; a low or
 // falling third is ambiguous without speaker calibration and context.
 if(down>=1.5&&up>=1.8&&span>=2.2)return 3;
 if(rise>=2.5&&y.slice(1).every((x,i)=>x>=y[i]-.85))return 2;
 if(rise<=-3&&y.slice(1).every((x,i)=>x<=y[i]+.85))return 4;
 if(span<=.9)return 1;
 return null;
}
export function evaluate(rows){
 const stats={total:0,graded:0,correct:0,abstain:0},matrix=Object.fromEntries([1,2,3,4].map(t=>[t,{1:0,2:0,3:0,4:0,abstain:0}]));
 const byVoice={},byTone={};
 for(const r of rows){
  const t=r.tone,p=r.prediction;
  if(![1,2,3,4].includes(t)||![null,1,2,3,4].includes(p))throw Error('invalid labelled row');
  matrix[t][p??'abstain']++;
  for(const s of [stats,byVoice[r.voice]??={total:0,graded:0,correct:0,abstain:0},byTone[t]??={total:0,graded:0,correct:0,abstain:0}]){
   s.total++;if(p===null)s.abstain++;else{s.graded++;if(p===t)s.correct++}
  }
 }
 const ratio=(a,b)=>b?a/b:null;
 const detail=s=>({...s,coverage:ratio(s.graded,s.total),accuracyAmongGraded:ratio(s.correct,s.graded)});
 return {...detail(stats),matrix,byVoice:Object.fromEntries(Object.entries(byVoice).map(([k,s])=>[k,detail(s)])),byTone:Object.fromEntries(Object.entries(byTone).map(([k,s])=>[k,detail(s)])),releaseApproved:false,limitation:'Two recorded voices and isolated intended tone labels only. Not independent human-rated learner errors or connected speech.'};
}
function run(root){
 const rows=[];
 for(const name of readdirSync(join(root,'audio')).sort()){
  const m=name.match(/^([a-z]+)([1-4])_(FV1|MV1)\.mp3$/);
  if(!m)continue;
  const raw=execFileSync('ffmpeg',['-nostdin','-v','error','-i',join(root,'audio',name),'-ac','1','-ar','16000','-f','f32le','-']);
  const samples=new Float32Array(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength));
  const result=measure(samples,16000,1);
  rows.push({syllable:m[1],tone:Number(m[2]),voice:m[3],prediction:isolatedTone(result.parts)});
 }
 if(rows.length!==262)throw Error('Expected pinned 262 clips; got '+rows.length);
 console.log(JSON.stringify(evaluate(rows),null,2));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 if(!process.argv[2])throw Error('Usage: node benchmark.mjs <pinned corpus>');
 run(process.argv[2]);
}
