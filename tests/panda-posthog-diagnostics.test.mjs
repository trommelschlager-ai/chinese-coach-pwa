import test from 'node:test';
import assert from 'node:assert/strict';
import {createDiagnostics} from '../assets/panda-posthog-diagnostics-v1.mjs';
import {isBeginnerGreeting} from '../assets/panda-ai-beginner-speech-v1.mjs';
const settle=()=>new Promise(resolve=>setImmediate(resolve));
test('disabled or missing configuration does not send',async()=>{
 let calls=0;const send=()=>{calls++};
 createDiagnostics({send,token:'test',enabled:false,id:()=> 'test-visit'}).emit('ready','ui',10);
 createDiagnostics({send,enabled:true,id:()=> 'test-visit'}).emit('ready','ui',10);
 await settle();assert.equal(calls,0);
});
test('only allowlisted fields and anonymous visit are sent',async()=>{
 const calls=[];const d=createDiagnostics({enabled:true,token:'test',mode:'call',send:(url,opts)=>calls.push({url,opts}),id:()=> 'test-visit',now:()=>100});
 d.emit('asr_result','browser',123.4,'私人文本');d.emit('私人文本','browser',1);d.emit('ready','私人文本',1);
 await settle();assert.equal(calls.length,1);
 const {url,opts}=calls[0];assert.equal(url,'https://eu.i.posthog.com/i/v0/e');assert.equal(opts.credentials,'omit');assert.equal(opts.referrerPolicy,'no-referrer');
 assert.deepEqual(JSON.parse(opts.body),{api_key:'test',distinct_id:'test-visit',event:'panda_voice_diagnostic',properties:{$process_person_profile:false,$geoip_disable:true,stage:'asr_result',engine:'browser',surface:'call',duration_ms:123,reason:'unknown'}});
 assert.equal(d.elapsed(75),25);
});
test('network failures never propagate and concurrent events are bounded',async()=>{
 let calls=0;const d=createDiagnostics({enabled:true,token:'test',send:()=>{calls++;throw Error('offline')},id:()=> 'test-visit'});
 for(let i=0;i<20;i++)assert.doesNotThrow(()=>d.emit('audio_wait','mp3',10));
 await settle();assert.equal(calls,4);
 d.emit('ready','ui',10);await settle();assert.equal(calls,5);
});
test('event cap limits volume',async()=>{
 let calls=0;const d=createDiagnostics({enabled:true,token:'test',send:()=>{calls++},id:()=> 'test-visit'});
 for(let i=0;i<205;i++){d.emit('ready','ui',10);await settle();}
 assert.equal(calls,200);
});

test('recognize current work in both natural word orders without changing meaning',async()=>{
 const {respondToNaturalStatement}=await import('../assets/panda-natural-statements-v552.mjs');
 for(const input of ['现在我在工作','我现在在工作','我正在工作','我现在正在工作','我在工作']){
  const response=respondToNaturalStatement(input);
  assert.equal(response.spoken.known,true);
  assert.equal(response.domain,'work');
  assert.equal(response.reply.hanzi,'你今天忙吗？');
  assert.equal(response.spoken.toneVerified,false);
 }
});

test('tone timing events contain only technical stage, engine, duration and allowed error',async()=>{
 const calls=[];const d=createDiagnostics({enabled:true,token:'test',mode:'call',send:(_url,opts)=>calls.push(JSON.parse(opts.body).properties),id:()=> 'test-visit'});
 d.emit('tone_start','tone_raw');d.emit('tone_ready','tone_raw',137);d.emit('tone_failure','tone_syllables',5500,'timeout');d.emit('tone_cancelled','tone_syllables',60,'aborted');
 await settle();assert.equal(calls.length,4);
 assert.deepEqual(calls.map(x=>[x.stage,x.engine,x.duration_ms,x.reason]),[['tone_start','tone_raw',undefined,undefined],['tone_ready','tone_raw',137,undefined],['tone_failure','tone_syllables',5500,'timeout'],['tone_cancelled','tone_syllables',60,'aborted']]);
 assert.ok(calls.every(x=>x.$geoip_disable===true&&Object.keys(x).every(k=>['stage','engine','surface','duration_ms','reason','$geoip_disable','$process_person_profile'].includes(k))));
});

test('short reply trimming preserves voiced audio and margins without modifying input',async()=>{
 const {trimShortReplySilence}=await import('../assets/panda-ai-beginner-speech-v1.mjs');
 const rate=16000, samples=new Float32Array(rate*5);
 for(let i=rate;i<rate*1.6;i++)samples[i]=.03*Math.sin(2*Math.PI*180*i/rate);
 const trimmed=trimShortReplySilence(samples,rate);
 assert.ok(trimmed.length>rate*.6&&trimmed.length<rate*1.3);
 assert.deepEqual(trimmed.filter(x=>x!==0),samples.filter(x=>x!==0));
 assert.equal(samples.length,rate*5);
 const quiet=new Float32Array(rate);
 assert.equal(trimShortReplySilence(quiet,rate),quiet);
});
test('both short and full wellbeing replies are supported by classic call hints',async()=>{
 const {matchClassicHint}=await import('../assets/panda-ai-classic-hints-v2.mjs');
 for(const reply of ['很好','我很好'])assert.ok(matchClassicHint('你好吗？',reply));
});

test('study question accepts different reasons without rewriting or inventing replies',async()=>{
 const {classifyStudyReason}=await import('../assets/panda-call-beginner-replies-v1.mjs');
 for(const reply of ['因为我喜欢中文','我想去中国','为了工作','我喜欢中国文化','工作需要','我对中文感兴趣'])assert.equal(classifyStudyReason(reply),'reason',reply);
 for(const reply of ['我不知道','不想说'])assert.equal(classifyStudyReason(reply),'skip',reply);
 for(const reply of ['','你好','我是学生','你喜欢中文吗？','因为'])assert.equal(classifyStudyReason(reply),null,reply);
});

