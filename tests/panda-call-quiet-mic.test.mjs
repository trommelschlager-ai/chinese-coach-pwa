import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {prepareCallToneAudio} from '../assets/panda-ai-call-tone-targets-v1.mjs';
import {prepareQuietRecognition,createQuietVoiceGate,beginnerSpeechCandidate,createHandsFreeCallGate,familySizeSpeechCandidate} from '../assets/panda-ai-beginner-speech-v1.mjs';
const rate=16000;
const tone=(amp)=>Float32Array.from({length:rate},(_,i)=>amp*Math.sin(2*Math.PI*(185*i/rate+22*(i/rate)**2)));
test('quiet voice gets bounded digital gain for pitch and recognition',()=>{
 const input=tone(.0008);
 const prepared=prepareCallToneAudio(input);
 assert.equal(prepared.gain,64);
 assert.ok(Math.max(...prepared.samples)>.04);
 const speech=prepareQuietRecognition(input);
 assert.ok(speech&&Math.max(...speech)>.025);
 assert.ok(Math.max(...speech)<=.65);
 assert.ok(Math.max(...input)<.001);
});
test('silence and invalid samples are rejected by speech preparation',()=>{
 assert.equal(prepareQuietRecognition(new Float32Array(rate)),null);
 assert.equal(prepareQuietRecognition(Float32Array.of(NaN)),null);
 assert.equal(prepareCallToneAudio(new Float32Array(rate)).gain,1);
});
test('quiet voice can trigger automatic completion, silence alone cannot',()=>{
 const gate=createQuietVoiceGate();
 assert.equal(gate(.0002,0,1100),false);
 assert.equal(gate(.0002,2000,1100),false);
 assert.equal(gate(.0025,2055,1100),false);
 assert.equal(gate(.0025,2110,1100),false);
 assert.equal(gate(.0003,3000,1100),false);
 assert.equal(gate(.0003,3300,1100),true);
});
test('call worker renders measured quiet voice without grading and refuses digital silence',async()=>{
 const messages=[];
 globalThis.self={postMessage:v=>messages.push(v)};
 try{
  await import('../assets/panda-ai-call-tone-worker-v1.mjs');
  self.onmessage({data:{text:'我是老师',rawOnly:true,gradeEligible:false,sampleRate:rate,samples:tone(.0008)}});
  assert.equal(messages.at(-1).status,'measured');
  assert.ok(messages.at(-1).pitch.length>=10);
  assert.equal(messages.at(-1).grade,null);
  assert.equal(messages.at(-1).canAffectProgress,false);
  self.onmessage({data:{text:'',rawOnly:true,gradeEligible:false,sampleRate:rate,samples:new Float32Array(rate)}});
  assert.equal(messages.at(-1).status,'unavailable');
 }finally{delete globalThis.self;}
});

