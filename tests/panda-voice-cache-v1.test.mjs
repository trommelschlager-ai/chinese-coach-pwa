import test from 'node:test';
import assert from 'node:assert/strict';
import {createPersistentVoiceCache} from '../assets/panda-voice-cache-v1.mjs';
import {createVoiceEngine} from '../assets/panda-voice-engine-v1.mjs';
function fixture(opts={}){
 const buckets=new Map();
 const storage={
  async open(name){
   if(!buckets.has(name))buckets.set(name,new Map());
   const m=buckets.get(name);
   return {async keys(){return [...m.keys()].map(x=>new Request(x));},async match(r){return m.get(r.url)?.clone();},async delete(r){return m.delete(r.url);},async put(r,res){m.set(r.url,res.clone());}};
  },
  async delete(name){return buckets.delete(name);}
 };
 let now=1000;
 const options={storage,origin:'https://example.test',clock:()=>now,...opts};
 return {make:()=>createPersistentVoiceCache(options),advance:ms=>{now+=ms;},buckets};
}
const audio=(size=4)=>new Blob([new Uint8Array(size)],{type:'audio/mpeg'});
test('persists across engine/cache instances',async()=>{
 const f=fixture();assert.equal(await f.make().set('test-key',audio()),true);
 assert.equal((await f.make().get('test-key')).size,4);
});
test('cache stores only hashed key in URL',async()=>{
 const f=fixture();await f.make().set('private phrase 你好',audio());
 const keys=[...f.buckets.values()][0];assert.match([...keys.keys()][0],/\/[a-f0-9]{64}$/);assert.ok(![...keys.keys()][0].includes('private'));
});
test('evicts oldest entries under count limit',async()=>{
 const f=fixture({maxEntries:2});const c=f.make();await c.set('a',audio());f.advance(1);await c.set('b',audio());f.advance(1);await c.set('c',audio());
 assert.equal(await c.get('a'),undefined);assert.equal((await c.stats()).count,2);
});
test('evicts under byte limit',async()=>{
 const f=fixture({maxBytes:7});const c=f.make();await c.set('a',audio());f.advance(1);await c.set('b',audio());
 assert.equal(await c.get('a'),undefined);assert.equal((await c.stats()).bytes,4);
});
test('expires entries',async()=>{
 const f=fixture({ttlMs:100});const c=f.make();await c.set('a',audio());f.advance(100);assert.equal(await c.get('a'),undefined);
});
test('rejects invalid and oversized audio',async()=>{
 const c=fixture({maxItemBytes:5}).make();assert.equal(await c.set('a',audio(6)),false);assert.equal(await c.set('b',new Blob(['html'],{type:'text/html'})),false);assert.equal((await c.stats()).count,0);
});
test('clear deletes stored audio',async()=>{
 const c=fixture().make();await c.set('a',audio());assert.equal(await c.clear(),true);assert.equal(await c.get('a'),undefined);
});
test('unavailable storage fails safely',async()=>{
 const c=createPersistentVoiceCache({storage:undefined,origin:'https://example.test'});
 assert.equal(await c.set('a',audio()),false);assert.equal(await c.get('a'),undefined);
});
test('integration: persistent cache avoids regeneration in new engine',async()=>{
 const f=fixture();let calls=0;const provider={id:'mock-v1',async synthesize(){calls++;return audio();}};
 const make=()=>createVoiceEngine({cache:f.make(),provider,enableGeneration:true});
 const q={mode:'classic',text:'你好！',allowCache:true};
 assert.equal((await make().resolve(q)).origin,'generated');assert.equal((await make().resolve(q)).origin,'cache');assert.equal(calls,1);
});
test('integration: private replies not persisted',async()=>{
 const f=fixture();const engine=createVoiceEngine({cache:f.make(),provider:{id:'mock',async synthesize(){return audio();}},enableGeneration:true});
 await engine.resolve({mode:'street',text:'我叫小明。'});assert.equal((await f.make().stats()).count,0);
});

test('default cache has no age limit, including ten years later',async()=>{
 const f=fixture();assert.equal(await f.make().set('permanent',audio()),true);f.advance(10*365*86400000);assert.equal((await f.make().get('permanent')).size,4);assert.equal((await f.make().stats()).count,1);
});
