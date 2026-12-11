import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createParaformerSession,trimCallPcm,PARA_REVISION} from '../assets/panda-call-paraformer-preview-v1.mjs';
function fixture({revision=PARA_REVISION,hold=false}={}){
 let made=0,closed=0,decodes=0,fetches=0;
 const config={key:'para',revision,packageHash:'a'.repeat(64)};
 const workerFactory=()=>{
  made++;return {terminate(){closed++},postMessage(message){
   if(message.type==='init')queueMicrotask(()=>this.onmessage({data:{type:'ready',cacheHit:true,cacheSaved:true}}));
   if(message.type==='decode'){decodes++;if(!hold)queueMicrotask(()=>this.onmessage({data:{type:'result',text:decodes===1?'三口认':'我是老师'}}));}
  }};
 };
 const samples=new Float32Array(48000);for(let i=8000;i<32000;i++)samples[i]=.08*Math.sin(i*.06);
 const session=createParaformerSession({base:new URL('https://example.test/asr-lab/'),fetchModel:async()=>{fetches++;return {ok:true,json:async()=>({para:config})}},makeWorker:workerFactory,decodeBlob:async()=>samples});
 return {session,samples,counts:()=>({made,closed,decodes,fetches})};
}
test('warm Paraformer reuses one worker, preserves actual wrong recognition and no answer hint',async()=>{
 const {session,counts}=fixture();
 try{
  assert.deepEqual(await session.prepare(),{cacheHit:true,cacheSaved:true});
  assert.equal(await session.transcribe(new Blob(['audio'])),'三口认');
  assert.equal(await session.transcribe(new Blob(['audio'])),'我是老师');
  assert.deepEqual(counts(),{made:1,closed:0,decodes:2,fetches:1});
 }finally{session.dispose();}
 assert.equal(session.isReady(),false);
 assert.equal(counts().closed,1);
});
test('unknown model revision rejected before creating worker',async()=>{
 const {session,counts}=fixture({revision:'bad'});
 await assert.rejects(session.prepare(),/Неподтверждённая/);
 assert.equal(counts().made,0);
});
test('closing a call cancels pending decode and releases worker',async()=>{
 const {session,counts}=fixture({hold:true});
 await session.prepare();const pending=session.transcribe(new Blob(['audio']));
 const check=assert.rejects(pending,/Модель закрыта/);
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(counts().decodes,1);session.dispose();await check;
 assert.equal(counts().closed,1);assert.equal(session.isReady(),false);
});
test('trimming keeps internal pauses and never modifies original audio',()=>{
 const x=new Float32Array(64000);
 for(let i=8000;i<16000;i++)x[i]=.08*Math.sin(i*.06);
 for(let i=32000;i<48000;i++)x[i]=.08*Math.sin(i*.06);
 const trimmed=trimCallPcm(x);
 assert.ok(trimmed.length<x.length);
 assert.ok(trimmed.length>=40000);
 assert.ok(trimmed.slice(13000,22000).every(v=>v===0));
 assert.equal(x.length,64000);
});
test('experiment is opt-in and keeps raw tone contour separate from transcript confirmation',()=>{
 const core=readFileSync(new URL('../assets/panda-hsk2-preview-core-v1.mjs',import.meta.url),'utf8');
 assert.match(core,/dayParams\.get\('asr'\)==='para'/);
 assert.match(core,/location\.pathname\.includes\('\/panda-street-hsk2-test\/call-test-v591\/'\)/);
 assert.match(core,/if\(\(paraPreview\|\|auto&&!wasWarm\)&&blob\?\.size\)callTone\?\.fromRecording\(blob,'',\{rawOnly:true\}\)/);
 assert.match(core,/contentVerified:false,toneVerified:false/);
 assert.match(core,/hangup:\(\)=>\{disposeParaReserve\(\{forget:true\}\)/);
 assert.match(core,/!callSpeechDraft.*!document\.hidden/);
});

test('an explicitly selected local engine never silently falls back to remote browser ASR',()=>{
 const core=readFileSync(new URL('../assets/panda-hsk2-preview-core-v1.mjs',import.meta.url),'utf8');
 const ui=readFileSync(new URL('../assets/panda-ai-call-pilot-v1.mjs',import.meta.url),'utf8');
 const localGuard=core.indexOf("if(paraPreview&&paraSelected&&reserveState!=='on')");
 const browser=core.indexOf('const Speech=window.SpeechRecognition',localGuard);
 assert.ok(localGuard>=0&&browser>localGuard);
 assert.match(core,/autoReady:.*\(!paraPreview\|\|!paraSelected\|\|reserveState==='on'\)/);
 assert.match(core,/reserveState=paraSelected\?'error':'off'/);
 assert.match(ui,/Явно выбрать Chrome/);
 assert.match(ui,/useBrowser\?\.\(\)/);
});

test('learner contour persists through confirmation and next recording without reassigning to new text',async()=>{
 const {createToneDisplayMemory}=await import('../assets/panda-call-tone-display-memory-v1.mjs');
 const memory=createToneDisplayMemory();
 const raw={id:1,status:'measured',phrase:'',pitch:[[0,1],[.5,-2],[1,3]]};
 assert.equal(memory.select(raw,'下一句').heard,'');
 const processing=memory.select({id:2,status:'processing',phrase:'三口人'},'三口人');
 assert.equal(processing.result,raw);assert.equal(processing.retained,true);
 assert.equal(processing.heard,'');
 const first={id:2,status:'measured',phrase:'三口人',pitch:raw.pitch};
 assert.equal(memory.select(first,'三口人').result,first);
 for(const status of ['idle','unavailable','recording','processing']){
  const next=memory.select({id:3,status},'我是老师');
  assert.equal(next.result,first);assert.equal(next.heard,'三口人');assert.equal(next.retained,true);
 }
 const second={id:4,status:'measured',phrase:'我是老师',pitch:[[0,0],[.4,1],[1,-3]]};
 assert.equal(memory.select(second,'我是老师').result,second);
 assert.equal(memory.select({status:'off'},'').retained,false);
 assert.equal(memory.select({status:'idle'},'').retained,false);
});

test('unconfirmed recognized draft displays approximate tone cards without inventing grades',()=>{
 const ui=readFileSync(new URL('../assets/panda-ai-call-pilot-v1.mjs',import.meta.url),'utf8');
 assert.match(ui,/rawMeasured&&!provisional/);
 assert.match(ui,/provisional\?\(comparisonTarget\(draftText\)\|\|unreviewed\)/);
 assert.match(ui,/const matching=!!\(!provisional&&measured/);
 assert.match(ui,/Приблизительное сравнение · текст не подтверждён · без оценки/);
 assert.match(ui,/approximate\[i\]\?\.length>=3\)draw\(svg,approximate\[i\],'pgc-tone-compare-voice'/);
});

test('reference contours exist for family and profession as well as breakfast',async()=>{
 const {callToneTarget,callToneGuide}=await import('../assets/panda-ai-call-tone-targets-v1.mjs');
 for(const phrase of ['三口人','我家有三口人','我是老师','我早上吃早饭']){
  const target=callToneTarget(phrase);
  assert.equal(target.syllables.length,phrase.length);
  assert.ok(target.syllables.some((v,i)=>callToneGuide(v,i,target.syllables.length)?.length));
 }
 assert.deepEqual(callToneTarget('三口人').syllables.map(s=>s.expected),[1,3,2]);
});

test('direct preview records during warmup and only advances a compatible actual transcript',async()=>{
 const core=readFileSync(new URL('../assets/panda-hsk2-preview-core-v1.mjs',import.meta.url),'utf8');
 assert.match(core,/const paraDirect=paraPreview&&dayParams.get\('flow'\)==='direct'/);
 assert.match(core,/const model=paraDirect\?warmDirectPara\(\)/);
 assert.match(core,/if\(matches\)\{callSpeechLast=text;callTone\?\.associatePhrase\(text\)/);
 const {callToneTarget}=await import('../assets/panda-ai-call-tone-targets-v1.mjs');
 assert.deepEqual(callToneTarget('我洗脸').syllables.map(s=>s.expected),[null,2,3]);
});
