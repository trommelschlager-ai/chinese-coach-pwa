// HSK2 About Me -- browser smoke and visual tests. Run: node tests/hsk2-about-me-smoke.mjs
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import { setTimeout as delay } from 'node:timers/promises';
import assert from 'node:assert/strict';

const port = 18765;
const root = 'http://127.0.0.1:' + port + '/hsk2-about-me-premium-integration-pilot.html';
const output = process.env.PANDA_SCREENSHOTS || '/tmp/panda-premium-screens';
const server = spawn('python3',['-m','http.server',String(port),'--bind','127.0.0.1'],{stdio:'ignore'});
let browser;
const errors = [];
const check = (value,reason)=>assert.ok(value,reason);
try {
  await mkdir(output,{recursive:true});
  await delay(900);
  browser = await chromium.launch({headless:true,args:['--no-sandbox']});
  const page = await browser.newPage({viewport:{width:393,height:873},deviceScaleFactor:1});
  page.on('pageerror',error=>errors.push(String(error)));
  await page.addInitScript(() => { window.SpeechRecognition = undefined; window.webkitSpeechRecognition = undefined; });
  await page.goto(root,{waitUntil:'load'});
  check(await page.locator('.pg433-tabs button').count()===5,'Must have 5 top sections');
  check(await page.locator('.pg433-tabs button:disabled').count()===4,'Other 4 sections must start locked');
  // Premium intro uses the same native bottom navigation as every other screen.
  check(await page.locator('.premium-cover-hero').isVisible(),'Premium cover missing');
  check(await page.locator('#next').isVisible(),'Native start button must be visible');
  await page.screenshot({path:output+'/cover-fresh-393.png',animations:'disabled'});
  await page.locator('#next').click();
  await page.locator('#app[data-view="2"] .word-row').first().waitFor();
  await page.locator('[data-flip]').first().click();
  check(await page.locator('.word-example').first().innerText().then(t=>t.includes('我来自俄罗斯。')),'Card example missing');
  await page.locator('[data-flip]').first().click();
  const card=page.locator('.word-row').first();
  await card.scrollIntoViewIfNeeded();
  const bounds=await card.boundingBox(),client=await page.context().newCDPSession(page);
  async function swipe(start,end){
    const point=x=>[{x:bounds.x+x,y:bounds.y+bounds.height/2}];
    await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:point(start)});
    await client.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:point(end)});
    await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  }
  await swipe(220,100);
  check(await card.locator('[data-flip]').getAttribute('aria-expanded')==='true','Left swipe did not turn card');
  await swipe(100,220);
  check(await card.locator('[data-flip]').getAttribute('aria-expanded')==='false','Right swipe did not restore word');
  await client.detach();
  check(await page.locator('.word-row').count()===6,'Six word cards expected');
  check(await page.locator('.reference-vocab-row').count()===4,'Four reference vocabulary items must remain available');
  check(JSON.stringify(await page.locator('.reference-vocab-row>strong').allTextContents())===JSON.stringify(['我','叫','名字','住']),'Reference vocabulary missing or altered');
  check(await page.locator('.reference-vocab-row [data-say]').count()===4,'All four standalone recordings must be available');
  check(await page.locator('.reference-vocab-row .orb:disabled').count()===0,'All four speaker buttons must be active');
  for(const [zh,index] of [['我',19],['叫',20],['名字',21],['住',22]]){
    const button=page.locator('.reference-vocab-row [data-say="'+zh+'"]');
    const response=page.waitForResponse(r=>r.url().endsWith('/about'+index+'.mp3')&&r.ok());
    await button.click();await response;
    await page.waitForFunction(zh=>document.querySelector('.reference-vocab-row [data-say="'+zh+'"]')?.getAttribute('aria-pressed')!=='true',zh,{timeout:15000});
  }

  check(await page.locator('.word-row svg.about-illustration:visible').count()===0,'Mascot must not appear on vocabulary cards');
  for(const [width,height] of [[360,640],[393,780],[393,852],[412,915]]){
    await page.setViewportSize({width,height});
    const rows=await page.locator('.word-row.about-myday-word').evaluateAll(rows=>rows.map(row=>{
      const hz=row.querySelector('.cn'), copy=row.querySelector('.about-myday-copy');
      return {color:getComputedStyle(hz).color,copyWidth:copy.getBoundingClientRect().width,copyOverflow:copy.scrollWidth>copy.clientWidth+1,wordBreak:getComputedStyle(copy.querySelector('.py')).wordBreak};
    }));
    check(rows.every(row=>row.color==='rgb(23, 72, 61)'&&row.copyWidth>=100&&!row.copyOverflow&&row.wordBreak==='normal'),'Vocabulary typography regression at '+width+': '+JSON.stringify(rows));
  }
  await page.setViewportSize({width:393,height:873});
  check(await page.locator('.word-row .tone-strokes path').count()===12,'Each syllable must have contour');
  check(await page.locator('#next').isDisabled(),'Words should block progress until all marked');
  for(let i=0;i<6;i++){
    await page.locator('.word-row [data-say]').nth(i).click();
    await page.waitForFunction(n=>window.PandaGoHSK2Preview.getProgress().heardWords.length===n,i+1,{timeout:15000});
  }
  const repeat=page.locator('#premium-repeat-words');
  check(await repeat.isVisible(),'Vocabulary repeat control missing');
  await repeat.click();
  await page.waitForFunction(()=>document.querySelector('#premium-repeat-words').textContent.includes('Стоп'));
  await repeat.click();
  check(await repeat.innerText().then(x=>x.includes('Повторить')),'Repeat must be cancellable');
  await repeat.click();
  await page.waitForFunction(()=>document.querySelector('#feedback')?.textContent.includes('Повторение всех десяти слов завершено.'),null,{timeout:60000});
  check((await page.evaluate(()=>window.PandaGoHSK2Preview.getProgress())).heardWords.length===6,'Repeat must retain earned progress');
  check(await page.locator('.pg433-tabs button').nth(1).isEnabled(),'Grammar must unlock immediately after 6/6 without Next');
  check(await page.locator('.pg433-tabs button').nth(2).isDisabled(),'Speech must remain locked before grammar');
  await page.reload();
  check(await page.locator('.pg433-tabs button').nth(1).isEnabled(),'Earned grammar access must survive reload');
  await page.locator('.pg433-tabs button').nth(1).click();
  check((await page.locator('.about-grammar-rule').innerText()).includes('现在'),'Grammar tab not reached');
  await page.locator('.pg433-tabs button').nth(0).click();
  await page.locator('#next').click();
  check((await page.locator('.about-grammar-rule').innerText()).includes('现在'),'Grammar page not reached');
  for(let i=0;i<5;i++)await page.locator('[data-gram="'+i+'"]').click();
  await page.locator('[data-gram-check]').click();
  check((await page.locator('#next').isEnabled()),'Grammar correct assembly did not unlock');
  await page.locator('#next').click();
  check(await page.locator('.pg-standard-speech-row').count()===6,'Speech practice should contain six words');
  await page.locator('[data-premium-pilot]').waitFor();
  check(await page.locator('[data-premium-pilot]').evaluate(el=>Boolean(el.compareDocumentPosition(document.querySelector('.pg-standard-list')) & Node.DOCUMENT_POSITION_FOLLOWING)),'Pronunciation panel must precede the speech list');
  check(await page.locator('[data-premium-pilot] .premium-mirror-controls button').count()===4,'Mirror must retain four working controls');
  check(await page.getByRole('button',{name:'Удалить локальную память и рассказы',exact:true}).count()===0,'Memory deletion must not appear in speech practice');
  await page.locator('.reference-speech-banner [data-tone-tab="phrases"]').click();
  const speechPhrases=await page.locator('.pg-standard-speech-row .pg-standard-cn').allTextContents();
  for(const phrase of ['我来自俄罗斯。','我现在住在莫斯科。','我的爱好是听音乐。','我每天学习中文。']) check(speechPhrases.includes(phrase),'Approved speech phrase missing: '+phrase);
  const target='我每天学习中文。';
  await page.locator('[data-mirror-target="'+target+'"]').click();
  check(await page.locator('[data-panda-validator] select').inputValue()==='我每天学习中文','Mirror target must match clicked phrase');
  check(await page.locator('[data-premium-pilot] h3').innerText().then(x=>x.includes('我每天学习中文')),'Mirror must show selected phrase');
  await page.locator('.reference-speech-banner [data-tone-tab="words"]').click();

  await page.locator('.pg-standard-speech-row [data-mic]').first().click();
  await page.locator('.pg-speech-status [data-practice-mode="self"]').click();
  for(let i=0;i<6;i++)await page.locator('[data-self-spoken="'+i+'"]').click();
  await page.locator('#next').click();
  check(await page.locator('[data-start]').count()===1,'30-task test should start here');
  await page.locator('[data-start]').click();
  for(const [width,height] of [[360,640],[393,780],[393,852],[412,915]]){
    await page.setViewportSize({width,height});
    await page.screenshot({path:output+'/quiz-question-'+width+'.png',animations:'disabled'});
  }
  await page.setViewportSize({width:393,height:873});
  let correct=0;
  const progress=()=>page.evaluate(()=>window.PandaGoHSK2Preview.getProgress());
  async function answer(word,type){
    const p=await progress();
    check(p.quizTest===type&&p.quizIndex===word,'Wrong test order: '+JSON.stringify([p.quizTest,p.quizIndex,type,word]));
    if(type===0||type===1||type===3)await page.locator('[data-choice="'+word+'"]').click();
    else if(type===2){
      await page.locator('[data-letter="0"]').click();
      await page.locator('[data-letter="1"]').click();
      await page.locator('[data-letter-check]').click();
    }else await page.locator('[data-self-quiz]').click();
    correct++;
    check(await page.locator('#next').isEnabled(),'Test '+correct+' not credited');
    await page.locator('#next').click();
  }
  for(let word=0;word<6;word++)await answer(word,0);
  await page.locator('[data-quiz-extended]').click();
  for(let word=0;word<6;word++)for(let type=1;type<5;type++)await answer(word,type);
  check((await progress()).quiz.flat().filter(Boolean).length===30,'Not all 30 questions completed');
  await page.locator('#next').click();
  for(let i=0;i<6;i++)await page.locator('[data-day="'+i+'"]').click();
  await page.locator('[data-day-check]').click();
  check(await page.locator('#next').isEnabled(),'Story assembly did not complete');
  await page.locator('#next').click();
  for(let i=0;i<3;i++)await page.locator('[data-chat="0"]').click();
  check(await page.locator('select[data-personal]').count()===5,'Own story needs 5 fields');
  await page.locator('select[data-personal="name"]').selectOption('安东');
  check((await page.locator('.about-my-lines').innerText()).includes('我叫安东。'),'Personal name selection not applied');
  await page.locator('select[data-personal="origin"]').selectOption('__custom__');
  await page.locator('[data-story-key="origin"][data-personal-custom="zh"]').fill('荷兰');
  await page.locator('[data-story-key="origin"][data-personal-custom="zh"]').press('Tab');
  await page.locator('[data-story-key="origin"][data-personal-custom="py"]').fill('Hélán');
  await page.locator('[data-story-key="origin"][data-personal-custom="py"]').press('Tab');
  check((await page.locator('.about-my-lines').innerText()).includes('我来自荷兰。'),'Custom origin not applied');
  check(await page.locator('.panda-ai-shortcut[href*="panda-voice-pilot"]').count()===1,
    'Missing real Panda AI shortcut');
  check(await page.locator('#next').isDisabled(),'Unconfirmed example counted as personal story');
  await page.locator('[data-story-key="origin"][data-personal-custom="ru"]').fill('Нидерланды');
  await page.locator('[data-story-key="origin"][data-personal-custom="ru"]').press('Tab');
  await page.locator('[data-confirm-story]').click();
  await page.locator('.about-personal').scrollIntoViewIfNeeded();
  await page.screenshot({path:output+'/personal-story.png'});
  const free=page.locator('details').filter({has:page.getByText('Panda AI · беседа о себе',{exact:true})});
  await free.locator('summary').click();
  await free.getByRole('textbox').fill('我喜欢看书');
  await free.getByRole('button',{name:'Ответить',exact:true}).click();
  check((await free.innerText()).includes('你经常做这件事吗'),'Shared conversation did not handle the hobby answer');
  await page.locator('#next').click();
  await page.locator('.results summary').click();
  // Final UI reports the two groups separately (6 mandatory + 24 optional).
  const results=page.locator('.results dl');
  check(await results.locator('div').filter({has:page.locator('dt',{hasText:'Основная проверка'})}).locator('dd').innerText()==='6 / 6','Final core results must show 6 / 6');
  check(await results.locator('div').filter({has:page.locator('dt',{hasText:'Дополнительные тесты'})}).locator('dd').innerText()==='24 / 24','Final optional results must show 24 / 24');
  await page.reload();
  check((await page.evaluate(()=>window.PandaGoHSK2Preview.getProgress())).quiz.flat().filter(Boolean).length===30,
    'Progress did not survive browser reload');
  for(const [width,height] of [[360,640],[393,780],[393,852],[412,915]]){
    await page.setViewportSize({width,height});
    for(const [step,name] of [[1,'cover'],[2,'words'],[4,'grammar'],[6,'tones'],[3,'quiz'],[5,'story'],[7,'dialogue'],[8,'finish']]){
      await page.goto(root+'?step='+step,{waitUntil:'load'});
      await page.locator('.pg433-content').waitFor();
      await page.waitForTimeout(160);
      if(name==='dialogue') await page.locator('.dialogue').scrollIntoViewIfNeeded();
      const dims=await page.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth,
        bottom:document.querySelector('.pg433-footer').getBoundingClientRect().bottom,
        viewport:innerHeight}));
      check(dims.scroll<=dims.width+1,'Horizontal scroll at '+width+'px '+name+': '+JSON.stringify(dims));
      check(Math.abs(dims.bottom-dims.viewport)<=3,'Footer must align with bottom of viewport at '+width+'px '+name+': '+JSON.stringify(dims));
      const footer=page.locator('.pg433-footer');
      check(await footer.isVisible(),'Footer hidden on '+name);
      check(await page.locator('#next').isVisible(),'Next button hidden on '+name);
      const nextRect=await page.locator('#next').boundingBox();
      check(Math.abs(nextRect.height-52)<=2,'Navigation button height is not 52px on '+name);
      const before=(await footer.boundingBox()).y;
      await page.locator('.pg433-content').evaluate(el=>{el.scrollTop=el.scrollHeight});
      check(Math.abs((await footer.boundingBox()).y-before)<=1,'Footer moved while scrolling on '+name);
      await page.locator('.pg433-content').evaluate(el=>{el.scrollTop=0});
      await page.screenshot({path:output+'/'+name+'-'+width+'x'+height+'.png',animations:'disabled'});
    }
  }
  check(errors.length===0,'Page JavaScript errors: '+errors.join('; '));
  await page.goto(root+'?step=8');
  page.once('dialog',dialog=>dialog.accept());
  await page.getByRole('button',{name:'Повторить урок',exact:true}).click();
  check((await progress()).heardWords.length===0 && (await progress()).step===1,'Repeat must start a fresh attempt');
  await page.reload();
  check((await progress()).storyConfirmed===false,'Previous story credited to new attempt');
  await page.locator('#detail-back').click();
  check(page.url().includes('hsk2-life-course.html'),'Cover back must open HSK2 map');
  // Owner visual review must not award completion or weaken normal learner gates.
  const review = await browser.newPage({viewport:{width:393,height:873}});
  await review.goto(root+'?review=1&step=2');
  check(await review.locator('.pg433-tabs button:disabled').count()===0,'Review must open all five chapters');
  for(const step of [2,4,6,3,5,7,8]){
    check(await review.locator('#app').getAttribute('data-view')===String(step),'Review traversal failed at '+step);
    if(step!==8) await review.locator('#next').click();
  }
  check(await review.getByRole('status').filter({hasText:'Предпросмотр итогового экрана'}).count()===1,'Incomplete review needs honest status');
  const reviewed=await review.evaluate(()=>window.PandaGoHSK2Preview.getProgress());
  check(reviewed.heardWords.length===0 && !reviewed.grammarDone && !reviewed.storyConfirmed && reviewed.quiz.flat().filter(Boolean).length===0,'Review must not credit skipped exercises');
  await review.goto(root+'?step=2');
  check(await review.locator('.pg433-tabs button:disabled').count()===4,'Normal mode must still enforce learning gates');
  await review.close();
  console.log('PASS: 30/30 tasks, 5 tabs, 8 steps, story, persistence, SVGs, tones, mobile 360/393/412');
} finally {
  await browser?.close();
  server.kill();
}
