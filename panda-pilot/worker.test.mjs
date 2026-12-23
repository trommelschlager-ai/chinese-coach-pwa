import test from "node:test";
import assert from "node:assert/strict";
import {webcrypto,createHash} from "node:crypto";
import worker from "./worker.mjs";
globalThis.crypto ??= webcrypto;
const root="https://pilot.example";
const code="a".repeat(64);
const hash=x=>createHash("sha256").update(x).digest("hex");
function setup(){
 let row={id:"test",code_hash:hash(code),code_expires:Date.now()/1000+1000,access_expires:Date.now()/1000+7*86400,revoked:0},reads=0;
 const env={
 DB:{prepare(sql){return {bind(...a){return {async first(){
 if(sql.startsWith("UPDATE grants SET session_expires=")){if(row.revoked||row.id!==a[1]||row.session_hash!==a[2]||row.access_expires<=a[3]||row.session_expires<=a[4])return null;row.session_expires=Math.min(row.access_expires,a[0]);return {session_expires:Math.floor(row.session_expires)};}
 if(sql.startsWith("UPDATE")){if(row.revoked||row.code_hash!==a[2]||row.access_expires<=a[3]||row.code_expires<=a[4])return null;row.session_hash=a[0];row.session_expires=Math.min(row.access_expires,a[1]);return {session_expires:Math.floor(row.session_expires)};}
 if(sql.startsWith("SELECT"))return !row.revoked&&row.session_hash===a[0]&&row.access_expires>a[1]&&row.session_expires>a[2]?{id:row.id,session_expires:row.session_expires,access_expires:row.access_expires}:null;
 throw Error("unexpected SQL");
 },async run(){if(row.session_hash===a[0])row.session_hash=null;}}}}}},
 COURSE:{async get(k){reads++;return k==="index.html"?{body:"protected",size:9}:null;},async head(k){reads++;return k==="index.html"?{size:9}:null;}},
 LOGIN_LIMITER:{async limit(){return {success:true}}},CONTENT_LIMITER:{async limit(){return {success:true}}},CODE_ASSET_LIMITER:{async limit(){return {success:true}}}};
 return {env,row,reads:()=>reads,call:(p,opts)=>worker.fetch(new Request(root+p,opts),env)};
}
function post(code= "a".repeat(64),origin=root){return {method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded","Origin":origin},body:"code="+code}}
test("deep link redirects through login and returns to the call",async()=>{const x=setup();const path="/panda-voice-pilot.html?call=1";const gate=await x.call(path);assert.equal(gate.status,303);assert.equal(gate.headers.get("Location"),"/login?next="+encodeURIComponent(path));const page=await x.call("/login?next="+encodeURIComponent(path));assert.equal(page.status,200);assert.match(await page.text(),/name="next" value="\/panda-voice-pilot\.html\?call=1"/);const body="code="+code+"&next="+encodeURIComponent(path);const login=await x.call("/login",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded",Origin:root},body});assert.equal(login.status,303);assert.equal(login.headers.get("Location"),path);});
test("unauthenticated HTML/audio never reach R2",async()=>{const x=setup();for(const p of ["/","/audio/a.mp3"])assert.equal((await x.call(p)).status,303);assert.equal(x.reads(),0);});
test("forged cookie and missing binding fail closed",async()=>{const x=setup();assert.equal((await x.call("/",{headers:{Cookie:"__Host-course_session="+code}})).status,303);delete x.env.DB;assert.equal((await x.call("/")).status,503);});
test("reusable week code, cookie flags, protected file, revoke",async()=>{const x=setup();const res=await x.call("/login",post());assert.equal(res.status,303);const c=res.headers.get("Set-Cookie");assert.match(c,/Secure; HttpOnly; SameSite=Strict/);const maxAge=Number(c.match(/Max-Age=(\d+)/)?.[1]);assert.ok(maxAge>12*60*60&&maxAge<=7*24*60*60);const headers={Cookie:c.split(";")[0]};const ok=await x.call("/",{headers});assert.equal(await ok.text(),"protected");assert.match(ok.headers.get("Cache-Control"),/no-store/);assert.equal((await x.call("/account-backup.html",{headers})).status,404);const repeat=await x.call("/login",post());assert.equal(repeat.status,303);const next={Cookie:repeat.headers.get("Set-Cookie").split(";")[0]};assert.equal((await x.call("/",{headers:next})).status,200);assert.equal((await x.call("/",{headers})).status,303);x.row.revoked=1;assert.equal((await x.call("/",{headers:next})).status,303);});
test("legacy signed-in browser session is extended without another code",async()=>{const x=setup();const login=await x.call("/login",post());const token=login.headers.get("Set-Cookie").split(";")[0];x.row.session_expires=Math.floor(Date.now()/1000)+3600;const res=await x.call("/",{headers:{Cookie:token}});assert.equal(res.status,200);const refreshed=res.headers.get("Set-Cookie");assert.match(refreshed,/HttpOnly; SameSite=Strict/);assert.ok(Number(refreshed.match(/Max-Age=(\d+)/)?.[1])>12*60*60);assert.ok(x.row.session_expires>Date.now()/1000+6*24*60*60);});
test("cross origin and rate limiting",async()=>{const x=setup();assert.equal((await x.call("/login",post(code,"https://other.example"))).status,403);x.env.LOGIN_LIMITER.limit=async()=>({success:false});assert.equal((await x.call("/login",post())).status,429);});
test("expired session, logout and storage errors",async()=>{const x=setup();const c=(await x.call("/login",post())).headers.get("Set-Cookie").split(";")[0];const headers={Cookie:c};x.row.session_expires=0;assert.equal((await x.call("/",{headers})).status,303);x.row.session_expires=Date.now()/1000+60;x.env.COURSE.get=async()=>{throw Error("internal")};assert.equal((await x.call("/",{headers})).status,503);assert.equal((await x.call("/logout",{method:"POST",headers:{...headers,Origin:root}})).status,303);assert.equal((await x.call("/",{headers})).status,303);});
test("oversized body and content quota",async()=>{const x=setup();assert.equal((await x.call("/login",post("a".repeat(600)))).status,413);const c=(await x.call("/login",post())).headers.get("Set-Cookie").split(";")[0];x.env.CONTENT_LIMITER.limit=async()=>({success:false});assert.equal((await x.call("/",{headers:{Cookie:c}})).status,429);assert.equal(x.reads(),0);});

test("allowlist blocks unapproved ordinary files before storage access",async()=>{const x=setup();const c=(await x.call("/login",post())).headers.get("Set-Cookie").split(";")[0];const headers={Cookie:c};for(const p of ["/unpublished-lesson.html","/assets/private.json","/audio/old.mp3","/course-security/schema.sql"])assert.equal((await x.call(p,{headers})).status,404);assert.equal(x.reads(),0);});
test("protected media byte ranges and HEAD",async()=>{const x=setup();const c=(await x.call("/login",post())).headers.get("Set-Cookie").split(";")[0];const headers={Cookie:c};x.env.COURSE.get=async(k,options)=>{assert.equal(k,"assets/lesson1-xiaoxiao-v260/nihao.mp3");if(!options)return {body:"0123456789",size:10};assert.equal(options.range.get("Range"),"bytes=2-4");return {body:"234",size:10,range:{offset:2,length:3}};};x.env.COURSE.head=async()=>({size:10});let res=await x.call("/assets/lesson1-xiaoxiao-v260/nihao.mp3",{headers:{...headers,Range:"bytes=2-4"}});assert.equal(res.status,206);assert.equal(res.headers.get("Content-Range"),"bytes 2-4/10");assert.equal(await res.text(),"234");res=await x.call("/assets/lesson1-xiaoxiao-v260/nihao.mp3",{method:"HEAD",headers});assert.equal(res.status,200);assert.equal(res.headers.get("Content-Length"),"10");assert.equal(await res.text(),"");res=await x.call("/assets/lesson1-xiaoxiao-v260/nihao.mp3",{headers:{...headers,Range:"bytes=2-4","If-Range":"old"}});assert.equal(res.status,200);});
test("unsatisfiable media range does not leak without auth",async()=>{const x=setup();const c=(await x.call("/login",post())).headers.get("Set-Cookie").split(";")[0];x.env.COURSE.get=async()=>{throw Error("invalid range (10039)")};x.env.COURSE.head=async()=>({size:10});const h={Range:"bytes=99-"};assert.equal((await x.call("/assets/lesson1-xiaoxiao-v260/nihao.mp3",{headers:h})).status,303);const res=await x.call("/assets/lesson1-xiaoxiao-v260/nihao.mp3",{headers:{...h,Cookie:c}});assert.equal(res.status,416);assert.equal(res.headers.get("Content-Range"),"bytes */10");});

test("Panda call requires a session and allows framing only by the pilot origin", async () => {
  const x = setup();
  const route = "/panda-voice-pilot.html?call=1&lesson=1";
  assert.equal((await x.call(route)).status, 303);
  assert.equal(x.reads(), 0);
  const login = await x.call("/login", post());
  const headers = { Cookie: login.headers.get("Set-Cookie").split(";")[0] };
  x.env.COURSE.get = async (key) => {
    assert.equal(key, "panda-voice-pilot.html");
    return { body: "Panda", size: 5 };
  };
  const response = await x.call(route, { headers });
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("X-Frame-Options"), "SAMEORIGIN");
  assert.match(response.headers.get("Content-Security-Policy"), /frame-ancestors 'self'/);
  assert.equal(response.headers.get("Cache-Control"), "private, no-store");
});

test("a burst of scripts uses its own authenticated quota", async () => {
  const pilot = setup();
  const script = "/assets/panda-ai-call-pilot-v1.mjs";
  assert.equal((await pilot.call(script)).status, 303);
  assert.equal(pilot.reads(), 0);
  const login = await pilot.call("/login", post());
  const headers = {Cookie: login.headers.get("Set-Cookie").split(";")[0]};
  pilot.env.COURSE.get = async () => ({body:"test", size:4});
  let scriptRequests = 0;
  pilot.env.CODE_ASSET_LIMITER.limit = async () => ({success: ++scriptRequests <= 130});
  pilot.env.CONTENT_LIMITER.limit = async () => ({success: true});
  for (let i = 0; i < 130; i++) assert.equal((await pilot.call(script, {headers})).status, 200);
  const throttled = await pilot.call(script, {headers});
  assert.equal(throttled.status, 429);
  assert.equal(throttled.headers.get("Retry-After"), "60");
  assert.equal((await pilot.call("/panda-voice-pilot.html", {headers})).status, 200);
});

test("only the exact protected ASR runtime files are served with a session", async () => {
  const x = setup();
  const base = "/panda-tone-lab-v35/assets/sherpa-runtime/";
  const files = [
    ["sherpa-onnx-asr.js", "text/javascript; charset=utf-8"],
    ["sherpa-onnx-wasm-main-asr.js", "text/javascript; charset=utf-8"],
    ["sherpa-onnx-wasm-main-asr.wasm", "application/wasm"],
    ["sherpa-onnx-wasm-main-asr.data", "application/octet-stream"],
  ];
  for (const [name] of files) assert.equal((await x.call(base + name)).status, 303);
  assert.equal(x.reads(), 0);
  const login = await x.call("/login", post());
  const headers = { Cookie: login.headers.get("Set-Cookie").split(";")[0] };
  const fetched = [];
  x.env.COURSE.get = async key => { fetched.push(key); return {body:"123", size:3}; };
  for (const [name,type] of files) {
    const res = await x.call(base + name, {headers});
    assert.equal(res.status, 200);
    assert.equal(res.headers.get("Content-Type"), type);
    assert.equal(res.headers.get("Cache-Control"), "private, no-store");
    assert.equal(res.headers.get("Cross-Origin-Resource-Policy"), "same-origin");
  }
  assert.equal((await x.call(base + "unlisted.wasm", {headers})).status, 404);
  assert.deepEqual(fetched, files.map(([name]) => (base + name).slice(1)));
});

test("the protected Panda Go call core loads only through an authenticated allowlisted route", async () => {
  const x = setup();
  const path = "/assets/panda-go-ru-intro-core-v1.mjs";
  assert.equal((await x.call(path)).status, 303);
  assert.equal(x.reads(), 0);
  const login = await x.call("/login", post());
  const headers = { Cookie: login.headers.get("Set-Cookie").split(";")[0] };
  const key = path.slice(1);
  x.env.COURSE.get = async requested => requested === key ? {body:"export const callPilot = true;", size:30} : null;
  const response = await x.call(path, {headers});
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("Content-Type"), "text/javascript; charset=utf-8");
  assert.equal(response.headers.get("Cache-Control"), "private, no-store");
  assert.equal((await x.call(path)).status, 303);
});

test("Flight assets and score require course session with no leaked shared token", async()=>{
 const x=setup(), path="/panda-flight/validated-lanterns.html", score="/api/panda-flight/score?word=来";
 assert.equal((await x.call(path)).status,303);
 assert.equal((await x.call(score,{method:"POST",headers:{Origin:root}})).status,401);
 const c=(await x.call("/login",post())).headers.get("Set-Cookie").split(";")[0];
 const headers={Cookie:c,Origin:root,"Content-Type":"application/octet-stream"};
 x.env.FLIGHT_ASSETS={fetch:async()=>new Response("protected game")};
 assert.equal((await x.call(path,{headers})).status,200);
 assert.equal((await x.call(score,{method:"POST",headers,body:new Int16Array(4000)})).status,503);
 Object.assign(x.env,{ISE_APP_ID:"x",ISE_API_KEY:"x",ISE_API_SECRET:"x",FLIGHT_SCORE_LIMITER:{async limit(){throw Error("silence must not consume quota")}}});
 assert.equal((await x.call(score,{method:"POST",headers:{...headers,Origin:"https://other.invalid"},body:new Int16Array(4000)})).status,403);
 assert.equal((await x.call("/api/panda-flight/score?word=鱼",{method:"POST",headers,body:new Int16Array(4000)})).status,400);
 const r=await x.call(score,{method:"POST",headers,body:new Int16Array(4000)});assert.equal(r.status,200);assert.equal((await r.json()).kind,"silent");
 x.row.revoked=1;assert.equal((await x.call(score,{method:"POST",headers,body:new Int16Array(4000)})).status,401);
});
test("flight links preserve live course pages and can open in course iframe only",async()=>{
 const x=setup(),map="/hsk1-map.html",ex="/panda-tone-exercises.html",flight="/panda-flight/validated-lanterns.html";
 assert.equal((await x.call(map)).status,303);
 const c=(await x.call("/login",post())).headers.get("Set-Cookie").split(";")[0];
 const headers={Cookie:c};
 x.env.COURSE.get=async(k)=>({body:k==="hsk1-map.html"?'<nav><a href="./hsk1-pronunciation.html">Тренажёр</a></nav>':"<main>Учебник</main>",size:100});
 x.env.FLIGHT_ASSETS={fetch:async()=>new Response("protected game")};
 let m=await x.call(map,{headers});assert.match(await m.text(),/Полёт тонов/);
 m=await x.call(ex,{headers});assert.match(await m.text(),/Начать полёт/);assert.equal(m.headers.get("X-Frame-Options"),"SAMEORIGIN");
 m=await x.call(flight,{headers});assert.equal(await m.text(),"protected game");assert.equal(m.headers.get("X-Frame-Options"),"SAMEORIGIN");
 assert.equal((await x.call("/panda-flight-v34/aliases/hsk1-map.html",{headers})).status,404);
});

test("lesson page and cover expose exact protected welcome and automatic Flight assets",async()=>{
 const x=setup();const intro="/hsk1-first-v189.html",cover="/panda-go-lesson-cover.html",clip="/panda-flight/panda-go-lesson1-welcome-voice-original.mp4";
 assert.equal((await x.call(clip)).status,303);
 const c=(await x.call("/login",post())).headers.get("Set-Cookie").split(";")[0];
 const headers={Cookie:c};x.env.COURSE.get=async()=>({body:"<html><body>Original</body></html>",size:35});
 x.env.FLIGHT_ASSETS={fetch:async()=>new Response("video-contents")};
 for(const path of [intro,cover]){const r=await x.call(path,{headers});assert.equal(r.status,200);const html=await r.text();assert.match(html,/lesson-entry-v35\.js/);assert.match(html,/Original/)}
 const v=await x.call(clip,{headers});assert.equal(v.status,200);assert.equal(v.headers.get("Content-Type"),"video/mp4");
});

test("release marker distinguishes propagated V35 without exposing private data",async()=>{const x=setup();const r=await x.call("/login");assert.equal(r.status,200);assert.equal(r.headers.get("X-Panda-Flight-Release"),"v35");});
