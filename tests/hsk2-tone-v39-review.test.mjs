import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const html=fs.readFileSync(new URL('../panda-hsk2-tone-sentence-pilot.html',import.meta.url),'utf8');
const body=html.match(/function tailStart\(duration,frames\)\{[\s\S]*?\n\}/)[0];
const tailStart=new Function(body+';return tailStart')();
test('tail playback starts before last pitch and keeps the original quiet ending',()=>{assert.equal(tailStart(4,[{t:2.5}]),1.65);assert.equal(tailStart(4,[]),2);assert.equal(tailStart(1,[{t:.2}]),0);assert.equal(tailStart(4,[{t:7},{t:2.5},{t:1}]),1.65);assert.equal(tailStart(NaN,[]),0)});
test('raw learner contour does not imply a syllable alignment',()=>{assert.match(html,/if\(data===learner&&!learnerReview\)return ''/);assert.match(html,/learnerReview=true;learner.bounds=result.bounds.slice\(\)/);assert.doesNotMatch(html,/if\(!\(\$\('guided-align'\).disabled\)\)guidedAlign\(\)/);assert.doesNotMatch(html,/≈ Сейчас:/);assert.match(html,/learnerReview=false;learner=null/)});
