// Prepare an offline corpus for independent acoustic alignment and human review.
// Source: existing repository teaching recordings only. Never learner audio.
// Do not interpret these transcripts or ASR emissions as reviewed boundaries.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
const report=JSON.parse(readFileSync('reports/panda-tone-contrast-v612.json','utf8'));
const directory='reports/panda-alignment-corpus-v612';
mkdirSync(directory,{recursive:true});
const clips=report.connected.map((row,index)=>{
 const id='clip-'+String(index+1).padStart(2,'0'),source=row.file;
 assert.match(source,/^assets\/[^.][^\\]*\.mp3$/u);
 assert.ok(!source.split('/').includes('..'));
 const originalHash=createHash('sha256').update(readFileSync(source)).digest('hex');
 assert.equal(originalHash,row.hash);
 const tokens=row.syllables.map(s=>s.han);
 assert.equal(tokens.join(''),row.zh);
 assert.ok(tokens.every(t=>/^\p{Script=Han}$/u.test(t)));
 const wav=directory+'/'+id+'.wav';
 // No pitch, time or amplitude alteration. Resample to mono 16 kHz PCM.
 execFileSync('ffmpeg',['-y','-v','error','-i',source,'-ac','1','-ar','16000','-c:a','pcm_s16le',wav]);
 const duration=Number(execFileSync('ffprobe',['-v','error','-show_entries','format=duration','-of','default=noprint_wrappers=1:nokey=1',wav],{encoding:'utf8'}).trim());
 assert.ok(duration>0&&duration<20);
 writeFileSync(directory+'/'+id+'.lab',tokens.join(' ')+'\n');
 return {id,source,originalHash,wavHash:createHash('sha256').update(readFileSync(wav)).digest('hex'),sourceType:row.source,duration,transcript:row.zh,expectedSurfaceTones:row.syllables.map(s=>s.expected),syllables:tokens.map(han=>({han,start:null,end:null,reviewed:false})),alignmentStatus:'unreviewed',canGrade:false};
});
assert.equal(clips.length,12);
assert.equal(new Set(clips.map(c=>c.originalHash)).size,clips.length);
const manifest={schema:1,sampleRate:16000,channels:1,clips,annotationInstructions:'Use an independently generated phonetic alignment, then review actual consonant and vowel boundaries against the audio. No auto-derived boundaries count as reviewed. Nominal tone targets are not expert ratings of pronunciation. Do not use these clips for both tuning and final validation.',sourceCredits:'AUDIO-CREDITS.md and original lesson voice manifests',privacy:'Existing repository recordings only. WAV files stay in the runner; the workflow exports metadata only.'};
writeFileSync('reports/panda-alignment-corpus-v612.json',JSON.stringify(manifest,null,2)+'\n');
console.log('ALIGNMENT_CORPUS '+JSON.stringify({clips:clips.length,syllables:clips.reduce((n,c)=>n+c.syllables.length,0),reviewed:0,canGrade:false}));
