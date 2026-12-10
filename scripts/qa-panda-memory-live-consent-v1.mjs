// Panda's real HSK2 chat -> opt-in private memory with approved MP3,
// plus staging of an unreviewed new phrase, all without changing the chat UI.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';

const browser=await chromium.launch({headless:true,args:['--no-sandbox','--host-resolver-rules=MAP panda.localhost 127.0.0.1']});
try{
 const context=await browser.newContext({viewport:{width:393,height:852},isMobile:true,hasTouch:true,serviceWorkers:'allow'});
 const page=await context.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('https://trommelschlager-ai.github.io/chinese-coach-pwa/assets/panda-context-voice-20261122/chat03.mp3',
  route=>route.fulfill({status:200,path:'assets/panda-context-voice-20261122/chat03.mp3',
   headers:{'access-control-allow-origin':'*','content-type':'audio/mpeg'}}));
 await page.goto('http://panda.localhost:4173/panda-voice-pilot.html',{waitUntil:'domcontentloaded'});
 await page.locator('#pg346').waitFor({state:'visible',timeout:15000});
 await page.locator('#panda-memory-live-controls').waitFor({state:'attached',timeout:10000});
 assert.equal(await page.locator('#pg346 .pg346-panda').count(),1);
 assert.equal(await page.locator('#pml-consent').isChecked(),false);
 await page.locator('#pg346-nonstop').click();
 await page.locator('#pg346-send').click();
 await page.locator('#pg346-input').fill('我想看喜剧片。');
 await page.locator('#pg346-send').click();
 await page.waitForFunction(()=>document.querySelector('#pg346-rows .pg346-row:last-child .pg346-zh')?.textContent==='我喜欢喜剧片。',null,{timeout:10000});
 await page.locator('#pg346-history').click();
 await page.locator('#pml-save').click();
 await page.waitForFunction(()=>document.querySelector('#pml-status')?.textContent.includes('Сначала подтверди согласие'));
 assert.equal(await page.locator('#pml-auto').isDisabled(),true);
 await page.locator('#pml-consent').check();
 await page.locator('#pml-save').click();
 await page.waitForFunction(()=>document.querySelector('#pml-status')?.textContent.includes('MP3 Xiaoxiao сохранены'),null,{timeout:10000});
 await page.waitForFunction(()=>document.querySelector('#pml-count')?.textContent.includes('с MP3: 1'),null,{timeout:7000});
 await page.locator('#pml-check').click();
 await page.waitForFunction(()=>document.querySelector('#pml-status')?.textContent.includes('Сохранён ответ'),null,{timeout:7000});
 assert.match(await page.locator('#pml-status').textContent(),/我喜欢喜剧片/);

 // Simulate a phrase that had been queued before an editorial catalog update.
 // The original approved MP3 is already stored. Actual IndexedDB reconciliation
 // must retain that approved card and remove only the matching pending record.
 await page.evaluate(async()=>{
  const {createPandaMemoryStore}=await import('./assets/panda-offline-memory-v1.mjs');
  await createPandaMemoryStore().stageUnknown({ownerId:localStorage.getItem('panda-memory-device-owner-v1'),
   trigger:'我想看喜剧片！',consent:true});
 });
 // Enable "save next pairs" explicitly. This also checks existing pending items.
 await page.locator('#pml-auto').check();
 await page.waitForFunction(()=>document.querySelector('#pml-status')?.textContent.includes('Сверено: 1 · готово: 1'),null,{timeout:10000});
 const resolved=await page.evaluate(async()=>{
  const {createPandaMemoryStore}=await import('./assets/panda-offline-memory-v1.mjs');
  return createPandaMemoryStore().list(localStorage.getItem('panda-memory-device-owner-v1'));
 });
 assert.equal(resolved.length,1);
 assert.equal(resolved[0].status,'offline-ready');
 assert.equal(resolved[0].hasAudio,true);
 console.log('PASS: automatic reviewed-catalog reconciliation on explicit opt-in');
 await page.waitForFunction(()=>!!window.PandaReviewedMemoryReply?.('我想看喜剧片。'),null,{timeout:7000});
 await page.evaluate(()=>{
  const original=HTMLMediaElement.prototype.play;
  window.__memoryAudioAttempts=[];
  HTMLMediaElement.prototype.play=function(...args){window.__memoryAudioAttempts.push(this.src);return original.apply(this,args);};
  window.PandaApprovedBridge337.send('我想看喜剧片。');
 });
 await page.waitForFunction(()=>window.PandaApprovedBridge337.snapshot().history.at(-1)?.analysis?.kind==='reviewed-memory',null,{timeout:7000});
 assert.equal(await page.evaluate(()=>window.PandaApprovedBridge337.snapshot().history.at(-1).hanzi),'我喜欢喜剧片。');
 assert.equal(await page.evaluate(()=>window.PandaApprovedBridge337.snapshot().current.memoryAudio instanceof Blob),true);
 assert.ok(await page.evaluate(()=>window.__memoryAudioAttempts.some(src=>src.startsWith('blob:'))),'Use stored MP3, not network voice');
 console.log('PASS: approved exact private memory reply reached live free-chat engine with stored Blob playback');
 await page.locator('#history-dialog').evaluate(dialog=>dialog.close());
 await page.locator('#pg346-send').click();
 await page.locator('#pg346-input').fill('我想看电影。');
 await page.locator('#pg346-send').click();
 await page.waitForFunction(()=>document.querySelector('#pg346-rows .pg346-row:last-child .pg346-zh')?.textContent==='你想看什么电影？',null,{timeout:10000});
 await page.waitForFunction(()=>document.querySelector('#pml-count')?.textContent.includes('ждут проверки: 1'),null,{timeout:10000});

 const dbStatus=await page.evaluate(async()=>{
  const {createPandaMemoryStore}=await import('./assets/panda-offline-memory-v1.mjs');
  const owner=localStorage.getItem('panda-memory-device-owner-v1');
  return (await createPandaMemoryStore().list(owner)).map(x=>({trigger:x.trigger,status:x.status,hasAudio:x.hasAudio}));
 });
 assert.deepEqual(dbStatus.map(x=>x.status).sort(),['offline-ready','pending-review']);
 assert.equal(dbStatus.find(x=>x.status==='pending-review').hasAudio,false,'Never approve a newly generated text');
 assert.equal(dbStatus.find(x=>x.status==='offline-ready').hasAudio,true,'Approved Xiaoxiao MP3 must be saved');

 // A genuinely unrecognized submitted utterance must survive a fallback reply.
 // Avoid generic known templates such as 我想…, which the engine may understand.
 const novel='量子纠缠遵循非经典关联。';
 await page.evaluate(text=>window.PandaApprovedBridge337.send(text),novel);
 const normalized=text=>text.replace(/[\p{P}\s]/gu,'');
 const snapshot=await page.evaluate(()=>window.PandaApprovedBridge337.snapshot());
 const learner=[...snapshot.history].reverse().find(e=>e.who==='you');
 console.log('Unknown test fixture decision',JSON.stringify({hanzi:learner?.hanzi,known:learner?.analysis?.known,kind:learner?.analysis?.kind,uncertain:learner?.analysis?.uncertain,confidence:learner?.confidence}));
 assert.equal(normalized(learner?.hanzi||''),normalized(novel));
 assert.equal(learner?.analysis?.known,false,'Fixture must actually be unknown to Panda');
 await page.waitForFunction(()=>document.querySelector('#pml-count')?.textContent.includes('ждут проверки: 2'),null,{timeout:10000});
 const unknown=await page.evaluate(async text=>{
  const {createPandaMemoryStore}=await import('./assets/panda-offline-memory-v1.mjs');
  const store=createPandaMemoryStore(),ownerId=localStorage.getItem('panda-memory-device-owner-v1');
  await store.stageUnknown({ownerId,trigger:text.replace('。','！'),consent:true});
  let refused=false;try{await store.stageUnknown({ownerId,trigger:'另一个句子',consent:false})}catch{refused=true}
  return {cards:(await store.list(ownerId)).filter(x=>x.topic==='unknown-phrase'),refused,
   recalled:await store.recall({ownerId,topic:'unknown-phrase',trigger:text})};
 },novel);
 assert.equal(unknown.cards.length,1,'Punctuation variants must not duplicate');
 assert.equal(unknown.cards[0].status,'pending-phrase-review');
 assert.equal(unknown.cards[0].answer,null);
 assert.equal(unknown.cards[0].hasAudio,false);
 assert.equal(unknown.recalled,null);
 assert.equal(unknown.refused,true);

 // Revocation must immediately disable live reuse, without deleting existing cards.
 await page.locator('#pg346-history').click();
 await page.locator('#pml-consent').uncheck();
 assert.equal(await page.locator('#pml-auto').isChecked(),false);
 assert.equal(await page.evaluate(()=>window.PandaReviewedMemoryReply?.('我想看喜剧片。')),null);
 await page.locator('#history-dialog').evaluate(dialog=>dialog.close());
 await page.evaluate(()=>window.PandaApprovedBridge337.send('我想看喜剧片。'));
 await page.waitForFunction(()=>window.PandaApprovedBridge337.snapshot().history.at(-2)?.hanzi==='我想看喜剧片。',null,{timeout:7000});
 assert.notEqual(await page.evaluate(()=>window.PandaApprovedBridge337.snapshot().history.at(-1)?.analysis?.kind),'reviewed-memory');
 console.log('PASS: revoking consent disables private-memory routing immediately');

 await page.reload({waitUntil:'domcontentloaded'});
 await page.locator('#panda-memory-live-controls').waitFor({state:'attached',timeout:15000});
 assert.equal(await page.locator('#pml-auto').isChecked(),false,'Auto consent must not persist silently');
 assert.equal(await page.locator('#pml-consent').isChecked(),false,'Consent must default off every session');
 await page.waitForFunction(()=>document.querySelector('#pml-count')?.textContent.includes('На устройстве: 3'),null,{timeout:7000});
 await context.setOffline(true);
 const savedOffline=await page.evaluate(async()=>{
  const {createPandaMemoryStore}=await import('./assets/panda-offline-memory-v1.mjs');
  const card=await createPandaMemoryStore().recall({
   ownerId:localStorage.getItem('panda-memory-device-owner-v1'),
   topic:'movies',trigger:'我想看喜剧片。'
  });
  // Playwright cannot serialize a Blob into Node. Inspect the bytes INSIDE
  // the browser realm; return only plain numbers and strings.
  return {answer:card?.answer,bytes:card?.audioBlob.size,
   signature:Array.from(new Uint8Array(await card.audioBlob.slice(0,3).arrayBuffer()))};
 });
 assert.equal(savedOffline.answer,'我喜欢喜剧片。');
 assert.ok(savedOffline.bytes>0,'Store full MP3 Blob, not only URL');
 const signature=savedOffline.signature;
 assert.ok(
  (signature[0]===73&&signature[1]===68&&signature[2]===51)||
  (signature[0]===255&&(signature[1]&224)===224),
  'Saved offline content must carry an MP3 signature'
 );
 await page.locator('#pg346-history').click();
 await page.waitForFunction(()=>document.querySelectorAll('#pml-saved [role="listitem"]').length===3,null,{timeout:7000});
 assert.equal(await page.locator('#pml-saved .pml-play').count(),1,'Only approved Xiaoxiao replies get offline play');
 await page.locator('#pml-saved .pml-play').click();
 await page.waitForFunction(()=>document.querySelector('#pml-status')?.textContent.includes('Воспроизводится сохранённый MP3 Xiaoxiao'),null,{timeout:7000});
 page.once('dialog',dialog=>dialog.accept());
 await page.locator('#pml-clear').click();
 await page.waitForFunction(()=>document.querySelector('#pml-count')?.textContent.includes('На устройстве: 0'),null,{timeout:7000});
 const afterClear=await page.evaluate(async()=>{
  const {createPandaMemoryStore}=await import('./assets/panda-offline-memory-v1.mjs');
  const owner=localStorage.getItem('panda-memory-device-owner-v1');
  return (await createPandaMemoryStore().list(owner)).length;
 });
 assert.equal(afterClear,0,'User must be able to erase local learner memory');
 assert.deepEqual(errors,[]);
 console.log('PASS: real Panda opt-in, approved Xiaoxiao, pending phrase, reset consent, offline recall, personal-data deletion');
 await context.close();
}finally{await browser.close()}
