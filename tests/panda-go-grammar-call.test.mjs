import {test} from 'node:test';
import assert from 'node:assert/strict';
import {liveDOM} from './panda-live-dom-fixture.mjs';
import {callToneTarget} from '../assets/panda-ai-call-tone-targets-v1.mjs';

test('Panda Grammar practices a real question inside a connected call and resumes the original exercise',async()=>{
 const f=await liveDOM(1,{active:true,params:'call=1&from=hsk1-course'});
 try{
  const b=f.w.PandaApprovedBridge337,call=b.callPilot,original=()=>b.snapshot().current.hanzi;
  assert.equal(b.startGrammarDialogue('both'),false,'no practice before connecting');
  globalThis.MutationObserver=f.w.MutationObserver;
  globalThis.getComputedStyle=f.w.getComputedStyle.bind(f.w);
  if(!('innerText' in f.w.HTMLElement.prototype))Object.defineProperty(f.w.HTMLElement.prototype,'innerText',{get(){return this.textContent;}});
  globalThis.ResizeObserver=class {observe(){} disconnect(){}};
  await import('../assets/panda-ai-call-pilot-v1.mjs?grammar-ui-test');
  const root=f.el('pg-classic-call');
  root.querySelector('.pgc-answer').click();
  for(let i=0;i<150&&!call.snapshot().connected;i++)await new Promise(r=>setTimeout(r,15));
  assert.equal(call.snapshot().connected,true);
  call.skipIntro();
  await new Promise(r=>setTimeout(r,270));
  const before=original(), progress=f.w.localStorage.getItem('pg-panda-voice-pilot-v1-last');
  root.querySelector('.pgc-settings').click();
  const menu=root.querySelector('.pgc-grammar-menu');
  assert.ok(menu?.isConnected);
  menu.click();
  const dialog=f.el('panda-go-grammar-coach');
  const click=name=>{const button=[...dialog.querySelectorAll('button')].find(e=>e.textContent===name);assert.ok(button,name);button.click();};
  click('Уроки по грамматике');click('Открыть урок 又…又…');click('К примерам');click('К разговору');click('Поговорить с Пандой');
  assert.equal(dialog.open,false);
  assert.equal(original(),'这件衣服怎么样？');
  assert.ok(f.clips.some(c=>c.src.endsWith('/hsk2-lesson8-voice/l8_23.mp3')));
  b.send('又好看舒服');
  assert.equal(original(),'这件衣服怎么样？');
  assert.match(b.snapshot().current.ru,/перед каждым качеством/);
  assert.equal(b.snapshot().grammarPractice.finished,false);
  b.mic();f.el('speech-allow').click();
  for(let i=0;i<30&&!f.sessions.length;i++)await new Promise(r=>setTimeout(r,10));
  assert.ok(f.sessions.length);
  f.sessions.at(-1).emit('又好看又舒服',.96);
  assert.equal(b.snapshot().grammarPractice.finished,true);
  assert.equal(b.snapshot().speechSignal.toneVerified,false);
  assert.equal(call.snapshot().connected,true);
  assert.equal(call.restartLesson(),false);
  await new Promise(r=>setTimeout(r,270));
  const exit=[...root.querySelectorAll('button')].find(x=>x.textContent==='Вернуться к звонку');
  assert.equal(exit.hidden,false);
  exit.click();
  assert.equal(original(),before);
  assert.equal(call.snapshot().connected,true);
  assert.equal(f.w.localStorage.getItem('pg-panda-voice-pilot-v1-last'),progress);
 }finally{f.close();}
});

test('grammar model has reviewed fourth tones at both 又 and no tone score from text',()=>{
 const row=callToneTarget('又好看又舒服');
 assert.deepEqual(row.syllables.map(s=>s.expected),[4,3,4,4,1,0]);
});

test('mini lessons reuse the approved portrait and exact course clips, without routing synthesis off device',async()=>{
 const f=await liveDOM(null,{active:true});
 try{
  const b=f.w.PandaApprovedBridge337;b.send('Грамматика');
  const dialog=f.el('panda-go-grammar-coach');
  const click=name=>[...dialog.querySelectorAll('button')].find(x=>x.textContent===name).click();
  click('Уроки по грамматике');click('Открыть урок 有 / 没有');
  assert.equal(dialog.querySelector('img.pga-portrait').getAttribute('src'),'./assets/panda-ai-call-portrait-20261207.webp');
  click('К примерам');assert.deepEqual([...dialog.querySelectorAll('audio')].map(x=>x.getAttribute('src')),['./assets/panda-live-voice-v3/p12.mp3','./assets/panda-voice-clips-v411/p162.mp3']);
  click('Назад');click('К урокам');click('Открыть урок 又…又…');click('К примерам');
  const spoken=[];
  const network={lang:'zh-CN',localService:false},local={lang:'zh-CN',localService:true};
  f.w.SpeechSynthesisUtterance=class{constructor(text){this.text=text}};
  let voices=[network];
  f.w.speechSynthesis={getVoices:()=>voices,speak:x=>spoken.push(x),cancel(){}};
  click('Послушать пример');assert.equal(spoken.length,0);
  assert.match(dialog.textContent,/Нет установленного китайского голоса/);
  voices=[network,local];click('Послушать пример');
  assert.deepEqual(spoken.map(x=>[x.text,x.voice]),[['这个包又便宜又好看。',local]]);
 }finally{f.close();}
});
