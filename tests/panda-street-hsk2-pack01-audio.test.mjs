import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import '../assets/panda-street-voice-v20261125.js';

const root = new URL('../', import.meta.url);
const base = './assets/panda-street-audio/hsk2-pack01-20261202/';
const batch = 'hsk2-pack01-20261202';
const registrySource = readFileSync(new URL('../assets/panda-street-voice-v20261125.js', import.meta.url), 'utf8');
const match = registrySource.match(/\/\* street-audio-batches \*\/([\s\S]*?)\/\* end street-audio-batches \*\//);
const batches = JSON.parse(match[1]);
const clips = batches[batch].clips;
const voice = globalThis.PandaStreetVoiceV20261125;

test('all approved HSK2 clips resolve to byte-exact male recordings', () => {
  const manifest = JSON.parse(readFileSync(new URL(`../assets/panda-street-audio/${batch}/manifest.json`, import.meta.url), 'utf8'));
  assert.equal(clips.length, 15);
  assert.equal(manifest.length, 15);

  for (const row of manifest) {
    const clip = clips.find(item => item.file === row.file);
    assert.ok(clip, `missing registry entry for ${row.file}`);
    assert.equal(clip.hanzi, row.text);
    assert.equal(clip.role, 'male');
    assert.equal(clip.sourceStartMs, row.start_ms);
    assert.equal(clip.sourceEndMs, row.end_ms);
    assert.equal(clip.sourceReview, 'native-reviewed; owner-approved');
    assert.ok(clip.src.startsWith(base));
    assert.equal(voice.lookup(row.text, 'male')?.src, clip.src);
    assert.equal(voice.lookup(row.text, 'female'), null);

    const bytes = readFileSync(new URL(`../${clip.src}`, import.meta.url));
    assert.equal(bytes.length, clip.bytes, row.file);
    assert.equal(createHash('sha256').update(bytes).digest('hex'), clip.sha256, row.file);
  }
});

test('Street AI playback and offline caches include all approved clips', () => {
  const page = readFileSync(new URL('../panda-street-ai-preview.html', import.meta.url), 'utf8');
  const worker = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  const offline = JSON.parse(readFileSync(new URL('../assets/offline-pack.json', import.meta.url), 'utf8'));

  assert.match(page, /PandaStreetVoiceV20261125\?\.lookup\(text,'male'\)/);
  assert.match(page, /el\('hear'\)\.onclick=\(\)=>speak\(d\.zh\)/);
  for (const clip of clips) {
    assert.ok(worker.includes(`"${clip.src}"`), `service worker missing ${clip.file}`);
    assert.ok(offline.files.includes(clip.src), `offline pack missing ${clip.file}`);
  }
});
