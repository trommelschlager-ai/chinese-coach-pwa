import assert from 'node:assert/strict';
import fs from 'node:fs';
import {chromium} from 'playwright';
const base=process.env.QA_BASE||'http://127.0.0.1:4173';
fs.mkdirSync('qa/panda-street-approved-male',{recursive:true});
const browser=await chromium.launch({headless:true,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
try{
 for(const width of [360,393,412]){
  const ctx=await browser.newContext({viewport:{width,height:800},isMobile:true,hasTouch:true});
  const page=await ctx.newPage();const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base+'/panda-street-ai-preview.html',{waitUntil:'domcontentloaded'});
  await page.locator('#row1').waitFor({state:'visible',timeout:15000});
  await page.waitForFunction(()=>document.querySelector('#live-panda.show')?.textContent.includes('哈喽！最近怎么样？'),null,{timeout:15000});
  const greeting=page.waitForResponse(resp=>resp.url().includes('/assets/panda-street-voice-v20261125/13.mp3'),{timeout:8000});
  await page.locator('#row1').click();
  assert.equal((await greeting).status(),200,'Opening greeting must replay its exact male recording');
  await page.locator('#short').click();
  await page.locator('#body [data-i="0"]').click();
  for(const file of ['21.mp3','22.mp3','23.mp3']){
   await page.locator('#hear').waitFor({state:'visible',timeout:5000});
   const requested=page.waitForResponse(resp=>resp.url().includes('/assets/panda-street-voice-v20261125/'+file),{timeout:8000});
   await page.locator('#hear').click();
   const response=await requested;
   assert.equal(response.status(),200,'Approved male audio not served: '+file);
   if(file!=='23.mp3'){await page.locator('#other').click();}
  }
  await page.locator('#close').click();
  await page.locator('#topics').click();
  await page.locator('#body [data-topic="0"]').click();
  await page.locator('#body [data-topic-phrase="3"]').click();
  const selected=await page.locator('#body .hanzi').textContent();
  await page.locator('#reply').click();
  assert.equal(await page.locator('#live-panda .zh').textContent(),selected,'Selected topic must bind to displayed prompt');
  await page.locator('#close').click();
  await page.locator('#lessons').click();
  await page.waitForURL('**/panda-street-hsk1-map.html');
  assert.equal(new URL(page.url()).origin,new URL(base).origin,'Navigation must remain on the current origin');
  assert(!errors.length,'Street page JS errors: '+errors.join('; '));
  await page.screenshot({path:'qa/panda-street-approved-male/street-'+width+'.png',fullPage:false,animations:'disabled'});
  console.log('PASS Street 3 reviewed male MP3 clips '+width+'px');
  await ctx.close();
 }
}finally{await browser.close()}
