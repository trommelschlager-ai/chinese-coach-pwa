import {test} from 'node:test';import assert from 'node:assert/strict';import {rows,matchRecording} from '../assets/panda-review-audio-manifest.mjs';
test('three different recording names map to the correct phrases',()=>{for(const r of rows)assert.equal(matchRecording(r.id+'.MP3').zh,r.zh);assert.equal(new Set(rows.map(r=>r.id)).size,3);assert.equal(matchRecording('street-shufa-01.mp3'),null);});
