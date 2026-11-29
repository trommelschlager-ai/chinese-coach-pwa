import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch();
try{
 const ctx=await browser.newContext({viewport:{width:393,height:852}});
 const page=await ctx.newPage();
 await page.goto('http://127.0.0.1:4173/hsk2-about-me-premium-integration-pilot.html?step=1');
 await page.waitForFunction(()=>window.PandaGoHSK2Preview&&window.PandaPremiumPilot);
 const before=await page.evaluate(()=>window.PandaGoHSK2Preview.getProgress());
 assert.equal(await page.locator('.pg433-tabs button').count(),5);
 assert.equal(await page.locator('.pg433-tabs button:disabled').count(),0);
 for(const step of [2,4,6,3,5,7,8,1]){
  await page.evaluate(step=>window.PandaGoHSK2Preview.goToStep(step),step);
  assert.equal(await page.evaluate(()=>window.PandaGoHSK2Preview.getProgress().step),step);
 }
 const after=await page.evaluate(()=>window.PandaGoHSK2Preview.getProgress());
 for(const key of ['unlockedSection','heardWords','grammarDone','quiz','dayDone','mic','chat'])assert.deepEqual(after[key],before[key],key);
 assert.equal(await page.evaluate(()=>localStorage.getItem('pg-premium-pilot-course-progress-v1')),null);
 await page.goto('http://127.0.0.1:4173/hsk2-about-me-premium-integration-pilot.html?qa=0&step=1');
 await page.waitForFunction(()=>window.PandaGoHSK2Preview);
 assert.equal(await page.locator('.pg433-tabs button').count(),5);
 assert.ok(await page.locator('.pg433-tabs button:disabled').count()>0);
 console.log('PASS all eight screens open in QA, earned progress unchanged, ordinary locks retained with qa=0');
}finally{await browser.close()}
