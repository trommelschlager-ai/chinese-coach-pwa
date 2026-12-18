// node tests/panda-noisy-course.cjs https://example.org/course/ results.jsonl
// Optional third argument is a local JSON array of {expected, file} for consented
// learner recordings. For those, serve the course on localhost only.
const fs=require('node:fs');
const {chromium}=require('playwright');
const base=new URL(process.argv[2]);
async function main(){
 const {createSpeechGate}=await import('../assets/panda-ai-beginner-speech-v1.mjs');
 const local=process.argv[4];
 if(local&&!['localhost','127.0.0.1'].includes(base.hostname))throw Error('Use a local course server for learner audio');
 const rows=local?JSON.parse(fs.readFileSync(local,'utf8')):fs.readFileSync(process.argv[3],'utf8').trim().split('\n').map(JSON.parse)
  .filter(r=>r.prompts.length).filter((_,i)=>i%8===0);
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 try{
  const page=await b.newPage();
  if(local)await page.route('**/*',r=>new URL(r.request().url()).origin===base.origin?r.continue():r.abort());
  await page.goto(new URL('assets/panda-ai-beginner-speech-v1.mjs',base).href);
  await page.exposeFunction('stopTime',levels=>{
   const gate=createSpeechGate(.003,1100);
   let run=0,last=0,voice=false,old=9000,current=9000;
   levels.forEach((r,i)=>{
    const t=(i+1)*55;
    if(r>.003){last=t;if(++run>=2)voice=true}
    else{run=0;if(voice&&t-last>1100)old=Math.min(old,t)}
    if(gate.update(r,t))current=Math.min(current,t);
   });
   return [old,current];
  });
  await page.exposeFunction('record',r=>console.log(JSON.stringify(r)));
  await page.evaluate(async rows=>{
   const engine=await import('./panda-ai-beginner-speech-v1.mjs');
   const model=await engine.prepareBeginnerReserve();
   const ctx=new OfflineAudioContext(1,1,16000);
   const clips=rows.map(async r=>{
    const response=await fetch(r.data||new URL(r.src,new URL('../',location.href)));
    if(!response.ok)throw Error(String(response.status));
    return ctx.decodeAudioData(await response.arrayBuffer());
   });
   for(const [i,row] of rows.entries()){
    const x=(await clips[i]).getChannelData(0);
    const energy=x.reduce((sum,v)=>sum+v*v,0)/x.length;
    if(!energy||x.length>96000)throw Error('Use nonempty clips up to six seconds');
    const gain=.04/Math.sqrt(energy);
    let seed=i+10;
    const noise=Float32Array.from({length:144000},()=>{
     seed=(Math.imul(1664525,seed)+1013904223)>>>0;
     return (seed/4294967296-.5)*Math.sqrt(12);
    });
    for(const floor of [0,.006,.012]){
     const y=noise.map(v=>v*floor);
     for(let j=0;j<x.length;j++)y[j+10400]+=gain*x[j];
     const levels=[];
     for(let k=880;k<y.length;k+=880){
      let sum=0;
      for(let j=k-340;j<k;j++)sum+=y[j]**2;
      levels.push(Math.sqrt(sum/340));
     }
     const [old,current]=await window.stopTime(levels);
     const decode=async ms=>engine.localTranscript((await model.transcribeLocalChinese(y.slice(0,ms*16),16000)).text);
     const after=await decode(current);
     const before=old===current?after:await decode(old);
     await window.record({expected:row.expected,floor,old,current,before,after});
    }
   }
  },rows.map(r=>local?{expected:r.expected,data:'data:audio/wav;base64,'+fs.readFileSync(r.file).toString('base64')}:r));
 }finally{await b.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
