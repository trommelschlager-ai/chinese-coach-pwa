import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

test('HSK1 isolated accuracy call uses flushed lossless transport', () => {
  const core = read('assets/panda-hsk1-iflytek-accuracy-core-dec13.mjs');
  const transport = read('assets/panda-iflytek-accuracy-transport-dec13.mjs');

  assert.match(core, /from '\.\/panda-iflytek-accuracy-transport-dec13\.mjs\?v=1'/);
  assert.doesNotMatch(core, /from '\.\/panda-iflytek-pilot-transport\.mjs/);
  for (const name of ['recordCloudPcm', 'cloudPilotTranscript', 'checkCloudPilot']) {
    assert.match(transport, new RegExp('export (?:async )?function ' + name + '\\('));
  }
  assert.match(transport, /this\.port\.postMessage\(\{done:true\}\)/);
  assert.match(transport, /node\.port\.postMessage\('flush'\)/);
  assert.match(transport, /asrUploadSamples\(r\.samples,r\.sampleRate\)/);
});

test('HSK1 isolated accuracy entry loads new core version consistently', () => {
  const html = read('panda-go-hsk1-iflytek-accuracy-dec13.html');
  const newVersion = 'panda-hsk1-iflytek-accuracy-core-dec13.mjs?v=4';
  assert.equal(html.split(newVersion).length - 1, 2);
  assert.doesNotMatch(html, /accuracy-core-dec13\.mjs\?v=3/);
});