test('first-call wellbeing response advances to recorded next question without waiting for reaction audio',async()=>{
 const fs=await import('node:fs');
 const vm=await import('node:vm');
 const {normalize}=await import('../assets/panda-voice-pilot-engine.mjs');
 const source=fs.readFileSync(new URL('../assets/panda-hsk2-preview-core-v1.mjs',import.meta.url),'utf8');
 const intro=source.slice(source.indexOf('const wellbeingReply='),source.indexOf('function askWellbeing()'));
 const submit=source.slice(source.indexOf('function submit(raw){'),source.indexOf(' if(lessonRound){submitLessonRound(input);return;}',source.indexOf('function submit(raw){')))+'\n}';
 assert.ok(intro.includes('function finishCallIntro')&&submit.includes("intro_accepted"));
 for(const input of ['我很好','很好','我很好，谢谢。']){
  const played=[],displayed=[],events=[],heard=[];
  const lines=[{panda:'你好！'},{panda:'你好吗？'},{panda:'你是学生吗？'}];
  const ctx={normalize,isBeginnerGreeting,callIntro:'answer',callConnected:true,introTimer:0,voiceTurn:0,
   continuousFirstCall:true,noviceCall:true,lessonRound:null,lessonOpening:lines[0],conversation:{lines},state:{step:0},
   clearTimeout:()=>{},cancelFollowup:()=>{},stopRecognition:()=>{},stopAudio:()=>{},$:()=>({value:''}),
   note:()=>{},learner:x=>heard.push(x),say:x=>displayed.push(x.panda),play:x=>played.push(x.panda),
   diagnostic:{emit:(...args)=>events.push(args)}};
  vm.runInNewContext(intro+'\n'+submit+'\nsubmit('+JSON.stringify(input)+')',ctx);
  assert.equal(ctx.callIntro,'');
  assert.equal(ctx.state.step,2);
  assert.equal(ctx.voiceTurn,1);
  assert.deepEqual(heard,[input]);
  assert.deepEqual(played,['你是学生吗？']);
  assert.deepEqual(displayed,['你是学生吗？']);
  assert.deepEqual(events,[['intro_accepted','ui']]);
 }
});

test('study answers have their own reviewed tone references, not the previous reply',async()=>{
 const {callToneTarget}=await import('../assets/panda-ai-call-tone-targets-v1.mjs');
 for(const text of ['是','我学习中文','因为我喜欢中文','我想去中国','我每天学中文','我每天学习中文']){
  const target=callToneTarget(text);
  assert.equal(target.zh,text);
  assert.equal(target.syllables.map(s=>s.han).join(''),text);
  assert.ok(target.syllables.every(s=>s.py&&Number.isInteger(s.expected)));
 }
 const unknown=callToneTarget('我失血',{fallback:true});
 assert.equal(unknown.zh,'我失血');assert.equal(unknown.rawOnly,true);
});
test('tone comparison uses the latest heard reply and excludes stale pitch',async()=>{
 const fs=await import('node:fs'),vm=await import('node:vm');
 const {callToneTarget}=await import('../assets/panda-ai-call-tone-targets-v1.mjs');
 const source=fs.readFileSync(new URL('../assets/panda-ai-call-pilot-v1.mjs',import.meta.url),'utf8');
 const start=source.indexOf('  const measured=result.status',source.indexOf('function renderFirstLessonToneComparison'));
 const end=source.indexOf('  const appendSeparate=',start);
 assert.ok(start>0&&end>start);
 const segment=source.slice(start,end);
 for(const heard of ['我每天学中文','我失血']){
  const context={result:{status:'measured',phrase:'是',syllables:[],pitch:[[0,0],[.5,1],[1,2]]},heard,active:true,built:callToneTarget('是'),lastVerifiedGuide:null,replyKey:x=>String(x??''),comparisonTarget:callToneTarget};
  const out=vm.runInNewContext(segment+'\n;({sample:sample?.zh||null,pitch:rawPitch.length})',context);
  assert.equal(out.sample,heard==='我每天学中文'?heard:null);assert.equal(out.pitch,0);
 }
});

test('first-call rearming preserves the last transcript and queued question',async()=>{
 const fs=await import('node:fs');
 const vm=await import('node:vm');
 const core=fs.readFileSync(new URL('../assets/panda-hsk2-preview-core-v1.mjs',import.meta.url),'utf8');
 const start=core.indexOf('async function startLocalCallVoice(');
 const end=core.indexOf('hideMicRecovery();state.active=true;',start);
 assert.ok(start>=0&&end>start);
 const source=core.slice(start,end)+'\n}';
 let cancelled=0;
 const ctx={handsFree:true,heldMic:{stream:{}},micAlive:()=>true,callPilot:true,callConnected:true,continuousFirstCall:true,navigator:{mediaDevices:{getUserMedia(){}}},MediaRecorder:function(){},cancelFollowup:()=>cancelled++,stopAudio:()=>{},stopRecognition:()=>{},callSpeechDraft:null,callSpeechLast:'我每天学中文',reserveAction:false};
 await vm.runInNewContext(source+'\nstartLocalCallVoice(true,true)',ctx);
 assert.equal(ctx.callSpeechLast,'我每天学中文');
 assert.equal(cancelled,0);
 const ui=fs.readFileSync(new URL('../assets/panda-ai-call-pilot-v1.mjs',import.meta.url),'utf8');
 assert.match(ui,/!p\.waitingFollowup\?\.\(\)/);
});
test('recorded wellbeing answer replaces unvoiced equivalent in the continuous call',async()=>{
 const fs=await import('node:fs'),vm=await import('node:vm');
 const {normalize}=await import('../assets/panda-voice-pilot-engine.mjs');
 const {lookupApprovedPandaVoice}=await import('../assets/panda-approved-voice-registry-v516.mjs');
 const core=fs.readFileSync(new URL('../assets/panda-hsk2-preview-core-v1.mjs',import.meta.url),'utf8');
 const source=core.slice(core.indexOf('function say(line,autoplay'),core.indexOf('function learner(input,spoken)'));
 const played=[];
 const ctx={continuousFirstCall:true,callConnected:true,callPilot:true,state:{mode:'nonstop'},normalize,lookupPandaVoiceClip:lookupApprovedPandaVoice,render:()=>{},record:()=>{},observeSemanticPanda:()=>{},isLocalCallVoiceEnabled:()=>false,play:()=>played.push(ctx.state.display.hanzi),playCallLine:()=>{},Blob:globalThis.Blob};
 assert.ok(lookupApprovedPandaVoice('我很好，谢谢！你呢？'));
 vm.runInNewContext(source+'\nsay({hanzi:"我今天很好，谢谢！"},false)',ctx);
 assert.ok(played.length===1);
 assert.ok(lookupApprovedPandaVoice(played[0]));
});

