import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {REFERENCE_ART,referenceCrop} from '../assets/panda-street-hsk2-reference-art-v1.mjs';
test('all approved artwork regions use original local PNGs and preserve aspect ratio',()=>{
 const files=JSON.parse(readFileSync(new URL('../assets/offline-pack.json',import.meta.url))).files;
 assert.equal(Object.keys(REFERENCE_ART).length,24);
 for(const [name,[part,file,x,y,w,h]] of Object.entries(REFERENCE_ART)){
   const crop=referenceCrop(name);
   assert.ok(x>=0&&y>=0&&w>0&&h>0&&x+w<=941&&y+h<=1672,name);
   assert.equal(crop.aspect,w+'/'+h);
   assert.ok(existsSync(new URL('../'+crop.src.slice(2),import.meta.url)),name);
   assert.ok(files.includes(crop.src),'offline: '+name);
 }
 assert.throws(()=>referenceCrop('invalid'),RangeError);
});
