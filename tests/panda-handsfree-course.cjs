// Run with Playwright and a complete course server. No physical microphone required.
// node tests/panda-handsfree-course.cjs http://localhost:8080/
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const base=new URL(process.argv[2]);
const noisy=process.argv.includes('--noise');
const clips=[
 ['panda-live-voice-v2/good','很好','你在哪里工作？'],
 ['panda-go-call-hint-voice-20261210/b2-21','我在学校工作','你会用电脑吗？'],
 ['panda-go-call-hint-voice-20261210/b3-01','我会用电脑','你今天忙吗？'],
 ['panda-go-call-hint-voice-20261210/b3-04','我今天不太忙','很好！']
];

async function main(){
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 try{
  const page=await browser.newPage({viewport:{width:390,height:840},...(noisy?{userAgent:"Mozilla/5.0 (Linux; Android 13) Chrome/130.0 Mobile Safari/537.36"}:{})});
  page.setDefaultTimeout(45000);
  await page.addInitScript(withNoise=>{
   const start=MediaRecorder.prototype.start;
   window.openCount=0;
   navigator.mediaDevices.getUserMedia=async()=>{
    window.openCount++;
    const ctx=new AudioContext();
    await ctx.resume();
    const dst=ctx.createMediaStreamDestination();
    window.durations=[];
    if(withNoise){
     const noise=ctx.createBufferSource();
     noise.buffer=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);
     const values=noise.buffer.getChannelData(0);
     let seed=19;
     for(let i=0;i<values.length;i++){
      seed=(Math.imul(1664525,seed)+1013904223)>>>0;
      values[i]=(seed/4294967296-.5)*Math.sqrt(12)*.006;
     }
     noise.loop=true;
     noise.connect(dst);
     noise.start();
    }
    MediaRecorder.prototype.start=function(...args){
     const at=ctx.currentTime;
     this.addEventListener('stop',()=>window.durations.push(ctx.currentTime-at),{once:true});
     start.apply(this,args);
     const buffer=window.samples.shift();
     if(!buffer)return;
     const src=ctx.createBufferSource();
     src.buffer=buffer;
     src.connect(dst);
     src.start(ctx.currentTime+0.55);
    };
    return dst.stream;
   };
  },noisy);
  await page.goto(new URL('panda-voice-pilot.html?call=1&from=hsk2-course&unit=3',base).href);
  await page.evaluate(async files=>{
   const ctx=new OfflineAudioContext(1,1,48000);
   window.samples=await Promise.all(files.map(async file=>{
    const response=await fetch('./assets/'+file+'.mp3');
    if(!response.ok)throw Error('Missing clip '+file);
    return ctx.decodeAudioData(await response.arrayBuffer());
   }));
  },clips.map(([file])=>file));
  await page.click('.pgc-answer');
  await page.waitForFunction(()=>window.PandaApprovedBridge337.callPilot.intro()==='answer');
  await page.click('.pgc-speak');
  for(const [,expected,next] of clips){
   await page.waitForFunction(t=>document.querySelector('.pgc-zh').textContent===t,next);
   const heard=await page.evaluate(()=>window.PandaApprovedBridge337.callPilot.speechLast());
   console.log({expected,heard,next});
  }
  assert.equal(await page.evaluate(()=>window.PandaApprovedBridge337.callPilot.snapshot().done),true);
  assert.equal(await page.evaluate(()=>window.openCount),1);
  if(noisy){
   const durations=await page.evaluate(()=>window.durations);
   console.log({durations});
   assert.equal(durations.length,clips.length);
   assert.ok(durations.every(t=>t<8.9),'microphone reached the hard timeout');
  }
 }finally{await browser.close()}
}
main().catch(error=>{console.error(error);process.exitCode=1});
