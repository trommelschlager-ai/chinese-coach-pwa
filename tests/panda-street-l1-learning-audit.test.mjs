import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const html=fs.readFileSync(new URL('../street-hsk2-lesson1-preview/index.html',import.meta.url),'utf8');
function section(start,end){const a=html.indexOf(start),b=html.indexOf(end,a);assert.ok(a>=0&&b>a,start);return html.slice(a,b);}
const engine=section('window.StreetOriginalDialogue','/* Port from Panda Go companion');
const send=section('function sendChallenge(value)','function resetChallenge()');
const gate=section('function missingPractice()','function practiceChecklist()');
const route=JSON.parse(html.match(/const route=(\[[^\]]+\]);/)[1]);
function challenge(){return new Function(enginePrefix+engine+engineSuffix+send+'return {state,sendChallenge};')();}
const enginePrefix='const window={};';
const engineSuffix='let state={challengePhase:0,challengeHistory:[],recap:[]},challengeEngine;const say=()=>{},save=()=>{},refresh=()=>{},play=()=>{};';
function missing(state){return new Function('state','const words=Array(8),listening=Array(5),builds=Array(3),finalChecks=Array(8),grammarComplete=()=>state.grammarQuiz===true;'+gate+'return missingPractice();')(state);}
const complete={wordQuiz:8,grammarQuiz:true,listen:5,tonePractice:true,toneDeferred:false,messageOK:true,built:3,challengePhase:3,quizPassed:true,finalStep:8};
test('all inline classic scripts parse',()=>{for(const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)){if(!/\bsrc=/.test(m[1])&&!/type=["'](?:application\/json|module)/.test(m[1]))new vm.Script(m[2]);}});
test('constructor precedes call and the call returns to challenge',()=>{assert.ok(route.indexOf(10)<route.indexOf(9));assert.equal(route[route.indexOf(9)+1],12);assert.equal((html.match(/if\(b\.hasAttribute\('data-call-back'\)\)/g)||[]).length,1);});
test('final quiz alone cannot complete the lesson',()=>{assert.equal(missing({quizPassed:true,finalStep:8}).length,7);assert.equal(missing(complete).length,0);});
test('every required exercise blocks completion separately',()=>{for(const [key,value] of Object.entries({wordQuiz:7,grammarQuiz:false,listen:4,tonePractice:false,messageOK:false,built:2,challengePhase:2,finalStep:7,quizPassed:false})){assert.equal(missing({...complete,[key]:value}).length,1,key);}});
test('unavailable microphone is explicit alternate path',()=>assert.equal(missing({...complete,tonePractice:false,toneDeferred:true}).length,0));
test('challenge rejects question alone and premature farewell',()=>{const {state,sendChallenge:s}=challenge();s('你呢？');assert.equal(state.challengePhase,0);s('我有点累。');assert.equal(state.challengePhase,1);s('再见');assert.equal(state.challengePhase,1);s('没睡好。');assert.equal(state.challengePhase,2);s('你呢？');assert.equal(state.challengePhase,3);});
test('reciprocal still works after a good-mood answer ends the engine',()=>{const {state,sendChallenge:s}=challenge();s('我很好。');s('没什么好事。');assert.equal(state.challengePhase,2);s('你呢？');assert.equal(state.challengePhase,3);});
test('reason plus reciprocal completes the challenge',()=>{const {state,sendChallenge:s}=challenge();s('我有点忙。');s('工作很忙，你呢？');assert.equal(state.challengePhase,3);});
