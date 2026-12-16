import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as call from '../assets/panda-ai-lesson-call-v1.mjs';
import {courseHintsFor} from '../assets/panda-go-call-hints-v1.mjs';

const qs=[
 ...[2,3,4,5,6,7].flatMap(lesson=>call.lessonCallQuestions({level:1,lesson})),
 ...[2,3,4,5,6,7,8,9,10,11,12].flatMap(group=>call.lessonCallQuestions({level:2,group})),
 ...call.lessonCallQuestions({level:2,about:true})
];
const find=hanzi=>qs.find(q=>q.hanzi===hanzi);

test('every guided question recovers its reviewed example if the browser loses the final text',()=>{
 for(const q of qs)assert.equal(call.acceptsGuidedInterimReply(q,q.example.zh),true,q.hanzi);
});
test('uses reviewed alternate replies across both levels, not a list of exceptional phrases',()=>{
 for(const q of qs)for(const answer of courseHintsFor(q.hanzi,q.level)){
  const hanzi=answer.zh.normalize('NFKC').replace(/[\p{P}\s]/gu,'');
  assert.equal(call.acceptsGuidedInterimReply(q,answer.zh),/^\p{Script=Han}{2,40}$/u.test(hanzi),q.hanzi+' '+answer.zh);
 }
 for(const [q,text] of [['今天天气怎么样？','很冷'],['你有几个朋友？','两个'],['今天有风吗？','没有'],['你想喝什么？','茶'],['你昨天上班了吗？','我昨天没有上班。']]){
  assert.equal(call.acceptsGuidedInterimReply(find(q),text),text!=='茶');
 }
});
test('does not invent replies from silence, fragments, prompt echoes or similar words',()=>{
 const cold=find('今天天气怎么样？'),people=find('你有几个朋友？');
 for(const [q,input] of [[cold,''],[cold,'很'],[cold,'很能'],[cold,'今天天气怎么样'],[people,'我要两个'],[people,'很冷'],[people,'我有'],[find('今天有风吗？'),'有'],[null,'很冷']]){
  assert.equal(call.acceptsGuidedInterimReply(q,input),false,input);
 }
 assert.equal(call.acceptsLessonReply(cold,'不太冷'),true,'novel complete final replies are still accepted normally');
 assert.equal(call.acceptsGuidedInterimReply(cold,'不太冷'),false,'non-final unknown variants are not guessed');
});

const source=readFileSync(new URL('../assets/panda-hsk2-preview-core-v1.mjs',import.meta.url),'utf8');
const body=source.match(/ const finishGuidedInterim=\(\)=>\{[\s\S]+?\n \};/)?.[0];
function trial(opts={}){
 const state={confidence:.2},submitted=[],clips=[];
 const run=new Function('o',`
  let heard=false,failed=o.failed,toneCaptureStarted=true,callSpeechLast='',callSpeechDraft={},voiceTurn=0;
  const {state,interim,submitted,clips,acceptsGuidedInterimReply}=o;
  const openWithoutConfirm=o.open,callIntro=o.intro,heardSpeech=o.heardSpeech,
   valid=()=>!o.stale,lessonQuestion=()=>o.q,
   stopRecognition=()=>{},clearVoiceHelp=()=>{},submit=x=>submitted.push(x),
   callTone={finish:(...args)=>clips.push(args)};
  ${body}
  return [finishGuidedInterim(),finishGuidedInterim(),callSpeechLast,voiceTurn];
 `);
 const result=run({state,interim:'很冷',q:find('今天天气怎么样？'),open:true,heardSpeech:true,submitted,clips,acceptsGuidedInterimReply:call.acceptsGuidedInterimReply,...opts});
 return {result,state,submitted,clips};
}
test('completed reviewed interim is used once, with the literal transcript and no tone grade',()=>{
 const r=trial({interim:'两个。',q:find('你有几个朋友？')});
 assert.deepEqual(r.result,[true,false,'两个。',1]);
 assert.deepEqual(r.submitted,['两个。']);
 assert.deepEqual(r.clips,[['两个。',null]]);
 assert.equal(r.state.speechSignal.toneVerified,false);
});
test('ignores invalid contexts and waits for the same final-result grace period',()=>{
 for(const opts of [{q:null},{intro:'answer'},{heardSpeech:false},{failed:true},{stale:true},{open:false}]){
  assert.deepEqual(trial(opts).submitted,[]);
 }
 const timerGuards=source.match(/recognitionEndTimer=setTimeout\(\(\)=>\{if\([^\n]*?!finishGuidedInterim\(\)/g);
 assert.equal(timerGuards?.length,2);
 assert.doesNotMatch(source,/finishColdInterim/);
});
