import {liveDOM} from './panda-live-dom-fixture.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {JSDOM} from 'jsdom';
import {PILOT_LINES,REPLIES,NEW_WORDS,verifyPilotAnswer} from '../assets/panda-voice-pilot-engine.mjs';
import {PILOT_AUDIO,lookupPilotAudio} from '../assets/panda-live-audio.mjs';
import {ENVELOPES} from '../assets/panda-live-envelope.mjs';
import {CONVERSATIONS,missingConversationAudio} from '../assets/panda-live-lessons.mjs';
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
test('Chinese sentence checking, punctuation and branch selection',()=>{
 for(const text of ['你好！','nǐ hǎo','ní hǎo','ni3hao3'])assert(verifyPilotAnswer(0,text).ok,text);
 for(const text of ['我很好','wǒ hěn hǎo','wo3hen3hao3'])assert.equal(verifyPilotAnswer(1,text).branch,'short');
 for(const text of ['我很好，你呢？','wǒ hěn hǎo nǐ ne','wo3hen3hao3ni3ne5'])assert.equal(verifyPilotAnswer(1,text).branch,'asked-back');
 for(const text of ['你好','我很好吗','我也你好','我很','你好我很好','很好'])assert(!verifyPilotAnswer(1,text).ok,text);
 assert(!verifyPilotAnswer(0,'我很好').ok);assert(!verifyPilotAnswer(0,'').ok);assert(!verifyPilotAnswer(9,'你好').ok);
 assert.equal(NEW_WORDS.length,5);
 assert.equal(CONVERSATIONS.length,7);
 assert.deepEqual(missingConversationAudio(CONVERSATIONS[0],key=>key==='你好'?'hello.mp3':null),['你好吗？','我也很好，谢谢！','很好！']);
 assert.deepEqual(missingConversationAudio(CONVERSATIONS[0],lookupPilotAudio),[]);
 const recorded=Object.entries(PILOT_AUDIO);
 assert.equal(recorded.length,34,'Keep the approved 33 clips plus the recovered user job-question MP3');
 assert.match(PILOT_AUDIO['你做什么工作']||'',/20261114-job-question-v343\.mp3$/);
 const newBatch=recorded.filter(([,file])=>file.startsWith('./assets/panda-live-voice-bridge-v307/'));
 assert.equal(newBatch.length,10,'Do not remove original course voices while adding B01–B10');
 for(const [phrase,file] of recorded){
  const path=new URL('../'+file,import.meta.url);
  const data=fs.readFileSync(path);
  assert(data.length>3000,phrase);
  if(file.includes('panda-live-voice-bridge-v307/')){
   assert(data[0]===255&&(data[1]&0xe0)===0xe0,'Bridge clip must be original frame-aligned MPEG: '+phrase);
  }else if(file.includes('hsk2-user-voice/20261114-job-question-v343.mp3')){
   assert.equal(phrase,'你做什么工作','Only the verified uploaded job question may use this source without a legacy envelope');
  }else assert(ENVELOPES[file]?.levels.length>10,'Original clip envelope must remain: '+phrase);
 }
 assert.equal(lookupPilotAudio('你好！'),PILOT_AUDIO['你好']);
 assert.equal(lookupPilotAudio('未知'),null);
 assert(CONVERSATIONS.slice(1).every(x=>x.status==='pilot-audio-complete-device-test-pending'));
});
test('microphone consent, audio lifecycle, retries, cancellation and branches',async()=>{
 const f=await liveDOM(),{el,sessions,clips,send}=f,pose=()=>el('character').dataset.state;
 try{
  el('hear').click();assert.equal(pose(),'idle');clips.at(-1).playing();assert.equal(pose(),'talking');clips.at(-1).onwaiting();assert.equal(pose(),'idle');clips.at(-1).playing();clips.at(-1).onended();assert.equal(pose(),'idle');
  el('mic').click();assert(el('speech-dialog').open);assert.equal(sessions.length,0);el('speech-allow').click();assert.equal(sessions.at(-1).lang,'zh-CN');assert.equal(pose(),'listening');
  const stale=sessions.at(-1).onresult;sessions.at(-1).emit('我很好');assert.equal(pose(),'retry');el('reset').click();assert.equal(el('phrase').textContent,'中午好！');stale({results:[[{transcript:'你好'}]]});assert.equal(el('step').textContent,'1 из 2');
  el('mic').click();sessions.at(-1).emit('你好');assert.equal(el('phrase').textContent,'你好吗？');el('mic').click();sessions.at(-1).emit('我很好，你呢？');assert.equal(el('phrase').textContent,REPLIES['asked-back'].hanzi);assert(clips.at(-1).src.endsWith('me-too-thanks.mp3'));
  clips.at(-1).onerror();assert(el('status').textContent.includes('Запись'));el('reset').click();
  for(const error of ['not-allowed','network','audio-capture','service-not-allowed','language-not-supported','no-speech']){el('mic').click();sessions.at(-1).fail(error);assert.equal(pose(),'idle');assert.equal(el('mic').getAttribute('aria-pressed'),'false');assert(el('status').textContent)}
  send('你好');send('我很好');assert.equal(el('phrase').textContent,'很好！');assert(clips.at(-1).src.endsWith('good.mp3'));
  el('reset').click();el('mic').click();const prior=sessions.at(-1);el('reset').click();prior.emit('你好');assert.equal(el('step').textContent,'1 из 2');
 }finally{f.close()}
});
test('unsupported speech engine leaves the text field immediately usable',async()=>{
 const f=await liveDOM(1,{speech:false});try{f.el('mic').click();assert(f.el('status').textContent.includes('недоступно'));assert(!f.el('message').disabled);f.send('你好');assert.equal(f.el('phrase').textContent,'你好吗？')}finally{f.close()}
});

test('active Android microphone: one pre-audio network retry; cancel on new user action',async()=>{
 const f=await liveDOM(null,{active:true});const {el,sessions}=f;
 const wait=()=>new Promise(resolve=>setTimeout(resolve,450));
 try{
  el('mic').click();el('speech-allow').click();assert.equal(sessions.length,1);
  sessions[0].fail('network');await wait();assert.equal(sessions.length,2);
  sessions[1].fail('network');await wait();assert.equal(sessions.length,2);
  assert.match(el('status').textContent,/служба распознавания|Служба распознавания/);
  el('mic').click();assert.equal(sessions.length,3);
  sessions[2].onaudiostart?.();sessions[2].fail('network');await wait();assert.equal(sessions.length,3);
  el('mic').click();sessions[3].fail('network');f.send('你好');await wait();assert.equal(sessions.length,4);
 }finally{f.close()}
});
