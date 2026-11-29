import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {lookupApprovedPandaVoice,voiceNorm} from '../assets/panda-approved-voice-registry-v516.mjs';
import '../assets/panda-street-voice-v20261125.js';
const manifest=JSON.parse(fs.readFileSync('assets/panda-ai-voice-20261129/manifest.json'));
const pack=JSON.parse(fs.readFileSync('assets/offline-pack.json'));
test('37 exact learner replay clips, hashes and voice separation',()=>{
 assert.equal(manifest.clips.length,37);
 assert.equal(new Set(manifest.clips.map(x=>voiceNorm(x.zh))).size,37);
 for(const x of manifest.clips){
  const b=fs.readFileSync(x.src);assert.equal(b.length,x.bytes);
  assert.equal(createHash('sha256').update(b).digest('hex'),x.sha256);
  assert.equal(lookupApprovedPandaVoice(x.zh)?.src,x.src,x.zh);
  assert(pack.files.includes(x.src),x.src);
  assert(!globalThis.PandaStreetVoiceV20261125.lookup(x.zh,'male')?.src.includes('panda-ai-voice-20261129'));
 }
 assert.equal(lookupApprovedPandaVoice('非常好')?.src,'./assets/panda-ai-voice-20261129/PA-20261129-001.mp3');
 assert.equal(lookupApprovedPandaVoice('我想看电影')?.src,'./assets/panda-ai-voice-20261129/PA-20261129-002.mp3');
 assert.equal(lookupApprovedPandaVoice('太好了！')?.src,'./assets/panda-ai-voice-20261128/PA-20261128-004.mp3');
 assert.equal(lookupApprovedPandaVoice('你想看什么电影？')?.src,'./assets/panda-ai-voice-20261128/PA-20261128-034.mp3');
 assert.equal(lookupApprovedPandaVoice('没有录过的测试句子。'),null);
});
