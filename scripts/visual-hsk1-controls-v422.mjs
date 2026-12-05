import assert from 'node:assert/strict';
import fs from 'node:fs';
import {chromium} from 'playwright';
const base=process.env.QA_BASE||'http://127.0.0.1:4173';
const out='qa/hsk1-controls-v422';
fs.mkdirSync(out,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE,args:['--no-sandbox']});
const lessons=[
 {n:1,url:'hsk1-first-v189.html',next:'#pg-next'},
 {n:2,url:'hsk1-second-v203.html',next:'#pg-next'},
 {n:3,url:'hsk1-third-v212.html',next:'#pg3-next'},
 {n:4,url:'hsk1-fourth-v214.html',next:'#pg3-next'},
 {n:5,url:'hsk1-fifth-v227.html',next:'#pg5-next'},
 {n:6,url:'hsk1-family-v231.html',next:'#pg5-next'},
 {n:7,url:'hsk1-weather-v231.html',next:'#pg5-next'}
];
try{
 for(const lesson of lessons){
  const page=await browser.newPage({viewport:{width:393,height:852},isMobile:true,hasTouch:true,deviceScaleFactor:1});
  page.on('pageerror',error=>{throw error});
  const response=await page.goto(base+'/'+lesson.url,{waitUntil:'load'});
  assert.equal(response?.status(),200,'HSK1 lesson '+lesson.n+' loads');
  const audio=page.locator('button[data-pg-control="audio"],button[data-say],button.audio,button.pg4-audio,button.pg4-audio-icon,button.tone-play,button.sound-sm').first();
  let visible=await audio.isVisible().catch(()=>false);
  for(let i=0;i<4&&!visible;i++){
   const next=page.locator(lesson.next);
   await next.waitFor({state:'visible'});
   if(!(await next.isEnabled()))break;
   await next.click();
   visible=await audio.isVisible().catch(()=>false);
  }
  assert(visible,'HSK1 lesson '+lesson.n+' must expose an audio control during early practice');
  const style=await audio.evaluate(el=>{const s=getComputedStyle(el);return {background:s.backgroundColor,backgroundImage:s.backgroundImage,border:s.borderTopColor,color:s.color}});
  assert(style.backgroundImage.includes('linear-gradient')||['rgb(255, 227, 248)','rgb(255, 241, 252)'].includes(style.background),'Lesson '+lesson.n+' audio button uses the approved pale-pink surface: '+JSON.stringify(style));
  assert.equal(style.border,'rgb(255, 181, 230)','Lesson '+lesson.n+' audio button uses the approved pink border');
  assert.equal(style.color,'rgb(84, 35, 121)','Lesson '+lesson.n+' audio control uses the approved plum foreground');
  await page.screenshot({path:out+'/hsk1-lesson'+lesson.n+'-audio-393x852.png',animations:'disabled'});
  console.log('PASS HSK1 lesson '+lesson.n+': shared pink/plum audio control at 393x852 '+JSON.stringify(style));
  await page.close();
 }
}finally{await browser.close()}
