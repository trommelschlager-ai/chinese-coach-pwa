import assert from 'node:assert/strict';
import test from 'node:test';
import {analyzeAlignedPrompt, analyzePrompt, comparePrompts, compareVerifiedPrompts} from '../assets/panda-tone-validator-v6.mjs';

const sampleRate = 16000;
const buffer = samples => ({sampleRate, getChannelData: () => samples});

function vowelTrack(sections) {
  const frames = new Float32Array(sampleRate);
  for (const [start, end, low, high] of sections) {
    let phase = 0;
    for (let i = Math.round(start * sampleRate); i < end * sampleRate; i++) {
      const t = (i / sampleRate - start) / (end - start);
      phase += 2 * Math.PI * (low + (high - low) * t) / sampleRate;
      frames[i] = .4 * Math.sin(phase) * Math.min(1, 20 * t, 20 * (1 - t));
    }
  }
  return buffer(frames);
}

test('splits a known two-syllable prompt in the gap and returns measured contours', () => {
  const source = vowelTrack([[.08, .38, 135, 185], [.48, .82, 185, 130]]);
  const result = analyzePrompt(source, ['来', '自']);
  assert.equal(result.status, 'candidate');
  assert.equal(result.grade, null);
  const [first, second] = result.syllables;
  assert.ok(first.end >= .36 && first.end <= .5);
  assert.equal(first.end, second.start);
  assert.ok(first.contour.levels.at(-1) > first.contour.levels[0]);
  assert.ok(second.contour.levels.at(-1) < second.contour.levels[0]);
  assert.equal(comparePrompts(result, result).syllables[0].distanceSemitones, 0);
  assert.equal(comparePrompts(result, analyzePrompt(source, ['现', '在'])).status, 'incomparable');
});

test('uses curated surface-tone metadata and withholds ambiguous or neutral comparisons', () => {
  const source = vowelTrack([[.08, .38, 135, 185], [.48, .82, 185, 130]]);
  const target = ['一', '个'];
  const result = analyzePrompt(source, target);
  const [first, second] = comparePrompts(result, result).syllables;
  assert.equal(first.context.lexical, 1);
  assert.equal(first.context.expected, 2);
  assert.equal(second.context.expected, null);
  assert.equal(second.distanceSemitones, null);
  const greeting = analyzePrompt(source, ['你', '好']);
  assert.equal(comparePrompts(greeting, greeting).syllables[0].context.expected, 2);
  const neutral = analyzePrompt(source, ['妈', '妈']);
  assert.equal(comparePrompts(neutral, neutral).syllables[1].distanceSemitones, null);
});

test('abstains on silence and when there is insufficient time to place all expected syllables', () => {
  assert.equal(analyzePrompt(buffer(new Float32Array(sampleRate)), ['妈']).status, 'insufficient-signal');
  const source = vowelTrack([[.08, .18, 135, 135]]);
  assert.equal(analyzePrompt(source, ['来', '自', '哪', '里']).status, 'insufficient-boundary-evidence');
});

test('validates external boundaries against the actual buffer and expected tokens', () => {
  const source = vowelTrack([[.08, .38, 135, 185], [.48, .82, 185, 130]]);
  const tokens = ['来', '自'];
  const intervals = [{token: '来', start: .08, end: .38}, {token: '自', start: .48, end: .82}];
  const result = analyzeAlignedPrompt(source, tokens, intervals);
  assert.equal(result.boundarySource, 'external-acoustic');
  assert.deepEqual(result.syllables.map(({token, start, end}) => ({token, start, end})), intervals);
  assert.equal(result.grade, null);
  assert.equal(comparePrompts(result, result).syllables[0].distanceSemitones, 0);

  for (const invalid of [
    [],
    [...intervals].reverse(),
    [intervals[0], {...intervals[1], start: .2}],
    [intervals[0], {...intervals[1], end: 1.001}],
    [intervals[0], {...intervals[1], end: NaN}]
  ]) {
    const rejected = analyzeAlignedPrompt(source, tokens, invalid);
    assert.equal(rejected.status, 'unverified-alignment');
    assert.deepEqual(rejected.syllables, []);
    assert.equal(rejected.grade, null);
  }
});


test('blocks all syllable comparisons when independent transcript evidence is absent or disagrees', () => {
  const tokens = ['来', '自'];
  const intervals = [{token: '来', start: .08, end: .38}, {token: '自', start: .48, end: .82}];
  const source = vowelTrack([[.08, .38, 135, 185], [.48, .82, 185, 130]]);
  const aligned = analyzeAlignedPrompt(source, tokens, intervals);
  const passed = compareVerifiedPrompts(aligned, aligned, {status: 'match', tokens});
  assert.equal(passed.status, 'candidate');
  assert.equal(passed.grade, null);
  assert.equal(passed.syllables[0].distanceSemitones, 0);
  for (const invalid of [
    undefined, null, {status: 'no-transcript'}, {status: 'mismatch'},
    {status: 'match', tokens: ['来']}, {status: 'match', tokens: ['来', '来', '自']},
    {status: 'match', tokens: ['来', '去']}
  ]) {
    assert.deepEqual(compareVerifiedPrompts(aligned, aligned, invalid),
      {status: 'prompt-unverified', syllables: [], grade: null});
  }
});
