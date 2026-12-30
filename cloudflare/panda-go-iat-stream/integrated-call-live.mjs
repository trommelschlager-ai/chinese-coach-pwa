import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
const base='https://panda-chat-iat-stream-pilot.anton-tuchinn.workers.dev',key=process.env.OWNER_ACCESS_CODE;
const headers={Authorization:'Bearer '+key};
const get=async path=>{const r=await fetch(base+path,{headers});assert.ok(r.ok);return r.json()};
const initial=await get('/api/integrated-call-status');
if(initial.remaining!==3){console.log('INTEGRATED SKIP remaining '+initial.remaining);process.exit(0)}
assert.equal((await fetch(base+'/api/integrated-call-status')).status,403);
const old={iat:(await get('/api/status')).remaining,context:(await get('/api/context-status')).remaining,whisper:(await get('/api/whisper-benchmark-status')).remaining};
const verifyVoice=(reply,voice)=>{if(!voice)return false;assert.equal(voice.zh,reply);assert.ok(voice.source.startsWith('assets/'));const audio=Buffer.from(voice.audioBase64,'base64');assert.ok(audio.equals(readFileSync('../../'+voice.source)));return true};
assert.ok(verifyVoice(initial.intro.zh,initial.intro));
const tests=[['no-breakfast','day08','我早上不吃早饭。'],['work-time','day06','我九点去上班。'],['request-repeat','day11','我没听清楚，请再说一遍。']];
const norm=s=>String(s).normalize('NFKC').replace(/[\p{P}\s]/gu,'').replace(/飯/g,'饭').replace(/點/g,'点').replace(/聽/g,'听').replace(/請/g,'请');
let question=initial.intro.zh,history=[],rows=[];
for(const [name,id,expected] of tests){
 const pcm=execFileSync('ffmpeg',['-nostdin','-loglevel','error','-i','../../assets/panda-hsk2-my-day-voice-20261120/'+id+'.mp3','-ar','16000','-ac','1','-f','s16le','pipe:1']);
 const start=performance.now();const r=await fetch(base+'/api/integrated-call-turn',{method:'POST',headers:{...headers,'Content-Type':'application/octet-stream','X-Panda-Consent':'yes','X-Panda-Call-Context':encodeURIComponent(JSON.stringify({question,history}))},body:pcm,signal:AbortSignal.timeout(40000)});
 const j=await r.json();if(!r.ok){console.log('INTEGRATED RESULT '+JSON.stringify({name,http:r.status,error:j.error,remaining:j.remaining}));break;}
 const voiced=verifyVoice(j.reply,j.voice);const row={name,previous:question,heard:j.heard,exact:norm(expected)===norm(j.heard),mode:j.mode,reply:j.reply,voiced,voiceId:j.voice?.id??null,fallback:j.fallback,asrMs:j.asrMs,contextMs:j.contextMs,totalMs:Math.round(performance.now()-start),remaining:j.remaining};
 rows.push(row);console.log('INTEGRATED RESULT '+JSON.stringify(row));
 history.push({role:'assistant',text:question},{role:'user',text:j.heard});question=j.reply;
}
assert.equal((await get('/api/status')).remaining,old.iat);assert.equal((await get('/api/context-status')).remaining,old.context);assert.equal((await get('/api/whisper-benchmark-status')).remaining,old.whisper);
console.log('INTEGRATED SUMMARY '+JSON.stringify({completed:rows.length,exact:rows.filter(x=>x.exact).length,voiced:rows.filter(x=>x.voiced).length,fallback:rows.filter(x=>x.fallback).length,remaining:(await get('/api/integrated-call-status')).remaining,oldQuotasUnchanged:true}));
