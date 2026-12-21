import { test } from 'node:test';
import assert from 'node:assert/strict';
import worker from '../preview/grammar-worker.mjs';
import { readFileSync } from 'node:fs';
const password = 'only-a-test-password-123456';
const cfg = JSON.parse(readFileSync(new URL('../wrangler.jsonc',import.meta.url),'utf8'));
test('isolated preview configuration requires worker-first and no production bindings',()=>{
  assert.equal(cfg.name,'panda-lesson2-preview');
  assert.deepEqual(cfg.previews,{});
  assert.equal(cfg.preview_urls,false);
  assert.equal(cfg.assets.run_worker_first,true);
  assert.equal(cfg.assets.directory,'./grammar-preview-dist');
  assert.equal(cfg.assets.binding,'ASSETS');
  for(const key of ['routes','d1_databases','r2_buckets','kv_namespaces','services','vars']) assert.equal(cfg[key],undefined);
});
let calls=0;
const assets = { fetch: async req => {calls++; assert.equal(req.headers.has('Authorization'),false); return new Response(new URL(req.url).pathname); } };
const env={ASSETS:assets,PANDA_GRAMMAR_PREVIEW_PASSWORD:password};
const make=(path,auth,method='GET')=>new Request('https://preview.example'+path,{method,headers:auth?{Authorization:auth}:{}});
const good='Basic '+btoa('owner:'+password);
test('missing secret fails closed, even for direct audio request',async()=>{
  const before=calls;
  const res=await worker.fetch(make('/assets/a.mp3',good),{ASSETS:assets});
  assert.equal(res.status,503); assert.equal(calls,before);
});
test('all paths require authentication, invalid credential does not fetch assets',async()=>{
  const before=calls;
  for(const path of ['/','/panda-grammar-travel.html','/assets/a.mp3','/assets/a.mjs']){
    assert.equal((await worker.fetch(make(path),env)).status,401);
    assert.equal((await worker.fetch(make(path,'Basic '+btoa('owner:bad')),env)).status,401);
  }
  assert.equal(calls,before);
});
test('authenticated requests reach assets; authorization is stripped; no public cache',async()=>{
  const res=await worker.fetch(make('/',good),env);
  assert.equal(res.status,200);
  assert.equal(await res.text(),'/panda-grammar-lessons.html');
  assert.equal(res.headers.get('Cache-Control'),'private, no-store');
});
test('malformed authorization and write requests are refused',async()=>{
  assert.equal((await worker.fetch(make('/','Basic !'),env)).status,401);
  assert.equal((await worker.fetch(make('/',good,'POST'),env)).status,405);
});
