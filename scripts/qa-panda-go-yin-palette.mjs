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
