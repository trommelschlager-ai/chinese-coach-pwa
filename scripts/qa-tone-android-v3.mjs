import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch({headless:true,args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
try {
 for(const width of [360,393,412]){
 const ctx=await browser.newContext({viewport:{width,height:780},isMobile:true,hasTouch:true,permissions:['microphone']});
 const p=await ctx.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto('http://127.0.0.1:4173/panda-tone-android-qa-v3.html');
 await p.locator('html[data-qa-ready=true]').waitFor();
 assert.equal(await p.locator('#target option').count(),27);
 assert.equal(await p.locator('#target').inputValue(),'糖');
 assert.ok(await p.locator('#plot line').count()>5);
 assert.equal(await p.locator('#record').isEnabled(),true);
 await p.locator('#record').click();await p.locator('#status').filter({hasText:'Говори'}).waitFor();
 await p.waitForTimeout(700);await p.locator('#stop').click();await p.waitForFunction(()=>!document.getElementById('record').disabled);
 assert.ok((await p.locator('#metrics').textContent()).includes('точек'));
 assert.ok(await p.locator('#plot line').count()>5);
 assert.equal(await p.locator('#replay').isEnabled(),true);
 await p.locator('#target').selectOption('来自');assert.equal(await p.locator('#replay').isDisabled(),true);
 assert.deepEqual(errors,[]);
 await ctx.close();console.log('PASS '+width+'px');
 }
} finally {await browser.close();}
