import test from 'node:test';
import assert from 'node:assert/strict';
import {createStreetCall,STREET_CALL_TURNS} from '../assets/panda-street-call-pilot-v1.mjs';
import '../assets/panda-street-voice-v20261125.js';
test('all prompts and spoken model examples have exact approved male clips',()=>{
 for(const t of STREET_CALL_TURNS){assert.equal(t.model.zh,t.audio);for(const zh of [t.prompt.zh,t.audio])assert.ok(globalThis.PandaStreetVoiceV20261125.lookup(zh,'male'),zh);}
});
test('declining a call cannot grant lesson completion',()=>{const c=createStreetCall();c.end();assert.equal(c.answer('挺好的').kind,'inactive');assert.equal(c.snapshot().state,'ended');});
test('uncertainty and unknown speech do not advance a call; retries work',()=>{const c=createStreetCall();c.accept();assert.equal(c.answer('挺好的',{fromSpeech:true,confidence:.3}).kind,'uncertain');assert.equal(c.answer('我要一碗面').kind,'retry');assert.equal(c.snapshot().index,0);assert.equal(c.answer('我最近挺好的',{fromSpeech:true,confidence:.9}).kind,'next');assert.equal(c.answer('我有点忙',{fromSpeech:true,confidence:.9}).kind,'next');assert.equal(c.answer('回头聊',{fromSpeech:true,confidence:.9}).kind,'complete');assert.equal(c.snapshot().voiceTurns,3);});
test('typed practice is not counted as spoken and never unlocks a lesson',()=>{const c=createStreetCall();c.accept();c.answer('还行吧');c.answer('没啥');c.answer('拜拜');assert.equal(c.snapshot().state,'complete');assert.equal(c.snapshot().voiceTurns,0);});

test('voice repeat, slow and normal are help requests, not answers',()=>{
 const c=createStreetCall();c.accept();assert.equal(c.answer('你能说慢一点儿吗？',{fromSpeech:true,confidence:.95}).help,'slow');
 assert.equal(c.snapshot().speed,.8);assert.equal(c.snapshot().index,0);assert.equal(c.snapshot().voiceTurns,0);
 assert.equal(c.answer('请再说一遍。').help,'repeat');assert.equal(c.snapshot().speed,.8);
 assert.equal(c.answer('恢复正常速度').help,'normal');assert.equal(c.snapshot().speed,1);
});
test('short work or study fragment prompts a full answer without changing meaning',()=>{
 const c=createStreetCall();c.accept();c.answer('还行吧');const r=c.answer('工作');
 assert.equal(r.kind,'retry');assert.equal(r.example.zh,'我在工作。');assert.equal(r.index,1);
 assert.equal(c.answer('学习').example.zh,'我在学习。');assert.equal(c.answer('我在学习').kind,'next');
});
test('shared assessment helps feedback but never bypasses topical gate',()=>{
 const seen=[];const c=createStreetCall({assessReply:(raw,prompt)=>{seen.push([raw,prompt.zh]);return {known:true,learner:{zh:raw},correction:{zh:'挺好的！',py:'Tǐng hǎo de!',ru:'Хорошо!'}}}});
 c.accept();assert.equal(c.answer('我要一碗面').kind,'retry');assert.equal(c.snapshot().index,0);
 assert.equal(c.answer('挺好的').kind,'next');assert.equal(seen.length,2);
});

test('real shared grammar assessment does not change chat state or write learner memory',async()=>{
 const {createStreetBrain}=await import('../assets/panda-street-shared-brain-v1.mjs');
 let writes=0;const storage={getItem:()=>null,setItem:()=>{writes++},removeItem:()=>{writes++}};
 const brain=createStreetBrain({storage});const before=brain.getState(),baseline=writes;
 const result=brain.assessPracticeReply('我很好。',{zh:'最近怎么样？'});
 assert.equal(result.toneVerified,false);
 assert.deepEqual(brain.getState(),before);assert.equal(writes,baseline);
 const c=createStreetCall({assessReply:brain.assessPracticeReply});c.accept();
 assert.equal(c.answer('我很好。').kind,'next');assert.deepEqual(brain.getState(),before);assert.equal(writes,baseline);
});
