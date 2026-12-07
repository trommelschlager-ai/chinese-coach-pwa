// Real browser + local authenticated TTS integration. No production deployment.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
const token=process.env.PANDA_TTS_LOCAL_TOKEN;
assert.ok(token?.length>=32);
const endpoint='http://127.0.0.1:8765/v1/tts';
const cases=[
 {mode:'classic',text:'今天我们一起练习三个新句子吧。',voice:'zh-CN-XiaoxiaoNeural'},
 {mode:'street',text:'周末有空的话，我们一起去喝茶吧！',voice:'zh-CN-YunjianNeural'}
];
const out='voice-e2e-results';
await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,args:['--autoplay-policy=no-user-gesture-required']});
const context=await browser.newContext();
const page=await context.newPage();
let requests=0;
page.on('request',r=>{if(r.url()===endpoint&&r.method()==='POST')requests++});
const reports=[];
async function setup(){
 await page.goto('http://localhost:5173/tests/panda-voice-e2e-v1.html');
 await page.evaluate(async({endpoint,token})=>{
  const {createVoiceEngine}=await import('/assets/panda-voice-engine-v1.mjs');
  const {createPersistentVoiceCache}=await import('/assets/panda-voice-cache-v1.mjs');
  const {createVoiceHttpProvider}=await import('/assets/panda-voice-http-provider-v1.mjs');
  const {lookupApprovedPandaVoice}=await import('/assets/panda-approved-voice-registry-v516.mjs');
  const {lookupApprovedStreetMaleMp3}=await import('/assets/panda-street-approved-male-mp3-v1.mjs');
  const cache=createPersistentVoiceCache({name:'panda-e2e-only'});
  const provider=createVoiceHttpProvider({endpoint,getAccessToken:async()=>token,id:'edge-local-e2e-v1'});
  window.testVoice={cache,engine:createVoiceEngine({cache,provider,enableGeneration:true,approved:{classic:lookupApprovedPandaVoice,street:lookupApprovedStreetMaleMp3}})};
 },{endpoint,token});
}
async function resolve(q,play=false){
 return page.evaluate(async({q,play})=>{
  const {engine}=window.testVoice;
  const start=performance.now(),r=await engine.resolve(q);
  const info={status:r.status,origin:r.origin??null,ms:Math.round(performance.now()-start),profile:engine.profile(q.mode)?.voice,src:r.src??null};
  if(r.blob){
   info.bytes=r.blob.size;
   info.data=Array.from(new Uint8Array(await r.blob.arrayBuffer()));
   if(play){
    const url=URL.createObjectURL(r.blob);
    try{
     const audio=new Audio(url);
     await new Promise((ok,fail)=>{
      const timer=setTimeout(()=>{audio.pause();fail(Error('playback timeout'))},20000);
      audio.onended=()=>{clearTimeout(timer);ok()};
      audio.onerror=()=>{clearTimeout(timer);fail(Error('audio decode error'))};
      audio.play().catch(e=>{clearTimeout(timer);fail(e)});
     });
     info.played=true;info.duration=audio.duration;
    }finally{URL.revokeObjectURL(url)}
   }
  }
  return info;
 },{q,play});
}
try{
 const denied=await fetch(endpoint,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(cases[0])});
 assert.equal(denied.status,401);
 await setup();
 await page.evaluate(()=>window.testVoice.cache.clear());
 const known=await resolve({mode:'street',text:'我们聊聊吧！',allowCache:true});
 assert.equal(known.origin,'approved');assert.equal(requests,0);
 reports.push({case:'approved-first',origin:known.origin,src:known.src,networkCalls:0});
 for(const c of cases){
  const first=await resolve({...c,allowCache:true},true);
  assert.equal(first.status,'ready');assert.equal(first.origin,'generated');
  assert.equal(first.profile,c.voice);assert.equal(first.played,true);assert.ok(first.bytes>1000);
  await writeFile(out+'/'+c.mode+'.mp3',Uint8Array.from(first.data));
  delete first.data;
  reports.push({case:c.mode,phrase:c.text,...first});
 }
 assert.equal(requests,2);
 // A new document recreates the engine; only browser Cache Storage persists.
 await setup();
 await context.setOffline(true);
 for(const c of cases){
  const second=await resolve({...c,allowCache:true},true);
  assert.equal(second.status,'ready');assert.equal(second.origin,'cache');assert.equal(second.played,true);
  delete second.data;reports.push({case:c.mode+'-offline-after-reload',...second});
 }
 assert.equal(requests,2);
 const miss=await resolve({mode:'classic',text:'这是一条没有保存的测试句子。',allowCache:false});
 assert.equal(miss.status,'unavailable');
 reports.push({case:'offline-miss',status:miss.status});
 await context.setOffline(false);
 const stats=await page.evaluate(()=>window.testVoice.cache.stats());
 assert.equal(stats.count,2);reports.push({case:'cache-stats',...stats});
 await page.evaluate(()=>window.testVoice.cache.clear());
 console.log('PASS: 2 real synthesis calls, 2 offline cache playbacks, approved-first, unauthorized rejection, offline miss, and cache cleanup');
}finally{
 await writeFile(out+'/report.json',JSON.stringify(reports,null,2));
 console.log(JSON.stringify(reports,null,2));
 await browser.close();
}
