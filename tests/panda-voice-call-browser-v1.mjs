// Actual classic call and Street preview browser test, localhost only.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
const token=process.env.PANDA_TTS_LOCAL_TOKEN;
assert.ok(token?.length>=32);
const endpoint='http://127.0.0.1:8765/v1/tts',base='http://localhost:5173';
const out='voice-call-results';await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,args:['--autoplay-policy=no-user-gesture-required','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
const context=await browser.newContext({viewport:{width:393,height:873},isMobile:true,hasTouch:true,permissions:['microphone']});
const page=await context.newPage();
const requests=[],report=[],errors=[];
page.on('pageerror',e=>errors.push(String(e.message)));
page.on('response',r=>{if(r.url()===endpoint&&r.status()>=400)errors.push('TTS HTTP '+r.status())});
page.on('request',r=>{if(r.url()===endpoint&&r.method()==='POST')requests.push(r.postDataJSON())});
await page.addInitScript(()=>{
 window.__voiceEvents=[];
 const original=HTMLMediaElement.prototype.play;
 HTMLMediaElement.prototype.play=function(...args){
  if(this.src.startsWith('blob:')){
   const src=this.src;
   for(const event of ['playing','ended','error','pause'])this.addEventListener(event,()=>window.__voiceEvents.push({src,event}),{once:true});
  }
  return original.apply(this,args);
 };
});
async function enable(){
 await page.evaluate(async({endpoint,token})=>{
  const {createVoiceEngine}=await import('/assets/panda-voice-engine-v1.mjs');
  const {createVoiceHttpProvider}=await import('/assets/panda-voice-http-provider-v1.mjs');
  const {enableLocalCachedCallVoice}=await import('/assets/panda-call-voice-engine-v1.mjs');
  const provider=createVoiceHttpProvider({endpoint,getAccessToken:async()=>token,id:'local-call-browser-v1'});
  // The actual existing screen checks approved recordings before the adapter.
  window.__voiceCache=await enableLocalCachedCallVoice({provider});
 },{endpoint,token});
}
const eventCount=()=>page.evaluate(()=>window.__voiceEvents.filter(x=>x.event==='ended').length);
try{
 await page.goto(base+'/panda-voice-pilot.html?call=1&lesson=1&from=hsk1-first&tone=1');
 await page.waitForFunction(()=>window.PandaApprovedBridge337?.callPilot);
 await enable();
 await page.locator('.pgc-answer').click();
 await page.waitForFunction(()=>window.PandaApprovedBridge337.callPilot.snapshot().connected);
 await page.waitForFunction(()=>!window.PandaApprovedBridge337.callPilot.snapshot().voiceBusy);
 const line={hanzi:'今天我们一起练习三个新句子吧。',pinyin:'Jīntiān wǒmen yìqǐ liànxí sān ge xīn jùzi ba.',ru:'Сегодня давай вместе потренируем три новых предложения。'};
 await page.evaluate(line=>window.PandaApprovedBridge337.playEntry(line),line);
 await page.waitForFunction(()=>window.__voiceEvents.some(x=>x.event==='playing'),{},{timeout:20000});
 await page.waitForFunction(text=>document.querySelector('.pgc-zh')?.textContent===text,line.hanzi);
 assert.equal(await page.locator('.pgc-py').textContent(),line.pinyin);
 assert.equal(await page.locator('.pgc-ru').textContent(),line.ru);
 await page.screenshot({path:out+'/classic-speaking.png'});
 await page.waitForFunction(()=>window.__voiceEvents.some(x=>x.event==='ended'),{},{timeout:20000});
 assert.ok(requests.some(r=>r.mode==='classic'&&r.text===line.hanzi));
 report.push({case:'classic actual call screen',result:'passed',phrase:line.hanzi,events:await page.evaluate(()=>window.__voiceEvents)});
 // Cancel in-flight audio via the actual bridge hangup.
 let release;let blocked=false;
 await page.route(endpoint,async route=>{blocked=true;await new Promise(r=>release=r);await route.continue().catch(()=>{});});
 const before=await eventCount();
 await page.evaluate(()=>window.PandaApprovedBridge337.playEntry({hanzi:'这是另一条取消测试的句子。'}));
 await page.waitForFunction(()=>window.PandaApprovedBridge337.callPilot.snapshot().voiceBusy);
 for(let i=0;i<100&&!blocked;i++)await new Promise(r=>setTimeout(r,50));
 assert.ok(blocked);
 await page.evaluate(()=>window.PandaApprovedBridge337.callPilot.hangup());
 release();await page.unroute(endpoint);
 await page.waitForTimeout(3000);
 assert.equal(await eventCount(),before);
 assert.equal(await page.evaluate(()=>window.PandaApprovedBridge337.callPilot.snapshot().connected),false);
 assert.equal(await page.evaluate(()=>window.PandaApprovedBridge337.callPilot.snapshot().voiceBusy),false);
 report.push({case:'classic hangup while request pending',result:'passed'});
 await page.goto(base+'/panda-street-ai-preview.html');
 await page.waitForFunction(()=>typeof window.PandaStreetVoiceV20261125?.lookup==='function');
 await enable();
 await page.locator('#short').click();
 // The default six practice lines are already recorded. Exercise that priority first.
 const approvedPhrase='我有点忙。';
 assert.ok(await page.evaluate(text=>window.PandaStreetVoiceV20261125.lookup(text,'male'),approvedPhrase));
 const approvedBefore=requests.length;
 await page.locator('[data-i]').filter({hasText:approvedPhrase}).click();
 await page.locator('#hear').click();
 await page.waitForTimeout(2500);
 assert.equal(requests.length,approvedBefore,'Approved male recording must not trigger synthesis');
 report.push({case:'street approved phrase priority',result:'passed',phrase:approvedPhrase});
 // The actual short-conversation engine returns this reviewed reply to 我有点忙.
 // It is not in the original male registry; do not mock registry or provider.
 const phrase='好，那你先忙吧！';
 assert.equal(await page.evaluate(text=>window.PandaStreetVoiceV20261125.lookup(text,'male'),phrase),null);
 await page.locator('#reply').click();
 await page.locator('#entry').fill(approvedPhrase);
 await page.locator('#submit').click();
 await page.waitForFunction(text=>document.querySelector('#live-panda .zh')?.textContent===text,phrase);
 await page.waitForFunction(()=>window.__voiceEvents.some(x=>x.event==='playing'),{},{timeout:20000});
 await page.screenshot({path:out+'/street-speaking.png'});
 await page.waitForFunction(()=>window.__voiceEvents.some(x=>x.event==='ended'),{},{timeout:20000});
 assert.ok(requests.some(r=>r.mode==='street'&&r.text===phrase));
 report.push({case:'street actual missing reply',result:'passed',phrase,events:await page.evaluate(()=>window.__voiceEvents)});
 const previousRequests=requests.length;
 await page.reload();await page.waitForFunction(()=>typeof window.PandaStreetVoiceV20261125?.lookup==='function');await enable();
 // The persisted conversation row replays the same reviewed public phrase.
 await page.locator('#row1').click();
 await page.waitForFunction(()=>window.__voiceEvents.some(x=>x.event==='ended'),{},{timeout:20000});
 assert.equal(requests.length,previousRequests,'Reload must not generate the saved phrase again');
 assert.equal(await page.evaluate(()=>window.__voiceCache.stats().cached),1);
 report.push({case:'street persistent cache after reload',result:'passed'});
 console.log('PASS: actual classic and Street screens generated and played new phrases');
}finally{
 await writeFile(out+'/report.json',JSON.stringify({report,requests,errors},null,2));
 console.log(JSON.stringify({report,requests,errors},null,2));
 await browser.close();
}
