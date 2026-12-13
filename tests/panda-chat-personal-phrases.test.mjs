import test from 'node:test';
import assert from 'node:assert/strict';
import * as live from '../assets/panda-chat-personal-phrases-v1.mjs';

test('feature flag applies only to standalone chat',()=>{
 const url=(query,path='/chinese-coach-pwa/panda-voice-pilot.html')=>({search:query,pathname:path});
 assert.equal(live.isPandaPersonalPhraseChat(url('?phraseMemory=1&iat=1')),true);
 for(const other of ['','?phraseMemory=1&call=1','?phraseMemory=1&from=lesson','?phraseMemory=1&lesson=1','?phraseMemory=1&scenario=hsk2-my-day','?phraseMemory=1&practice=day','?phraseMemory=1&topic=2','?phraseMemory=1&garden=0'])
  assert.equal(live.isPandaPersonalPhraseChat(url(other)),false,other);
 assert.equal(live.isPandaPersonalPhraseChat(url('?phraseMemory=1','/other.html')),false);
});

test('edited transcript only writes upon explicit confirmation',async()=>{
 const calls=[], store={stagePersonalPhrase(input){calls.push(input);return Promise.resolve({status:'personal-phrase'});}};
 await assert.rejects(live.saveConfirmedPandaPhrase('我想血中文',{store,owner:'device-test-owner',confirmed:false}),/CONFIRMATION_REQUIRED/);
 await assert.rejects(live.saveConfirmedPandaPhrase(' ',{store,owner:'device-test-owner',confirmed:true}),/китайскую фразу/);
 assert.deepEqual(calls,[]);
 await live.saveConfirmedPandaPhrase(' 我想学中文。 ',{store,owner:'device-test-owner',confirmed:true});
 assert.deepEqual(calls,[{ownerId:'device-test-owner',trigger:'我想学中文。',consent:true}]);
});

test('unknown phrase draft is tied to the latest submitted learner turn',()=>{
 const before={who:'you',hanzi:'我对书法感兴趣。',analysis:{known:false}};
 const panda={who:'panda',hanzi:'你能说得简单一点吗？'};
 assert.equal(live.latestPandaPhraseDraft([before,panda]),before);
 assert.equal(live.latestPandaPhraseDraft([before,panda,{who:'you',hanzi:'你好',analysis:{known:true}}]),null);
 assert.equal(live.latestPandaPhraseDraft([{...before,confidence:0.5},panda])?.hanzi,before.hanzi);
 assert.equal(live.latestPandaPhraseDraft([{...before,hanzi:'<b>你好</b>'},panda]),null);
});

test('meaning fallback differentiates learning and visiting, does not guess unsupported text',()=>{
 assert.equal(live.replyToExtendedPandaPhrase('我对中国历史感兴趣。')?.hanzi,'你想了解什么？');
 assert.equal(live.replyToExtendedPandaPhrase('我打算去西安。')?.hanzi,'你打算什么时候去？');
 for(const text of ['我不打算去西安。','我打算去西安吗？','我不知道为什么','我对历史感兴趣吗？','我打算去西安然后去北京。'])
  assert.equal(live.replyToExtendedPandaPhrase(text),null,text);
});

test('a single Chinese word can be confirmed and saved',async()=>{
 const store={stagePersonalPhrase(input){return Promise.resolve(input.trigger);}};
 assert.equal(await live.saveConfirmedPandaPhrase('鲲',{store,owner:'device-test-owner',confirmed:true}),'鲲');
 assert.equal(live.latestPandaPhraseDraft([{who:'you',hanzi:'鲲',analysis:{known:false}}])?.hanzi,'鲲');
});
