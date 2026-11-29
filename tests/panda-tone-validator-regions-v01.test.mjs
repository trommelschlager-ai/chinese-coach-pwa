import test from 'node:test';
import assert from 'node:assert/strict';
import {proposeVoicedRegions,suggestIsolatedSyllables} from '../assets/panda-tone-validator-regions-v01.mjs';
const p=[[.1,100,100],[.11,100,null],[.12,100,100],[.13,null,100],[.14,100,100],[.7,120,120],[.71,120,120],[.72,120,120],[.73,120,120],[.74,120,120]];
test('isolated voiced region proposals never affect progress',()=>{const x=suggestIsolatedSyllables(p,1,2,{mode:'isolated'});assert.equal(x.syllables.length,2);assert.equal(x.grade,null);assert.equal(x.canAffectProgress,false);assert.ok(x.syllables.every(s=>s.alignment==='unverified'));});
test('connected speech and mismatched counts remain unaligned',()=>{assert.equal(suggestIsolatedSyllables(p,1,2,{mode:'phrases'}).syllables.length,0);assert.equal(suggestIsolatedSyllables(p,1,3,{mode:'isolated'}).status,'manual-review-required');});
test('silence, short spikes and invalid input',()=>{assert.equal(suggestIsolatedSyllables([],1,1,{mode:'isolated'}).syllables.length,0);assert.equal(proposeVoicedRegions([[.1,100,100]],1)[0].quality,'too-few-frames');assert.throws(()=>proposeVoicedRegions([[.5,100,100],[.1,100,100]],1));});