test('a learner may ask a reciprocal question at the initial wellbeing prompt',async()=>{
 const fs=await import('node:fs'),vm=await import('node:vm');
 const {normalize}=await import('../assets/panda-voice-pilot-engine.mjs');
 const {lookupApprovedPandaVoice}=await import('../assets/panda-approved-voice-registry-v516.mjs');
 const {recordedPandaAnswer}=await import('../assets/panda-recorded-qa-v358.mjs');
 const source=fs.readFileSync(new URL('../assets/panda-hsk2-preview-core-v1.mjs',import.meta.url),'utf8');
 const intro=source.slice(source.indexOf('const wellbeingReply='),source.indexOf('function askWellbeing()'));
 const submit=source.slice(source.indexOf('function submit(raw){'),source.indexOf(' if(lessonRound){submitLessonRound(input);return;}',source.indexOf('function submit(raw){')))+'\n}';
 for(const [input,expected] of [['你今天怎么样','我很好，谢谢！你呢？'],['你怎么样','我很好，谢谢！你呢？'],['爱好是什么','我的爱好是听音乐。'],['你的爱好是什么','我的爱好是听音乐。'],['您的爱好是什么','我的爱好是听音乐。'],['您怎么样','我很好，谢谢！你呢？'],['你学习中文吗','我每天学习中文。'],['你是老师吗','我是老师。'],['你好吗','我很好，谢谢！你呢？']]){
  assert.ok(lookupApprovedPandaVoice(expected),expected);
  const heard=[],spoken=[];
  const ctx={normalize,isBeginnerGreeting,recordedPandaAnswer,lookupPandaVoiceClip:lookupApprovedPandaVoice,callIntro:'answer',callConnected:true,continuousFirstCall:true,introTimer:0,voiceTurn:0,state:{mode:'short',turns:0,allowed:[1]},clearTimeout:()=>{},cancelFollowup:()=>{},stopRecognition:()=>{},stopAudio:()=>{},$:()=>({value:''}),note:()=>{},learner:x=>heard.push(x),say:(line,autoplay)=>spoken.push([line.hanzi,autoplay])};
  vm.runInNewContext(intro+'\n'+submit+'\nsubmit('+JSON.stringify(input)+')',ctx);
  assert.equal(ctx.callIntro,'');assert.equal(ctx.state.mode,'nonstop');assert.equal(ctx.voiceTurn,1);
  assert.deepEqual(heard,[input]);assert.deepEqual(spoken,[[expected,true]]);
 }
});

test('hands-free recovery is available on every first-call turn and bounded',async()=>{
 const fs=await import('node:fs'),vm=await import('node:vm');
 const core=fs.readFileSync(new URL('../assets/panda-hsk2-preview-core-v1.mjs',import.meta.url),'utf8');
 const start=core.indexOf('function recoverContinuousVoice('),end=core.indexOf('const canHoldMic=',start);
 assert.ok(start>=0&&end>start);
 const played=[],notes=[];
 const ctx={continuousFirstCall:true,callConnected:true,heldMic:{},micAlive:()=>true,document:{hidden:false},emptyTurns:0,voiceHelp:'',voiceTurn:5,callSpeechLast:'你今天怎么样',state:{prompt:{line:{hanzi:'你好吗？'}}},note:x=>notes.push(x),playCallLine:(line,kind)=>played.push([line,kind])};
 const recover=vm.runInNewContext(core.slice(start,end)+'\nrecoverContinuousVoice',ctx);
 assert.equal(recover('empty'),true);
 assert.equal(recover('timeout'),true);
 assert.equal(recover('silent'),false);
 assert.equal(ctx.voiceTurn,7);assert.equal(ctx.voiceHelp,'');
 assert.equal(ctx.callSpeechLast,'你今天怎么样');assert.equal(ctx.state.prompt.line.hanzi,'你好吗？');
 assert.deepEqual(played,[],'Retry must be silent');
 assert.deepEqual(notes,['Повтори фразу.','Повтори фразу.']);
 ctx.emptyTurns=0;ctx.callConnected=false;
 assert.equal(recover('empty'),false);
 assert.equal(played.length,0);
 assert.match(core,/recoverContinuousVoice\(limitHit\?'timeout':'empty'\)/);
});

test('temporary microphone rearm refusal does not disable hands-free mode',async()=>{
 const fs=await import('node:fs'),vm=await import('node:vm');
 const ui=fs.readFileSync(new URL('../assets/panda-ai-call-pilot-v1.mjs',import.meta.url),'utf8');
 const start=ui.indexOf(' function rearmWhenReady(p)'),end=ui.indexOf(' const helpRow=',start);
 assert.ok(start>=0&&end>start);
 let callback,attempts=0,paints=0,held=true;
 const pilot={voiceTurn:()=>2,autoMic:()=>++attempts>1,holdingMic:()=>held,snapshot:()=>({connected:true})};
 const ctx={standardCourse:true,handsFree:true,pendingListen:true,micTurn:1,listenTimer:0,canRearm:()=>ctx.handsFree&&ctx.pendingListen,bridge:()=>({callPilot:pilot}),setTimeout:fn=>{callback=fn;return 1},clearTimeout:()=>{},paintHandsFree:()=>paints++};
 const rearm=vm.runInNewContext(ui.slice(start,end)+'\nrearmWhenReady',ctx);
 rearm(pilot);callback();
 assert.equal(ctx.handsFree,true);assert.equal(ctx.pendingListen,true);assert.equal(paints,0);
 rearm(pilot);callback();
 assert.equal(attempts,2);assert.equal(ctx.pendingListen,false);assert.equal(ctx.handsFree,true);
 ctx.pendingListen=true;held=false;attempts=0;rearm(pilot);callback();
 assert.equal(ctx.handsFree,false);assert.equal(paints,1);
});

test('conversation tone coverage includes reciprocal questions and replies with neutral and contextual tones',async()=>{
 const {callToneTarget}=await import('../assets/panda-ai-call-tone-targets-v1.mjs');
 for(const [text,lexical,expected] of [
  ['你是老师吗？',[3,4,3,1,0],[3,4,3,1,0]],
  ['我也很好。',[3,3,3,3],[null,null,2,3]],
  ['你今天怎么样？',[3,1,1,3,0,4],[3,1,1,3,0,4]],
  ['你是学生吗？',[3,4,2,0,0],[3,4,2,0,0]],
  ['我喜欢听音乐。',[3,3,0,1,1,4],[2,3,0,1,1,4]],
  ['我有三本书。',[3,3,1,3,1],[2,3,1,3,1]]
 ]){
  const t=callToneTarget(text);
  assert.ok(t,text);
  assert.deepEqual(t.syllables.map(s=>s.lexical),lexical,text);
  assert.deepEqual(t.syllables.map(s=>s.expected),expected,text);
  assert.equal(t.syllables.map(s=>s.han).join(''),text.replace(/[\p{P}\s]/gu,''));
 }
 assert.equal(callToneTarget('我失血',{fallback:true}).rawOnly,true);
});

