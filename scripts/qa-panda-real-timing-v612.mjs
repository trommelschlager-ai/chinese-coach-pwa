// Research on existing teaching recordings only. No microphone or cloud ASR.
// Sherpa emission timestamps are hints, not verified phonetic boundaries.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {chromium} from 'playwright';
const report=JSON.parse(readFileSync('reports/panda-tone-contrast-v612.json','utf8'));
const origin='http://127.0.0.1:4173',browser=await chromium.launch({args:['--no-sandbox']}),rows=[];
try{
 const page=await browser.newPage({serviceWorkers:'block'});
 await page.route(origin+'/__tone_timing',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><title>Timing audit</title>'}));
 await page.goto(origin+'/__tone_timing');
 const warmMs=await page.evaluate(async()=>{
  const t=performance.now();
  window.qaSpeech=await import('/assets/panda-ai-beginner-speech-v1.mjs');
  window.qaTargets=await import('/assets/panda-ai-call-tone-targets-v1.mjs');
  await window.qaSpeech.prepareBeginnerReserve();
  return Math.round(performance.now()-t);
 });
 console.log('TIMING_WARM '+warmMs);
 for(const fixture of report.connected){
  const row=await page.evaluate(async({zh,file})=>{
   const {callToneTarget,callToneAnchors}=window.qaTargets;
   const source=await fetch('/'+file);if(!source.ok)throw Error('missing fixture '+file);
   const blob=await source.blob();
   let evidence=null;const t=performance.now();
   const raw=await window.qaSpeech.transcribeBeginnerReserve(blob,{trimShortReply:true,onEvidence:e=>evidence=e});
   const asrMs=Math.round(performance.now()-t);
   const decoded=await new OfflineAudioContext(1,1,16000).decodeAudioData(await blob.arrayBuffer());
   const samples=Float32Array.from(decoded.getChannelData(0));
   const target=callToneTarget(zh);
   const norm=x=>String(x??'').normalize('NFKC').replace(/[\p{P}\s]/gu,'');
   const exact=norm(raw)===norm(zh);
   const anchors=exact?callToneAnchors(evidence,target.zh,'unchanged',decoded.duration):null;
   const run=asrTiming=>new Promise((resolve,reject)=>{
    const started=performance.now();
    const worker=new Worker('/assets/panda-ai-call-tone-worker-v1.mjs',{type:'module'});
    const timer=setTimeout(()=>{worker.terminate();reject(Error('tone timeout'))},20000);
    worker.onmessage=e=>{clearTimeout(timer);worker.terminate();resolve({result:e.data,ms:Math.round(performance.now()-started)})};
    worker.onerror=e=>{clearTimeout(timer);worker.terminate();reject(Error(e.message||'tone worker error'))};
    worker.postMessage({samples:Float32Array.from(samples),sampleRate:decoded.sampleRate,text:zh,asrTiming,recovery:'unchanged',gradeEligible:false});
   });
   const unanchored=await run(null);
   const anchored=anchors?await run(evidence):null;
   return {zh,file,raw,exact,evidence,anchors,asrMs,unanchored,anchored};
  },fixture);
  assert.ok(row.unanchored.result.syllables?.every(s=>s.grade==='uncertain'));
  assert.ok(!row.anchored||row.anchored.result.syllables?.every(s=>s.grade==='uncertain'));
  rows.push(row);
  console.log('REAL_TIMING '+JSON.stringify({zh:row.zh,file:row.file,raw:row.raw,exact:row.exact,timing:row.evidence,anchors:row.anchors,asrMs:row.asrMs,without:row.unanchored.result.boundarySource,with:row.anchored?.result.boundarySource??null,withoutMs:row.unanchored.ms,withMs:row.anchored?.ms??null,withoutShapes:row.unanchored.result.syllables?.map(s=>({han:s.han,expected:s.expected,shape:s.shape})),withShapes:row.anchored?.result.syllables?.map(s=>({han:s.han,expected:s.expected,shape:s.shape}))}));
 }
}finally{await browser.close();}
const summary={recordings:rows.length,exact:rows.filter(r=>r.exact).length,usableTiming:rows.filter(r=>r.anchors).length,usedTiming:rows.filter(r=>r.anchored?.result.boundarySource==='asr-timestamp-hint').length,changedShapes:rows.filter(r=>r.anchored&&JSON.stringify(r.anchored.result.syllables?.map(s=>s.shape))!==JSON.stringify(r.unanchored.result.syllables?.map(s=>s.shape))).length,note:'ASR emissions are not verified phonetic boundaries. Recorded teaching audio only. CI timings, not Android.'};
assert.equal(rows.length,report.connected.length);
console.log('REAL_TIMING_SUMMARY '+JSON.stringify(summary));
writeFileSync('reports/panda-tone-real-timing-v612.json',JSON.stringify({summary,rows},null,2)+'\n');
