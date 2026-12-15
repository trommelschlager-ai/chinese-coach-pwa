import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {handle} from './worker.mjs';
const origin='https://tester.example';
const now=1797270000;
const token='ab'.repeat(32);
const hash=createHash('sha256').update(token).digest('hex');
const grant={hash,issuedAt:now-1,expiresAt:now+604799};
const cookie='__Host-panda_tester='+token;
const entry='/panda-voice-pilot.html?call=1&lesson=1&from=hsk1-first&toneSinglePass=1';
let hits=0;
const env={PANDA_TESTER_GRANT:JSON.stringify(grant),ASSETS:{fetch:async req=>{hits++;return new Response('runtime',{headers:{'Content-Type':'text/javascript','Cache-Control':'public,max-age=3600'}})}}};
const req=(path,init)=>new Request(origin+path,init);
const post=(body,from=origin)=>req('/redeem',{method:'POST',headers:{Origin:from,'Content-Type':'application/x-www-form-urlencoded'},body});
test('no invitation means no access to HTML or static files',async()=>{
 const before=hits;
 for(const p of [entry,'/assets/code.mjs','/diagnostics-build.json','/panda-tone-lab-v35/assets/voice.js']){
  assert.equal((await handle(req(p),env,now)).status,401);
 }
 assert.equal(hits,before);
});
test('only invitation page is public and token fragment is removed before form POST',async()=>{
 const r=await handle(req('/invite'),env,now);
 assert.equal(r.status,200);
 assert.match(await r.text(),/history\.replaceState/);
 assert.match(r.headers.get('content-security-policy'),/nonce-/);
 assert.equal(r.headers.get('referrer-policy'),'same-origin');
});
test('valid invitation exchanges for bounded secure cookie and fixed entry',async()=>{
 const r=await handle(post('token='+token),env,now);
 assert.equal(r.status,303);
 assert.equal(r.headers.get('location'),entry);
 const c=r.headers.get('set-cookie');
 assert.match(c,/Secure; HttpOnly; SameSite=Lax; Max-Age=604799/);
 const result=await handle(req(entry,{headers:{Cookie:cookie}}),env,now);
 assert.equal(result.status,200);
 assert.match(result.headers.get('cache-control'),/no-store/);
 assert.equal((await handle(req('/panda-voice-pilot.html?lesson=2',{headers:{Cookie:cookie}}),env,now)).headers.get('location'),entry);
});
test('expired, revoked, malformed and overlong grants fail closed for existing sessions',async()=>{
 for(const e of [{}, {...env,PANDA_TESTER_GRANT:'invalid'}, {...env,PANDA_TESTER_GRANT:JSON.stringify({...grant,expiresAt:now})},{...env,PANDA_TESTER_GRANT:JSON.stringify({...grant,expiresAt:now+604800})},{...env,PANDA_TESTER_GRANT:JSON.stringify({...grant,hash:'ff'.repeat(32)})}]){
  assert.equal((await handle(req('/assets/code.mjs',{headers:{Cookie:cookie}}),e,now)).status,401);
  assert.equal((await handle(post('token='+token),e,now)).status,401);
 }
});
test('forbid forged, cross-origin, oversized and duplicate credentials',async()=>{
 assert.equal((await handle(post('token='+'cd'.repeat(32)),env,now)).status,401);
 assert.equal((await handle(post('token='+token,'https://other.example'),env,now)).status,403);
 assert.equal((await handle(post('token='+token+'&token='+token),env,now)).status,401);
 assert.equal((await handle(post('token='+'a'.repeat(300)),env,now)).status,413);
 assert.equal((await handle(req('/assets/code.mjs',{headers:{Cookie:cookie+'; '+cookie}}),env,now)).status,401);
});
test('private and non-tester paths are never fetched even with a valid session',async()=>{
 const before=hits;
 for(const p of ['/sw.js','/hsk1-first-v189.html','/assets/hsk2-user-voice/file.mp3','/assets/private-key.json','/assets/%2e%2e/worker.mjs','/panda-tester/worker.mjs']){
  assert.equal((await handle(req(p,{headers:{Cookie:cookie}}),env,now)).status,404,p);
 }
 assert.equal(hits,before);
});

test('invitation landing supports a QR image and exposes just the public decoder',async()=>{
 const r=await handle(req('/invite'),env,now);
 const html=await r.text();
 assert.match(html,/Выбрать QR из галереи/);
 assert.match(html,/type="file"[^>]+accept="image\/\*"/);
 assert.match(html,/decodeInvitation/);
 assert.match(html,/\/invite-qr\.js/);
 assert.match(r.headers.get('content-security-policy'),/img-src blob:/);
 const js=await handle(req('/invite-qr.js'),env,now);
 assert.equal(js.status,200);
 assert.match(js.headers.get('content-type'),/javascript/);
 assert.equal(js.headers.get('set-cookie'),null);
 assert.equal((await handle(req('/invite-qr.js/anything'),env,now)).status,404);
});
