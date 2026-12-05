// Compare the engines on the same recorded reference audio, without any user audio.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {chromium} from 'playwright';
const browser=await chromium.launch({headless:true,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
const page=await browser.newPage({viewport:{width:393,height:852},isMobile:true,hasTouch:true});
const dir='qa/panda-sherpa-v34';fs.mkdirSync(dir,{recursive:true});
try{
 await page.goto('http://127.0.0.1:4173/panda-voice-pilot.html',{waitUntil:'domcontentloaded'});
 const result=await page.evaluate(async()=>{
  const {lookupClassicHintAudio}=await import('./assets/panda-ai-call-hint-audio-v1.mjs');
  const {lookupApprovedPandaVoice}=await import('./assets/panda-approved-voice-registry-v516.mjs');
  const {trimToneMargins}=await import('./assets/panda-tone-endpoint-v1.mjs');
  const ctx=new AudioContext({sampleRate:16000});
  const fixtures=[];
  try{
   for(const phrase of ['你好','早上好','我很好','我是学生']){
    const clip=lookupClassicHintAudio(phrase)||lookupApprovedPandaVoice(phrase);
    if(!clip?.src)throw Error('Missing fixture: '+phrase);
    const response=await fetch(clip.src);if(!response.ok)throw Error('Fixture HTTP '+response.status);
    const decoded=await ctx.decodeAudioData(await response.arrayBuffer());
    fixtures.push({phrase,rate:decoded.sampleRate,samples:trimToneMargins(Float32Array.from(decoded.getChannelData(0)),decoded.sampleRate)});
   }
  }finally{await ctx.close();}
  const normalize=s=>String(s??'').replace(/[\p{P}\s]/gu,'');
  function edit(a,b){a=Array.from(a);b=Array.from(b);let row=Array.from({length:b.length+1},(_,i)=>i);
   for(let i=1;i<=a.length;i++){const n=[i];for(let j=1;j<=b.length;j++)n[j]=Math.min(n[j-1]+1,row[j]+1,row[j-1]+(a[i-1]===b[j-1]?0:1));row=n;}return row[b.length];
  }
  const output={};
  for(const [name,path] of [['vosk','./assets/panda-tone-local-asr-v1.mjs'],['sherpa','./assets/panda-sherpa-local-asr-v34.mjs']]){
   const asr=await import(path),start=performance.now(),rows=[];
   try{
    await asr.loadLocalChinese();
    const loadMs=Math.round(performance.now()-start);
    for(const f of fixtures){
     const t=performance.now();
     try{
      const r=await asr.transcribeLocalChinese(f.samples,f.rate,{allowed:[]}),ms=Math.round(performance.now()-t),recognized=normalize(r.text),expected=normalize(f.phrase);
      rows.push({phrase:f.phrase,text:recognized,ms,durationMs:Math.round(f.samples.length/f.rate*1000),exact:recognized===expected,edits:edit(expected,recognized),timing:r.timing});
     }catch(e){rows.push({phrase:f.phrase,error:String(e),ms:Math.round(performance.now()-t),exact:false,edits:Array.from(f.phrase).length});}
    }
    output[name]={loadMs,rows,exact:rows.filter(r=>r.exact).length,characterErrors:rows.reduce((n,r)=>n+r.edits,0)};
   }catch(e){output[name]={error:String(e),rows,exact:0};}
   finally{asr.disposeLocalChinese();}
  }
  return output;
 });
 fs.writeFileSync(dir+'/comparison.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));
 assert.equal(result.sherpa.rows.length,4,'Sherpa must decode all reference clips');
 assert.ok(result.sherpa.rows.every(r=>!r.error),'Sherpa must not time out');
 assert.ok(result.sherpa.exact>=3,'At least three exact matches needed before mobile preview');
}catch(e){await page.screenshot({path:dir+'/error.png'}).catch(()=>{});throw e;}
finally{await browser.close();}
