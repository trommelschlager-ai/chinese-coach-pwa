import {test} from 'node:test';
import assert from 'node:assert/strict';
import {liveDOM} from './panda-live-dom-fixture.mjs';
import {createSpeechGate} from '../assets/panda-ai-beginner-speech-v1.mjs';
import {travelEndSilenceMs,isTravelVoiceAnswer} from '../assets/panda-travel-voice-v1.mjs';

test('a realistic mid-sentence pause does not stop a learner’s travel answer',()=>{
 const oldGate=createSpeechGate(.007,1100),gate=createSpeechGate(.007,travelEndSilenceMs);
 for(const g of [oldGate,gate]){g.update(.035,50);g.update(.035,100);}
 assert.equal(oldGate.update(.001,1500),true);
 assert.equal(gate.update(.001,1500),false);
 gate.update(.035,1550);
 assert.equal(gate.update(.001,3600),true);
});

test('travel phrases tolerate real wording, not unrelated speech or incomplete negation',()=>{
 for(const s of ['我以前去过上海','我还没去过上海','我從來沒去過上海','没有','去过，我去过上海'])assert.ok(isTravelVoiceAnswer(s),s);
 for(const s of ['我没','去过，我没去过上海','我没去过北京','今天很冷','我去年去了上海','我以前没有去'])assert.equal(isTravelVoiceAnswer(s),false,s);
});

test('an unmatched final browser transcript stays a draft and never becomes a grammar error',async()=>{
 const f=await liveDOM(1,{active:true,params:'call=1&from=hsk1-course&scene=travel&lessonFlow=travel'});
 try{
  const b=f.w.PandaApprovedBridge337;
  b.callPilot.accept();
  b.mic();f.el('speech-allow').click();
  for(let i=0;i<40&&!f.sessions.length;i++)await new Promise(r=>setTimeout(r,10));
  f.sessions.at(-1).emit('我没去过伤害',.76);
  assert.equal(b.snapshot().current.hanzi,'你去过上海吗？');
  assert.equal(b.snapshot().grammarPractice.finished,false);
  assert.equal(b.snapshot().history.some(e=>e.who==='you'),false);
  assert.equal(b.callPilot.speechDraft().text,'我没去过伤害');
  assert.match(b.snapshot().status,/проверь/i);
  b.send('我还没去过上海');
  assert.equal(b.snapshot().grammarPractice.finished,true);
 }finally{f.close();}
});

test('a new misheard travel attempt clears grammar feedback from the previous answer',async()=>{
 const f=await liveDOM(1,{active:true,params:'call=1&from=hsk1-course&scene=travel&lessonFlow=travel'});
 try{
  const b=f.w.PandaApprovedBridge337;b.callPilot.accept();
  b.send('没有去');
  assert.match(b.snapshot().current.ru,/добавь 过/);
  b.mic();f.el('speech-allow').click();
  for(let i=0;i<40&&!f.sessions.length;i++)await new Promise(r=>setTimeout(r,10));
  f.sessions.at(-1).emit('美元',.92);
  assert.equal(b.snapshot().current.ru,'Ты бывал в Шанхае?');
  assert.equal(b.callPilot.speechLast(),'美元');
  assert.equal(b.snapshot().grammarPractice.finished,false);
  assert.deepEqual(b.snapshot().history.filter(e=>e.who==='you').map(e=>e.hanzi),['没有去']);
 }finally{f.close();}
});
