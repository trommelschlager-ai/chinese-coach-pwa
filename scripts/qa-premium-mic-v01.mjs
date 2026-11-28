import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch({headless:true,args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
try {
 const context=await browser.newContext({viewport:{width:393,height:852},permissions:['microphone']});
 const page=await context.newPage();
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/premium-mic-fixture.html',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><meta name="viewport" content="width=device-width"><main id="workspace"></main>'}));
 await page.goto('http://127.0.0.1:4173/premium-mic-fixture.html');
 await page.evaluate(async()=>{
  const {mountPilot}=await import('/assets/panda-premium-lesson-pilot-v1.mjs');
  const native=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
  window.captured=[];window.deny=false;window.defer=false;window.resolveCapture=null;
  navigator.mediaDevices.getUserMedia=async(...args)=>{
   if(window.deny)throw new DOMException('Denied','NotAllowedError');
   if(window.defer)await new Promise(r=>window.resolveCapture=r);
   const s=await native(...args);window.captured.push(...s.getTracks());return s;
  };
  window.state={step:6};const w=document.getElementById('workspace');
  window.pilot=mountPilot({workspace:w,app:w,words:[],clips:new Map(),normalize:x=>x,getState:()=>window.state,completed:()=>false,clearMedia:()=>{}});
  window.pilot.render();
 });
 const start=page.getByRole('button',{name:'🎙 Записать',exact:true});
 const stop=page.getByRole('button',{name:'■ Остановить',exact:true});
 const replay=page.getByRole('button',{name:'🔊 Моя запись',exact:true});
 const message=page.locator('[data-premium-status]');
 const target=page.locator('[data-panda-validator] select');
 await page.locator('[data-panda-validator] > summary').click();
 await page.evaluate(()=>window.deny=true);
 await start.click();await message.filter({hasText:'Нет разрешения'}).waitFor();
 assert.equal(await start.isEnabled(),true);
 await page.evaluate(()=>{window.deny=false;window.defer=true;});
 await start.click();await page.waitForFunction(()=>typeof window.resolveCapture==='function');
 await target.selectOption('现在');
 await page.evaluate(()=>{window.defer=false;window.resolveCapture();});
 await page.waitForFunction(()=>window.captured.length>0&&window.captured.every(t=>t.readyState==='ended'));
 assert.equal(await start.isEnabled(),true);
 await target.selectOption('来自');
 await start.click();await message.filter({hasText:'Идёт запись'}).waitFor();await page.waitForTimeout(700);await stop.click();
 await message.filter({hasText:'Запись готова'}).waitFor();assert.equal(await replay.isEnabled(),true);
 assert.equal(await page.evaluate(()=>window.captured.every(t=>t.readyState==='ended')),true);
 await target.selectOption('糖');assert.equal(await replay.isDisabled(),true);
 await start.click();await message.filter({hasText:'Идёт запись'}).waitFor();
 await page.evaluate(()=>{window.state.step=2;window.pilot.render();});
 await page.waitForFunction(()=>window.captured.every(t=>t.readyState==='ended'));
 assert.equal(await page.locator('[data-panda-validator]').count(),0);
 assert.deepEqual(errors,[]);
 console.log('PASS: Chromium simulated mic, denial/retry, pending permission cancellation, local phrase recording, stale replay reset, navigation cleanup');
} finally {await browser.close();}
