import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
const out='qa/panda-tone-call-preview';await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,args:['--autoplay-policy=no-user-gesture-required','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
try{
 const context=await browser.newContext({viewport:{width:393,height:873},isMobile:true,hasTouch:true,permissions:['microphone']});
 const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
 // No external speech/TTS services in this browser smoke test.
 await page.route('**/*',r=>{const u=new URL(r.request().url());return ['localhost','127.0.0.1'].includes(u.hostname)||['blob:','data:'].includes(u.protocol)?r.continue():r.abort()});
 await page.goto('http://localhost:5173/panda-ai-tone-evidence-preview.html?call=1&lesson=1&from=hsk1-first&tone=1&toneEvidence=1');
 await page.waitForFunction(()=>window.PandaApprovedBridge337?.callPilot,{},{timeout:30000});
 await page.locator('.pgc-answer').click();
 await page.waitForFunction(()=>window.PandaApprovedBridge337.callPilot.snapshot().connected);
 await page.waitForFunction(()=>!window.PandaApprovedBridge337.callPilot.snapshot().voiceBusy,{},{timeout:30000});
 const started=await page.evaluate(()=>window.PandaApprovedBridge337.callPilot.recordTone('你好'));
 assert.equal(started,true);
 await page.waitForFunction(()=>['measured','unavailable'].includes(window.PandaApprovedBridge337.callPilot.tone()?.status),{},{timeout:35000});
 const result=await page.evaluate(()=>window.PandaApprovedBridge337.callPilot.tone());
 assert.equal(result.grade,null);assert.equal(result.canAffectProgress,false);
 // Fake microphone is not Chinese; this is lifecycle testing, not tone accuracy.
 await page.screenshot({path:out+'/call.png'});
 await writeFile(out+'/result.json',JSON.stringify({scope:'Fake microphone, actual call route, no external services; not a physical phone test',result,errors},null,2));
 assert.equal(errors.length,0,errors.join('; '));
}finally{await browser.close()}
