import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch({headless:true,args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
try {
 for(const width of [360,393,412]){
  const context=await browser.newContext({viewport:{width,height:852},isMobile:true,hasTouch:true,permissions:['microphone']});
  try {
   const page=await context.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.addInitScript(()=>{
    // Seed only this disposable test context with two completed sections.
    localStorage.setItem('panda-go-premium-pilot-lesson1-v1',JSON.stringify({migrationV1:true,aboutOriginalVoiceV8:true,step:6,heardWords:[0,1,2,3,4,5],grammarDone:true,unlockedSection:2}));
    window.qaTracks=[];
    const get=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    navigator.mediaDevices.getUserMedia=async(...args)=>{const s=await get(...args);window.qaTracks.push(...s.getTracks());return s;};
   });
   await page.goto('http://127.0.0.1:4173/hsk2-about-me-premium-integration-pilot.html?step=6');
   const root=page.locator('[data-premium-pilot]'),validator=root.locator('[data-panda-validator]');
   await validator.waitFor();
   const before=await page.evaluate(()=>window.PandaGoHSK2Preview.getProgress());
   assert.equal(before.step,6);
   await validator.locator(':scope > summary').click();
   const select=validator.locator('select');
   assert.equal(await select.locator('option').count(),30);
   await select.selectOption('妈');
   const maAudio=page.waitForResponse(r=>r.url().includes('/lesson1-xiaoxiao-v260/ma1.mp3')&&r.ok());
   await root.getByRole('button',{name:'🔊 Образец',exact:true}).click();await maAudio;
   await select.selectOption('我来自中国');
   const reference=page.waitForResponse(r=>r.url().includes('/about14.mp3')&&r.ok());
   await root.getByRole('button',{name:'🔊 Образец',exact:true}).click();
   await reference;
   const start=root.getByRole('button',{name:'🎙 Записать',exact:true}),stop=root.getByRole('button',{name:'■ Остановить',exact:true}),replay=root.getByRole('button',{name:'🔊 Моя запись',exact:true});
   const status=root.locator('[data-premium-status]');
   await start.click();await status.filter({hasText:'Идёт запись'}).waitFor();
   await page.waitForTimeout(700);await stop.click();await status.filter({hasText:'Запись готова'}).waitFor();
   assert.equal(await replay.isEnabled(),true);
   assert.deepEqual(await page.evaluate(()=>window.PandaGoHSK2Preview.getProgress()),before);
   await select.selectOption('糖');assert.equal(await replay.isDisabled(),true);
   assert.equal(await root.locator('[data-mirror-graph] svg').count(),1);
   assert.equal(await root.getByRole('button',{name:'🔊 Образец',exact:true}).isDisabled(),true);
   assert.ok((await root.textContent()).includes('Аудиообразец пока не подключён'));
   assert.equal(await validator.locator('details').evaluate(el=>el.open),false);
   await start.click();await status.filter({hasText:'Идёт запись'}).waitFor();await page.waitForTimeout(700);await stop.click();
   await status.filter({hasText:/Это не ошибка тона|График измеренной высоты/}).waitFor();
   assert.equal(await replay.isEnabled(),true);
   assert.ok(await root.locator('[data-mirror-graph] svg').count()>=1);
   assert.deepEqual(await page.evaluate(()=>window.PandaGoHSK2Preview.getProgress()),before);
   await start.click();await status.filter({hasText:'Идёт запись'}).waitFor();
   await page.evaluate(()=>window.PandaGoHSK2Preview.goToStep(2));
   await page.waitForFunction(()=>window.qaTracks.length>=2&&window.qaTracks.every(t=>t.readyState==='ended'));
   assert.equal(await validator.count(),0);
   await page.evaluate(()=>window.PandaGoHSK2Preview.goToStep(6));await validator.waitFor();
   assert.equal(await replay.isDisabled(),true);
   assert.deepEqual(errors,[]);
   console.log('PASS lesson page '+width+'px: 30 targets, real reference URL, simulated recording, unchanged progress, navigation and mic cleanup');
  }finally{await context.close();}
 }
}finally{await browser.close();}
