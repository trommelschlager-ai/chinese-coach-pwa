// Real browser media/ASR pipeline, no stub transcripts and no cloud speech API.
// The WAV fixture acts as the microphone source, so this is not a human-device test.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {chromium} from 'playwright';
const origin='http://127.0.0.1:4173';
const fixtures=[['你好','assets/panda-live-voice-v2/hello.mp3','你好吗？'],['我很好','assets/panda-voice-clips-v411/p156.mp3','你好吗？'],['我是老师','assets/panda-live-voice-v3/p03.mp3','你是学生吗？',5000]];
const clean=s=>String(s??'').normalize('NFKC').replace(/[\p{P}\s]/gu,'');
const failures=[],dir=mkdtempSync(join(tmpdir(),'panda-asr-'));
try{
 for(const [expected,file,previous,leadMs=500] of fixtures){
  const wav=join(dir,'mic.wav');
  // Chromium fake input is a PCM WAV, with genuine recorded speech and quiet margins.
  execFileSync('ffmpeg',['-y','-v','error','-i',file,'-af',`adelay=${leadMs}:all=1,apad=pad_dur=1.5`,'-ar','48000','-ac','1','-c:a','pcm_s16le',wav]);
  const browser=await chromium.launch({args:['--no-sandbox','--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--use-file-for-fake-audio-capture='+wav+'%noloop']});
  try{
   const context=await browser.newContext({permissions:['microphone'],viewport:{width:393,height:800},isMobile:true,hasTouch:true,serviceWorkers:'block'});
   const page=await context.newPage();
   // Empty same-origin document, while actual worker, model and asset requests are untouched.
   await page.route(origin+'/__panda_asr_qa',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><title>ASR QA</title><button id="start">Start microphone</button>'}));
   await page.goto(origin+'/__panda_asr_qa');
   const t0=Date.now();
   await page.evaluate(async()=>{window.qaSpeech=await import('/assets/panda-ai-beginner-speech-v1.mjs?v=asr-602');});
   await page.evaluate(()=>window.qaSpeech.prepareBeginnerReserve());
   const warmMs=Date.now()-t0;
   await page.evaluate(()=>{document.getElementById('start').onclick=()=>{window.qaCapture=window.qaSpeech.recordBeginnerReserve({autoStop:true,endSilenceMs:850});};});
   await page.locator('#start').click();
   const result=await page.evaluate(async previous=>{
    const capture=window.qaCapture;if(!await capture.ready)throw Error('capture not ready');
    const blob=await capture.result;if(!blob?.size)throw Error('empty microphone recording');
    const t=performance.now();const raw=await window.qaSpeech.transcribeBeginnerReserve(blob,{trimShortReply:true,requireSpeechEvidence:true});
    const {resolveContextSpeech}=await import('/assets/panda-context-asr-v1.mjs?v=599');
    const resolved=resolveContextSpeech(raw,{previous});
    return {raw,text:resolved.text,status:resolved.status,recordedBytes:blob.size,decodeMs:Math.round(performance.now()-t)};
   },previous);
   console.log(JSON.stringify({expected,leadMs,warmMs,...result}));
   if(clean(result.text)!==clean(expected)||result.status==='uncertain')failures.push({expected,...result});
  }catch(error){failures.push({expected,error:String(error)});console.error('ASR_FIXTURE_FAILED',expected,String(error));}
  finally{await browser.close();}
 }
}finally{rmSync(dir,{recursive:true,force:true});}
console.log('Real browser microphone audio + local ASR: '+(fixtures.length-failures.length)+'/'+fixtures.length);
assert.deepEqual(failures,[],'Recorded Mandarin must survive real browser capture and actual Sherpa recognition');
