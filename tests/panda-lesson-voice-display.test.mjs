import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const ui=readFileSync(new URL('../assets/panda-ai-call-pilot-v1.mjs',import.meta.url),'utf8');
const core=readFileSync(new URL('../assets/panda-hsk2-preview-core-v1.mjs',import.meta.url),'utf8');
const normalize=x=>String(x??'').replace(/[\p{P}\s]/gu,'');
const start=ui.indexOf('function selectLessonVoiceEvidence(');
const speech=start<0?'':ui.slice(start,ui.indexOf('async function mount()',start));
const evidence=speech?new Function('replyKey',speech+';return selectLessonVoiceEvidence;')(normalize):()=>null;
const tidy={zh:'学生',syllables:[{han:'学'},{han:'生'}]};
const stale={zh:'很好',syllables:[{han:'很'},{han:'好'}]};
const recognized={status:'measured',phrase:'学生',syllables:[{han:'学',shape:[0,1,2,3,4]},{han:'生',trace:[[.2,0],[.25,1],[.3,null],[.6,2],[.7,3]]}]};
test('accepted voice remains above the graph and is not cleared when listening resumes',()=>{
 assert.doesNotMatch(core,/callSpeechDraft=null;callSpeechLast=(?:''|"");reserveAction=false/);
 assert.match(ui,/const heardLine=heard\?'Панда услышала: '\+heard:''/);
 assert.match(ui,/\.pgc-unified-response\s*>{1}\s*\.pgc-voice-transcript\{order:-2/);
});
test('only the learner answer can receive matching measured syllables',()=>{
 assert.deepEqual(evidence(recognized,'学生',tidy,stale).syllables.map(x=>[x.han,x.traceOnly??false]),[['学',false],['生',true]]);
 assert.equal(evidence(recognized,'学生',tidy,stale).sample.zh,'学生');
 assert.deepEqual(evidence({...recognized,phrase:'很好'},'学生',tidy,stale).syllables,[null,null]);
 assert.deepEqual(evidence({...recognized,provisional:true},'学生',tidy,stale).syllables,[null,null]);
 assert.equal(evidence(recognized,'我想散步',null,stale).sample,null);
 assert.deepEqual(evidence(recognized,'',null,stale).syllables,[null,null]);
});
test('a new call clears any transcript from the previous call',()=>{
 assert.match(core,/callConnected=true;callSpeechLast='';/);
 assert.match(core,/hangup:\(\)=>\{[^\n]*callSpeechLast='';[^\n]*callConnected=false/);
});

test('actual response renderer keeps the learner phrase and never draws another answer under it',()=>{
 const f=ui.slice(ui.indexOf(' function renderFirstLessonToneComparison('),ui.indexOf(' function renderTone('));
 const element=(tag,text='')=>({tag,textContent:text,attrs:{},children:[],dataset:{},style:{setProperty(){}},setAttribute(k,v){this.attrs[k]=v;},append(...xs){this.children.push(...xs)},replaceChildren(){this.children=[]}});
 const tonePanel=element('root'), detail=element('detail');
 const el=(tag,cls,txt)=>Object.assign(element(tag,txt),{cls});
 const walk=node=>[node,...node.children.flatMap(walk)];
 const run=new Function('tonePanel','toneDetailBody','el','document','selectLessonVoiceEvidence','replyKey','comparisonTarget','callToneGuide','guidedHsk1HintsFor','classicHintsFor','renderPitch', 'let lastVerifiedGuide=null,toneKey="";'+f+'\nreturn renderFirstLessonToneComparison;')(
  tonePanel,detail,el,{createElementNS:(_,tag)=>element(tag)},evidence,normalize,k=>normalize(k)==='学生'?tidy:normalize(k)==='很好'?stale:null,()=>[0,1,2,1,0],()=>[],()=>[],()=>element('raw'));
 run({...recognized,pitch:[[0,0],[.2,1],[.4,2]]},'很好！','学生',true);
 let nodes=walk(tonePanel);
 assert(nodes.some(x=>x.textContent==='Последний ответ · 学生'));
 assert.equal(nodes.filter(x=>x.attrs.class==='pgc-tone-compare-voice').length,2);
 run({...recognized,phrase:'很好',pitch:[[0,0],[.2,1],[.4,2]]},'很好！','学生',false);
 nodes=walk(tonePanel);
 assert(nodes.some(x=>x.textContent==='Последний ответ · 学生'));
 assert.equal(nodes.filter(x=>x.attrs.class==='pgc-tone-compare-voice').length,0);
});
