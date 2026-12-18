import test from 'node:test';
import assert from 'node:assert/strict';
import {pitchPaths} from '../assets/panda-call-pitch-path.mjs';
const levels=d=>Array.from(d.matchAll(/ (\d+\.\d+)/g),m=>Number(m[1]));
test('measured fall, dip and rise stay independent of the guide',()=>{
 const [g,v]=pitchPaths([-3,-2,0,2,3],[3,1,-2,0,2]);
 const [a,b,c,d,e]=levels(v);
 assert.ok(a<b&&b<c&&c>d&&d>e);
 assert.ok(c-a>20);
 assert.ok(Math.max(...levels(g))<Math.min(...levels(v)));
 assert.equal(new Set(levels(pitchPaths([1,2],[0,0,0])[1])).size,1);
});
test('keep true timing, breaks and extreme peaks',()=>{
 const [,v]=pitchPaths(null,[[.25,12],[.3,8],[.35,null],[.7,-8],[.75,-12]]);
 assert.equal(v,'M28.00 34.00 L32.40 38.33M67.60 55.67 L72.00 60.00');
 assert.equal(pitchPaths([3,3],null)[1],'');
});
