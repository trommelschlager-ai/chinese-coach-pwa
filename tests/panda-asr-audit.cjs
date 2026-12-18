// CHROMIUM_PATH=/usr/bin/chromium node tests/panda-asr-audit.cjs https://example.org/course/ > results.jsonl
// No microphone. Use --score results.jsonl to re-evaluate saved transcripts offline.
const fs=require('node:fs');
const clean=s=>s.normalize('NFKC').replace(/[\p{P}\s]/gu,'');
async function corpus(){
 const {lessonCallQuestions}=await import('../assets/panda-ai-lesson-call-v1.mjs');
 const {courseHintsFor}=await import('../assets/panda-go-call-hints-v1.mjs');
 const {CLASSIC_HINT_AUDIO,lookupClassicHintAudio}=await import('../assets/panda-ai-call-hint-audio-v1.mjs');
 const {lookupApprovedPandaVoice}=await import('../assets/panda-approved-voice-registry-v516.mjs');
 const items=new Map();
 function add(zh,clip,prompt){
  if(!clip?.src?.startsWith('./assets/')||clip.start||clip.end!=null)return;
  const src=clip.src,expected=clean(zh);
  if(!items.has(src))items.set(src,{src,expected,prompts:[]});
  const row=items.get(src);
  if(row.expected!==expected)throw Error('Ambiguous reference '+src);
  if(prompt)row.prompts.push(prompt);
 }
 for(let level of [1,2])for(let n=2;n<=(level===1?7:13);n++){
  for(const q of lessonCallQuestions({level,lesson:n,group:n,about:n===13})){
   for(const {zh} of courseHintsFor(q.hanzi,level))add(zh,lookupClassicHintAudio(zh)||lookupApprovedPandaVoice(zh),q.hanzi);
   add(q.hanzi,lookupApprovedPandaVoice(q.hanzi));
  }
 }
 for(const item of CLASSIC_HINT_AUDIO)add(item.zh,item);
 const audio=fs.readFileSync(require.resolve('../assets/panda-go-call-hints-v1.mjs'),'utf8').match(/^const audio=(.*);$/m);
 for(const [zh,src] of Object.entries(JSON.parse(audio[1])))add(zh,{src});
 return [...items.values()].sort((a,b)=>a.expected.length-b.expected.length);
}
async function score(path,rows){
 const {lessonCallQuestions,acceptsLessonReply,cleanLocalReply}=await import('../assets/panda-ai-lesson-call-v1.mjs');
 const questions=new Map();
 for(let level of [1,2])for(let n=2;n<=(level===1?7:13);n++){
  for(const q of lessonCallQuestions({level,lesson:n,group:n,about:n===13}))questions.set(q.hanzi,q);
 }
 const results=new Map();
 for(const line of fs.readFileSync(path,'utf8').trim().split('\n')){
  const row=JSON.parse(line);
  if(results.has(row.src))throw Error('Duplicate recording '+row.src);
  results.set(row.src,row);
 }
 const valid=[],misses=[];
 let errors=0,pairs=0,accepted=0,rawExact=0,finalExact=0,wrongChanges=0;
 for(const {src,expected,prompts} of rows){
  const result=results.get(src);
  if(!result||result.error){errors++;continue}
  if(result.expected!==expected)throw Error('Reference changed for '+src);
  const heard=clean(result.heard);
  const exact=expected===heard;
  valid.push({expected,exact,ms:result.ms});
  for(const prompt of prompts){
   const q=questions.get(prompt);
   const reply=cleanLocalReply(q,result.heard);
   pairs++;
   if(acceptsLessonReply(q,reply))accepted++;
   if(exact)rawExact++;
   if(clean(reply)===expected)finalExact++;
   else if(reply!==result.heard)wrongChanges++;
  }
  if(!exact)misses.push({expected,heard,prompts});
 }
 const times=valid.map(x=>x.ms).sort((a,b)=>a-b);
 const group=list=>({count:list.length,exact:list.filter(x=>x.exact).length});
 console.log(JSON.stringify({total:group(valid),short:group(valid.filter(x=>x.expected.length<=2)),
  negative:group(valid.filter(x=>/[没不]/u.test(x.expected))),errors,pairs,accepted,rawExact,finalExact,wrongChanges,
  medianMs:times[Math.floor(times.length/2)],p95Ms:times[Math.ceil(times.length*.95)-1],misses},null,2));
 if(errors||wrongChanges)process.exitCode=1;
}
async function main(){
 const rows=await corpus();
 console.error(rows.length,'recordings');
 if(process.argv[2]==='--score')return score(process.argv[3],rows);
 if(process.argv[2]==='--list')return console.log(JSON.stringify(rows));
 const {chromium}=require('playwright');
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 try{
  const p=await browser.newPage();
  await p.goto(new URL('assets/panda-ai-beginner-speech-v1.mjs',process.argv[2]).href);
  await p.exposeFunction('report',r=>console.log(JSON.stringify(r)));
  await p.evaluate(async rows=>{
   const engine=await import('./panda-ai-beginner-speech-v1.mjs');
   await engine.prepareBeginnerReserve();
   async function fetchClip(row){
    try{
     const res=await fetch(new URL(row.src,new URL('../',location.href)),{signal:AbortSignal.timeout(20000)});
     if(!res.ok)throw Error('HTTP '+res.status);
     return await res.blob();
    }catch(e){return String(e)}
   }
   const pending=[];
   for(let i=0;i<rows.length;i++){
    while(pending.length<5&&i+pending.length<rows.length)pending.push(fetchClip(rows[i+pending.length]));
    const blob=await pending.shift(),row=rows[i];
    if(typeof blob==='string'){await window.report({...row,error:blob});continue}
    const start=performance.now();
    try{
     const heard=await engine.transcribeBeginnerReserve(blob);
     await window.report({...row,heard,ms:Math.round(performance.now()-start)});
    }catch(e){await window.report({...row,error:String(e)})}
   }
  },rows);
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
