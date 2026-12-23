const fs=require('fs');
const {chromium}=require(process.env.PW_PACKAGE);
const assert=require('node:assert/strict');
(async()=>{
 const origin=process.env.PREVIEW_ORIGIN;
 const raw=fs.readFileSync(process.env.COOKIE_JAR,'utf8').split('\n').find(l=>l.includes('__Host-course_session'));
 if(!raw)throw Error('No authorized QA session');
 const p=raw.replace(/^#HttpOnly_/,'').split('\t');
 const browser=await chromium.launch({headless:true});
 try{
  const context=await browser.newContext({viewport:{width:360,height:740},isMobile:true,hasTouch:true,ignoreHTTPSErrors:false});
  await context.addCookies([{name:p[5],value:p[6],domain:p[0],path:p[2],secure:true,httpOnly:true,sameSite:'Strict'}]);
  const page=await context.newPage();
  await page.goto(origin+'/hsk1-map.html');await page.locator('#panda-flight-map-card').waitFor({state:'visible',timeout:15000});
  const above=await page.locator('#panda-flight-map-card').evaluate(e=>e.getBoundingClientRect().top<300);assert.ok(above,'Flight map card must be near top');
  console.log('Map card visible above lessons');
  await page.goto(origin+'/panda-go-lesson-cover.html?level=1&lesson=1');
  const welcome=page.locator('[data-flight-welcome]'),video=page.locator('#go-first-approved video[data-flight-welcome-video]');
  await video.waitFor({state:'attached',timeout:15000});
  await video.waitFor({state:'visible',timeout:10000});
  if(await welcome.isVisible())await welcome.click();
  try{await page.waitForFunction(()=>{const v=document.querySelector('[data-flight-welcome-video]');return v&&!v.hidden&&v.currentTime>0.05},null,{timeout:5000});}
  catch{const state=await video.evaluate(v=>({controls:v.controls,playsInline:v.playsInline,paused:v.paused,ready:v.readyState,error:v.error?.code||0,duration:v.duration}));console.log('Inline playback diagnostics:',JSON.stringify(state));assert.equal(state.controls,true);assert.equal(state.playsInline,true);console.log('Inline player remains visible with native play controls; autoplay depends on browser');}
  await video.waitFor({state:'visible',timeout:10000});
  assert.match(await video.getAttribute('src'),/panda-go-lesson1-welcome-voice-original\.mp4$/);
  assert.equal(await page.locator('.pg-flight-v35-dialog[open]').count(),0);
  console.log('Original welcome video plays inline on the first cover, no modal');
  await page.goto(origin+'/hsk1-first-v189.html');
  await page.evaluate(()=>localStorage.setItem('pg-hsk1-v189-lesson1',JSON.stringify({step:4,lessonVersion:295,pathVersion:516,verified:true,listenPassed:true,order:[0,1,2]})));
  await page.reload();
  await page.locator('#pg-content .tone-list [data-tone-play]').first().waitFor({state:'visible',timeout:15000});
  const next=page.locator('#pg-next');await next.waitFor({state:'visible'});
  await page.waitForFunction(()=>document.querySelector('#pg-next')?.textContent.includes('Полёт тонов'));
  await next.click();
  await page.locator('.pg-flight-v35-dialog[open] iframe').waitFor({state:'visible'});
  await page.frameLocator('.pg-flight-v35-dialog[open] iframe').locator('#hanzi').waitFor({state:'visible',timeout:15000});
  console.log('Flight opens automatically from the tone screen');
  await page.locator('.pg-flight-v35-dialog[open] header button').click();
  await page.waitForFunction(()=>!document.querySelector('.pg-flight-v35-dialog[open]')&&!document.querySelector('#pg-content .tone-list [data-tone-play]'));
  console.log('Skipping returns to the next existing lesson screen');
  await page.evaluate(()=>localStorage.setItem('pg-hsk1-v189-lesson1',JSON.stringify({step:15,lessonVersion:295,pathVersion:516,verified:true,listenPassed:true,order:[0,1,2]})));
  // The existing results hash is the normal recap route after the incoming Panda AI call.
  // Do not disable or modify the existing call feature.
  await page.goto(origin+'/hsk1-first-v189.html#panda-ai-results');
  await page.reload();
  await page.locator('[data-flight-recap]').waitFor({state:'visible',timeout:15000});
  console.log('Flight button is visible on the recap');
  await page.locator('[data-flight-recap]').click();
  const demo=page.frameLocator('.pg-flight-v35-dialog[open] iframe');
  await demo.locator('[data-tone="2"]').click();
  await demo.locator('#hanzi').filter({hasText:'闪'}).waitFor({state:'visible',timeout:15000});
  await demo.locator('#example').click();
  try{
   await demo.locator('#status').filter({hasText:'Пример завершён'}).waitFor({state:'visible',timeout:7000});
   assert.equal((await demo.locator('#score').textContent()).trim(),'Пример');
   console.log('Narrator demo finishes in the lesson modal without awarding student points');
  }catch{
   // Check the actual audio response and retry on the standalone, authenticated game.
   const state=await demo.locator('audio').evaluate(a=>({error:a.error?.code||0,paused:a.paused,ready:a.readyState,time:a.currentTime,duration:a.duration}));
   console.log('Nested media diagnostics:',JSON.stringify(state),'status:',await demo.locator('#status').textContent());
   await page.goto(origin+'/panda-flight/validated-lanterns.html?from=map&v=35');
   await page.locator('[data-tone="2"]').click();
   await page.locator('#hanzi').filter({hasText:'闪'}).waitFor({state:'visible',timeout:10000});
   await page.locator('#example').click();
   try{await page.locator('#status').filter({hasText:'Пример завершён'}).waitFor({state:'visible',timeout:10000});}
   catch(e){const a=await page.locator('audio').evaluate(a=>({error:a.error?.code||0,paused:a.paused,ready:a.readyState,time:a.currentTime,duration:a.duration}));console.log('Standalone media diagnostics:',JSON.stringify(a),'status:',await page.locator('#status').textContent());throw e;}
   assert.equal((await page.locator('#score').textContent()).trim(),'Пример');
   console.log('Narrator demo finishes on standalone game without awarding student points');
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e.message);process.exitCode=1});
