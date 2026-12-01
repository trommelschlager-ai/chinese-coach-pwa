// Complete the current day storyboard through its visible controls.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {chromium} from 'playwright';

const base=process.env.PANDA_TEST_BASE||'http://127.0.0.1:4173';
const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
const dir=process.env.HSK2_QA_DIR||'qa/panda-voice-pilot';
const widths=(process.env.HSK2_QA_WIDTHS||'393').split(',').map(Number);
fs.mkdirSync(dir,{recursive:true});
try{
 for(const width of widths){
 const errors=[];
 const context=await browser.newContext({viewport:{width,height:{360:800,393:852,412:915}[width]||852},deviceScaleFactor:1,isMobile:true,hasTouch:true,locale:'ru-RU'});
 const page=await context.newPage();
 page.on('pageerror',error=>errors.push(error.message));


 // Start at the map and follow the same links as a learner with prior progress.
 await context.addInitScript(()=>{
  if(!location.pathname.endsWith('/hsk2-lesson1.html'))return;
  const key='panda-go-hsk2-lesson1-word-flow-review-v1';
  if(localStorage.getItem(key))return;
  const words=[0,1,2,3,4,5];
  localStorage.setItem(key,JSON.stringify({
   step:7,unlockedSection:4,heardWords:words,selfSpoken:words,grammarDone:true,
   quiz:[words.map(()=>true)],dayDone:true,chat:[]
  }));
 });
 await page.goto(base+'/hsk2-life-course.html?view=map',{waitUntil:'domcontentloaded'});
 const cards=page.locator('.pgc-feature-list .pgc-feature-card');
 await cards.first().waitFor({state:'visible'});
 assert.equal(await cards.count(),10);
 const day=page.locator('.pgc-feature-day');
 assert.match(await day.getAttribute('href'),/hsk2-lesson1\.html/);
 await Promise.all([page.waitForURL(/hsk2-lesson1\.html/),day.click()]);

 const locked=page.locator('.panda-ai-shortcut.is-locked');
 await locked.waitFor({state:'visible'});
 assert.equal(await page.locator('a.panda-ai-shortcut').count(),0);
 for(let question=0;question<3;question++)await page.locator('[data-chat="0"]').click();
 const link=page.locator('a.panda-ai-shortcut');
 await link.waitFor({state:'visible'});
 assert.match(await link.getAttribute('href'),/scenario=hsk2-my-day&from=hsk2-lesson1/);
 await page.reload();
 await link.waitFor({state:'visible'});
 await page.screenshot({path:dir+'/'+width+'-my-day-dialogue.png'});
 await Promise.all([page.waitForURL(/panda-voice-pilot\.html\?scenario=hsk2-my-day/),link.click()]);
 await page.locator('#pg346[data-day-scenario="ready"] #day-start').waitFor({state:'visible'});
 assert.deepEqual(errors,[],'No browser JS errors');
 console.log('PASS: HSK2 '+width+'px, map to lesson, three dialogue answers, persisted unlock and Panda AI entry.');
 await context.close();
 }
}finally{await browser.close()}
