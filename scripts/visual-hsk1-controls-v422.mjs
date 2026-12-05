import assert from 'node:assert/strict';
import fs from 'node:fs';
import {chromium} from 'playwright';
const base=process.env.QA_BASE||'http://127.0.0.1:4173';
const out='qa/hsk1-controls-v422';
fs.mkdirSync(out,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE,args:['--no-sandbox']});
try{
 const page=await browser.newPage({viewport:{width:393,height:852},isMobile:true,hasTouch:true,deviceScaleFactor:1});
 page.on('pageerror',error=>{throw error});
 const response=await page.goto(base+'/hsk1-fourth-v214.html',{waitUntil:'load'});
 assert.equal(response?.status(),200,'HSK1 lesson 4 loads');
 await page.locator('#pg3-next').click();
 const audio=page.locator('button[data-pg-control="audio"]').first();
 await audio.waitFor({state:'visible'});
 const style=await audio.evaluate(el=>{const s=getComputedStyle(el);return {backgroundImage:s.backgroundImage,border:s.borderTopColor,color:s.color}});
 assert.match(style.backgroundImage,/linear-gradient/,'Audio button uses the approved pink gradient');
 assert.equal(style.border,'rgb(255, 181, 230)','Audio button uses the approved pink border');
 assert.equal(style.color,'rgb(84, 35, 121)','Audio control uses the approved plum foreground');
 await page.screenshot({path:out+'/hsk1-lesson4-audio-393x852.png',animations:'disabled'});
 console.log('PASS HSK1 visual control check: lesson 4 audio button uses the current v422 pink/plum palette at 393x852.');
}finally{await browser.close()}
