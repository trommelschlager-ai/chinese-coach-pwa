import test from 'node:test';
import assert from 'node:assert/strict';
import {HSK2_TOPICS} from '../assets/panda-hsk2-brain-data-v1.mjs';
import {liveDOM} from './panda-live-dom-fixture.mjs';

for (const topic of HSK2_TOPICS) {
  test('Direct entry starts with a question: '+topic.name, async () => {
    const f=await liveDOM(null,{active:true,params:'topic='+(topic.id-100)});
    try {
      const expected=topic.questions.find(q=>/[？?]\s*$/.test(q.q))||topic.questions[0];
      const snap=f.w.PandaApprovedBridge337.snapshot();
      assert.equal(snap.current.hanzi,expected.q);
      assert.equal(snap.history.length,1);
      assert.equal(snap.history[0].hanzi,expected.q);
    } finally {f.close()}
  });
}
for (const params of ['topic=1&from=hsk2-about-me','lesson=1&from=hsk2-about-me']) {
  test('About Me opens directly, including legacy lesson link: '+params, async () => {
    const f=await liveDOM(null,{active:true,params});
    try {
      const bridge=f.w.PandaApprovedBridge337;
      assert.equal(bridge.snapshot().current.hanzi,'你来自哪里？');
      assert.equal(bridge.snapshot().history[0].hanzi,'你来自哪里？');
      assert.ok(f.clips.some(a=>a.src.includes('about13.mp3')),'Expected exact recorded question');
      f.send('我来自俄罗斯。');
      assert.equal(bridge.snapshot().current.hanzi,'你现在住在哪里？');
    } finally {f.close()}
  });
}
test('General Panda AI entry retains greeting', async () => {
  const f=await liveDOM(null,{active:true});
  try {assert.equal(f.w.PandaApprovedBridge337.snapshot().history[0].hanzi,'你好！')}
  finally {f.close()}
});

test('About Me expands an origin fragment and waits before the next question', async () => {
  const f=await liveDOM(null,{active:true,params:'topic=1&from=hsk2-about-me'});
  try {
    const bridge=f.w.PandaApprovedBridge337;
    f.send('俄罗斯');
    assert.equal(bridge.snapshot().current.hanzi,'我来自俄罗斯。');
    assert.equal(bridge.snapshot().awaitingFullAnswer,true);
    f.send('俄罗斯');
    assert.equal(bridge.snapshot().awaitingFullAnswer,true);
    f.send('我来自俄罗斯。');
    assert.equal(bridge.snapshot().current.hanzi,'你现在住在哪里？');
    assert.equal(bridge.snapshot().awaitingFullAnswer,false);
  } finally {f.close()}
});
