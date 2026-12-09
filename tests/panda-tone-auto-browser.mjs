import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
const base=process.env.PANDA_TEST_BASE||'http://localhost:5175';
const out='qa/panda-tone-auto';await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,args:['--autoplay-policy=no-user-gesture-required','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--use-file-for-fake-audio-capture='+process.env.PANDA_TEST_MIC_WAV]});
const context=await browser.newContext({viewport:{width:393,height:873},isMobile:true,hasTouch:true,permissions:['microphone'],userAgent:'Mozilla/5.0 (Linux; Android 15; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0.0.0 Mobile Safari/537.36'});
const page=await context.newPage();const errors=[],blocked=[];
page.on('pageerror',e=>errors.push(e.message));
await context.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin===new URL(base).origin||['blob:','data:'].includes(u.protocol))return r.continue();blocked.push(u.origin);return r.abort()});
try{
 await page.goto(base+'/panda-ai-tone-evidence-preview.html?call=1&lesson=1&from=hsk1-first&tone=1&toneEvidence=1&toneAuto=1');
 await page.waitForFunction(()=>window.PandaApprovedBridge337?.callPilot);
 await page.locator('.pgc-answer').click();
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
 assert.match(result.draft?.text||'',/你好/);
 await page.locator('.pgc-tone-summary').waitFor({state:'visible'});
 assert.equal(await page.locator('.pgc-text').evaluate(e=>e.open),false,'Automatic voice draft must not open overlay');
 await page.locator('.pgc-auto-confirm-text').waitFor({state:'visible'});
 assert.match(await page.locator('.pgc-auto-confirm-text').innerText(),/你好/);
 assert.equal(await page.locator('.pgc-tone-summary .pgc-tone-record-again:visible').count(),0);
 await page.screenshot({path:out+'/automatic.png'});
 await page.locator('.pgc-auto-confirm-text').click();
 await page.waitForFunction(()=>!window.PandaApprovedBridge337.callPilot.speechDraft());
 const after=await page.evaluate(()=>window.PandaApprovedBridge337.callPilot.tone());
 assert.equal(after.id,result.tone.id,'Confirming unchanged transcript must preserve same recording');
 assert.equal(after.status,'measured');
 await writeFile(out+'/result.json',JSON.stringify({result,errors,blocked},null,2));
 assert.equal(errors.length,0,errors.join('; '));
 console.log('PANDA_AUTO_TONE_OK '+JSON.stringify({phrase:result.draft.text,frames:result.tone.voicedFrames,manual:false,grade:null}));
}catch(e){await page.screenshot({path:out+'/failure.png'}).catch(()=>{});await writeFile(out+'/failure.json',JSON.stringify({error:String(e),errors,blocked,state:await page.evaluate(()=>({reserve:window.PandaApprovedBridge337?.callPilot?.reserve(),tone:window.PandaApprovedBridge337?.callPilot?.tone(),draft:window.PandaApprovedBridge337?.callPilot?.speechDraft()})).catch(()=>null)},null,2));throw e}
finally{await browser.close()}
