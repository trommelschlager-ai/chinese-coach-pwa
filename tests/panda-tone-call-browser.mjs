import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
const fixture=process.env.PANDA_TEST_MIC_WAV;
const base=process.env.PANDA_TEST_BASE||'http://localhost:5173';
const out=(process.env.PANDA_TEST_OUT||'qa/panda-tone-call-preview')+'/'+(fixture?'approved-audio':'default-mic');await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,args:['--autoplay-policy=no-user-gesture-required','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream',...(fixture?['--use-file-for-fake-audio-capture='+fixture]:[])]});
let page=null;
try{
 const context=await browser.newContext({viewport:{width:393,height:873},isMobile:true,hasTouch:true,permissions:['microphone']});
 const resources=new Set(),missing=new Set();
 context.on('response',r=>{const u=new URL(r.url());if(u.origin===new URL(base).origin){if(r.status()>=200&&r.status()<300)resources.add(decodeURIComponent(u.pathname));else if(r.status()===404)missing.add(decodeURIComponent(u.pathname));}});
 page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
 // No external speech/TTS services in this browser smoke test.
 await page.route('**/*',r=>{const u=new URL(r.request().url());return ['localhost','127.0.0.1'].includes(u.hostname)||['blob:','data:'].includes(u.protocol)?r.continue():r.abort()});
 await page.goto(base+(process.env.PANDA_TEST_PACKAGE==='1'?'/':'/panda-ai-tone-evidence-preview.html?call=1&lesson=1&from=hsk1-first&tone=1&toneEvidence=1'));
 await page.waitForFunction(()=>window.PandaApprovedBridge337?.callPilot,{},{timeout:30000});
 await page.locator('.pgc-answer').click();
 await page.waitForFunction(()=>window.PandaApprovedBridge337.callPilot.snapshot().connected);
 await page.waitForFunction(()=>!window.PandaApprovedBridge337.callPilot.snapshot().voiceBusy,{},{timeout:30000});
 // Permission at the browser level does not replace the application's consent.
 const denied=await page.evaluate(()=>window.PandaApprovedBridge337.callPilot.recordTone('你好'));
 assert.equal(denied,false,'Recording must not bypass app consent');
 await page.locator('.pgc-speak').click();
 await page.locator('#speech-dialog').waitFor({state:'visible'});
 await page.locator('#speech-allow').click();
 // Stop the ordinary recognition session before a separate diagnostic recording.
 await page.evaluate(()=>window.PandaApprovedBridge337.callPilot.pause());
 await page.waitForFunction(()=>!window.PandaApprovedBridge337.snapshot().active&&!window.PandaApprovedBridge337.callPilot.snapshot().voiceBusy);
 const started=await page.evaluate(()=>window.PandaApprovedBridge337.callPilot.recordTone('你好'));
 assert.equal(started,true,'Diagnostic capture did not start after consent');
 await page.waitForFunction(()=>['recording','processing','measured','unavailable'].includes(window.PandaApprovedBridge337.callPilot.tone()?.status));

 await page.waitForFunction(()=>['measured','unavailable'].includes(window.PandaApprovedBridge337.callPilot.tone()?.status),{},{timeout:35000});
 const result=await page.evaluate(()=>window.PandaApprovedBridge337.callPilot.tone());
 assert.equal(result.grade,null);assert.equal(result.canAffectProgress,false);
 assert.equal(result.phrase,'你好');
 assert.equal(result.manual,true);
 assert.ok(result.signal?.duration>=.12,'Decoded recording must exist');
 if(fixture)assert.equal(result.status,'measured','Approved voice fixture must produce a measured contour');
 if(result.status==='measured'){
  assert.ok(result.pitch?.length||result.syllables?.some(s=>s.shape?.some(Number.isFinite)),'Measured result must contain real contour data');
  if(result.syllables?.length)assert.equal(result.evidencePilot,true);
 }else assert.ok(!['empty-recording','capture-unavailable','worker-error','decode-or-worker','worker-timeout','capture-timeout'].includes(result.reason),'Recording pipeline failed: '+result.reason);
 await page.locator('.pgc-tone-detail').waitFor({state:'visible'});
 assert.match(await page.locator('.pgc-tone-detail').innerText(),/оценки правильности тона нет|тоны не оценивались/i);
 assert.equal(await page.locator('.pgc-tone-detail').getByText(/неправильный тон|ошибка произношения/i).count(),0);
 // Fake microphone is not Chinese; this is lifecycle testing, not tone accuracy.
 const close=page.locator('.pgc-tone-detail > header > button');
 assert.equal(await close.count(),1);
 const fit=await close.evaluate(b=>({client:b.clientWidth,scroll:b.scrollWidth}));
 assert.ok(fit.scroll<=fit.client+1,'Close label is clipped: '+JSON.stringify(fit));
 await page.screenshot({path:out+'/call.png'});
 await close.click();
 assert.equal(await page.locator('.pgc-tone-detail').isVisible(),false,'Close must dismiss diagnostic dialog');

 await writeFile(out+'/result.json',JSON.stringify({scope:fixture?'Approved existing Xiaoxiao audio via virtual microphone; contour/lifecycle only, not accuracy':'Default virtual microphone; insufficient-signal/lifecycle check, not a physical phone test',result,errors},null,2));
 await writeFile(out+'/resources.json',JSON.stringify({loaded:[...resources].sort(),missing:[...missing].sort()},null,2));
 assert.equal(errors.length,0,errors.join('; '));
 console.log('PANDA_CALL_BROWSER_OK '+JSON.stringify({fixture:!!fixture,status:result.status,frames:result.voicedFrames,signal:result.signal,grade:result.grade,canAffectProgress:result.canAffectProgress}));
}catch(e){
 if(page){await page.screenshot({path:out+'/failure.png'}).catch(()=>{});const details=await page.evaluate(()=>({status:window.PandaApprovedBridge337?.snapshot?.(),tone:window.PandaApprovedBridge337?.callPilot?.tone?.()})).catch(()=>null);await writeFile(out+'/failure.json',JSON.stringify({error:String(e),details},null,2));}
 throw e;
}finally{await browser.close()}
