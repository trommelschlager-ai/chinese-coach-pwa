import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {lessonCallQuestions,cleanLocalReply} from '../assets/panda-ai-lesson-call-v1.mjs';
const core=readFileSync(new URL('../assets/panda-hsk2-preview-core-v1.mjs',import.meta.url),'utf8');
const source=core.slice(core.indexOf('function selectPandaSpeech563('),core.indexOf('function cancelStandaloneTone(){'));
assert(source.startsWith('function selectPandaSpeech563(')&&source.endsWith('}\n'),'Extract only pure recognition selector');
const select=vm.runInNewContext(source+'\nselectPandaSpeech563');
const cases=[[[{"transcript":"你是一双","confidence":0.9},{"transcript":"你是医生","confidence":0.9}],true,"你是医生",true],[[{"transcript":"你是一首","confidence":0.9}],true,"你是医生？",true],[[{"transcript":"你是一双吗","confidence":0.9}],true,"你是医生吗？",true],[[{"transcript":"你是一双鞋","confidence":0.9}],true,"你是一双鞋",false],[[{"transcript":"好吗","confidence":0.9},{"transcript":"你是医生","confidence":0.9}],true,"好吗",false],[[{"transcript":"我是医生","confidence":0.9}],true,"我是医生",false],[[{"transcript":"你是一双","confidence":0.9},{"transcript":"你是医生","confidence":0.9}],false,"你是一双",false],[[{"transcript":"你是老师","confidence":0.9},{"transcript":"你是医生","confidence":0.9}],true,"你是老师",false],[[],true,"",false]];
for(const [result,allow,want,recovered] of cases)test('Android speech: '+JSON.stringify(result)+' free='+allow,()=>{const x=select(result,allow);assert.equal(x.text,want);assert.equal(x.recovered,recovered);});
test('direct calls keep the first transcript and its own confidence',()=>{
 const start=core.indexOf('const selected=openWithoutConfirm?');
 assert.ok(start>=0);
 const code=core.slice(start,core.indexOf('const expected=',start));
 const result=[{transcript:'你是一双',confidence:.25},{transcript:'你是医生',confidence:.98}];
 const actual=vm.runInNewContext(code+';[text,selected.confidence,selected.recovered]',{result,callIntro:false,activeLesson:null,top:result[0].transcript,openWithoutConfirm:true,selectPandaSpeech563:select});
 assert.deepEqual(Array.from(actual),['你是一双',.25,false]);
});
test('recovered results require review and cannot verify pronunciation',()=>{
 assert.match(core,/beginnerSpeechCandidate\(result,greetingContext\)[\s\S]*?\|\|selectPandaSpeech563\(result,freeConversation\)/);
 assert.match(core,/if\(callPilot&&!openWithoutConfirm&&\(selected.recovered\|\|/);
 assert.match(core,/const reliable=!selected.recovered/);
 assert.match(core,/toneVerified:false/);
});
test('browser speech keeps original result but drops confidence after contextual repair',()=>{
 const start=core.indexOf('const selected=openWithoutConfirm?');
 const code=core.slice(start,core.indexOf('const expected=',start));
 const activeLesson=lessonCallQuestions({level:2,group:2})[0];
 const top='我在公私工作';
 for(const callIntro of [false,true]){
  const context={activeLesson,cleanLocalReply,callIntro,openWithoutConfirm:true,top,result:[{transcript:top,confidence:.93}],selectPandaSpeech563:select};
  const values=vm.runInNewContext(code+';[original,text,selected.recovered,selected.confidence]',context);
  assert.deepEqual(Array.from(values),callIntro?[top,top,false,.93]:[top,'我在公司工作',true,null]);
 }
});