test('quiet microphone cache version and exact offline module URLs agree',()=>{
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
 const pack=JSON.parse(read('assets/offline-pack.json'));
 const sw=read('sw.js');
 const version=Number(sw.match(/^const CACHE='chinese-coach-pwa-v(\d+)-/m)?.[1]);
 assert.ok(Number.isInteger(version));
 assert.equal(pack.version,version);
 const modules=["panda-hsk2-preview-core-v1.mjs?v=go-learned-hints-v2&micRecovery=1","panda-ai-beginner-speech-v1.mjs?v=7","panda-ai-call-tone-capture-v1.mjs?v=quiet-mic-1","panda-ai-call-tone-targets-v1.mjs?v=5","panda-ai-call-tone-worker-v1.mjs?v=6","panda-go-tone-compare-yin-v1.worker.mjs"];
 for(const module of modules){
  assert.ok(pack.files.includes('./assets/'+module),'Missing exact offline URL: '+module);
  assert.ok(existsSync(new URL('../assets/'+module.split('?')[0],import.meta.url)),'Missing module: '+module);
 }
});

test('short greeting ASR alternatives require confirmation and preserve the original',()=>{
 const result=(transcript,confidence)=>({transcript,confidence});
 for(const [first,expected] of [['早上号','早上好'],['早上','早上好'],['你号','你好'],['晚上号','晚上好']]){
  const candidate=beginnerSpeechCandidate([result(first,.45),result(expected,.63)],true);
  assert.equal(candidate.text,expected);
  assert.equal(candidate.original,first);
  assert.equal(candidate.recovered,true);
  assert.equal(candidate.exactGreeting,false);
 }
 assert.equal(beginnerSpeechCandidate([result('早上好',.91)],true).exactGreeting,true);
 assert.equal(beginnerSpeechCandidate([result('我很好',.91),result('你好',.4)],true),null);
 assert.equal(beginnerSpeechCandidate([result('早上',.4)],true),null);
 assert.equal(beginnerSpeechCandidate([result('不好',.4),result('你好',.5)],true),null);
 assert.equal(beginnerSpeechCandidate([result('早上',.4),result('早上好',.5)],false),null);
});

test('hands-free microphone waits for a submitted turn and settled playback',()=>{
 const gate=createHandsFreeCallGate(600);
 gate.arm(0);
 const tick=(turn,ready,now)=>gate.next({turn,ready,now});
 assert.equal(tick(0,true,1000),false);
 assert.equal(tick(1,false,1200),false);
 assert.equal(tick(1,true,1400),false);
 assert.equal(tick(1,false,1800),false);
 assert.equal(tick(1,true,2000),false);
 assert.equal(tick(1,true,2599),false);
 assert.equal(tick(1,true,2600),true);
 assert.equal(tick(1,true,15000),false);
 assert.equal(tick(2,true,15100),false);
 gate.disarm();
 assert.equal(tick(2,true,16000),false);
 gate.arm(2);
 assert.equal(tick(2,true,20000),false);
 assert.equal(tick(3,true,20200),false);
 assert.equal(tick(3,true,20800),true);
});
test('Panda Go call wires hands-free consent, draft, playback and visibility guards',()=>{
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
 const core=read('assets/panda-hsk2-preview-core-v1.mjs');
 const ui=read('assets/panda-ai-call-pilot-v1.mjs');
 assert.match(core,/autoReady:.*state\.speechConsent.*!localCallTask.*!audio.*!callSpeechDraft.*!document\.hidden/);
 assert.match(core,/if\(callPilot\)callSubmittedTurns\+\+/);
 assert.match(ui,/handsFree\.arm\(b\.callPilot\?\.submittedTurns/);
 assert.match(ui,/handsFree\.next\(.*!details\.open.*!draft\?\.text.*autoReady/);
 assert.match(ui,/if\(document\.hidden\)\{handsFree\.disarm\(\)/);
});

test('Street shared call uses quiet capture and one-shot hands-free handoff',()=>{
 const ui=readFileSync(new URL('../assets/panda-street-call-rollout-v1.js',import.meta.url),'utf8');
 assert.match(ui,/panda-ai-beginner-speech-v1\.mjs\?v=7/);
 assert.match(ui,/recordBeginnerReserve\(\{autoStop:settings\.handsFree&&settings\.handsArmed,endSilenceMs:1100\}\)/);
 assert.match(ui,/current\.nextMic=!!\(current\.handsFree&&current\.handsArmed\)/);
 assert.match(ui,/if\(!accepted\|\|root===node\)current\.nextMic=false/);
 assert.match(ui,/if\(settings\.nextMic\)\{\s*settings\.nextMic=false/);
 assert.match(ui,/!rec&&!capture&&!loading&&\(!playing\|\|playing\.ended\)&&!hintDialog\.open/);
 assert.match(ui,/clearInterval\(autoTimer\);\$\('\[data-ui=mic\]'\)\.click\(\)/);
 assert.match(ui,/document\.hidden&&node\?\.dataset\.callPhase==='active'.*cancelMic\(\)/);
});

test('Street quiet voice contour is measured without awarding a grade',async()=>{
 const messages=[];
 globalThis.self={postMessage:v=>messages.push(v)};
 try{
  await import('../assets/panda-street-call-tone-worker-v1.mjs');
  self.onmessage({data:{text:'我是老师',sampleRate:rate,samples:tone(.0008)}});
  assert.equal(messages.at(-1).status,'measured');
  assert.ok(messages.at(-1).pitch.length>=10);
  assert.equal(messages.at(-1).grade,null);
  assert.equal(messages.at(-1).canAffectProgress,false);
  self.onmessage({data:{text:'你好',sampleRate:rate,samples:new Float32Array(rate)}});
  assert.equal(messages.at(-1).status,'unavailable');
 }finally{delete globalThis.self}
});

test('family answer uses a genuine ASR alternative, never an assumed number',()=>{
 const q='你家有几口人？',bad={transcript:'第二个狗身',confidence:.42},good={transcript:'三口人',confidence:.4};
 assert.equal(familySizeSpeechCandidate([bad,good],q).text,'三口人');
 assert.equal(familySizeSpeechCandidate([bad,good],q).recovered,true);
 assert.equal(familySizeSpeechCandidate([bad],q),null);
 assert.equal(familySizeSpeechCandidate([bad,good],'你好吗？'),null);
 assert.equal(familySizeSpeechCandidate([{transcript:'四口人',confidence:.4},good],q),null);
});
test('unconfirmed local and browser voice are not divided into transcript syllables',()=>{
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
 assert.match(read('assets/panda-hsk2-preview-core-v1.mjs'),/retainDraftAudio\(blob\);\s*if\(!paraPreview&&\(!auto\|\|wasWarm\)\)callTone\?\.fromRecording\(blob,'',\{rawOnly:true\}\)/);
 assert.match(read('assets/panda-ai-call-tone-capture-v1.mjs'),/const target=rawOnly\?\{zh:'',rawOnly:true\}/);
 assert.match(read('assets/panda-ai-call-pilot-v1.mjs'),/Текст ещё не подтверждён/);
});

test('Android uses browser speech by default; enabling tones alone never forces local ASR',()=>{
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
 const core=read('assets/panda-hsk2-preview-core-v1.mjs');
 const ui=read('assets/panda-ai-call-pilot-v1.mjs');
 assert.match(core,/let reserveState='off'/);
 assert.match(core,/const autoTones=singleBrowserMic&&reserveState==='on'&&!!callTone\?\.isEnabled\(\)/);
 assert.match(core,/if\(singleBrowserMic&&reserveState==='on'&&callTone\?\.isEnabled\(\)\)/);
 assert.match(core,/activeLesson&&!compatible\(text\)&&!expected&&!selected\.exactGreeting/);
 assert.match(ui,/Переключить на распознавание Chrome/);
 assert.match(ui,/Записать тоны отдельно/);
});
