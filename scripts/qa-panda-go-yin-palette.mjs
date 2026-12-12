import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const base='http://127.0.0.1:4173';
const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
try{
 for(const width of [360,393,412]){
  const context=await browser.newContext({viewport:{width,height:852},isMobile:true,hasTouch:true,locale:'ru-RU'});
  try{
   const page=await context.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   // Exercise the real renderer, stylesheet, audio decoding and worker on a
   // minimal same-origin fixture. This is NOT whole-lesson or physical mic QA.
   await page.route(base+'/yin-qa-fixture.html',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/assets/panda-go-tone-compare-v1.css"></head><body style="margin:8px"><div id="panel" class="pg-tone-compare" hidden></div><div id="legacy" class="pg-tone-compare"><svg><path class="pg-tone-guide" d="M0 0L10 10"/></svg></div></body></html>'}));
   await page.goto(base+'/yin-qa-fixture.html');
   await page.evaluate(async()=>{
    const m=await import('/assets/panda-go-tone-compare-yin-v1.mjs');
    const p=document.querySelector('#panel');
    window.runTone=async(text,file)=>m.showToneComparison(p,text,file?await (await fetch('/assets/lesson1-xiaoxiao-v260/'+file)).blob():null);
    await window.runTone('你好','nihao.mp3');
   });
   const p=page.locator('#panel');
   assert.equal(await p.getAttribute('data-voice'),'measured');
   assert.equal(await p.getAttribute('data-tone-palette'),'yin');
   assert.equal(await p.locator('.pg-tone-guide').count(),2);
   assert.ok(await p.locator('.pg-tone-voice').count()>0);
   assert.equal(await p.locator('.pg-tone-guide').first().evaluate(e=>getComputedStyle(e).stroke),'rgb(34, 197, 94)');
   assert.equal(await p.locator('.pg-tone-voice').first().evaluate(e=>getComputedStyle(e).stroke),'rgb(96, 165, 250)');
   assert.equal(await page.locator('#legacy .pg-tone-guide').evaluate(e=>getComputedStyle(e).stroke),'rgb(241, 197, 117)');
   assert.match(await p.innerText(),/Образец · схема тона/);
   assert.equal(await p.locator('.pg-tone-error').count(),0);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
   await page.evaluate(()=>window.runTone('我是学生','woshixuesheng.mp3'));
   assert.equal(await p.getAttribute('data-voice'),'measured');
   assert.equal(await p.locator('.pg-tone-voice').count(),1);
   assert.match(await p.innerText(),/слоги не удалось надёжно разделить/);
   await page.evaluate(()=>window.runTone('你好',null));
   assert.equal(await p.getAttribute('data-voice'),'unavailable');
   assert.equal(await p.locator('.pg-tone-voice').count(),0);
   assert.equal(await p.locator('.pg-tone-error').count(),0);
   assert.deepEqual(errors,[]);
   console.log('PASS: renderer + worker + actual MP3 + missing recording; '+width+'px');
  }finally{await context.close()}
 }
}finally{await browser.close()}


/* Real first lesson route, actual getUserMedia -> MediaRecorder -> decoder ->
   worker -> rendered comparison, using Chromium's simulated microphone. */
import {execFileSync} from 'node:child_process';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const dir=mkdtempSync(join(tmpdir(),'panda-mic-')),wav=join(dir,'nihao.wav');
try{
 execFileSync('ffmpeg',['-nostdin','-v','error','-i','assets/lesson1-xiaoxiao-v260/nihao.mp3','-ac','1','-ar','48000','-c:a','pcm_s16le','-af','apad=pad_dur=0.8',wav]);
 const micBrowser=await chromium.launch({headless:true,args:['--no-sandbox','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--use-file-for-fake-audio-capture='+wav]});
 try{
  const ctx=await micBrowser.newContext({viewport:{width:393,height:852},isMobile:true,hasTouch:true,permissions:['microphone'],serviceWorkers:'block'});
  try{
   const page=await ctx.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.goto(base+'/hsk1-first-v189.html',{waitUntil:'domcontentloaded'});
   const start=page.locator('#record-start'),stop=page.locator('#record-stop'),panel=page.locator('#go-tone-comparison');
   await start.waitFor({state:'visible',timeout:15000});
   for(let n=0;n<2;n++){
    await start.click();
    await stop.waitFor({state:'visible',timeout:10000});
    await page.waitForTimeout(2000);
    await stop.click();
    await panel.locator('.pg-tone-voice').first().waitFor({state:'visible',timeout:15000});
    assert.equal(await panel.getAttribute('data-voice'),'measured');
    assert.equal(await panel.locator('.pg-tone-guide').first().evaluate(e=>getComputedStyle(e).stroke),'rgb(34, 197, 94)');
    assert.equal(await panel.locator('.pg-tone-voice').first().evaluate(e=>getComputedStyle(e).stroke),'rgb(96, 165, 250)');
    assert.equal(await panel.locator('.pg-tone-error').count(),0);
    await page.locator('#record-listen').waitFor({state:'visible',timeout:10000});
   }
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
   await page.locator('#pg-next').click();
   await page.waitForFunction(()=>document.querySelector('#pg-counter')?.textContent.startsWith('02'),null,{timeout:10000});
   assert.equal(await page.locator('#go-tone-comparison').isVisible(),false);
   assert.deepEqual(errors,[]);
   console.log('PASS: actual lesson 1, simulated microphone, repeat recording, green/blue, next step, no stale contour');
  }finally{await ctx.close();}
 }finally{await micBrowser.close();}
}finally{rmSync(dir,{recursive:true,force:true});}


/* HSK1 lesson 2: same microphone and renderer, real approved question clip.
   Seed only test navigation state; use normal recording controls. */
const dir2=mkdtempSync(join(tmpdir(),'panda-mic-l2-')),wav2=join(dir2,'question.wav');
try{
 execFileSync('ffmpeg',['-nostdin','-v','error','-i','assets/panda-lesson2-xiaoxiao-v261/nishilaoshima.mp3','-ac','1','-ar','48000','-c:a','pcm_s16le','-af','apad=pad_dur=0.8',wav2]);
 const b2=await chromium.launch({headless:true,args:['--no-sandbox','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--use-file-for-fake-audio-capture='+wav2]});
 try{
  const ctx=await b2.newContext({viewport:{width:393,height:852},isMobile:true,hasTouch:true,permissions:['microphone'],serviceWorkers:'block'});
  try{
   await ctx.addInitScript(()=>localStorage.setItem('pg-hsk1-v203-pronouns',JSON.stringify({step:10,done:Array.from({length:12},(_,i)=>i<10),heard:true})));
   const page=await ctx.newPage();
   await page.goto(base+'/hsk1-second-v203.html',{waitUntil:'domcontentloaded'});
   const start=page.locator('[data-record-start]'),stop=page.locator('[data-record-stop]'),panel=page.locator('.pg-tone-compare');
   for(let n=0;n<2;n++){
    await start.click({timeout:15000});
    await page.waitForFunction(()=>!document.querySelector('[data-record-stop]')?.disabled);
    await page.waitForTimeout(3000);
    await stop.click();
    await panel.locator('.pg-tone-voice').first().waitFor({state:'visible',timeout:15000});
    assert.equal(await panel.getAttribute('data-voice'),'measured');
    assert.equal(await panel.getAttribute('data-tone-palette'),'yin');
    assert.equal(await panel.locator('.pg-tone-guide').first().evaluate(e=>getComputedStyle(e).stroke),'rgb(34, 197, 94)');
    assert.equal(await panel.locator('.pg-tone-voice').first().evaluate(e=>getComputedStyle(e).stroke),'rgb(96, 165, 250)');
    assert.equal(await panel.locator('.pg-tone-error').count(),0);
   }
   await page.locator('[data-spoken]').click();
   await page.locator('#pg-next').click();
   assert.equal(await panel.isVisible(),false);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
   console.log('PASS: actual lesson 2 with simulated microphone, repeat recording, green/blue, completion navigation');
  }finally{await ctx.close()}
 }finally{await b2.close()}
}finally{rmSync(dir2,{recursive:true,force:true})}


/* Lessons 5–7: existing speaking screen, original native sample via simulated mic. */
for(const [lesson,url,key,file,startSel,stopSel] of [
 [5,'hsk1-fifth-v227.html','pg-hsk1-l5-v227','lesson5-xiaoxiao-v272/016.mp3','[data-record-start]','[data-record-stop]'],
 [6,'hsk1-family-v231.html','pg-hsk1-l6-v231','lesson6-xiaoxiao-v274/011.mp3','[data-record]','[data-stop]'],
 [7,'hsk1-weather-v231.html','pg-hsk1-l7-v231','lesson7-xiaoxiao-v277/014.mp3','[data-record]','[data-stop]']
]){
 const tmp=mkdtempSync(join(tmpdir(),'panda-mic-l'+lesson+'-')),wavFile=join(tmp,'speech.wav');
 try{
  execFileSync('ffmpeg',['-nostdin','-v','error','-i','assets/'+file,'-ac','1','-ar','48000','-c:a','pcm_s16le','-af','apad=pad_dur=0.8',wavFile]);
  const br=await chromium.launch({headless:true,args:['--no-sandbox','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--use-file-for-fake-audio-capture='+wavFile]});
  try{
   const ctx=await br.newContext({viewport:{width:393,height:852},isMobile:true,hasTouch:true,permissions:['microphone'],serviceWorkers:'block'});
   try{
    await ctx.addInitScript(k=>localStorage.setItem(k,JSON.stringify({step:12,maxStep:12})),key);
    const page=await ctx.newPage();
    await page.goto(base+'/'+url,{waitUntil:'domcontentloaded'});
    const start=page.locator(startSel),stop=page.locator(stopSel),panel=page.locator('[data-go-recorded-tone]');
    for(let take=0;take<2;take++){
     await start.click({timeout:15000});
     await page.waitForFunction(s=>document.querySelector(s)&&!document.querySelector(s).disabled,stopSel);
     await page.waitForTimeout(4000);
     await stop.click();
     await panel.locator('.pg-tone-voice').first().waitFor({state:'visible',timeout:15000});
     assert.equal(await panel.getAttribute('data-voice'),'measured');
     assert.equal(await panel.getAttribute('data-tone-palette'),'yin');
     assert.equal(await panel.locator('.pg-tone-guide').first().evaluate(e=>getComputedStyle(e).stroke),'rgb(34, 197, 94)');
     assert.equal(await panel.locator('.pg-tone-voice').first().evaluate(e=>getComputedStyle(e).stroke),'rgb(96, 165, 250)');
     assert.equal(await panel.locator('.pg-tone-error').count(),0);
     assert.equal(await panel.count(),1);
    }
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
    console.log('PASS: lesson '+lesson+' native sample through simulated mic, repeat, green/blue, no red');
   }finally{await ctx.close()}
  }finally{await br.close()}
 }finally{rmSync(tmp,{recursive:true,force:true})}
}
