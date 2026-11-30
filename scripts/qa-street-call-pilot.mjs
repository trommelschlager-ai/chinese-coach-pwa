import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const base=process.env.QA_BASE||'http://127.0.0.1:4173';
const browser=await chromium.launch({headless:true,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
try {
 for(const width of [360,393,412]){
  const context=await browser.newContext({viewport:{width,height:800},isMobile:true,hasTouch:true});
  await context.addInitScript(()=>{
   window.__callPlayback=[];
   const NativeAudio=window.Audio;
   window.Audio=function(...args){
    const audio=new NativeAudio(...args);
    audio.addEventListener('playing',()=>window.__callPlayback.push({src:audio.src,rate:audio.playbackRate,pitch:audio.preservesPitch}));
    return audio;
   };
   window.SpeechRecognition=class {
    start(){window.__recognizer=this;this.onstart?.();}
    abort(){if(window.__recognizer===this)window.__recognizer=null;}
   };
   window.__say=(transcript,confidence=.99)=>{
    const rec=window.__recognizer;if(!rec)throw Error('Microphone not active');
    const result=[{transcript,confidence}];result.isFinal=true;rec.onresult({resultIndex:0,results:[result]});
   };
   window.__fail=()=>window.__recognizer.onerror({error:'network'});
  });
  const page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base+'/panda-street-ai-preview.html?call=1');
  await page.locator('#street-call-accept').waitFor();
  assert.equal(await page.evaluate(()=>!!window.__recognizer),false,'Mic started before consent');
  await page.locator('#street-call-decline').click();
  assert.equal(await page.locator('#shade').evaluate(e=>e.classList.contains('open')),false);
  await page.reload();
  await page.locator('#street-call-accept').click();
  await page.waitForFunction(()=>window.__callPlayback.some(a=>a.src.endsWith('/13.mp3')&&a.rate===1));
  assert.match(await page.locator('#body').innerText(),/Реплика 1 \/ 3/);
  await page.locator('#street-call-mic').click();
  await page.locator('#street-allow').click();
  await page.waitForFunction(()=>!!window.__recognizer);
  await page.evaluate(()=>window.__say('你能说慢一点儿吗？'));
  await page.waitForFunction(()=>window.__callPlayback.some(a=>a.src.endsWith('/13.mp3')&&a.rate===.8&&a.pitch));
  assert.match(await page.locator('#body').innerText(),/Реплика 1 \/ 3/);
  await page.locator('#street-call-mic').click();
  await page.evaluate(()=>window.__say('请再说一遍。'));
  assert.match(await page.locator('#body').innerText(),/Повторяю вопрос/);
  await page.locator('#street-call-mic').click();
  await page.evaluate(()=>window.__fail());
  await page.locator('#entry').waitFor();
  assert.match(await page.locator('#body').innerText(),/распознавания Chrome недоступна/);
  await page.locator('#voice').click();
  await page.evaluate(()=>window.__say('挺好的'));
  assert.match(await page.locator('#body').innerText(),/Реплика 2 \/ 3/);
  await page.locator('#street-call-mic').click();
  await page.evaluate(()=>window.__say('工作'));
  assert.match(await page.locator('#body').innerText(),/Реплика 3 \/ 3/);
  await page.locator('#street-call-mic').click();
  await page.evaluate(()=>window.__say('回头聊'));
  assert.match(await page.locator('#body').innerText(),/Голосовых ответов: 3 \/ 3/);
  await page.locator('#street-call-finish').click();
  assert.equal(await page.evaluate(()=>!!window.__recognizer),false);
  // New conversational branches use the same call UI and recognizer mock.
  await page.goto(base+'/panda-street-ai-preview.html?call=1&topic=daily');
  await page.locator('#street-call-accept').click();
  async function sayInCall(text){
   await page.locator('#street-call-mic').click();
   if(await page.locator('#street-allow').isVisible())await page.locator('#street-allow').click();
   await page.waitForFunction(()=>!!window.__recognizer);
   await page.evaluate(t=>window.__say(t),text);
  }
  await sayInCall('吃了');
  await sayInCall('八点');
  assert.match(await page.locator('#body').innerText(),/你是起床、上班/);
  assert.match(await page.locator('#body').innerText(),/Реплика 2 \/ 4/);
  await sayInCall('起床');
  assert.match(await page.locator('#body').innerText(),/Реплика 3 \/ 4/);
  await page.locator('#street-call-end').click();
  await page.goto(base+'/panda-street-ai-preview.html?call=1');
  await page.locator('#street-call-accept').click();
  await sayInCall('你呢');
  assert.match(await page.locator('#body').innerText(),/Ответ Панды на твой вопрос/);
  assert.match(await page.locator('#body').innerText(),/Реплика 1 \/ 3/);
  await sayInCall('我听不懂');
  assert.match(await page.locator('.call-review').innerText(),/Вот пример ответа/);
  await page.locator('#street-call-end').click();
  await page.goto(base+'/panda-street-ai-preview.html?call=1&topic=daily');
  await page.locator('#street-call-accept').click();
  await page.locator('#street-call-topics-active').click();
  assert.equal(await page.locator('#street-call-topic-select').inputValue(),'daily');
  await page.locator('#street-call-topic-back').click();
  assert.match(await page.locator('#body').innerText(),/Реплика 1 \/ 4/);
  await page.locator('#street-call-topics-active').click();
  await page.locator('#street-call-topic-select').selectOption('intro');
  await page.locator('#street-call-personality-select').selectOption('friendly');
  await page.locator('#street-call-topic-start').click();
  await page.locator('#street-call-accept').click();
  assert.match(await page.locator('#body').innerText(),/我叫小明，你呢/);
  await sayInCall('安东');
  assert.match(await page.locator('#body').innerText(),/很高兴认识你/);
  await page.locator('#street-call-end').click();
  await page.goto(base+'/panda-street-ai-preview.html?call=1&topic=family');
  await page.locator('#street-call-accept').click();
  assert.match(await page.locator('#body').innerText(),/你家有几口人/);
  await sayInCall('三口');
  await sayInCall('有');
  assert.match(await page.locator('#body').innerText(),/你有几个兄弟姐妹/);
  await sayInCall('两个');
  await page.locator('#street-call-end').click();
  await page.goto(base+'/panda-street-ai-preview.html?call=1&topic=hobby');
  await page.locator('#street-call-accept').click();
  await sayInCall('听音乐');
  assert.match(await page.locator('#body').innerText(),/你为什么喜欢这个爱好/);
  await sayInCall('放松');
  assert.match(await page.locator('#body').innerText(),/你周末有空吗/);
  await page.locator('#street-call-end').click();
  await page.goto(base+'/panda-street-ai-preview.html?call=1');
  await page.locator('#street-call-accept').click();
  await sayInCall('很好');
  assert.match(await page.locator('#body').innerText(),/那就好/);
  await page.waitForFunction(()=>window.__callPlayback.some(a=>a.src.endsWith('/14.mp3')));
  await page.waitForFunction(()=>window.__callPlayback.some(a=>a.src.endsWith('/19.mp3')));
  const clips=await page.evaluate(()=>window.__callPlayback.map(a=>a.src));
  assert.ok(clips.findIndex(s=>s.endsWith('/14.mp3'))<clips.findIndex(s=>s.endsWith('/19.mp3')));
  await page.locator('#street-call-end').click();
  await page.goto(base+'/panda-street-ai-preview.html?call=1&topic=work');
  await page.locator('#street-call-accept').click();
  await sayInCall('老师');
  await sayInCall('工作');
  assert.match(await page.locator('#body').innerText(),/你在哪里工作/);
  await sayInCall('学校');
  assert.match(await page.locator('#body').innerText(),/你每天工作几个小时/);
  await page.locator('#street-call-end').click();
  assert.deepEqual(errors,[]);
  console.log('PASS incoming call, exact slowed audio, microphone retry and three voice turns '+width+'px');
  await context.close();
 }
}finally{await browser.close();}
