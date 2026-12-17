// OMPAL metadata-only audit; published expert votes, no recordings or identities.
// Source: Hsieh et al., Interspeech 2025, DOI 10.21437/Interspeech.2025-983.
// CC BY 4.0. Upstream commit fixed before inspecting predictions.
// This is external research evidence, not reviewed phonetic boundaries or an
// Android release dataset. Do not promote it into the release gate.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
const sourceCommit='98df343ab6e0b1523c45720f8bcec512e689e35b';
const development=new Set(['02031','02015','02005','02045']);
const all=JSON.parse(readFileSync(process.argv[2],'utf8'));
assert.equal(Object.keys(all).length,1768,'Upstream annotation revision changed');
// Select by speaker identifier only, without consulting expert votes or audio.
const frequency=new Map();
for(const id of Object.keys(all)){const sp=id.slice(1,6);frequency.set(sp,(frequency.get(sp)??0)+1);}
const key=sp=>createHash('sha256').update('panda-v612-speaker-check-20261217:'+sp).digest('hex');
const ranked=[...frequency].filter(([sp,n])=>!development.has(sp)&&n>=10).map(([sp])=>sp).sort((a,b)=>key(a).localeCompare(key(b)));
const train=new Set([...development,...ranked.slice(0,4)]);
const test=new Set(ranked.slice(4,8));
assert.equal(train.size,8);assert.equal(test.size,4);
assert.ok([...test].every(sp=>!train.has(sp)));
const held=new Set([...train,...test]);
const counts={utterances:0,unanimousCorrect:0,unanimousIncorrect:0,disputed:0,invalid:0,multi:0};
const bySpeaker={},selected=[];
for(const [id,row] of Object.entries(all)){
 if(!/^\d{8}$/.test(id))throw Error('Invalid utterance ID');
 const speaker=id.slice(1,6);
 if(!held.has(speaker))continue;
 counts.utterances++;
 const c=bySpeaker[speaker]??={utterances:0,correct:0,incorrect:0};c.utterances++;
 assert.ok(Array.isArray(row.words)&&typeof row.text==='string');
 const labels=[];
 for(let i=0;i<row.words.length;i++){
  const w=row.words[i];
  if(w.text?.length!==1||!(/^\p{Script=Han}$/u.test(w.text[0]))){counts.multi++;continue;}
  const votes=w.tone?.map(String);
  if(!votes||votes.length<2||votes.some(x=>!['0','1'].includes(x))){counts.invalid++;continue;}
  if(!votes.every(x=>x===votes[0])){counts.disputed++;continue;}
  const verdict=votes[0]==='1'?'correct':'incorrect';
  counts[verdict==='correct'?'unanimousCorrect':'unanimousIncorrect']++;c[verdict]++;
  labels.push({wordIndex:i,han:w.text[0],verdict,expertVotes:votes.length});
 }
 selected.push({id,speaker,split:train.has(speaker)?'train':'test',transcript:row.text,labels,alignmentStatus:'not-reviewed',canGrade:false});
}
assert.ok(counts.utterances>0);
// Frozen pilot selection is based only on labels and IDs, never predictions.
// Include all utterances containing unanimously wrong tones; compare all
// correct labels in those same utterances to avoid cherry-picking successes.
const pilot=selected.sort((a,b)=>a.id.localeCompare(b.id));
assert.ok(pilot.every(x=>held.has(x.speaker)));
const summary={source:'https://github.com/phantomhsieh/OMPAL-corpus',sourceCommit,license:'CC BY 4.0',citation:'Hsieh et al., Interspeech 2025, DOI 10.21437/Interspeech.2025-983',totalUtterances:Object.keys(all).length,heldoutSpeakers:held.size,selection:'8 previously studied speakers for training; next 4 by same frozen hash ranking for test, all utterances',counts,splitCounts:Object.fromEntries(['train','test'].map(split=>[split,{recordings:pilot.filter(r=>r.split===split).length,correct:pilot.filter(r=>r.split===split).flatMap(r=>r.labels).filter(l=>l.verdict==='correct').length,incorrect:pilot.filter(r=>r.split===split).flatMap(r=>r.labels).filter(l=>l.verdict==='incorrect').length}])),pilot:{utterances:pilot.length,correct:pilot.flatMap(x=>x.labels).filter(x=>x.verdict==='correct').length,incorrect:pilot.flatMap(x=>x.labels).filter(x=>x.verdict==='incorrect').length},audioProcessed:0,canGrade:false,note:'Single-character word-level expert votes. Some neutral and variable tones remain; contextual targets and actual audio/phoneme intervals still need independent verification. Test speakers disjoint from both recent v612 experiments, not verified against all historical experiments or model training sets. Not a release dataset.'};
mkdirSync('reports',{recursive:true});
console.log('OMPAL_METADATA '+JSON.stringify(summary));
writeFileSync('reports/panda-ompal-metadata-v612.json',JSON.stringify({summary,pilot},null,2)+'\n');
