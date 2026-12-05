import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import path from 'node:path';
const art='assets/panda-ai-call-art-20261204/';
const manifest=JSON.parse(fs.readFileSync(art+'manifest.json','utf8'));
for(const [name,meta] of Object.entries(manifest.sources))assert.equal(createHash('sha256').update(fs.readFileSync(art+name)).digest('hex'),meta.sha256,'Artwork byte mismatch: '+name);
const toneArt='assets/panda-tone-approved-art-20261204/';
const toneManifest=JSON.parse(fs.readFileSync(toneArt+'manifest.json','utf8'));
for(const [name,meta] of Object.entries(toneManifest.files))assert.equal(createHash('sha256').update(fs.readFileSync(toneArt+name)).digest('hex'),meta.sha256,'Approved tone artwork byte mismatch: '+name);
const dir='qa/classic-call-20261203';
fs.mkdirSync(dir,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
const results=[];
const base=process.env.BASE_URL||'http://127.0.0.1:4173/';
try{
 for(const [width,height] of [[360,640],[393,852],[430,932],[1280,800]]){
  for(const [level,path] of [[1,'panda-voice-pilot.html?call=1&lesson=1&from=hsk1-first'],[2,'panda-voice-pilot.html?call=1&practice=day&from=hsk2-lesson1']]){
   const page=await browser.newPage({viewport:{width,height},isMobile:width<500,hasTouch:width<500});
   const errors=[],failed=[];
   page.on('pageerror',e=>errors.push(e.message));
   page.on('response',r=>{if(r.status()>=400&&r.url().includes('panda-ai-call-'))failed.push(r.url())});
   await page.addInitScript(()=>{
    window.callAudioEvents=[];window.ringVibrations=[];
    Object.defineProperty(navigator,'vibrate',{configurable:true,value:pattern=>{window.ringVibrations.push(pattern);return navigator.userActivation.hasBeenActive||pattern===0}});
    for(const event of ['playing','ended','error'])document.addEventListener(event,e=>{if(e.target instanceof HTMLMediaElement)window.callAudioEvents.push({event,src:e.target.currentSrc,time:performance.now()});},true);
    const NativeAudio=window.Audio;
    window.Audio=function(...args){const a=new NativeAudio(...args);for(const event of ['playing','ended','error'])a.addEventListener(event,()=>window.callAudioEvents.push({event,src:a.currentSrc,time:performance.now()}));return a};
    window.Audio.prototype=NativeAudio.prototype;
   });
   const greetingIndex=[360,393,430,1280].indexOf(width);
   if(level===1)await page.addInitScript(index=>{try{localStorage.setItem('pg-panda-live-practice-greeting-v1',String(index))}catch{}},greetingIndex);
   const tag='hsk'+level+'-'+width+'x'+height;
   try{
    await page.goto(base+path,{waitUntil:'domcontentloaded'});
    const ring=page.locator('.pgc-enable-ring');
    await page.locator('#pg-classic-call .pgc-answer:enabled').waitFor({timeout:30000});
    assert.ok(!(await ring.isVisible()),'No extra ringtone activation button');
    await page.waitForFunction(()=>document.querySelector('#pg-classic-call').dataset.ringSound==='running');
    assert.ok(await page.evaluate(()=>window.ringVibrations.some(Array.isArray)),'Automatic vibration request before any tap');
    // Real vibration permission is browser-dependent; no synthetic user gesture
    // or headless autoplay override is treated as hardware confirmation.
    assert.ok(['accepted','blocked'].includes(await page.locator('#pg-classic-call').getAttribute('data-ring-vibration')));
    const root=page.locator('#pg-classic-call');
    await page.waitForFunction(()=>[...document.querySelectorAll('#pg-classic-call img')].every(im=>im.complete&&im.naturalWidth>0));
    assert.equal(await root.getAttribute('data-phase'),'incoming');
    await page.waitForFunction(()=>document.querySelector('#pg-classic-call').dataset.referenceArt==='ready');
    assert.ok(await root.evaluate(el=>el.classList.contains('pgc-reference-20261204')),'Must use December 4 artwork, not fallback');
    assert.equal(await page.locator('.pgc-incoming > p:first-of-type').textContent(),'Входящий звонок');
    assert.ok(await page.locator('.pgc-incoming .pgc-hero').evaluate(el=>getComputedStyle(el).backgroundImage.includes('locked-incoming.webp')));
    assert.equal(await page.locator('.pgc-screen').evaluate(el=>getComputedStyle(el,'::before').content),'none','no previous approximate backdrop');
    assert.equal(await page.locator('.pgc-screen').evaluate(el=>getComputedStyle(el).backgroundImage),'none','no central rectangle background');
    assert.equal(await page.evaluate(()=>window.callAudioEvents.length),0,'no early voice before acceptance');
    await page.screenshot({path:dir+'/'+tag+'-incoming.png'});
    async function bounds(selector){const b=await page.locator(selector).boundingBox();assert.ok(b,selector+' missing');assert.ok(b.x>=-1&&b.x+b.width<=width+1&&b.y>=-1&&b.y+b.height<=height+1,selector+' outside viewport: '+JSON.stringify(b));return b}
    await bounds('.pgc-answer');await bounds('.pgc-decline');
    await page.evaluate(()=>{document.querySelector('.pgc-answer').addEventListener('click',()=>{window.callAnswerAt=performance.now()},{capture:true,once:true})});
    await page.locator('.pgc-answer').click();
    const answerAt=await page.evaluate(()=>window.callAnswerAt);
    assert.ok(Number.isFinite(answerAt),'Actual answer click timestamp is required');
    assert.equal(await root.getAttribute('data-ringing'),'false');
    assert.equal(await page.locator('.pgc-phase').textContent(),'Подключаемся…');
    // Judge event timestamps, not the wall time of a delayed automation assertion.
    assert.equal(await page.evaluate(()=>window.callAudioEvents.some(x=>x.event==='playing'&&x.time-window.callAnswerAt<950)),false,'voice waits before the one second answer delay');
    assert.equal(await page.evaluate(()=>window.ringVibrations.at(-1)),0);
    await page.waitForFunction(()=>document.querySelector('.pgc-zh')?.textContent.trim().length>0);
    await page.waitForFunction(()=>window.callAudioEvents.some(x=>x.event==='playing'),{},{timeout:20000});
    const firstVoice=await page.evaluate(()=>window.callAudioEvents.find(x=>x.event==='playing'));
    assert.ok(firstVoice.time-answerAt>=950,'panda waits about one second after answer');
    await page.waitForFunction(()=>window.callAudioEvents.some(x=>x.event==='ended'),{},{timeout:20000});
    assert.ok(await page.locator('.pgc-active .pgc-hero').evaluate(el=>getComputedStyle(el).backgroundImage.includes('locked-active.webp')));
    const portrait=await page.locator('.pgc-active .pgc-hero').boundingBox();assert.ok(Math.abs(portrait.width/portrait.height-696/356)<.02,'Original hero proportions');
    await page.screenshot({path:dir+'/'+tag+'-active.png'});
    for(const sel of ['.pgc-question','.pgc-repeat','.pgc-hint','.pgc-speed','.pgc-speak','.pgc-text summary','.pgc-hangup'])await bounds(sel);
    assert.ok(!(await page.locator('.pgc-speaker').isVisible()),'Speaker belongs in settings in the new design');
    await page.locator('.pgc-settings').click();
    await bounds('.pgc-speaker');
    await page.locator('.pgc-speaker').click();assert.equal(await page.locator('.pgc-speaker').getAttribute('aria-pressed'),'false');assert.equal(await page.locator('.pgc-speaker-disk').textContent(),'🔇');
    await page.locator('.pgc-speaker').click();assert.equal(await page.locator('.pgc-speaker').getAttribute('aria-pressed'),'true');assert.equal(await page.locator('.pgc-speaker-disk').textContent(),'🔊');
    await page.locator('.pgc-options .pgc-close').click();
    assert.ok(await root.evaluate(el=>el.scrollHeight<=el.clientHeight+3),'collapsed call should fit without vertical scroll');
    await bounds('.pgc-pinyin-toggle');await bounds('.pgc-translation-toggle');
    const yBefore=await page.locator('.pgc-active .pgc-hero').boundingBox();
    await page.locator('.pgc-pinyin-toggle').click();
    assert.equal(await page.locator('.pgc-py').evaluate(el=>getComputedStyle(el).visibility),'hidden');
    assert.equal(await page.locator('.pgc-ru').evaluate(el=>getComputedStyle(el).visibility),'visible');
    await page.locator('.pgc-translation-toggle').click();
    assert.equal(await page.locator('.pgc-ru').evaluate(el=>getComputedStyle(el).visibility),'hidden');
    await page.locator('.pgc-pinyin-toggle').click();await page.locator('.pgc-translation-toggle').click();
    const yAfter=await page.locator('.pgc-active .pgc-hero').boundingBox();
    for(const k of ['x','y','width','height'])assert.ok(Math.abs(yBefore[k]-yAfter[k])<1,'Panda moved on text toggle');
    await page.locator('.pgc-speed').click();
    assert.equal(await page.evaluate(()=>window.PandaApprovedBridge337.callPilot.snapshot().rate),level===1?1:1.2);
    const hero=page.locator('.pgc-active .pgc-hero');
    const before=await hero.boundingBox();
    await page.locator('.pgc-hint').click();
    assert.equal(await page.locator('.pgc-example').count(),6);
    await page.locator('.pgc-hint-levels [data-level="Простой"]').click();
    assert.equal(await page.locator('.pgc-example:visible').count(),2);
    await page.locator('.pgc-hint-levels [data-level="more"]').click();
    assert.equal(await page.locator('.pgc-example:visible').count(),4);
    await page.locator('.pgc-hint-levels [data-level="all"]').click();
    assert.equal(await page.locator('.pgc-example:visible').count(),6);
    assert.equal(await page.locator('.pgc-example-py:visible').count(),6);
    assert.equal(await page.locator('.pgc-example-ru:visible').count(),6);
    assert.equal(await page.locator('.pgc-example-play').count(),6,'every answer has a visible audio control');
    assert.ok(await page.locator('.pgc-example-play:not([disabled])').count()>0,'call hints expose uploaded exact voice clips');
    const during=await hero.boundingBox();
    for(const k of ['x','y','width','height'])assert.ok(Math.abs(before[k]-during[k])<1,'Panda moved when opening hints: '+k);
    await page.locator('.pgc-hint-py').uncheck();
    assert.equal(await page.locator('.pgc-example-py:visible').count(),0);
    await page.locator('.pgc-hint-py').check();
    assert.equal(await page.locator('.pgc-example-py:visible').count(),6);
    await page.locator('.pgc-hint-ru').uncheck();
    assert.equal(await page.locator('.pgc-example-ru:visible').count(),0);
    await page.locator('.pgc-hint-ru').check();
    const scroll=await page.locator('.pgc-examples').evaluate(el=>({h:el.clientHeight,scroll:el.scrollHeight}));
    assert.ok(scroll.scroll>scroll.h,'scroll list remains internal');
    await bounds('.pgc-hints .pgc-close');
    await page.screenshot({path:dir+'/'+tag+'-hints.png'});
    assert.ok(await page.locator('.pgc-hints').evaluate(el=>el.open));
    assert.ok((await page.locator('.pgc-hint-body').textContent()).trim());
    await page.locator('.pgc-hints .pgc-close').click();
    const after=await hero.boundingBox();for(const k of ['x','y','width','height'])assert.ok(Math.abs(before[k]-after[k])<1,'Panda moved when closing hints: '+k);
    // A keyboard-sized viewport must not shrink or move any reference controls.
    const composerHero=await hero.boundingBox();
    const composerCall=await page.locator('.pgc-hangup').boundingBox();
    await page.locator('.pgc-text summary').click();
    const composer=page.locator('.pgc-ref-text-panel');
    const composerInput=page.locator('.pgc-text input');
    const normalPanel=await composer.boundingBox();
    assert.ok(normalPanel.y>=composerCall.y+composerCall.height-1,'Composer must be below call buttons');
    if(width<500){
     await composerInput.focus();
     await page.setViewportSize({width,height:height-220});
     await page.waitForFunction(()=>document.querySelector('#pg-classic-call').dataset.keyboardOpen==='true');
     const keyboardHero=await hero.boundingBox();const keyboardCall=await page.locator('.pgc-hangup').boundingBox();
     for(const k of ['x','y','width','height']){assert.ok(Math.abs(composerHero[k]-keyboardHero[k])<1,'Keyboard moved panda '+k);assert.ok(Math.abs(composerCall[k]-keyboardCall[k])<1,'Keyboard moved controls '+k)}
     const keyboardPanel=await composer.boundingBox();assert.ok(keyboardPanel.y+keyboardPanel.height<=height-220+1,'Composer must remain above keyboard');
     await page.screenshot({path:dir+'/'+tag+'-keyboard-simulated.png'});
     await composerInput.blur();await page.setViewportSize({width,height});
     await page.waitForFunction(()=>document.querySelector('#pg-classic-call').dataset.keyboardOpen==='false');
    }
    await page.locator('.pgc-text summary').click();
    if(level===1){
     const first=await page.locator('.pgc-zh').textContent();
     assert.equal(first.replace(/[！!]/g,''),['早上好','中午好','下午好','晚上好'][greetingIndex]);
     await page.locator('.pgc-text summary').click();
     await page.locator('.pgc-text input').fill(first.replace(/[！!]/g,'')+'呀！');
     await page.locator('.pgc-text form button').click();
     await page.waitForFunction(()=>document.querySelector('.pgc-zh').textContent.includes('你好吗'),{},{timeout:15000});
     await page.locator('.pgc-hint').click();
     assert.equal(await page.locator('.pgc-example').count(),6);
     await page.locator('.pgc-hints .pgc-close').click();
     await page.waitForFunction(()=>!window.PandaApprovedBridge337.callPilot.snapshot().voiceBusy);
     if(!(await page.locator('.pgc-text').evaluate(el=>el.open)))await page.locator('.pgc-text summary').click();
     await page.locator('.pgc-text input').fill('我很好。');await page.locator('.pgc-text form button').click();
     await page.waitForFunction(()=>document.querySelector('.pgc-zh').textContent.includes('你是学生吗')&&!window.PandaApprovedBridge337.callPilot.snapshot().voiceBusy,{},{timeout:20000});
     await page.locator('.pgc-hint').click();assert.equal(await page.locator('.pgc-example').count(),1);
     assert.equal(await page.locator('.pgc-example-zh').textContent(),'我是学生。');await page.locator('.pgc-example-play:not([disabled])').click();
     await page.waitForFunction(()=>window.callAudioEvents.some(x=>x.event==='playing'&&x.src.endsWith('/woshixuesheng.mp3')),{},{timeout:15000});
     await page.locator('.pgc-hints .pgc-close').click();
     if(!(await page.locator('.pgc-text').evaluate(el=>el.open)))await page.locator('.pgc-text summary').click();
     await page.locator('.pgc-text input').fill('我是学生。');await page.locator('.pgc-text form button').click();
     await page.waitForFunction(()=>window.PandaApprovedBridge337.callPilot.snapshot().done===true);
    }
    if(level===2){
     const first=await page.locator('.pgc-zh').textContent();
     await page.locator('.pgc-text summary').click();
     await page.locator('.pgc-text input').fill('我每天七点起床。');
     await page.locator('.pgc-text form button').click();
     await page.waitForFunction(first=>document.querySelector('.pgc-zh').textContent!==first,first,{timeout:15000});
     await page.waitForFunction(()=>window.callAudioEvents.some(x=>x.event==='playing'&&x.src.endsWith('/praise.mp3')),{},{timeout:15000});
     await page.waitForFunction(()=>document.querySelector('.pgc-zh').textContent==='太棒了！',{},{timeout:15000});
     assert.equal(await page.locator('.pgc-py').textContent(),'Tài bàng le!');assert.equal(await page.locator('.pgc-ru').textContent(),'Отлично!');
     await page.waitForFunction(()=>document.querySelector('.pgc-zh').textContent!== '太棒了！',{},{timeout:15000});
    }
    assert.equal(await page.locator('.pgc-text').evaluate(el=>el.open),false,'Composer closes after sending');
    const response=await page.locator('.pgc-ref-response').boundingBox();const control=await page.locator('.pgc-hangup').boundingBox();
    assert.ok(response.y>=control.y+control.height-1,'Feedback must stay below controls');
    await page.locator('.pgc-hangup').click();
    await page.waitForURL(level===1?'**/hsk1-first-v189.html':'**/hsk2-lesson1.html?step=8');
    assert.equal(failed.length,0,failed.join(';'));
    assert.equal(errors.length,0,errors.join(';'));
    results.push({tag,status:'pass'});
   }catch(e){results.push({tag,status:'fail',error:String(e),errors,failed});await page.screenshot({path:dir+'/'+tag+'-failure.png'}).catch(()=>{})}
   finally{await page.close()}
  }
 }
 for(const [level,path] of [[1,'panda-voice-pilot.html?call=1&lesson=1&from=hsk1-first'],[2,'panda-voice-pilot.html?call=1&practice=day&from=hsk2-lesson1']]){
  const page=await browser.newPage({viewport:{width:393,height:852},isMobile:true,hasTouch:true});
  try{
   await page.goto(base+path,{waitUntil:'domcontentloaded'});await page.locator('#pg-classic-call .pgc-answer:enabled').waitFor({timeout:30000});
   assert.ok(!(await page.locator('.pgc-enable-ring').isVisible()));await page.locator('.pgc-decline').click();
   await page.waitForURL(level===1?'**/hsk1-first-v189.html':'**/hsk2-lesson1.html?step=8');
   results.push({tag:'decline-hsk'+level,status:'pass'});
  }catch(e){results.push({tag:'decline-hsk'+level,status:'fail',error:String(e)});await page.screenshot({path:dir+'/decline-hsk'+level+'-failure.png'}).catch(()=>{})}
  finally{await page.close()}
 }
 const page=await browser.newPage({viewport:{width:393,height:852},isMobile:true,hasTouch:true});
 try{
  await page.goto(base+'panda-voice-pilot.html?call=1&lesson=1&from=hsk1-first&tone=1',{waitUntil:'domcontentloaded'});
  await page.locator('.pgc-answer:enabled').click({timeout:30000});
  const panel=page.locator('.pgc-tone-summary');
  await panel.waitFor({state:'visible',timeout:30000});
  assert.match(await panel.textContent(),/Panda Tone AI.*ожидаю/);
  assert.ok(await panel.getByText('Отдельный тест: 你好').isVisible());
  await page.waitForFunction(()=>document.querySelector('#pg-classic-call').dataset.referenceArt==='ready');
  const pb=await panel.boundingBox(),hero=await page.locator('.pgc-active .pgc-hero').boundingBox(),timer=await page.locator('.pgc-timer').boundingBox(),lesson=await page.locator('.pgc-badges span').boundingBox(),cb=await page.locator('.pgc-hangup').boundingBox();
  assert.ok(pb.y>=timer.y+timer.height-1&&pb.y+pb.height<=hero.y+1,'Tone panel must be directly above unchanged panda');
  assert.ok(timer.x>=lesson.x+lesson.width-1&&Math.abs(timer.y-lesson.y)<2,'Timer must be right of lesson in same row');
  assert.ok(cb.y+cb.height<=852+1,'All controls in viewport');
  assert.ok(Math.abs(hero.width/hero.height-842/425)<.03,'Panda artwork must not be stretched');
  await page.screenshot({path:dir+'/tone-approved-top-layout.png'});
  // V23: real controls, no decorative sliders or picture-only hit areas.
  await page.waitForFunction(()=>window.PandaApprovedBridge337.callPilot.snapshot().connected&&!window.PandaApprovedBridge337.callPilot.snapshot().voiceBusy&&document.querySelector('.pgc-zh').textContent.trim(),{},{timeout:20000});
  for(const [w,h] of [[360,640],[393,852],[412,892]]){
   await page.setViewportSize({width:w,height:h});
   await page.waitForFunction(()=>Math.abs(document.querySelector('#pg-classic-call').clientWidth-innerWidth)<2);
   await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
   const fit=await page.evaluate(()=>{
    const box=s=>document.querySelector(s).getBoundingClientRect();
    const card=box('.pgc-question'),hero=box('.pgc-active .pgc-hero'),last=box('.pgc-hangup');
    const tabs=['.pgc-pinyin-toggle','.pgc-translation-toggle','.pgc-hint','.pgc-speed'].map(box);
    const text=['.pgc-zh','.pgc-py','.pgc-ru'].map(box);
    const speaker=box('.pgc-repeat');
    return {heroRatio:hero.width/hero.height,fit:tabs.every((t,i)=>t.left>=card.left&&t.right<=card.right+1&&t.bottom<=card.bottom&&t.top>=Math.max(...text.map(x=>x.bottom))-1&&(!i||t.left>=tabs[i-1].right-1)),speaker:speaker.right<=card.right&&speaker.top>=card.top,last:last.bottom<=innerHeight+1,visible:document.querySelector('#pg-classic-call').scrollHeight<=document.querySelector('#pg-classic-call').clientHeight+3};
   });
   assert.ok(fit.fit&&fit.speaker&&fit.last&&fit.visible,'V23 dialogue card overflow at '+w+': '+JSON.stringify(fit));
   assert.ok(Math.abs(fit.heroRatio-842/425)<.03,'Panda image must keep aspect ratio at '+w);
   await page.screenshot({path:dir+'/tone-v23-compact-'+w+'.png'});
  }
  await page.setViewportSize({width:393,height:852});
  await page.locator('.pgc-pinyin-toggle').click();
  assert.equal(await page.locator('.pgc-pinyin-toggle').getAttribute('aria-pressed'),'false');
  assert.equal(await page.locator('.pgc-py').evaluate(e=>getComputedStyle(e).visibility),'hidden');
  await page.locator('.pgc-pinyin-toggle').click();
  assert.equal(await page.locator('.pgc-py').evaluate(e=>getComputedStyle(e).visibility),'visible');
  await page.locator('.pgc-translation-toggle').click();
  assert.equal(await page.locator('.pgc-ru').evaluate(e=>getComputedStyle(e).visibility),'hidden');
  await page.locator('.pgc-translation-toggle').click();
  assert.equal(await page.locator('.pgc-ru').evaluate(e=>getComputedStyle(e).visibility),'visible');
  const rateBefore=await page.evaluate(()=>window.PandaApprovedBridge337.callPilot.snapshot().rate);
  await page.locator('.pgc-speed').click();
  assert.notEqual(await page.evaluate(()=>window.PandaApprovedBridge337.callPilot.snapshot().rate),rateBefore);
  await page.locator('.pgc-hint').click();
  assert.ok(await page.locator('.pgc-hints').evaluate(e=>e.open));
  await page.locator('.pgc-hints .pgc-close').click();
  assert.ok(!(await page.locator('.pgc-hints').evaluate(e=>e.open)));
  results.push({tag:'tone-v23-compact-controls-360-393-412',status:'pass'});

  // V20 layout regression: synthetic result only, not pronunciation evidence.
  await page.evaluate(()=>{
   const bridge=window.PandaApprovedBridge337;window.originalTonePilot=bridge.callPilot;
   const syllables=[['我','wǒ',3,[0,-1,-2,-3,-4]],['是','shì',4,null],['学','xué',2,[-2,-1,0,1,2]],['生','sheng',0,null]].map(([han,py,expected,shape])=>({han,py,expected,lexical:expected,shape,guide:expected===4?[3,2,0,-2,-3]:null}));
   bridge.callPilot={...bridge.callPilot,tone:()=>({id:900,status:'measured',phrase:'我是学生',candidate:'我是学生',recognizedText:'我学生',referenceOnly:true,syllables,grade:null})};
  });
  await page.waitForFunction(()=>document.querySelector('.pgc-tone-summary')?.dataset.confirmation==='true');
  assert.equal(await panel.locator('[data-measured=false]').count(),2);
  assert.equal(await panel.locator('.pgc-tone-legend-mini').count(),0);
  const fit=await panel.evaluate(p=>{const box=p.getBoundingClientRect();const label=p.querySelector('.pgc-tone-label').getBoundingClientRect();const row=p.querySelector('.pgc-tone-row').getBoundingClientRect();const button=p.querySelector('button').getBoundingClientRect();return label.top>=box.top-1&&label.bottom<=row.top+1&&row.bottom<=button.top+1&&button.bottom<=box.bottom+1&&row.height>10});
  assert.ok(fit,'Four syllables, label and confirmation must fit without overlapping');
  await page.screenshot({path:dir+'/tone-v20-four-syllables-confirmation.png'});
  await page.evaluate(()=>{
   const bridge=window.PandaApprovedBridge337,original=bridge.callPilot.tone();
   const partial={token:'是',status:'partial-voiced-fragment',start:.42,end:.64,coverage:.318,points:Array.from({length:8},(_,i)=>({t:.4325+i*.01,hz:324-i*4})),grade:null,canAffectProgress:false};
   bridge.callPilot={...bridge.callPilot,tone:()=>({...original,id:901,syllables:original.syllables.map(s=>s.han==='是'?{...s,partial}:s)})};
  });
  await page.waitForFunction(()=>document.querySelector('.pgc-tone-summary [data-measured=partial]'));
  assert.equal(await panel.locator('[data-measured=partial] svg path[stroke="#f9c76b"]').count(),1);
  assert.equal(await panel.locator('[data-measured=false]').count(),1);
  assert.equal(await panel.locator('[data-measured=partial] svg path[stroke="#26d9f2"]').count(),0);
  await page.screenshot({path:dir+'/tone-v22-partial-voice-fragment.png'});
  results.push({tag:'tone-v22-partial-voice-fragment-ui',status:'pass'});

  await page.evaluate(()=>{window.PandaApprovedBridge337.callPilot=window.originalTonePilot;delete window.originalTonePilot});
  results.push({tag:'tone-v20-four-syllables-confirmation-layout',status:'pass'});

  await page.waitForFunction(()=>!window.PandaApprovedBridge337.callPilot.snapshot().voiceBusy&&document.querySelector('.pgc-zh').textContent.trim(),{},{timeout:20000});
  await page.locator('.pgc-text summary').click();
  await page.locator('.pgc-text input').fill('你好');await page.locator('.pgc-text form button').click();
  await page.waitForFunction(()=>document.querySelector('.pgc-tone-summary')?.textContent.includes('введён текст, не голос'));
  await page.screenshot({path:dir+'/tone-pilot-visible.png'});
  results.push({tag:'tone-pilot-visible-and-text-only',status:'pass'});
 }catch(e){results.push({tag:'tone-pilot-visible-and-text-only',status:'fail',error:String(e)});await page.screenshot({path:dir+'/tone-pilot-failure.png'}).catch(()=>{})}
 finally{await page.close()}
 // Actual browser audio capture using an approved reference file in place of
 // hardware. This validates recording/decoding/worker plumbing, not Android ASR.
 let captureBrowser=null,capturePage=null;
 try{
  const wav=path.resolve(dir,'tone-fixture.wav');
  execFileSync('ffmpeg',['-y','-v','error','-i','assets/panda-live-voice-v2/hello.mp3','-af','apad','-t','5','-ac','1','-ar','16000',wav]);
  captureBrowser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--use-file-for-fake-audio-capture='+wav+'%noloop']});
  capturePage=await captureBrowser.newPage({viewport:{width:393,height:852},isMobile:true,hasTouch:true,permissions:['microphone']});
  await capturePage.goto(base+'panda-voice-pilot.html?call=1&lesson=1&from=hsk1-first&tone=1',{waitUntil:'domcontentloaded'});
  await capturePage.locator('.pgc-answer:enabled').click({timeout:30000});
  await capturePage.waitForFunction(()=>window.PandaApprovedBridge337.callPilot.snapshot().connected&&!window.PandaApprovedBridge337.callPilot.snapshot().voiceBusy,{},{timeout:20000});
  await capturePage.locator('.pgc-tone-summary').getByText('Отдельный тест: 你好').click();
  await capturePage.waitForFunction(()=>document.querySelector('#pg-classic-call').dataset.toneStatus==='measured',{},{timeout:20000});
  assert.equal(await capturePage.locator('.pgc-tone-summary .pgc-tone-cell').count(),2);
  const pb=await capturePage.locator('.pgc-tone-summary').boundingBox(),hero=await capturePage.locator('.pgc-active .pgc-hero').boundingBox();assert.ok(pb.y+pb.height<=hero.y+1);
  assert.equal(await capturePage.locator('.pgc-tone-summary svg path[stroke-dasharray]').count(),2);
  assert.equal(await capturePage.locator('.pgc-tone-summary svg text').filter({hasText:'+6'}).count(),2);
  assert.match(await capturePage.locator('.pgc-tone-summary').innerText(),/Образец.*Твой голос/s);
  assert.ok(await capturePage.locator('.pgc-tone-summary svg path:not([stroke-dasharray])').count()>0);
  assert.ok(await capturePage.locator('.pgc-tone-detail:not(.pgc-tone-reports)').isVisible());
  assert.match(await capturePage.locator('.pgc-tone-detail:not(.pgc-tone-reports)').innerText(),/Правильность тона пока не оценена/);
  assert.match(await capturePage.locator('.pgc-tone-detail:not(.pgc-tone-reports)').innerText(),/голосовых кадров/);
  await capturePage.screenshot({path:dir+'/tone-expanded-real-recording.png'});
  await capturePage.locator('.pgc-tone-detail:not(.pgc-tone-reports) header button').click();
  assert.ok(!(await capturePage.locator('.pgc-tone-detail:not(.pgc-tone-reports)').isVisible()));
  assert.match(await capturePage.locator('.pgc-tone-summary').innerText(),/текст не проверен/);
  await capturePage.screenshot({path:dir+'/tone-real-recording-fixture.png'});
  // Re-open the same page after the call, retrieve the local text report, then delete it.
  const reportKey='panda-tone-v32-last-reports';
  await capturePage.waitForFunction(k=>JSON.parse(localStorage.getItem(k)||'[]').length>0,reportKey);
  const stored=await capturePage.evaluate(k=>JSON.parse(localStorage.getItem(k)),reportKey);
  assert.ok(stored.length<=3&&stored.every(s=>typeof s==='string'&&s.includes('Panda Tone V32')));
  assert.match(stored.at(-1),/кадров/);
  assert.ok(!stored.at(-1).includes('rawContour')&&!stored.at(-1).includes('samples'));
  await capturePage.reload({waitUntil:'domcontentloaded'});
  await capturePage.locator('.pgc-report-recovery').click();
  assert.equal(await capturePage.locator('#pg-classic-call').getAttribute('data-phase'),'incoming');
  const report=capturePage.locator('.pgc-tone-reports');
  await report.waitFor({state:'visible'});
  assert.equal(await report.locator('textarea').inputValue(),stored.join('\n\n'));
  const close=await report.locator('header button').boundingBox(),box=await report.boundingBox();
  assert.ok(close&&box&&close.x>=box.x&&close.x+close.width<=box.x+box.width+1,'Report close button fits dialog');
  await report.getByRole('button',{name:'Удалить отчёты'}).click();
  assert.equal(await capturePage.evaluate(k=>localStorage.getItem(k),reportKey),null);
  assert.equal(await report.locator('textarea').inputValue(),'');
  await report.locator('header button').click();
  assert.ok(!(await report.isVisible()));
  results.push({tag:'tone-v32-report-survives-reload-and-deletes',status:'pass'});
  results.push({tag:'tone-browser-recording-fixture',status:'pass'});
 }catch(e){results.push({tag:'tone-browser-recording-fixture',status:'fail',error:String(e)});await capturePage?.screenshot({path:dir+'/tone-recording-fixture-failure.png'}).catch(()=>{})}
 finally{await captureBrowser?.close()}
 // V18: real browser microphone fixture and real pitch worker; only ASR
 // completion is deliberately held back to verify independence and no grading.
 let previewBrowser=null,previewPage=null;
 try{
  const wav=path.resolve(dir,'tone-fixture.wav');
  previewBrowser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--use-file-for-fake-audio-capture='+wav+'%noloop']});
  previewPage=await previewBrowser.newPage({permissions:['microphone']});
  await previewPage.goto(base+'panda-voice-pilot.html',{waitUntil:'domcontentloaded'});
  const evidence=await previewPage.evaluate(async()=>{
   const {createCallToneCapture}=await import('./assets/panda-ai-call-tone-capture-v1.mjs?v=22');
   let resolveASR;const asr=new Promise(r=>{resolveASR=r});let asrReleased=false,transcriptCalls=0,early=null,final=null;
   const capture=createCallToneCapture({onChange:r=>{
    if(r.status==='processing'&&r.rawContour?.length>1&&!asrReleased)early=r;
    if(r.status==='unavailable')final=r;
   }});
   const waitFor=async(predicate,ms)=>{const end=performance.now()+ms;while(!predicate()&&performance.now()<end)await new Promise(r=>setTimeout(r,25));if(!predicate())throw Error('Timed out waiting for expected tone state');};
   try{
    if(!await capture.begin())throw Error('Fixture microphone unavailable');
    await new Promise(r=>setTimeout(r,3000));
    capture.finishLocal({recognize:()=>asr,valid:()=>true,onTranscript:()=>{transcriptCalls++;return false},onDone:()=>{}});
    await waitFor(()=>early,8000);
    const beforeTranscript=transcriptCalls===0;asrReleased=true;resolveASR({text:'',confidence:null});
    await waitFor(()=>final,5000);
    return {beforeTranscript,earlyPoints:early.rawContour.length,finalPoints:final.rawContour?.length??0,previewMs:early.previewMs,reason:final.reason,grade:final.grade,canAffectProgress:final.canAffectProgress};
   }finally{resolveASR({text:'',confidence:null});capture.reset()}
  });
  assert.equal(evidence.beforeTranscript,true);
  assert.ok(evidence.earlyPoints>1);assert.equal(evidence.finalPoints,evidence.earlyPoints);
  assert.equal(evidence.reason,'asr-no-text');assert.equal(evidence.grade,null);assert.equal(evidence.canAffectProgress,false);
  results.push({tag:'tone-v18-independent-pitch-asr-empty',status:'pass',...evidence});
 }catch(e){results.push({tag:'tone-v18-independent-pitch-asr-empty',status:'fail',error:String(e)})}
 finally{await previewBrowser?.close()}
 // V9: no mocked ASR result. The same browser microphone fixture is decoded
 // by Vosk and pitch worker; test actual recognized text and dialogue advance.
 let localBrowser=null,localPage=null;
 try{
  const wav=path.resolve(dir,'tone-fixture.wav');
  localBrowser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--use-file-for-fake-audio-capture='+wav+'%noloop']});
  localPage=await localBrowser.newPage({viewport:{width:393,height:852},isMobile:true,hasTouch:true,permissions:['microphone']});
  await localPage.addInitScript(()=>{window.pandaMicRequests=0;const original=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);navigator.mediaDevices.getUserMedia=(...args)=>{window.pandaMicRequests++;return original(...args)};class ForbiddenSpeech{constructor(){throw Error('V9 must not open browser SpeechRecognition')}};window.SpeechRecognition=ForbiddenSpeech;window.webkitSpeechRecognition=ForbiddenSpeech;});
  await localPage.goto(base+'panda-voice-pilot.html?call=1&lesson=1&from=hsk1-first&tone=1&localasr=1',{waitUntil:'domcontentloaded'});
  await localPage.locator('.pgc-answer:enabled').click({timeout:30000});
  await localPage.waitForFunction(()=>window.PandaApprovedBridge337.callPilot.snapshot().connected&&!window.PandaApprovedBridge337.callPilot.snapshot().voiceBusy,{},{timeout:20000});
  await localPage.locator('.pgc-speak:enabled').click();
  const consent=localPage.locator('#speech-allow');if(await consent.isVisible())await consent.click();
  await localPage.waitForFunction(()=>document.querySelector('#pg-classic-call').dataset.toneStatus==='recording',{},{timeout:150000});
  const recordedAt=Date.now();
  await localPage.waitForFunction(()=>['measured','unavailable'].includes(document.querySelector('#pg-classic-call').dataset.toneStatus),{},{timeout:45000});
  const result=await localPage.evaluate(()=>window.PandaApprovedBridge337.callPilot.tone());
  const measuredAt=Date.now();assert.ok(Number.isFinite(result.transcriptMs)&&result.transcriptMs>=0);assert.ok(Number.isFinite(result.analysisMs)&&result.analysisMs>=result.transcriptMs);
  assert.equal(result.phrase,'你好',JSON.stringify(result));assert.equal(result.status,'measured',JSON.stringify(result));assert.equal(await localPage.evaluate(()=>window.pandaMicRequests),1,'Exactly one microphone request');
  assert.equal(await localPage.locator('.pgc-tone-summary .pgc-tone-cell').count(),2);
  assert.equal(result.contentAccepted,true,JSON.stringify(result));
  assert.equal(result.asrTiming?.streaming,true,'V16 must exercise live PCM ASR, not batch fallback: '+JSON.stringify(result));
  assert.ok(Number.isFinite(result.asrTiming.tailMs),'Measure unfinished ASR at end of speech');
  assert.ok(result.signal.duration<6.5,'Voice endpoint should stop before the old fixed deadline: '+JSON.stringify(result.signal));
  await localPage.waitForFunction(()=>document.querySelector('.pgc-zh').textContent.includes('你好吗'),{},{timeout:20000});
  const dialogueAt=Date.now();
  await localPage.screenshot({path:dir+'/tone-v11-local-asr.png'});
  const corpus=await localPage.evaluate(async()=>{const {transcribeLocalChinese}=await import('./assets/panda-tone-local-asr-v1.mjs?v=19');const {analyzePrompt,analyzeWordConstrainedPrompt}=await import('./assets/panda-tone-validator-v6.mjs?v=21-research');const {lookupClassicHintAudio}=await import('./assets/panda-ai-call-hint-audio-v1.mjs');const {lookupApprovedPandaVoice}=await import('./assets/panda-approved-voice-registry-v516.mjs');const ctx=new AudioContext({sampleRate:16000});const rows=[];try{for(const phrase of ['你好','我很好','我是学生','早上好','中午好','下午好','晚上好']){const clip=lookupClassicHintAudio(phrase)||lookupApprovedPandaVoice(phrase);const audio=await ctx.decodeAudioData(await (await fetch(clip.src)).arrayBuffer());const t=performance.now();const result=await transcribeLocalChinese(audio.getChannelData(0),audio.sampleRate,{allowed:[phrase,'你好','我很好','我是学生'],includeWordTimings:true});const ms=Math.round(performance.now()-t),tokens=Array.from(phrase),baseline=analyzePrompt(audio,tokens),experimental=analyzeWordConstrainedPrompt(audio,tokens,result.wordTimings,{precomputedPitch:baseline.points});const summarize=x=>({status:x.status,grade:x.grade,boundarySource:x.boundarySource??null,measured:x.syllables.filter(s=>s.contour).length,intervals:x.syllables.map(s=>({token:s.token,start:s.start,end:s.end,measured:!!s.contour}))});rows.push({phrase,...result,ms,baseline:summarize(baseline),experimental:summarize(experimental)});}}finally{await ctx.close()}return rows});
  console.log('Reference ASR word timing audit (research only)',JSON.stringify(corpus));
   assert.ok(corpus.some(r=>r.wordTimings?.length),'At least one reference must provide valid word timestamps');
   assert.ok(corpus.every(r=>r.baseline.grade===null&&r.experimental.grade===null),'Research must never grade tones');
   assert.ok(corpus.some(r=>r.experimental.status==='candidate'),'Research must exercise recognized word constraints');
   assert.ok(corpus.every(r=>(r.wordTimings||[]).every((w,i,a)=>w.start>=0&&w.end>w.start&&(!i||w.start>=a[i-1].end-.001))),'Invalid ASR word timing intervals');
  fs.writeFileSync(dir+'/tone-v11-asr-corpus.json',JSON.stringify(corpus,null,2));
  assert.ok(corpus.filter(r=>['你好','我很好','我是学生'].includes(r.phrase)).every(r=>r.text===r.phrase||r.candidate?.text===r.phrase),'Each main reply must be decoded or offered as a confirmation: '+JSON.stringify(corpus));
  results.push({tag:'tone-v10-single-recording-auto-endpoint',status:'pass',phrase:result.phrase,recordingSeconds:result.signal.duration,asrMs:result.asrMs,elapsedMs:measuredAt-recordedAt,dialogueVisibleMs:dialogueAt-recordedAt,transcriptMs:result.transcriptMs,analysisMs:result.analysisMs,asrTiming:result.asrTiming,pitchMs:result.pitchMs,endReason:result.endReason,contentAccepted:result.contentAccepted});
 }catch(e){results.push({tag:'tone-v9-single-recording-local-asr',status:'fail',error:String(e)});await localPage?.screenshot({path:dir+'/tone-v9-local-asr-failure.png'}).catch(()=>{})}
 finally{await localBrowser?.close()}
}finally{await browser.close();fs.writeFileSync(dir+'/results.json',JSON.stringify(results,null,2));console.log(JSON.stringify(results,null,2))}
assert.ok(results.every(x=>x.status==='pass'),'one or more browser checks failed');
