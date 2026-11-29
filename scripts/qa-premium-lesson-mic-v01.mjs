import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {wordPitch} from '../assets/panda-tone-popup-premium-v1.mjs';
const rate=48000;
const sine=Float32Array.from({length:rate},(_,i)=>.15*Math.sin(2*Math.PI*180*i/rate));
assert.ok(wordPitch({sampleRate:rate,getChannelData:()=>sine}).length>8);
assert.deepEqual(wordPitch({sampleRate:rate,getChannelData:()=>new Float32Array(rate)}),[]);
const browser=await chromium.launch({headless:true,args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
try {
 for(const [width,height] of [[360,640],[393,780],[393,852],[412,915]]){
  const context=await browser.newContext({viewport:{width,height},isMobile:true,hasTouch:true,permissions:['microphone']});
  try {
   const page=await context.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.addInitScript(()=>{
    localStorage.setItem('panda-go-premium-pilot-lesson1-v1',JSON.stringify({migrationV1:true,aboutOriginalVoiceV8:true,step:6,heardWords:[0,1,2,3,4,5],grammarDone:true,unlockedSection:2}));
    window.qaTracks=[];
    const get=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    navigator.mediaDevices.getUserMedia=async(...args)=>{const s=await get(...args);window.qaTracks.push(...s.getTracks());return s;};
   });
   await page.goto('http://127.0.0.1:4173/hsk2-about-me-premium-integration-pilot.html?step=6');
   await page.waitForFunction(()=>Boolean(window.PandaTonePopup));
   const before=await page.evaluate(()=>window.PandaGoHSK2Preview.getProgress());
   assert.equal(before.step,6);
   assert.equal(await page.locator('.pg-standard-speech-row').count(),10);
   assert.equal(await page.locator('[data-premium-pilot]').count(),0);
   const ref=page.waitForResponse(r=>r.url().includes('/about01.mp3')&&r.ok());
   await page.locator('[data-mic="0"]').click();
   const popup=page.locator('dialog.premium-tone-popup');
   await popup.waitFor();await ref;
   assert.equal(await popup.locator('.tone-pop-word strong').innerText(),'来自');
   assert.match(await popup.locator('.tone-pop-expected').innerText(),/来 · 2/);
   await popup.getByRole('status').filter({hasText:'Говори сейчас'}).waitFor();
   await page.waitForTimeout(700);await popup.getByRole('button',{name:'■ Готово',exact:true}).click();
   await popup.getByRole('status').filter({hasText:/Сравни движение|Недостаточно чистого сигнала|График недоступен/}).waitFor();
   assert.equal(await popup.getByRole('button',{name:'🔊 Моя запись',exact:true}).isEnabled(),true);
   assert.equal(await popup.locator('.tone-pop-result').isVisible(),true);
   assert.deepEqual(await page.evaluate(()=>window.PandaGoHSK2Preview.getProgress()),before);
   const bounds=await popup.boundingBox();
   assert.ok(bounds.x>=0&&bounds.y>=0&&bounds.x+bounds.width<=width+1&&bounds.y+bounds.height<=height+1,'Popup fits viewport');
   await popup.getByRole('button',{name:'Закрыть',exact:true}).last().click();
   assert.equal(await popup.count(),0);
   await page.locator('[data-mic="8"]').click();
   await popup.waitFor();assert.equal(await popup.locator('.tone-pop-word strong').innerText(),'名字');
   await popup.getByRole('status').filter({hasText:'Говори сейчас'}).waitFor();
   await page.evaluate(()=>window.PandaGoHSK2Preview.goToStep(2));
   await page.waitForFunction(()=>window.qaTracks.length>=2&&window.qaTracks.every(t=>t.readyState==='ended'));
   assert.equal(await popup.count(),0);
   assert.deepEqual(errors,[]);
   console.log('PASS '+width+'x'+height+': popup, reference, recording, no automatic credit, navigation cleanup');
  }finally{await context.close();}
 }
}finally{await browser.close();}
