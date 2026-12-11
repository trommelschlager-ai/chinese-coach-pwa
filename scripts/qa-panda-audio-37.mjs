import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const base=process.env.QA_BASE||'http://127.0.0.1:4173';
const browser=await chromium.launch({headless:true,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
try {
 const ctx=await browser.newContext({viewport:{width:393,height:800},isMobile:true,hasTouch:true});
 const page=await ctx.newPage();
 await page.addInitScript(()=>{window.__playing=[];const play=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(...args){this.addEventListener('playing',()=>window.__playing.push(this.currentSrc||this.src),{once:true});return play.apply(this,args);};});
 await page.goto(base+'/panda-voice-pilot.html');
 await page.waitForFunction(()=>document.documentElement.dataset.pandaUiReady==='true');
 await page.locator('#pg346-nonstop').click();
 for(const [q,reply,id] of [['非常好',null,'001'],['我想看电影','你想看什么电影？','002']]){
  await page.evaluate(q=>window.PandaApprovedBridge337.send(q),q);
  await page.waitForFunction(q=>{const h=window.PandaApprovedBridge337.snapshot().history;return h.at(-2)?.hanzi===q&&h.at(-1)?.who==='panda'},q);
  if(reply)assert.equal((await page.evaluate(()=>window.PandaApprovedBridge337.snapshot())).history.at(-1).hanzi,reply);
  const rows=page.locator('#pg346-rows .pg346-row');
  const learner=rows.nth(await rows.count()-2).locator('.pg346-row-audio');
  assert.equal(await learner.isDisabled(),false,q);
  await learner.click();
  await page.waitForFunction(id=>window.__playing.some(src=>src.endsWith('/PA-20261129-'+id+'.mp3')),id,{timeout:10000});
  console.log('PASS actual learner replay '+q);
 }
 // Reproduce the owner's Android sequence: an evaluation is not a film choice.
 await page.evaluate(()=>window.PandaApprovedBridge337.send('非常好'));
 await page.waitForFunction(()=>{const h=window.PandaApprovedBridge337.snapshot().history;return h.at(-2)?.hanzi==='非常好'&&h.at(-1)?.who==='panda'});
 assert.equal((await page.evaluate(()=>window.PandaApprovedBridge337.snapshot())).history.at(-1).hanzi,'你想看什么电影？');
 console.log('PASS Non-Stop movie question retained after 非常好');

 // Three ordinary turns must fit in the chat strip on Android portrait sizes.
 for(const viewport of [{width:360,height:640},{width:393,height:740},{width:412,height:800}]){
  await page.setViewportSize(viewport);
  await page.waitForFunction(()=>{
   const root=document.querySelector('#pg346-rows'), rows=[...root.querySelectorAll('.pg346-row')];
   if(rows.length!==3)return false;
   const box=root.getBoundingClientRect();
   return rows.every(row=>{const b=row.getBoundingClientRect();return b.top>=box.top-1&&b.bottom<=box.bottom+1});
  },null,{timeout:10000}).catch(async error=>{
   console.error('Dialogue layout diagnostics',JSON.stringify(await page.evaluate(()=>{
    const root=document.querySelector('#pg346-rows'), stage=document.querySelector('#pg346');
    const rect=e=>{const b=e.getBoundingClientRect();return {top:b.top,bottom:b.bottom,height:b.height}};
    return {viewport:{width:innerWidth,height:innerHeight},garden:stage.dataset.garden,history:rect(root),scrollTop:root.scrollTop,scrollHeight:root.scrollHeight,rows:[...root.querySelectorAll('.pg346-row')].map(row=>({text:row.innerText,long:row.classList.contains('pg506-long'),...rect(row)}))};
   })));
   throw error;
  });
  console.log('PASS three complete dialogue cards '+viewport.width+'x'+viewport.height);
 }
 const send=raw=>page.evaluate(text=>window.PandaApprovedBridge337.send(text),raw);
 const snap=()=>page.evaluate(()=>window.PandaApprovedBridge337.snapshot());
 await send('喜剧');
 assert.equal((await snap()).current.hanzi,'我想看喜剧片。');
 assert.equal((await snap()).awaitingFullAnswer,true);
 await page.locator('#pg346-status').filter({hasText:/Повтори фразу/}).waitFor();
 await page.waitForFunction(()=>window.__playing.some(src=>src.endsWith('/PA-20261129-011.mp3')),null,{timeout:10000});
 await send('喜剧');
 assert.equal((await snap()).awaitingFullAnswer,true);
 await send('我想看喜剧片。');
 assert.equal((await snap()).awaitingFullAnswer,false);
 assert.equal((await snap()).current.hanzi,'我喜欢喜剧片。');
 await send('我想看电影');
 await send('我想看喜剧');
 assert.equal((await snap()).awaitingFullAnswer,false);
 assert.equal((await snap()).current.hanzi,'我喜欢喜剧片。');
 console.log('PASS movie fragment is modeled, played and repeated before continuing');
 await ctx.close();
}finally{await browser.close();}