test('all reviewed HSK1 and HSK2 course hints have exact tone targets',async()=>{
 const fs=await import('node:fs');
 const {callToneTarget}=await import('../assets/panda-ai-call-tone-targets-v1.mjs');
 const source=fs.readFileSync(new URL('../assets/panda-go-call-hints-v1.mjs',import.meta.url),'utf8');
 const match=source.match(/const rows=(\{.*\});\n/);
 assert.ok(match,'Find existing course hint data');
 const bank=JSON.parse(match[1]);
 for(const [level,min] of [['H1',64],['H2',138],['DAY',27]]){
  const texts=new Set(Object.values(bank[level]).flat().map(([zh])=>zh.replace(/[\p{P}\s]/gu,'')));
  assert.ok(texts.size>=min,'Course data must not shrink: '+level);
  for(const zh of texts){
   const t=callToneTarget(zh);
   assert.ok(t&&!t.rawOnly,level+' missing '+zh);
   assert.equal(t.syllables.map(s=>s.han).join(''),zh);
   assert.ok(t.syllables.every(s=>s.py&&Number.isInteger(s.lexical)&&s.lexical>=0&&s.lexical<=4&&(s.expected===null||Number.isInteger(s.expected)&&s.expected>=0&&s.expected<=4)),zh);
  }
 }
 const neg=callToneTarget('我现在不工作').syllables;
 assert.equal(neg[3].py,'bù');
 assert.equal(neg[3].expected,4);
 assert.equal(callToneTarget('我失血',{fallback:true}).rawOnly,true);
});

test('four measured syllable bins remain visible without manufacturing missing pitch',async()=>{
 const fs=await import('node:fs'),vm=await import('node:vm');
 const {callToneTarget}=await import('../assets/panda-ai-call-tone-targets-v1.mjs');
 const source=fs.readFileSync(new URL('../assets/panda-ai-call-pilot-v1.mjs',import.meta.url),'utf8');
 const start=source.indexOf('  const measured=result.status',source.indexOf('function renderFirstLessonToneComparison'));
 const end=source.indexOf('  const appendSeparate=',start);
 assert.ok(start>0&&end>start);
 const segment=source.slice(start,end);
 for(const [shape,expected] of [[[0,1,null,2,3],true],[[null,1,2,3,4],false],[[0,null,null,2,3],false]]){
  const context={result:{status:'measured',phrase:'是',syllables:[{han:'是',shape,grade:'uncertain'}],pitch:[[0,0],[.5,1],[1,2]]},heard:'是',active:false,built:callToneTarget('是'),lastVerifiedGuide:null,replyKey:x=>String(x??''),comparisonTarget:callToneTarget};
  const out=vm.runInNewContext(segment+'\n;({matching,hasGaps,measuredSyllables,separate})',context);
  assert.equal(out.matching,expected);
  assert.equal(out.hasGaps,expected);
  assert.equal(out.separate,!expected);
  if(expected)assert.equal(out.measuredSyllables[0].shape[2],null);
 }
 assert.match(source,/penDown=false;return;/);
});
test('failed refinement preserves only the same recording preview',async()=>{
 const fs=await import('node:fs'),vm=await import('node:vm');
 const source=fs.readFileSync(new URL('../assets/panda-ai-call-tone-capture-v1.mjs',import.meta.url),'utf8');
 const start=source.indexOf('const complete=(data)=>{'),end=source.indexOf('await new Promise(resolve=>{',start);
 assert.ok(start>0&&end>start);
 for(const [phrase,provisional,expected] of [['是',true,3],['你好',true,0],['是',false,0]]){
  const job={},out=[];
  const ctx={worker:job,job,terminateWorker(){},id:1,seq:1,enabled:true,target:{zh:'是'},result:{phrase,provisional,pitch:[[0,0],[.5,1],[1,2]]},signal:{},referenceOnly:true,manual:false,publish:(status,data)=>out.push({status,...data})};
  vm.runInNewContext(source.slice(start,end)+'\ncomplete({status:"unavailable",reason:"worker-timeout"});',ctx);
  assert.equal(out[0].pitch.length,expected);
  assert.equal(out[0].status,expected?'measured':'unavailable');
  assert.equal(out[0].reason,'worker-timeout');
  assert.equal(out[0].syllables.length,0);
 }
});


test('ambiguous daily-study answer gets a spoken clarification without changing its transcript',async()=>{
 const fs=await import('node:fs'),vm=await import('node:vm');
 const core=fs.readFileSync(new URL('../assets/panda-hsk2-preview-core-v1.mjs',import.meta.url),'utf8');
 const a=core.indexOf('function clarifyFirstCall('),b=core.indexOf('function continueFirstCallAfterRound()',a);
 const start=core.indexOf(" if(continuousFirstCall&&callConnected&&state.mode==='nonstop'&&!state.awaitQuestion&&normalize(state.prompt?.line?.hanzi||state.prompt?.line?.panda)===normalize(studyDailyQuestion.hanzi))");
 const end=core.indexOf(' // Exact reviewed present-progressive',start);
 assert.ok(a>=0&&b>a&&start>=0&&end>start);
 for(const input of ['今天我学习中间','今天我学习中文','我今天学中文','我每天学习中文','是']){
  const prompt={hanzi:'你每天学中文吗？'},heard=[],spoken=[],notes=[];
  const ctx={input,studyDailyQuestion:prompt,continuousFirstCall:true,callConnected:true,state:{mode:'nonstop',awaitQuestion:false,prompt:{line:prompt},turns:0},normalize:x=>x.replace(/[\p{P}\s]/gu,''),lookupPandaVoiceClip:()=>({src:'approved.mp3'}),learner:x=>heard.push(x),say:(line,autoplay)=>spoken.push([line.hanzi,autoplay]),playCallLine:()=>{},askNext:()=>spoken.push(['next',true]),note:x=>notes.push(x)};
  vm.runInNewContext(core.slice(a,b)+'\n(function(){'+core.slice(start,end)+'\n})()',ctx);
  assert.deepEqual(heard,[input]);
  if(input.includes('今天')){
   assert.deepEqual(spoken,[[prompt.hanzi,true]]);
   assert.equal(ctx.state.turns,0);
  }else{assert.deepEqual(spoken,[['next',true]]);assert.equal(ctx.state.turns,1)}
 }
 assert.match(core,/if\(!clarifyFirstCall\(activePrompt,result\.message\)\)\{note\(result\.message\);render\(\);\}/);
});

