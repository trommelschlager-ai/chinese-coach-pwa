import assert from 'node:assert/strict';
import fs from 'node:fs';
import {chromium} from 'playwright';

const base=process.env.QA_BASE||'http://127.0.0.1:4173';
const dir='qa/hsk2-mobile-acceptance';
fs.mkdirSync(dir,{recursive:true});
const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
const visibleInViewport=async locator=>{
 const box=await locator.boundingBox();
 const viewport=locator.page().viewportSize();
 assert(box&&box.width>0&&box.height>0&&box.x>=-1&&box.y>=-1&&box.x+box.width<=viewport.width+1&&box.y+box.height<=viewport.height+1,
  'Control is clipped: '+JSON.stringify({box,viewport}));
};
try{
 for(const [width,height] of [[320,694],[360,800],[375,812],[393,852],[412,915],[430,932]]){
  const context=await browser.newContext({viewport:{width,height},isMobile:true,hasTouch:true,deviceScaleFactor:1,locale:'ru-RU',serviceWorkers:'block'});
  const page=await context.newPage();
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  try{
   await page.goto(base+'/hsk2-life-course.html?view=map',{waitUntil:'domcontentloaded'});
   const home=page.locator('.pgc-main-menu');
   await home.waitFor({state:'visible'});
   await visibleInViewport(home);
   assert.equal(await page.locator('.pgc-feature-card').count(),10);
   assert.equal((await page.locator('.pg433-pill').innerText()).trim(),'10 уроков');
   const cardsOnMap=page.locator('.pgc-feature-card');
   const destinations=await cardsOnMap.evaluateAll(els=>els.map(a=>({href:a.getAttribute('href').split('?')[0],preview:a.querySelector('.pgc-feature-tag').textContent.includes('ПРЕДПРОСМОТР')})));
   assert.deepEqual(destinations.map(x=>x.href),['./hsk2-about-me.html','./hsk2-lesson1.html','./hsk2-lesson3-work-study-preview.html','./hsk2-lesson4-hobby-preview.html','./hsk2-lesson5-friends-v2.html','./hsk2-lesson6-yesterday-preview.html','./hsk2-lesson7-future-preview.html','./hsk2-lesson8-shop-preview.html','./hsk2-lesson9-health-preview.html','./hsk2-lesson10-relationships-preview.html']);
   assert.deepEqual(destinations.map(x=>x.preview),[false,false,false,false,false,false,false,true,true,true],'Three preview lessons must still be individually identified');
   await page.screenshot({path:dir+'/'+width+'-catalog.png',animations:'disabled'});
   await home.click();
   await page.waitForURL(/index\.html#panda\/home/);
   // Current approved six-destination artwork, not the retired four-level menu.
   const homeArt=page.locator('.pg-six-approved .pg-six-art');
   await homeArt.waitFor({state:'visible'});
   await homeArt.evaluate(img=>img.decode());
   assert.equal(await homeArt.getAttribute('src'),'./assets/panda-go-scenic-motion-v3.webp');
   const links=page.locator('.pg-six-approved .pg-six-hit');
   assert.equal(await links.count(),6);
   assert.deepEqual(await links.evaluateAll(els=>els.map(a=>a.getAttribute('href'))),['./hsk-course-cover.html','./hsk-course-cover.html?level=2','./panda-street-hsk1-map.html','./hsk2-life-course.html?view=map','./panda-voice-pilot.html','./panda-street-ai-preview.html']);
   for(let i=0;i<6;i++)await visibleInViewport(links.nth(i));
   await page.screenshot({path:dir+'/'+width+'-home.png',animations:'disabled'});
   await page.goto(base+'/hsk2-lesson1.html?step=2',{waitUntil:'domcontentloaded'});
   await page.locator('#app[data-view="2"] .word-row').first().waitFor({state:'visible'});
   assert.equal(await page.locator('#app[data-view="2"] .word-row').count(),6);
   await visibleInViewport(page.locator('#next'));
   await page.screenshot({path:dir+'/'+width+'-day-words.png',animations:'disabled'});
   // Simulate restored listening progress without claiming audio playback was tested.
   await page.evaluate(()=>{const k='panda-go-hsk2-lesson1-word-flow-review-v1';const s=JSON.parse(localStorage.getItem(k)||'{}');s.step=2;s.heardWords=[0,1,2,3,4,5];localStorage.setItem(k,JSON.stringify(s));});
   await page.reload({waitUntil:'domcontentloaded'});
   await page.locator('#app[data-view="2"] .word-row').first().waitFor();
   assert.match(await page.locator('.audio-note').first().innerText(),/6 из 6.*Можно продолжать/);
   assert.equal(await page.locator('#next').isEnabled(),true);
   await visibleInViewport(page.locator('#next'));
   const examples=page.locator('.pg433-tabs button').nth(4);
   assert.equal(await examples.isEnabled(),false,'Examples remains locked until prerequisites');
   assert.equal(await examples.evaluate(el=>getComputedStyle(el,'::after').content),'none');
   await page.locator('#next').click();
   const rule=page.locator('.rule-cloud');await rule.waitFor();
   assert.equal(await rule.evaluate(el=>getComputedStyle(el).backgroundImage),'none');
   assert.equal(await rule.evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(246, 235, 214)');
   assert.equal(await page.locator('.grammar-explain').evaluate(el=>getComputedStyle(el).color),'rgb(235, 217, 184)');
   await page.screenshot({path:dir+'/'+width+'-day-rule.png',animations:'disabled'});
   await page.goto(base+'/hsk2-lesson7-future-preview.html?step=2',{waitUntil:'domcontentloaded'});
   const cards=page.locator('.l7-horizontal-card');
   await cards.first().waitFor({state:'visible'});
   assert.equal(await cards.count(),8);
   const layout=await cards.evaluateAll(els=>els.map(el=>{const r=el.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,audio:!!el.querySelector('button.orb'),py:!!el.querySelector('.py'),ru:!!el.querySelector('.ru')};}));
   assert(layout.every((r,i)=>Math.abs(r.x-layout[0].x)<2&&r.w>width*.8&&r.audio&&r.py&&r.ru&&(!i||r.y>=layout[i-1].y+layout[i-1].h-1)),JSON.stringify(layout));
   await visibleInViewport(page.locator('#next'));
   await page.screenshot({path:dir+'/'+width+'-future-words.png',animations:'disabled'});
   const workspace=page.locator('.pg433-content');
   assert(await workspace.evaluate(el=>el.scrollWidth<=el.clientWidth+1),'Vocabulary workspace horizontal overflow '+width);
   const collisions=await cards.evaluateAll(els=>els.flatMap((card,i)=>{
    const parts=[...card.querySelectorAll(':scope > .l7-horizontal-art,:scope > .l7-horizontal-hanzi,:scope > .l7-horizontal-translation,:scope > button.orb')];
    const rects=parts.map(el=>el.getBoundingClientRect());const result=[];
    if(parts.length!==4)result.push('missing components '+i);
    if(parts.length===4){const hit=rects[3],cardBox=card.getBoundingClientRect();if(hit.left<cardBox.left-1||hit.right>cardBox.right+1||hit.top<cardBox.top-1||hit.bottom>cardBox.bottom+1)result.push('audio hit area outside card '+i);}
    for(let j=1;j<rects.length;j++)if(rects[j].left<rects[j-1].right-1)result.push('column collision '+i+':'+j);
    for(const selectors of [['.cn','.tone-strokes'],['.py','.ru']]){
     const a=card.querySelector(selectors[0])?.getBoundingClientRect(),b=card.querySelector(selectors[1])?.getBoundingClientRect();
     if(!a||!b||a.bottom>b.top+1)result.push('text overlap '+i+':'+selectors.join('/'));
    }
    return result;
   }));
   assert.deepEqual(collisions,[],'Vocabulary components must not overlap');
   await cards.last().scrollIntoViewIfNeeded();
   await visibleInViewport(cards.last());
   await visibleInViewport(page.locator('#next'));
   await page.screenshot({path:dir+'/'+width+'-future-last-word.png',animations:'disabled'});
   assert.deepEqual(errors,[],'Uncaught browser errors');
   console.log('PASS mobile acceptance '+width+'x'+height);
  }finally{await context.close();}
 }
}finally{await browser.close();}
