// Offline MFA research on existing teaching recordings. Never learner audio.
// Forced alignment is a hypothesis, not a reviewed pronunciation grade.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,readdirSync,existsSync} from 'node:fs';
import {join,basename} from 'node:path';
export function parseMfa(data,clip){
 const bad=reason=>({status:'unusable',reason,reviewed:false,canGrade:false,syllables:[]});
 if(!data?.tiers||typeof data.tiers!=='object')return bad('missing tiers');
 const tiers=Object.entries(data.tiers);
 const find=label=>tiers.filter(([key])=>key===label||key.endsWith(' - '+label));
 const wordTiers=find('words'),phoneTiers=find('phones');
 if(wordTiers.length!==1||phoneTiers.length!==1)return bad('missing or ambiguous word/phone tier');
 const rows=wordTiers[0][1]?.entries,phones=phoneTiers[0][1]?.entries;
 if(!Array.isArray(rows)||!Array.isArray(phones))return bad('invalid entries');
 const meaningful=entries=>entries.filter(x=>Array.isArray(x)&&typeof x[2]==='string'&&x[2].trim()!=='');
 const words=meaningful(rows),segments=meaningful(phones);
 const valid=xs=>xs.every(([start,end,label],i)=>Number.isFinite(start)&&Number.isFinite(end)&&start>=0&&end>start&&end<=clip.duration+.03&&(!i||start>=xs[i-1][1]-.001)&&label.trim());
 if(!valid(words)||!valid(segments))return bad('invalid interval');
 if(words.length!==clip.syllables.length||words.some((x,i)=>x[2]!==clip.syllables[i].han))return bad('word tier does not match expected character sequence');
 if(segments.some(x=>/^(?:<unk>|spn|<eps>)$/i.test(x[2])))return bad('unknown phoneme');
 const syllables=words.map(([start,end,han])=>({han,start,end,phones:segments.filter(([a,b])=>Math.min(b,end)-Math.max(a,start)>.001).map(([a,b,label])=>({start:a,end:b,label})),reviewed:false}));
 if(syllables.some(s=>!s.phones.length))return bad('syllable without phone evidence');
 return {status:'mfa-unreviewed',reviewed:false,canGrade:false,syllables};
}
const clip={duration:1,syllables:[{han:'你'},{han:'好'}]};
const fixture={tiers:{words:{entries:[[0,.1,''],[.1,.4,'你'],[.4,.8,'好']]},phones:{entries:[[.1,.2,'n'],[.2,.4,'i'],[.4,.5,'h'],[.5,.8,'au']]}}};
assert.equal(parseMfa(fixture,clip).status,'mfa-unreviewed');
assert.equal(parseMfa(fixture,clip).canGrade,false);
assert.equal(parseMfa({...fixture,tiers:{...fixture.tiers,words:{entries:[[.1,.8,'你好']]}}},clip).status,'unusable');
assert.equal(parseMfa({...fixture,tiers:{...fixture.tiers,phones:{entries:[[.1,.8,'spn']]}}},clip).status,'unusable');
assert.equal(parseMfa({...fixture,tiers:{...fixture.tiers,words:{entries:[[.1,.5,'你'],[.4,.8,'好']]}}},clip).status,'unusable');
assert.equal(parseMfa({tiers:{}},clip).status,'unusable');
assert.equal(parseMfa({tiers:{...fixture.tiers,'speaker - words':fixture.tiers.words}},clip).status,'unusable');
if(process.argv.includes('--self-test')){console.log('MFA parser: 7/7 checks');process.exit(0);}
const manifest=JSON.parse(readFileSync('reports/panda-alignment-corpus-v612.json','utf8'));
const original=JSON.parse(readFileSync('reports/panda-tone-contrast-v612.json','utf8'));
const output='reports/panda-mfa-output-v612';
function files(dir){return readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?files(join(dir,e.name)):[join(dir,e.name)]);}
const paths=existsSync(output)?files(output).filter(x=>x.endsWith('.json')):[];
const rows=manifest.clips.map((c,i)=>{
 const matches=paths.filter(p=>basename(p)===c.id+'.json');
 const parsed=matches.length===1?parseMfa(JSON.parse(readFileSync(matches[0],'utf8')),c):{status:'unusable',reason:'missing or duplicate alignment',reviewed:false,canGrade:false,syllables:[]};
 const old=original.boundaryRows?.[i]?.bounds;
 const differences=parsed.status==='mfa-unreviewed'&&old?.length===parsed.syllables.length+1?parsed.syllables.slice(1).map((s,k)=>Math.round(1000*Math.abs(s.start-old[k+1]))):[];
 const row={id:c.id,zh:c.transcript,source:c.source,...parsed,estimatedBoundaryDifferencesMs:differences};
 console.log('MFA_ALIGNMENT '+JSON.stringify(row));return row;
});
const accepted=rows.filter(r=>r.status==='mfa-unreviewed');
const summary={recordings:rows.length,aligned:accepted.length,syllables:accepted.reduce((n,r)=>n+r.syllables.length,0),unusable:rows.length-accepted.length,humanReviewed:0,canGrade:false,note:'MFA estimates phonetic boundaries given a transcript. Agreement with a text or another estimate cannot validate a tone or learner accuracy. No audio export.'};
console.log('MFA_SUMMARY '+JSON.stringify(summary));
writeFileSync('reports/panda-mfa-alignment-v612.json',JSON.stringify({summary,rows},null,2)+'\n');
assert.ok(accepted.length>0,'No usable MFA alignments; inspect errors and dictionary coverage.');
