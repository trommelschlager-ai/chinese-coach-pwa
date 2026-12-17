import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {classifyStudyReason} from '../assets/panda-call-beginner-replies-v1.mjs';
import {normalize} from '../assets/panda-voice-pilot-engine.mjs';
import {lookupPandaVoiceClip} from '../assets/panda-hsk2-preview-audio-v1.mjs';

const core=readFileSync(new URL('../assets/panda-hsk2-preview-core-v1.mjs',import.meta.url),'utf8');
const source=(a,b)=>core.slice(core.indexOf(a),core.indexOf(b));
function harness(){
 const events=[],state={mode:'nonstop',prompt:null,awaitQuestion:false,turns:0,questions:[]};
 const c=vm.createContext({
  state,callConnected:true,continuousFirstCall:true, normalize,lookupPandaVoiceClip,classifyStudyReason,
  learner:s=>events.push(['you',s]),say:s=>events.push(['panda',s.hanzi]),note:s=>events.push(['note',s]),
  clarifyFirstCall:(q)=>{events.push(['clarify',q.hanzi]);return true},
  askNext:()=>{events.push(['advance']);return true},happy:()=>{},
 });
 vm.runInContext(source('const studyQuestion=','// Keep the heard transcript unchanged')+'\n'+
  (core.includes('function handleFirstCallStudy(')?source('function handleFirstCallStudy(','// Treat wellbeing as an intent'):
   'function handleFirstCallStudy(input){'+
   source(' if(continuousFirstCall&&callConnected&&state.mode===\'nonstop\'&&!state.awaitQuestion&&state.prompt?.line===studyWhyQuestion)', ' // Exact reviewed present-progressive')+
   'const activePrompt=state.awaitQuestion?null:state.prompt?.line;'+
   source('  if(continuousFirstCall&&callConnected&&activePrompt===studyQuestion)', '   const rawResult=')+
   'return false;}'),c);
 return {events,state,respond:s=>{c.line=s;return vm.runInContext('handleFirstCallStudy(line)',c);},
  prompt:name=>vm.runInContext('state.prompt={line:{...'+name+'}};state.awaitQuestion=false;',c)};
}
test('study answers progress through recorded why and frequency questions, even with a copied prompt',()=>{
 const h=harness();h.prompt('studyQuestion');
 assert.equal(h.respond('对，我每天学汉语。'),true);
 assert.equal(h.state.prompt.line.hanzi,'你为什么学习中文？');
 assert.equal(h.respond('因为我想去中国。'),true);
 assert.equal(h.state.prompt.line.hanzi,'你每天学中文吗？');
 assert.equal(h.respond('不是每天都学。'),true);
 assert.deepEqual(h.events.filter(e=>e[0]!=='note'),[['you','对，我每天学汉语。'],['panda','你为什么学习中文？'],['you','因为我想去中国。'],['panda','你每天学中文吗？'],['you','不是每天都学。'],['advance']]);
});
test('short replies stay in context and off-topic text is not treated as an answer',()=>{
 const h=harness();h.prompt('studyQuestion');
 assert.equal(h.respond('星期一'),true); assert.equal(h.events.at(-1)[0],'clarify');
 assert.equal(h.respond('不学'),true); assert.equal(h.events.at(-1)[0],'advance');
 h.prompt('studyDailyQuestion');
 assert.equal(h.respond('我今天学中文。'),true); assert.equal(h.events.at(-1)[0],'clarify');
 assert.equal(h.respond('有时候。'),true); assert.equal(h.events.at(-1)[0],'advance');
 assert.equal(h.respond('你每天学习中文吗？'),false);
});
