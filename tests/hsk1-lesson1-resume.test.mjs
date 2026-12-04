import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const source = readFileSync(new URL('../assets/hsk1-first-v189.js', import.meta.url), 'utf8');
const start = source.indexOf(' let step=0,');
const end = source.indexOf(' const esc=', start);
assert.ok(start >= 0 && end > start, 'Progress restoration block must be available');
const restoration = source.slice(start, end);

function restore(saved) {
  return JSON.parse(runInNewContext(restoration + '\nJSON.stringify({step,verified,listenPassed,order})', {
    localStorage: {getItem: () => JSON.stringify(saved)},
    PROGRESS_KEY: 'test',
    PREVIEW_KIND: null,
    FIRST4_PREVIEW: true
  }));
}
const current = {lessonVersion:295,pathVersion:516};
test('reload must not pass an unanswered constructor', () => {
  assert.deepEqual(restore({...current,step:10,verified:false,order:[]}), {step:10,verified:false,listenPassed:false,order:[]});
});
test('reload must not pass an incorrect sentence', () => {
  assert.equal(restore({...current,step:10,verified:false,order:[2,1,0]}).verified,false);
});
test('reload preserves an explicitly correct sentence', () => {
  assert.equal(restore({...current,step:10,verified:true,order:[0,1,2]}).verified,true);
});
test('completed students retain their progress', () => {
  assert.deepEqual(restore({...current,step:15,verified:true,listenPassed:true,order:[0,1,2]}), {step:15,verified:true,listenPassed:true,order:[0,1,2]});
});