test('short syllables retain real pitch without manufactured contour or grade',async()=>{
 const {callSyllableTrace,callToneResult,callToneTarget}=await import('../assets/panda-ai-call-tone-targets-v1.mjs');
 const p=[{t:.1,hz:180},{t:.11,hz:183},{t:.12,hz:184},{t:.13,hz:186},{t:.20,hz:192,break:true},{t:.21,hz:194}];
 const trace=callSyllableTrace(p,.09,.25);
 assert.ok(trace);assert.equal(trace.filter(x=>x[1]!==null).length,p.length);
 assert.ok(trace.some(x=>x[1]===null));
 assert.equal(callSyllableTrace(p.slice(0,2),.09,.25),null);
 assert.equal(callSyllableTrace([{t:.1,hz:180},{t:.16,hz:180},{t:.22,hz:180}],.09,.25),null);
 const target=callToneTarget('是');
 const out=callToneResult(target,{status:'candidate',points:p,syllables:[{token:'是',start:.09,end:.25,contour:null}]});
 assert.equal(out.status,'measured');assert.equal(out.syllables[0].shape,null);
 assert.equal(out.syllables[0].grade,'uncertain');assert.deepEqual(out.syllables[0].trace,trace);
 assert.equal(callToneResult(target,{status:'insufficient-boundary-evidence',points:p,syllables:[]}).syllables[0].trace,null);
});
test('short measured trace stays on its own transcript and never red',async()=>{
 const fs=await import('node:fs'),vm=await import('node:vm');
 const {callToneTarget}=await import('../assets/panda-ai-call-tone-targets-v1.mjs');
 const source=fs.readFileSync(new URL('../assets/panda-ai-call-pilot-v1.mjs',import.meta.url),'utf8');
 const start=source.indexOf('  const measured=result.status',source.indexOf('function renderFirstLessonToneComparison'));
 const end=source.indexOf('  const appendSeparate=',start);assert.ok(start>0&&end>start);
 for(const heard of ['是','你好']){
  const trace=[[.1,0],[.2,1],[.3,2],[.5,null],[.6,1]];
  const context={result:{status:'measured',phrase:'是',syllables:[{han:'是',shape:null,trace,grade:'error'}],pitch:[[0,0],[.5,1],[1,2]]},heard,active:false,built:callToneTarget('是'),lastVerifiedGuide:null,replyKey:x=>String(x??''),comparisonTarget:callToneTarget};
  const out=vm.runInNewContext(source.slice(start,end)+'\n;({matching,measuredSyllables,hasGaps})',context);
  assert.equal(out.matching,heard==='是');
  if(heard==='是'){assert.equal(out.measuredSyllables[0].grade,'uncertain');assert.equal(out.hasGaps,true);}
 }
});

test('exact screenshot phrases and new combinations get syllables without guessing unknown text',async()=>{
 const {callToneTarget,callToneResult}=await import('../assets/panda-ai-call-tone-targets-v1.mjs');
 for(const [text,tones] of [['你怎么样？',[3,3,0,4]],['爱好是什么？',[4,4,4,2,0]],['今天我学习中文',[1,1,3,2,2,1,2]]]){
  const t=callToneTarget(text);
  assert.ok(t);assert.deepEqual(t.syllables.map(s=>s.lexical),tones);
 }
 for(const text of ['我今天喜欢听音乐','我现在在学校学习中文','你明天想看电影吗','我每天喝水']){
  const t=callToneTarget(text);assert.ok(t&&!t.rawOnly,text);
  assert.equal(t.syllables.map(s=>s.han).join(''),text);
  assert.ok(t.syllables.every(s=>s.py));
 }
 const composed=callToneTarget('你明天想看电影吗');assert.equal(composed.composed,true);
 const a={status:'candidate',points:[],syllables:composed.syllables.map(s=>({token:s.han,contour:{shape:[3,2,0,-2,-3]}}))};
 assert.ok(callToneResult(composed,a,{gradeEligible:true}).syllables.every(s=>s.grade==='uncertain'));
 for(const text of ['我失血','今天我学习中间','我喜欢ABC'])assert.equal(callToneTarget(text,{fallback:true}).rawOnly,true);
});

test('quiet windows rearm without an audible interruption and capture recovery is bounded',async()=>{
 const fs=await import('node:fs'),vm=await import('node:vm');
 const core=fs.readFileSync(new URL('../assets/panda-hsk2-preview-core-v1.mjs',import.meta.url),'utf8');
 const start=core.indexOf('function resumeQuietWindow()'),end=core.indexOf('const canHoldMic=',start);
 assert.ok(start>=0&&end>start);
 const ctx={continuousFirstCall:true,callConnected:true,document:{hidden:false},heldMic:{},micAlive:()=>true,voiceHelp:'',voiceTurn:0,note:()=>{}};
 const f=vm.runInNewContext(core.slice(start,end)+'\n;({resumeQuietWindow,recoverHeldCapture})',ctx);
 for(let i=0;i<6;i++)assert.equal(f.resumeQuietWindow(),true);
 assert.equal(f.resumeQuietWindow(),false);assert.equal(ctx.voiceTurn,6);
 assert.equal(f.recoverHeldCapture(),true);assert.equal(f.recoverHeldCapture(),false);
 ctx.heldMic={};ctx.document.hidden=true;
 assert.equal(f.resumeQuietWindow(),false);assert.equal(f.recoverHeldCapture(),false);
 ctx.document.hidden=false;ctx.micAlive=()=>false;
 assert.equal(f.resumeQuietWindow(),false);assert.equal(f.recoverHeldCapture(),false);
 assert.match(core,/if\(resumeQuietWindow\(\)\)return;/);
});
test('polite questions keep their own readings and original text',async()=>{
 const {callToneTarget}=await import('../assets/panda-ai-call-tone-targets-v1.mjs');
 for(const [text,tones] of [['您的爱好是什么',[2,0,4,4,4,2,0]],['您怎么样',[2,3,0,4]],['你学习中文吗',[3,2,2,1,2,0]]]){
  const t=callToneTarget(text);assert.equal(t.zh,text);assert.deepEqual(t.syllables.map(s=>s.lexical),tones);
 }
});

