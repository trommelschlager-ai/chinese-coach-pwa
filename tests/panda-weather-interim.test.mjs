import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {lessonCallQuestions, isLessonCallQuestion, acceptsLessonReply} from '../assets/panda-ai-lesson-call-v1.mjs';
const src=readFileSync(new URL('../assets/panda-hsk2-preview-core-v1.mjs',import.meta.url),'utf8');
const body=src.match(/ const finishColdInterim=\(\)=>\{[\s\S]+?\n \};/)?.[0];
const questions=lessonCallQuestions({level:1,lesson:7});
function trial(interim,question=questions[0],options={}){
 const state={confidence:.2}; const submitted=[],clips=[];
 const scenario=new Function('o',`
  let heard=false,failed=false,toneCaptureStarted=true,callSpeechLast='',callSpeechDraft={},voiceTurn=0;
  const {state,question,interim,submitted,clips,acceptsLessonReply,isLessonCallQuestion}=o;
  const openWithoutConfirm=true,callIntro=o.intro,heardSpeech=o.heardSpeech,
   lessonCall=o.route,valid=()=>!o.stale,lessonQuestion=()=>question,
   normalize=x=>x.normalize('NFKC').replace(/[\\p{P}\\s]/gu,''),
   stopRecognition=()=>{},clearVoiceHelp=()=>{},submit=x=>submitted.push(x),
   callTone={finish:(...args)=>clips.push(args)};
  ${body}
  return [finishColdInterim(),finishColdInterim(),callSpeechLast,voiceTurn];
 `);
 const result=scenario({state,interim,question,submitted,clips,acceptsLessonReply,isLessonCallQuestion,heardSpeech:true,route:{level:1,lesson:7},...options});
 return {result,state,submitted,clips};
}
test('a complete weather interim advances exactly once, with no tone grade',()=>{
 for(const text of ['很冷','今天很冷。','今天天气很冷']){
  const r=trial(text);
  assert.deepEqual(r.result,[true,false,text,1]);
  assert.deepEqual(r.submitted,[text]);
  assert.deepEqual(r.clips,[[text,null]]);
  assert.equal(r.state.speechSignal.toneVerified,false);
 }
});
test('no guessing: wrong question, silence, incomplete, negation, unrelated, or stale turn',()=>{
 for(const [input,q,opt] of [
  ['很冷',questions[1]],['',questions[0]],['很',questions[0]],['不冷',questions[0]],
  ['很能',questions[0]],['很冷',questions[0],{heardSpeech:false}],['很冷',questions[0],{stale:true}],
  ['很冷',questions[0],{intro:'answer'}],['很冷',questions[0],{route:{level:2,lesson:7}}]
 ])assert.deepEqual(trial(input,q,opt).submitted,[]);
});
