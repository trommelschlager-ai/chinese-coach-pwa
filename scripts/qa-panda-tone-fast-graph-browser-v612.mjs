import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {spawnSync} from 'node:child_process';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.PANDA_PLAYWRIGHT_PATH||'playwright');
const ctx={window:{}};vm.runInNewContext(readFileSync('assets/hsk2-lesson1-voice-v459.js','utf8'),ctx);
const file=process.env.RUNNER_TEMP+'/panda-graph-fixture.wav';
const audio=ctx.window.PandaGoHSK2Lesson1NativeAudioV459['我每天七点起床。'];
const ff=spawnSync('ffmpeg',['-v','error','-y','-i','pipe:0','-ar','48000','-ac','1','-c:a','pcm_s16le',file],{input:Buffer.from(audio.split(',')[1],'base64')});
if(ff.status!==0)throw Error('fixture decode failed');
const b=await chromium.launch({executablePath:process.env.PANDA_CHROME||undefined,headless:true,args:['--no-sandbox','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--use-file-for-fake-audio-capture='+file,'--autoplay-policy=no-user-gesture-required']});
try{
 const p=await b.newPage({viewport:{width:360,height:640},permissions:['microphone']});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto('http://127.0.0.1:8765/panda-tone-fast-graph-v612.html');
 await p.click('#play');await p.waitForFunction(()=>document.querySelector('#status').textContent.includes('Образец готов'),{},{timeout:15000});
 await p.click('#record');await p.waitForFunction(()=>document.querySelector('#record').textContent.includes('Стоп'),{},{timeout:10000});
 await p.waitForTimeout(2500);await p.click('#record');await p.waitForFunction(()=>document.querySelector('#status').textContent.includes('График готов'),{},{timeout:15000});
 const colors=await p.evaluate(()=>{const c=document.querySelector('canvas'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let green=0,blue=0;for(let i=0;i<d.length;i+=4){if(d[i]<60&&d[i+1]>100&&d[i+2]<150)green++;if(d[i]<80&&d[i+1]<130&&d[i+2]>180)blue++;}return {green,blue}});
 if(colors.green<5||colors.blue<5)throw Error('missing traces');
 for(const [width,height] of [[360,640],[320,568],[390,844]]){
  await p.setViewportSize({width,height});await p.waitForTimeout(80);
  const fits=await p.evaluate(()=>document.documentElement.scrollHeight<=innerHeight&&document.documentElement.scrollWidth<=innerWidth);
  if(!fits)throw Error('layout overflow '+width+'x'+height);
 }
 if(errors.length)throw Error(errors.join(';'));
 console.log('Browser checks passed: both traces, microphone fixture, 3 mobile viewports, no page errors.');
}finally{await b.close()}