test('ice and sleep have explicit reviewed call tone targets',async()=>{
 const {callToneTarget}=await import('../assets/panda-ai-call-tone-targets-v1.mjs');
 for(const [text,expected] of [['冰',[1]],['睡觉',[4,4]]]){
  const target=callToneTarget(text);
  assert.ok(target&&!target.rawOnly&&!target.composed);
  assert.deepEqual(target.syllables.map(s=>s.expected),expected);
 }
});
test('pitch drawing stays within its own band and preserves gaps',async()=>{
 const fs=await import('node:fs'),vm=await import('node:vm');
 const source=fs.readFileSync(new URL('../assets/panda-ai-call-pilot-v1.mjs',import.meta.url),'utf8');
 const start=source.indexOf('  const draw=(svg,values,color,baseline',source.indexOf('function renderFirstLessonToneComparison'));
 const end=source.indexOf('  sample.syllables.forEach',start);
 assert.ok(start>0&&end>start);
 const document={createElementNS:()=>({setAttribute(k,v){this[k]=v;}})};
 const draw=vm.runInNewContext(source.slice(start,end)+'\n;draw',{document,svgNS:'svg'});
 for(const [values,base] of [[[24,-24,0],32],[[3,3,3,3,3],17],[[[0,24],[.3,null],[.6,-24],[1,0]],32]]){
  const svg={append(path){this.d=path.d;}};
  draw(svg,values,'test',base);
  assert.ok(svg.d);
  const coords=[...svg.d.matchAll(/[ML](-?[\d.]+) (-?[\d.]+)/g)].map(m=>Number(m[2]));
  assert.ok(coords.every(y=>Math.abs(y-base)<=6.8));
  if(Array.isArray(values[0]))assert.equal((svg.d.match(/M/g)||[]).length,2);
 }
});


test('recognized greetings at wellbeing prompt receive a greeting-aware continuation',async()=>{
 const fs=await import('node:fs'),vm=await import('node:vm');
 const source=fs.readFileSync(new URL('../assets/panda-hsk2-preview-core-v1.mjs',import.meta.url),'utf8');
 const submit=source.slice(source.indexOf('function submit(raw){'),source.indexOf(' if(lessonRound){submitLessonRound(input);return;}',source.indexOf('function submit(raw){')))+'\n}';
 for(const input of ['你好','您好','你好呀']){
  const heard=[],notes=[];let asked=0;
  const ctx={isBeginnerGreeting,callIntro:'answer',voiceTurn:0,state:{},cancelFollowup:()=>{},stopRecognition:()=>{},stopAudio:()=>{},$:()=>({value:''}),learner:x=>heard.push(x),askWellbeing:()=>asked++,note:x=>notes.push(x)};
  vm.runInNewContext(submit+'\nsubmit('+JSON.stringify(input)+')',ctx);
  assert.equal(asked,1);assert.equal(ctx.voiceTurn,1);assert.deepEqual(heard,[input]);assert.match(notes[0],/Приветствие понято/);
 }
});

test('first-call recognition failures never play the generic apology clip',async()=>{
 const fs=await import('node:fs');
 const core=fs.readFileSync(new URL('../assets/panda-hsk2-preview-core-v1.mjs',import.meta.url),'utf8');
 assert.ok(!core.includes("playCallLine(null,'unheard')"));
 assert.ok(!core.includes('我没听清楚，请再说一遍。'));
});


function verifyClarification(core){
 const a=core.indexOf('function clarifyFirstCall('),b=core.indexOf('function continueFirstCallAfterRound()',a);
 if(a<0||b<a)throw Error('clarification function absent');
 const test=new Function('state','continuousFirstCall','callConnected','normalize','lookupPandaVoiceClip','say','note','voiceTurn','askNext',core.slice(a,b)+'\nreturn {clarify:clarifyFirstCall,turn:()=>voiceTurn}');
 const q={hanzi:'你每天学中文吗？'},other={hanzi:'你为什么学习中文？'},spoken=[],notes=[],state={mode:'nonstop',awaitQuestion:false,prompt:{line:q},turns:0};let advances=0,available=true;
 const normalize=x=>String(x??'').replace(/[\p{P}\s]/gu,'');
 const run=test(state,true,true,normalize,()=>({src:'approved.mp3'}),(line)=>spoken.push(line.hanzi),x=>notes.push(x),0,(kind,avoid)=>{if(!available)return false;if(kind!=='neutral'||avoid!==normalize(q.hanzi))throw Error('wrong fallback');advances++;state.prompt={line:other};spoken.push(other.hanzi);return true;});
 const out=[];const check=(name,ok)=>out.push({name,ok});
 run.clarify(q,'Уточни');check('first clarification spoken',spoken.length===1);
 run.clarify({...q},'Повтори');check('second unclear answer moves to a distinct question',advances===1&&spoken.length===2&&spoken.at(-1)===other.hanzi);
 check('unclear answer is not accepted as correct',state.turns===0);
 check('new prompt remains active',state.prompt.line.hanzi===other.hanzi&&!state.awaitQuestion);
 run.clarify(other,'Уточни');check('new question may clarify once',spoken.length===3&&spoken.at(-1)===other.hanzi);
 state.prompt={line:{...q}};run.clarify(q,'Уточни');check('new occurrence of old question can clarify',spoken.length===4&&spoken.at(-1)===q.hanzi);
 available=false;run.clarify(q,'Повтори');check('no alternative re-arms without replaying',run.turn()===1&&spoken.length===4&&state.prompt.line.hanzi===q.hanzi);
 const why=core.slice(core.indexOf('state.prompt?.line===studyWhyQuestion){'),core.indexOf(' // Exact reviewed present-progressive'));
 check('reason question uses same clarification guard',why.includes('clarifyFirstCall(studyWhyQuestion,'));
 return out;
}

function verifyDistinctQuestion(core){
 const a=core.indexOf('function automaticCallQuestion('),b=core.indexOf('function setMode(',a);
 const q={hanzi:'你每天学中文吗？',lesson:1},other={hanzi:'你喜欢中文吗？',lesson:1},third={hanzi:'你学习中文吗？',lesson:1},why={hanzi:'你为什么学习中文？',lesson:1},fake={hanzi:'没有录音吗？',lesson:1};
 const run=(bank,hasAudio,avoid)=>{
  let spoken=[],state={mode:'nonstop',allowed:[1],lockedTopic:1,questions:[q.hanzi],prompt:{line:q},profile:{},discussed:new Set(),askedInTopic:0};
  const fn=new Function('state','normalize','cancelFollowup','stopRecognition','stopAudio','conversation','curriculum','pickCoursePrompt','continuousFirstCall','coursePromptBank','lookupPandaVoiceClip','choosePracticePrompt','CONVERSATIONS','studyQuestion','studyWhyQuestion','studyDailyQuestion','say','note',core.slice(a,b)+'\nreturn askNext;')(state,x=>String(x??'').replace(/[\p{P}\s]/gu,''),()=>{},()=>{},()=>{},{id:1},[],()=>q,true,()=>[...bank],hasAudio,()=>null,[],third,why,q,p=>spoken.push(p.hanzi),()=>{});
  const result=fn('neutral',avoid);return {result,spoken,state};
 };
 const x=run([q,fake,other],s=>s===q.hanzi||s===other.hanzi,'你每天学中文吗'),y=run([q,fake],s=>s===q.hanzi,'你每天学中文吗'),z=run([q,other],s=>s===q.hanzi||s===other.hanzi,'');
 return [{name:'alternate question has approved audio and differs from current',ok:x.result===true&&x.spoken[0]===other.hanzi},{name:'no alternative leaves current prompt without fabricated audio',ok:y.result===false&&y.spoken.length===0&&y.state.prompt.line===q},{name:'valid next turn also avoids repeating current question',ok:z.result===true&&z.spoken[0]===other.hanzi}];
}

