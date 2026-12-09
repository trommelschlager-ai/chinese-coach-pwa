import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
const base=process.env.PANDA_TEST_BASE||'http://localhost:5175';
const expected=(process.env.PANDA_TEST_EXPECTED_TEXT||'你好').normalize('NFC');
const slug=expected==='早上好'?'zaoshanghao':expected==='你好'?'nihao':expected.replace(/[^\p{L}\p{N}]+/gu,'-').toLowerCase();
const repeat=Number(process.env.PANDA_TEST_REPEAT||0);
const out='qa/panda-tone-auto';await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--use-file-for-fake-audio-capture='+process.env.PANDA_TEST_MIC_WAV]});
const context=await browser.newContext({viewport:{width:393,height:873},isMobile:true,hasTouch:true,permissions:['microphone'],userAgent:'Mozilla/5.0 (Linux; Android 15; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0.0.0 Mobile Safari/537.36'});
const page=await context.newPage();const errors=[],blocked=[],modelRequests=[];
page.on('request',r=>{if(/panda-sherpa-v34/.test(r.url()))modelRequests.push(r.url())});
page.on('pageerror',e=>errors.push(e.message));
await context.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin===new URL(base).origin||['blob:','data:'].includes(u.protocol))return r.continue();blocked.push(u.origin);return r.abort()});
try{
 await page.goto(base+'/panda-ai-tone-evidence-preview.html?call=1&lesson=1&from=hsk1-first&tone=1&toneEvidence=1&toneAuto=1');
 await page.waitForFunction(()=>window.PandaApprovedBridge337?.callPilot);
 await page.evaluate(()=>window.addEventListener('panda-ai-classic-voice-playing',()=>{const d=document.documentElement.dataset;d.testPandaAudioPlaying=String(Number(d.testPandaAudioPlaying||0)+1)}));
 await page.locator('.pgc-answer').click();
 await page.waitForFunction(()=>document.documentElement.dataset.testPandaAudioPlaying==='1',{}, {timeout:15000});
 await page.waitForFunction(()=>window.PandaApprovedBridge337.callPilot.snapshot().connected&&!window.PandaApprovedBridge337.callPilot.snapshot().voiceBusy);
 await page.locator('.pgc-speak').click();
 await page.locator('#speech-dialog').waitFor({state:'visible'});
 await page.locator('#speech-allow').click();
 // One voice action only. No separate tone recording or Stop press.
 await page.waitForFunction(()=>window.PandaApprovedBridge337.callPilot.reserve()==='on',{},{timeout:140000});
 await page.waitForFunction(()=>{const t=window.PandaApprovedBridge337.callPilot.tone();return t?.status==='measured'||t?.status==='unavailable'&&!!t.signal},{},{timeout:45000});
 const result=await page.evaluate(()=>({tone:window.PandaApprovedBridge337.callPilot.tone(),draft:window.PandaApprovedBridge337.callPilot.speechDraft()}));
 assert.equal(result.tone.status,'measured');assert.equal(result.tone.manual,false);assert.equal(result.tone.grade,null);assert.equal(result.tone.canAffectProgress,false);
 assert.ok(result.tone.pitch?.length||result.tone.syllables?.some(s=>s.shape?.some(Number.isFinite)));
 assert.ok((result.draft?.text||'').normalize('NFC').includes(expected),`ASR transcript did not contain ${expected}: ${result.draft?.text}`);
 await page.locator('.pgc-tone-summary').waitFor({state:'visible'});
 await page.waitForFunction(()=>document.querySelectorAll('.pgc-tone-summary .pgc-tone-cell svg').length>=2,{}, {timeout:10000});
 assert.equal(await page.locator('.pgc-text').evaluate(e=>e.open),false,'Automatic voice draft must not open overlay');
 await page.locator('.pgc-auto-confirm-text').waitFor({state:'visible'});
 assert.ok((await page.locator('.pgc-auto-confirm-text').innerText()).normalize('NFC').includes(expected));
 assert.ok((await page.locator('.pgc-own-line').innerText()).normalize('NFC').includes(expected),'The recognized “Ты: …” line must be visible');
 assert.equal(await page.locator('.pgc-tone-summary .pgc-tone-record-again:visible').count(),0);
 const firstVisual=await page.locator('.pgc-tone-summary .pgc-tone-cell svg').evaluateAll(nodes=>nodes.map(svg=>({height:parseFloat(getComputedStyle(svg).height),paths:[...svg.querySelectorAll('path')].map(p=>({stroke:p.getAttribute('stroke'),dash:p.getAttribute('stroke-dasharray')}))})));
 assert.ok(firstVisual.length>=2,'Per-syllable tone charts are visible');
 assert.equal(firstVisual.length,[...expected].length,'One measured chart is required per spoken syllable');
 for(const graph of firstVisual){assert.ok(graph.height>=33,`Graph height < 3x baseline: ${graph.height}`);assert.ok(graph.paths.some(p=>p.stroke==='#e5b84f'&&p.dash),'Missing dashed gold pedagogical guide');assert.ok(graph.paths.some(p=>p.stroke==='#21e6d0'&&!p.dash),'Missing solid turquoise measured voice');}
 const layout=await page.evaluate(()=>({height:innerHeight,scroll:document.documentElement.scrollHeight,card:document.querySelector('.pgc-tone-summary').getBoundingClientRect().toJSON(),controls:document.querySelector('.pgc-speak')?.getBoundingClientRect().toJSON()}));
 assert.ok(layout.scroll<=layout.height+2,'Call layout must fit the phone screen without scrolling');
 assert.ok(!layout.controls||layout.card.bottom<=layout.controls.top+2,'Tone chart overlaps the call controls');
 await page.screenshot({path:out+`/automatic-${slug}.png`});
 await page.locator('.pgc-auto-confirm-text').click();
 if(expected==='你好')await page.waitForFunction(()=>Number(document.documentElement.dataset.testPandaAudioPlaying)>=2,{}, {timeout:15000});
 await page.waitForFunction(()=>!window.PandaApprovedBridge337.callPilot.speechDraft());
 let after=await page.evaluate(()=>window.PandaApprovedBridge337.callPilot.tone());
 assert.equal(after.id,result.tone.id,'Confirming unchanged transcript must preserve same recording');
 assert.equal(after.status,'measured');
 assert.ok(await page.locator('.pgc-tone-summary').isVisible(),'Graph remains visible after transcript confirmation');
 assert.ok((await page.locator('.pgc-own-line').innerText()).normalize('NFC').includes(expected),'Transcript remains visible after confirmation');
 const modelRequestCount=modelRequests.length;
 for(let i=0;i<repeat;i++){
   await page.waitForFunction(()=>!window.PandaApprovedBridge337.callPilot.snapshot().voiceBusy);
   await page.locator('.pgc-speak').click();
   await page.waitForFunction(()=>window.PandaApprovedBridge337.callPilot.speechDraft()?.text);
   await page.waitForFunction(()=>{const t=window.PandaApprovedBridge337.callPilot.tone();return t?.status==='measured'||t?.status==='unavailable'&&!!t.signal;},{},{timeout:45000});
   const again=await page.evaluate(()=>({tone:window.PandaApprovedBridge337.callPilot.tone(),draft:window.PandaApprovedBridge337.callPilot.speechDraft(),reserve:window.PandaApprovedBridge337.callPilot.reserve()}));
   assert.equal(again.tone.status,'measured');assert.equal(again.tone.grade,null);assert.equal(again.tone.manual,false);
   assert.ok((again.draft?.text||'').normalize('NFC').includes(expected));assert.equal(again.reserve,'on','The local ASR model remains loaded during the call');
   assert.notEqual(again.tone.id,result.tone.id,'Each new spoken reply receives a new capture id');
   await page.locator('.pgc-tone-summary .pgc-tone-cell svg').first().waitFor({state:'visible'});
   await page.screenshot({path:out+`/automatic-${slug}-reply-${i+2}.png`});
   await page.locator('.pgc-auto-confirm-text').click();
   await page.waitForFunction(()=>!window.PandaApprovedBridge337.callPilot.speechDraft());
   after=await page.evaluate(()=>window.PandaApprovedBridge337.callPilot.tone());
   assert.equal(after.id,again.tone.id,'The second recording remains after confirmation');
   assert.equal(modelRequests.length,modelRequestCount,'The ASR model is not loaded again between replies');
 }
 await writeFile(out+`/result-${slug}.json`,JSON.stringify({result,firstVisual,layout,modelRequests:modelRequests.length,errors,blocked},null,2));
 assert.equal(errors.length,0,errors.join('; '));
 console.log('PANDA_AUTO_TONE_OK '+JSON.stringify({phrase:result.draft.text,frames:result.tone.voicedFrames,manual:false,grade:null,modelRequests:modelRequests.length,repeat}));
}catch(e){await page.screenshot({path:out+'/failure.png'}).catch(()=>{});await writeFile(out+'/failure.json',JSON.stringify({error:String(e),errors,blocked,state:await page.evaluate(()=>({reserve:window.PandaApprovedBridge337?.callPilot?.reserve(),tone:window.PandaApprovedBridge337?.callPilot?.tone(),draft:window.PandaApprovedBridge337?.callPilot?.speechDraft()})).catch(()=>null)},null,2));throw e}
finally{await browser.close()}
