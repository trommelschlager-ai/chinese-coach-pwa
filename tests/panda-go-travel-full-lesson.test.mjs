import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {JSDOM} from 'jsdom';
import {liveDOM} from './panda-live-dom-fixture.mjs';
import {lookupPandaVoiceClip} from '../assets/panda-hsk2-preview-audio-v1.mjs';
test('travel lesson goes from approved listening to contrasting rules and then practice',async()=>{
 const read=path=>readFile(new URL('../'+path,import.meta.url),'utf8');
 const doc=new JSDOM(await read('panda-grammar-travel.html'),{url:'https://example.test/panda-grammar-travel.html',runScripts:'outside-only'});
 const w=doc.window,d=w.document;let clips=[];
 w.scrollTo=()=>{};
 w.Audio=class{constructor(src){this.src=src;clips.push(this)}play(){return Promise.resolve()}pause(){}};
 try{
  w.eval(await read('assets/panda-grammar-travel-v1.js'));
  const click=(s)=>{const button=d.querySelector(s);assert.ok(button,s);button.click();};
  const step=()=>d.querySelector('[data-stage]:not([hidden])').dataset.stage;
  assert.equal(step(),'listen');
  click('[data-play-dialogue]');assert.ok(clips[0].src.endsWith('/l6_22.mp3'));clips[0].onended();
  assert.ok(clips[1].src.endsWith('/l6_23.mp3'));
  assert.equal(lookupPandaVoiceClip('去过，我去过上海。').src,'./assets/hsk2-lesson6-voice/l6_23.mp3');
  click('[data-answer="when"]');assert.match(d.querySelector('[data-listen-feedback]').textContent,/время/);
  click('[data-answer="experience"]');assert.match(d.querySelector('[data-listen-feedback]').textContent,/опыте/);
  click('[data-go="rule"]');assert.equal(step(),'rule');
  assert.match(d.querySelector('[data-stage="rule"]').textContent,/我昨天去了上海/);
  assert.match(d.querySelector('[data-stage="rule"]').textContent,/我去过上海/);
  assert.equal(d.querySelector('[data-human-recording]').hidden,true);
  click('[data-answer="event"]');assert.match(d.querySelector('[data-rule-feedback]').textContent,/Верно/);
  click('[data-go="practice"]');assert.equal(step(),'practice');
  assert.match(d.querySelector('[data-start-call]').href,/scene=travel&lessonFlow=travel/);
 }finally{w.close()}
});
test('the call accepts affirmative and negative full replies heard in the lesson, without false tone scores',async()=>{
 for(const reply of ['去过，我去过上海。','没有，我没去过上海。']){
  const f=await liveDOM(1,{active:true,params:'call=1&from=hsk1-course&scene=travel&lessonFlow=travel'});
  try{
   const b=f.w.PandaApprovedBridge337;b.callPilot.accept();b.send('去过，我没去过上海。');
   assert.equal(b.snapshot().grammarPractice.finished,false);
   b.send(reply);assert.equal(b.snapshot().grammarPractice.finished,true);
   assert.equal(b.snapshot().history.findLast(x=>x.who==='you').analysis.toneVerified,false);
  }finally{f.close()}
 }
});