test('continuous call advances after one unsuccessful clarification without accepting unknown speech',async()=>{
 const fs=await import('node:fs');
 const core=fs.readFileSync(new URL('../assets/panda-hsk2-preview-core-v1.mjs',import.meta.url),'utf8');
 for(const r of [...verifyClarification(core),...verifyDistinctQuestion(core)])assert.ok(r.ok,r.name);
});


function verifyNoRestart(core){
 const a=core.indexOf('function askNext('),b=core.indexOf('function setMode(',a),helper=core.indexOf('function automaticCallQuestion(');
 const q={hanzi:'你每天学中文吗？',lesson:1},first={hanzi:'你学习中文吗？',lesson:1},why={hanzi:'你为什么学习中文？',lesson:1},greet={hanzi:'晚上好！你好吗？',lesson:1},well={hanzi:'你好吗？',lesson:1};
 const run=(questions,remembered,bank,invite=true)=>{
  const state={mode:'nonstop',allowed:[1],lockedTopic:1,questions:[...questions],callAskedQuestions:new Set(remembered),prompt:{line:q},profile:{},discussed:new Set(),askedInTopic:0};const spoken=[];
  const norm=x=>String(x??'').replace(/[\p{P}\s]/gu,'');
  const fn=new Function('state','normalize','cancelFollowup','stopRecognition','stopAudio','conversation','curriculum','pickCoursePrompt','continuousFirstCall','coursePromptBank','lookupPandaVoiceClip','choosePracticePrompt','CONVERSATIONS','studyQuestion','studyWhyQuestion','studyDailyQuestion','say','note','voiceTurn',core.slice(helper>=0?helper:a,b)+'\nreturn askNext;')(state,norm,()=>{},()=>{},()=>{},{id:1},[],()=>greet,true,()=>[...bank],x=>!!x&&(invite||x!=='你想问什么？'),()=>null,[],first,why,q,line=>{spoken.push(line.hanzi);state.callAskedQuestions.add(norm(line.hanzi));},()=>{},0);
  fn('neutral');fn('neutral');return {state,spoken};
 };
 const a1=run([q.hanzi],[],[greet,well,why,first]),a2=run([q.hanzi,first.hanzi,why.hanzi],[],[greet,well,why,first]),a3=run([q.hanzi],['你学习中文吗','你为什么学习中文'],[greet,well,why,first]);
 return [{name:'no automatic greeting or wellbeing restart',ok:a1.spoken.every(x=>!([greet.hanzi,well.hanzi].includes(x)))},{name:'new questions stay distinct',ok:a1.spoken.join('|')===why.hanzi+'|'+first.hanzi},{name:'exhausted bank invites learner once without cycling',ok:a2.spoken.join('|')==='你想问什么？'&&a2.state.awaitQuestion&&a2.state.prompt===null},{name:'session memory prevents replay even after recent list truncation',ok:a3.spoken.join('|')==='你想问什么？'}];
}

test('continuous call does not recycle greetings or answered questions',async()=>{
 const fs=await import('node:fs');
 const core=fs.readFileSync(new URL('../assets/panda-hsk2-preview-core-v1.mjs',import.meta.url),'utf8');
 for(const r of verifyNoRestart(core))assert.ok(r.ok,r.name);
});


function verifyWellbeingTurn(core){
 const start=core.indexOf('const wellbeingReply='),end=core.indexOf('\n',start),a=core.indexOf('function handleFirstCallWellbeing('),b=core.indexOf('function submit(raw)',a);
 const norm=x=>String(x??'').replace(/[\p{P}\s]/gu,'');
 const cases=[
 ['我也很好','我很好，谢谢！你呢？','太好了！你想聊什么？'],
 ['我也很好','你每天学中文吗？','太好了！你想聊什么？'],
 ['我今天也很好','你好吗？','太好了！你想聊什么？'],
 ['我非常好','你好吗？','太好了！你想聊什么？'],
 ['我不太好','你好吗？','怎么了？'],
 ['我也不好','你好吗？','怎么了？'],
 ['我还好','你好吗？','好的。我们聊点别的吧！'],
 ['我很好，你呢？','你好吗？','我也很好，谢谢！'],
 ['好','你每天学中文吗？',null],
 ['我学习中文','你好吗？',null],
 ['你好吗？','你每天学中文吗？',null],
 ['我也很好','你好吗？','太好了！',['太好了你想聊什么']]
 ];
 return cases.map(([input,prior,want,seen=[]])=>{
  const heard=[],spoken=[],notes=[],state={mode:'nonstop',prompt:{line:{hanzi:prior}},turns:0,awaitQuestion:false,callAskedQuestions:new Set(seen)};
  const raw=core.slice(start,end);
  const code=raw+'\n'+(a>=0?core.slice(a,b):'function handleFirstCallWellbeing(){return false;}')+'\nreturn handleFirstCallWellbeing;';
  const handler=new Function('normalize','continuousFirstCall','callConnected','state','current','lookupPandaVoiceClip','automaticCallQuestion','learner','say','note',code)(norm,true,true,state,()=>({hanzi:prior}),()=>({src:'approved.mp3'}),line=>!state.callAskedQuestions.has(norm(line.hanzi)),x=>heard.push(x),line=>spoken.push(line.hanzi),x=>notes.push(x));
  const handled=handler(input);
  return {name:input+' / '+prior+(seen.length?' (already asked)':''),ok:want?handled===true&&spoken[0]===want&&heard.length===1&&heard[0]===input&&state.turns===1:handled===false&&spoken.length===0&&heard.length===0};
 });
}

test('continuous call responds to wellbeing according to meaning, including reciprocal 也',async()=>{
 const fs=await import('node:fs');
 const core=fs.readFileSync(new URL('../assets/panda-hsk2-preview-core-v1.mjs',import.meta.url),'utf8');
 for(const r of verifyWellbeingTurn(core))assert.ok(r.ok,r.name);
});


