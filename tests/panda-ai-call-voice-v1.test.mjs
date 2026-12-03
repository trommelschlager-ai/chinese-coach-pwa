import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {REACTIONS,selectCallReaction} from '../assets/panda-ai-call-reactions-v1.mjs';
import {createCallVoicePlayer} from '../assets/panda-ai-call-voice-v1.mjs';

test('all 15 original MP3s match the exact uploaded hashes; 14 are pilot-only',()=>{
 const rows=REACTIONS.filter(r=>r.sha256);
 assert.equal(rows.length,15);
 assert.equal(rows.filter(r=>r.pilotEligible).length,14);
 for(const r of rows){
  const b=readFileSync(new URL('../'+r.src,import.meta.url));
  assert.equal(b.length,r.bytes,r.id);
  assert.equal(createHash('sha256').update(b).digest('hex'),r.sha256,r.id);
  assert.equal(r.approved,false);
 }
 assert.equal(rows.find(r=>r.id==='en-question').pilotEligible,false);
});
const event={mode:'classic',level:1,kind:'correct',confirmed:true};
test('explicit pilot selector keeps classic and Street isolated',()=>{
 assert.equal(selectCallReaction(event,null,{pilot:true}).id,'praise');
 assert.equal(selectCallReaction(event).id,'good');
 assert.equal(selectCallReaction({...event,mode:'street'},null,{pilot:true}),null);
 assert.equal(selectCallReaction({...event,confirmed:false},null,{pilot:true}),null);
 assert.equal(selectCallReaction({...event,kind:'clarify'},null,{pilot:true}).id,'ah-question');
});
function harness({reaction=()=>({id:'praise',src:'r.mp3',zh:'太棒了！',pinyin:'Tài bàng le!',ru:'Отлично!'})}={}){
 const audio=[],states=[],captions=[];let mic=0;
 const p=createCallVoicePlayer({
 resolveLine:t=>t==='question'?{src:'q.mp3'}:null,
 chooseReaction:reaction,
 stopMic:()=>mic++,onState:s=>states.push(s),onUtterance:s=>captions.push(s),
 audioFactory:src=>{const a={src,playbackRate:1,paused:false,play(){return Promise.resolve()},pause(){this.paused=true}};audio.push(a);return a;}
 });
 return {p,audio,states,captions,mic:()=>mic};
}
test('reaction and exact question play sequentially; microphone stops first',async()=>{
 const h=harness();const done=h.p.playTurn({event,line:'question'});
 assert.equal(h.mic(),1);assert.equal(h.audio.length,1);assert.equal(h.audio[0].src,'r.mp3');
 h.audio[0].onplaying();assert.equal(h.captions.at(-1).hanzi,'太棒了！');
 h.audio[0].onended();await Promise.resolve();
 assert.equal(h.audio.length,2);assert.equal(h.audio[1].src,'q.mp3');assert.ok(h.audio[0].paused);
 h.audio[1].onplaying();assert.equal(h.captions.at(-1).hanzi,'question');
 h.audio[1].onended();assert.equal((await done).status,'played');assert.equal(h.captions.at(-1),null);
 assert.ok(h.audio.every(a=>a.playbackRate===.8));assert.equal(h.p.isBusy(),false);
});
test('speaker mute state applies to the playing clip and persists for the next one',async()=>{
 const h=harness();const done=h.p.playTurn({event,line:'question'});assert.equal(h.audio[0].muted,false);
 assert.equal(h.p.setMuted(true),true);assert.equal(h.audio[0].muted,true);
 h.audio[0].onended();await Promise.resolve();assert.equal(h.audio[1].muted,true);h.audio[1].onended();await done;
 assert.equal(h.p.isMuted(),true);assert.equal(h.p.setMuted(false),false);
});
test('hangup cancels remaining question and never resumes',async()=>{
 const h=harness();const done=h.p.playTurn({event,line:'question'});h.p.cancel();
 assert.equal((await done).status,'cancelled');assert.equal(h.audio.length,1);assert.equal(h.p.isBusy(),false);
});
test('reaction error does not block approved question',async()=>{
 const h=harness();const done=h.p.playTurn({event,line:'question'});h.audio[0].onerror();await Promise.resolve();
 assert.equal(h.audio.length,2);h.audio[1].onended();assert.equal((await done).status,'played');
});
test('unrecorded text has no synthetic fallback',async()=>{
 const h=harness({reaction:()=>null});assert.equal((await h.p.playTurn({event,line:'unknown'})).status,'missing-line');assert.equal(h.audio.length,0);
});