function verifyConnectedDialogue(core){
 const a=core.indexOf('const wellbeingReply='),b=core.indexOf('\n',a),s=core.indexOf('function clarifyFirstCall('),e=core.indexOf('function setMode(',s),w=core.indexOf('function handleFirstCallWellbeing('),z=core.indexOf('function submit(raw)',w);
 const source=core.slice(a,b)+'\n'+core.slice(s,e)+core.slice(w,z);
 const norm=x=>String(x??'').replace(/[\p{P}\s]/gu,'');
 const q={hanzi:'你每天学中文吗？',lesson:1},why={hanzi:'你为什么学习中文？',lesson:1},study={hanzi:'你学习中文吗？',lesson:1},greet={hanzi:'晚上好！你好吗？',lesson:1},mood={hanzi:'你好吗？',lesson:1};
 const state={mode:'nonstop',allowed:[1],lockedTopic:1,questions:[q.hanzi],callAskedQuestions:new Set([norm(q.hanzi),norm(mood.hanzi)]),prompt:{line:q},profile:{},discussed:new Set(),askedInTopic:0,turns:0,awaitQuestion:false,display:q};
 const log=[],heard=[],lookup=x=>x?{src:'fixture'}:null;
 const fn=new Function('state','normalize','continuousFirstCall','callConnected','lookupPandaVoiceClip','say','note','voiceTurn','current','learner','cancelFollowup','stopRecognition','stopAudio','conversation','curriculum','pickCoursePrompt','coursePromptBank','choosePracticePrompt','CONVERSATIONS','studyQuestion','studyWhyQuestion','studyDailyQuestion',source+'\nreturn {clarifyFirstCall,askNext,handleFirstCallWellbeing}')(
 state,norm,true,true,lookup,line=>{state.display=line;log.push(line.hanzi);if(/[？?]$/.test(line.hanzi))state.callAskedQuestions.add(norm(line.hanzi));},()=>{},0,()=>state.display,x=>heard.push(x),()=>{},()=>{},()=>{},{id:1},[],()=>greet,()=>[greet,mood,q,why,study],()=>null,[],study,why,q);
 const results=[];function step(name,run,check){let k=log.length;run();results.push({name,emitted:log.slice(k),ok:check(log.slice(k))});}
 step('first clarification',()=>fn.clarifyFirstCall(q,''),x=>x.length===1&&x[0]===q.hanzi);
 step('second unclear answer changes question without accepting it',()=>fn.clarifyFirstCall(q,''),x=>x.length===1&&x[0]===why.hanzi&&state.turns===0);
 step('next distinct question',()=>fn.askNext('neutral'),x=>x.length===1&&x[0]===study.hanzi);
 step('exhausted bank invites learner',()=>fn.askNext('neutral'),x=>x.length===1&&x[0]==='你想问什么？');
 step('no repeated invitation',()=>fn.askNext('neutral'),x=>x.length===0);
 step('positive wellbeing',()=>fn.handleFirstCallWellbeing('我也很好'),x=>x[0]==='太好了！你想聊什么？');
 step('repeated positive wellbeing',()=>fn.handleFirstCallWellbeing('我今天也很好'),x=>x[0]==='太好了！');
 step('negative wellbeing',()=>fn.handleFirstCallWellbeing('我不太好'),x=>x[0]==='怎么了？');
 step('negative reciprocal question',()=>fn.handleFirstCallWellbeing('我不太好，你呢？'),x=>x.length===1&&x[0]==='我很好，谢谢！');
 step('neutral reciprocal question',()=>fn.handleFirstCallWellbeing('我还好，你呢？'),x=>x.length===1&&x[0]==='我很好，谢谢！');
 step('positive reciprocal question',()=>fn.handleFirstCallWellbeing('我很好，你呢？'),x=>x.length===1&&x[0]==='我也很好，谢谢！');
 return results;
}

test('continuous conversation retains shared state and distinguishes reciprocal wellbeing',async()=>{
 const fs=await import('node:fs');
 const core=fs.readFileSync(new URL('../assets/panda-hsk2-preview-core-v1.mjs',import.meta.url),'utf8');
 const {lookupApprovedPandaVoice}=await import('../assets/panda-approved-voice-registry-v516.mjs');
 assert.ok(lookupApprovedPandaVoice('我很好，谢谢！'),'Existing exact approved recording required');
 for(const r of verifyConnectedDialogue(core))assert.ok(r.ok,r.name);
});


function verifyPhrasePitchGaps(worker,ui){
 const extract=(src,a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)));
 const raw=new Function(extract(worker,'export function rawPitch','self.onmessage').replace('export function','function')+'\nreturn rawPitch')();
 const node=tag=>({tag,attrs:{},children:[],namespaceURI:'svg',setAttribute(k,v){this.attrs[k]=v},append(...nodes){this.children.push(...nodes)}});
 const draw=new Function('document','el',extract(ui,'function renderPitch(','function splitPitchBySyllable(')+'\nreturn renderPitch')({createElementNS:(_,tag)=>node(tag)},tag=>node(tag));
 const segment=(start,n,delta=.01)=>Array.from({length:n},(_,i)=>({t:start+i*delta,hz:120+i*.03}));
 const pause=[...segment(0,100),...segment(1.09,100)];
 const explicit=segment(0,45);explicit[22].break=true;
 const contiguous=segment(0,1000);
 const many=[...segment(0,250),...segment(2.59,251)];
 const octave=segment(0,40);octave[20].hz*=2;
 const countMoves=points=>(draw(points).children[0].children[1].attrs.d.match(/ M/g)||[]).length;
 const a=raw(pause),b=raw(explicit),c=raw(contiguous),d=raw(many),e=raw(octave);
 return [
 {name:'100 ms silence cannot become a measured blue line on a long phrase',ok:countMoves(a)===2&&a.some(p=>p[2]===true)},
 {name:'explicit voicing break survives conversion',ok:countMoves(b)===2},
 {name:'continuous downsampled pitch remains one line',ok:countMoves(c)===1&&c.length<220},
 {name:'downsampling preserves both endpoints at an unvoiced interval',ok:countMoves(d)===2&&d.some(p=>p[2]===true)&&d[0][0]===0&&d.at(-1)[0]===1},
 {name:'octave discontinuity is not drawn as a continuous glide',ok:countMoves(e)===3},
 {name:'insufficient data still has no pitch',ok:raw(segment(0,5)).length===0},
 {name:'legacy finite pairs still draw',ok:countMoves([[0,0],[.03,1],[.06,2]])===1}
 ];
}

test('phrase pitch keeps measured discontinuities when drawing the blue line',async()=>{
 const fs=await import('node:fs');
 const worker=fs.readFileSync(new URL('../assets/panda-ai-call-tone-worker-v1.mjs',import.meta.url),'utf8');
 const ui=fs.readFileSync(new URL('../assets/panda-ai-call-pilot-v1.mjs',import.meta.url),'utf8');
 for(const r of verifyPhrasePitchGaps(worker,ui))assert.ok(r.ok,r.name);
});
