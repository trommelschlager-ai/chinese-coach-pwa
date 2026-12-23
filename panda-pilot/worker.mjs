// Panda Go HSK1 pilot. Use dedicated storage and session bindings.
import { isFlightEntry,patchFlightEntry } from "./flight-live-entry.mjs";
import { authenticatedFlightScore } from "./flight-ise.mjs";
import { ALLOWED_FILES } from "./allowed-files.mjs";
const COOKIE = "__Host-course_session";
const MAX_SESSION = 30*24*60*60;
const TOKEN = /^[a-f0-9]{64}$/;
const TYPES = {html:"text/html; charset=utf-8",css:"text/css; charset=utf-8",js:"text/javascript; charset=utf-8",mjs:"text/javascript; charset=utf-8",json:"application/json",png:"image/png",jpg:"image/jpeg",jpeg:"image/jpeg",webp:"image/webp",avif:"image/avif",gif:"image/gif",svg:"image/svg+xml",mp3:"audio/mpeg",wav:"audio/wav",ogg:"audio/ogg",mp4:"video/mp4",webm:"video/webm",ttf:"font/ttf",woff2:"font/woff2",woff:"font/woff",ico:"image/x-icon",wasm:"application/wasm",data:"application/octet-stream",txt:"text/plain; charset=utf-8"};
function reply(body,status=200,extra={}) {
  return new Response(body,{status,headers:{"Content-Type":"text/plain; charset=utf-8","X-Panda-Flight-Release":"v35","Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff","X-Frame-Options":"DENY","Referrer-Policy":"same-origin","Content-Security-Policy":"frame-ancestors 'none'; object-src 'none'; base-uri 'self'; form-action 'self'","Cross-Origin-Resource-Policy":"same-origin",...extra}});
}
async function hash(token) {
  const digest=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(token));
  return Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,"0")).join("");
}
function newToken() {return Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,"0")).join("");}
function session(request) {
  const hits=(request.headers.get("Cookie")||"").split(";").map(s=>s.trim()).filter(s=>s.startsWith(COOKIE+"="));
  const value=hits.length===1?hits[0].slice(COOKIE.length+1):"";
  return TOKEN.test(value)?value:null;
}
function cookie(token,seconds) {return COOKIE+"="+token+"; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age="+seconds;}
function keyFor(path) {
  let key;
  try { key=decodeURIComponent(path).replace(/^\//,""); } catch {return null;}
  if (!key) key="index.html";
  if (key.length>512||! /^[\p{L}\p{N}._/-]+$/u.test(key)||key.split("/").some(p=>!p||p==="."||p===".."||p.startsWith("."))) return null;
  if (/backup|(?:^|\/)(?:tools|course-security|ai-worker)(?:\/|$)/i.test(key)) return null;
  if(!ALLOWED_FILES.has(key)) return null;
  const type=TYPES[key.split(".").pop().toLowerCase()];
  return type?{key,type}:null;
}
function safeNext(value) {
  if(typeof value!=="string"||value.length>1024||!value.startsWith("/")||value.startsWith("//")||value.includes("\\")) return "/";
  try {
    const target=new URL(value,"https://course.invalid");
    if(target.origin!=="https://course.invalid"||!keyFor(target.pathname)) return "/";
    return target.pathname+target.search;
  } catch {return "/";}
}
function escapeHtml(value) {return String(value).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c]));}
const loginPage=next=>'<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Вход в Panda Go</title><h1>Вход в Panda Go</h1><form method="post" action="/login"><input type="hidden" name="next" value="'+escapeHtml(next)+'"><label>Код доступа (действует 7 дней) <input type="password" name="code" required maxlength="64" autocomplete="off"></label><button>Войти</button></form></html>';
async function login(request,env,url) {
  if(request.headers.get("Origin")!==url.origin) return reply("Forbidden",403);
  if(!(request.headers.get("Content-Type")||"").startsWith("application/x-www-form-urlencoded")) return reply("Unsupported media type",415);
  const limited=await env.LOGIN_LIMITER.limit({key:request.headers.get("CF-Connecting-IP")||"unknown"});
  if(!limited.success) return reply("Too many attempts",429);
  // Bound request body before decoding, including chunked uploads.
  const reader=request.body?.getReader();
  if(!reader) return reply("Invalid request",400);
  let size=0;const chunks=[];
  while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>512){await reader.cancel();return reply("Too large",413);}chunks.push(value);}
  const bytes=new Uint8Array(size);let pos=0;for(const c of chunks){bytes.set(c,pos);pos+=c.byteLength;}
  const params=new URLSearchParams(new TextDecoder().decode(bytes));
  const code=params.get("code")||"";
  const next=safeNext(params.get("next")||"/");
  if(params.getAll("code").length!==1||!TOKEN.test(code))return reply("Invalid access code",401);
  const now=Math.floor(Date.now()/1000), token=newToken(), expires=now+MAX_SESSION;
  // Reusable hashed code is valid only for its grant's bounded access window.
  const row=await env.DB.prepare("UPDATE grants SET session_hash=?, session_expires=MIN(access_expires,?) WHERE code_hash=? AND revoked=0 AND access_expires>? AND code_expires>? RETURNING session_expires").bind(await hash(token),expires,await hash(code),now,now).first();
  if(!row) return reply("Invalid access code",401);
  return reply(null,303,{"Location":next,"Set-Cookie":cookie(token,row.session_expires-now)});
}
async function handler(request,env) {
  const url=new URL(request.url), method=request.method;
  if(url.protocol!=="https:") return reply("HTTPS required",403);
  if(!env.DB||!env.COURSE||!env.LOGIN_LIMITER||!env.CONTENT_LIMITER||!env.CODE_ASSET_LIMITER) return reply("Service unavailable",503);
  if(url.pathname==="/login"){
    if(method==="GET")return reply(loginPage(safeNext(url.searchParams.get("next")||"/")),200,{"Content-Type":"text/html; charset=utf-8"});
    if(method==="POST")return login(request,env,url);
    return reply("Method not allowed",405);
  }
  const token=session(request);
  const now=Math.floor(Date.now()/1000);
  const digest=token?await hash(token):null;
  const grant=digest?await env.DB.prepare("SELECT id, session_expires, access_expires FROM grants WHERE session_hash=? AND revoked=0 AND access_expires>? AND session_expires>?").bind(digest,now,now).first():null;
  if(!grant&&url.pathname==="/api/panda-flight/score")return reply("Unauthorized",401);
  if(!grant)return reply(null,303,{"Location":"/login?next="+encodeURIComponent(safeNext(url.pathname+url.search))});
  if(url.pathname==="/api/panda-flight/score")return authenticatedFlightScore(request,env,grant);
  if(url.pathname==="/logout"){
    if(method!=="POST")return reply("Method not allowed",405);
    if(request.headers.get("Origin")!==url.origin)return reply("Forbidden",403);
    await env.DB.prepare("UPDATE grants SET session_hash=NULL, session_expires=NULL WHERE session_hash=?").bind(digest).run();
    return reply(null,303,{"Location":"/login","Set-Cookie":cookie("",0)});
  }
  let sessionCookie=null;
  if(grant.session_expires-now < MAX_SESSION/2){
    const renewed=await env.DB.prepare("UPDATE grants SET session_expires=MIN(access_expires, ?) WHERE id=? AND session_hash=? AND revoked=0 AND access_expires>? AND session_expires>? RETURNING session_expires").bind(now+MAX_SESSION,grant.id,digest,now,now).first();
    if(renewed)sessionCookie=cookie(token,renewed.session_expires-now);
  }
  const sessionHeaders=sessionCookie?{"Set-Cookie":sessionCookie}:{};
  if(method!=="GET"&&method!=="HEAD")return reply("Method not allowed",405,sessionHeaders);
  const file=keyFor(url.pathname);
  if(!file)return reply("Not found",404,sessionHeaders);
  // A cold call can load over 100 scripts. Reserve the content quota for
  // pages, media, and lesson data so loading the UI cannot block navigation.
  const isCodeAsset = /\.(?:m?js|css)$/i.test(file.key);
  const limiter = isCodeAsset ? env.CODE_ASSET_LIMITER : env.CONTENT_LIMITER;
  const limited = await limiter.limit({key: String(grant.id)});
  if (!limited.success) return reply("Too many requests", 429, {"Retry-After": "60",...sessionHeaders});
  // Assets are uploaded as Worker Static Assets, not to the legacy R2 bucket.
  // The existing verified grant and exact allowlist above apply to every file.
  if(file.key.startsWith("panda-flight/")){
    if(!env.FLIGHT_ASSETS)return reply("Service unavailable",503,sessionHeaders);
    const headers=new Headers();const rangeHeader=request.headers.get("Range");if(rangeHeader)headers.set("Range",rangeHeader);
    const asset=await env.FLIGHT_ASSETS.fetch(new Request(new URL("/"+file.key,url.origin),{method,headers}));
    if(![200,206].includes(asset.status))return reply("Not found",404,sessionHeaders);
    const meta={"Content-Type":file.type,...sessionHeaders};
    for(const k of ["Content-Length","Content-Range","Accept-Ranges"])if(asset.headers.has(k))meta[k]=asset.headers.get(k);
    if(file.key==="panda-flight/validated-lanterns.html"){meta["X-Frame-Options"]="SAMEORIGIN";meta["Content-Security-Policy"]="frame-ancestors 'self'; object-src 'none'; base-uri 'self'; form-action 'self'"}
    return reply(method==="HEAD"?null:asset.body,asset.status,meta);
  }
  // Preserve the current live R2 pages, adding just the flight link/return listener.
  if(isFlightEntry(file.key)){
    const obj=await env.COURSE.get(file.key);
    let original;
    if(obj)original=typeof obj.text==="function"?await obj.text():await new Response(obj.body).text();
    else if(file.key!=="hsk1-map.html"&&env.FLIGHT_ASSETS){
      const fallback=await env.FLIGHT_ASSETS.fetch(new URL("/__flight_fallback/"+file.key,url.origin));
      if(!fallback.ok)return reply("Not found",404,sessionHeaders);
      original=await fallback.text();
    }else return reply("Not found",404,sessionHeaders);
    const content=patchFlightEntry(file.key,original);
    const meta={"Content-Type":file.type,"Content-Length":String(new TextEncoder().encode(content).length),...sessionHeaders};
    if(file.key==="panda-tone-exercises.html"||file.key==="panda-tone-ma-practice.html"){meta["X-Frame-Options"]="SAMEORIGIN";meta["Content-Security-Policy"]="frame-ancestors 'self'; object-src 'none'; base-uri 'self'; form-action 'self'"}
    return reply(method==="HEAD"?null:content,200,meta);
  }
  // Ignore If-Range unless validators are implemented; single ranges only.
  const range=method==="GET"&&!request.headers.has("If-Range")?request.headers.get("Range"):null;
  let obj;
  try {
    obj=method==="HEAD"?await env.COURSE.head(file.key):await env.COURSE.get(file.key,range?{range:request.headers}:undefined);
  } catch(error) {
    if(range&&String(error?.message||"").endsWith("(10039)")){
      const meta=await env.COURSE.head(file.key);
      return meta?reply(null,416,{"Content-Range":"bytes */"+meta.size,"Accept-Ranges":"bytes",...sessionHeaders}):reply("Not found",404,sessionHeaders);
    }
    throw error;
  }
  if(!obj)return reply("Not found",404,sessionHeaders);
  const headers={"Content-Type":file.type,"Content-Length":String(obj.size),"Accept-Ranges":"bytes",...sessionHeaders};
  if (file.key === "panda-tone-ma-practice.html" || file.key === "panda-voice-pilot.html" || file.key === "panda-tone-exercises.html" || file.key === "panda-flight/validated-lanterns.html") {
    headers["X-Frame-Options"] = "SAMEORIGIN";
    headers["Content-Security-Policy"] = "frame-ancestors 'self'; object-src 'none'; base-uri 'self'; form-action 'self'";
  }
  if (file.type === TYPES.svg) {
    headers["Content-Security-Policy"] = "sandbox; default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'";
  }
  const part=obj.range;
  if(method==="GET"&&range&&part&&Number.isSafeInteger(part.offset)&&Number.isSafeInteger(part.length)&&part.length>0&&part.offset>=0&&part.offset+part.length<=obj.size&&(part.offset>0||part.length<obj.size)){
    headers["Content-Range"]="bytes "+part.offset+"-"+(part.offset+part.length-1)+"/"+obj.size;
    headers["Content-Length"]=String(part.length);
    return reply(obj.body,206,headers);
  }
  return reply(method==="HEAD"?null:obj.body,200,headers);
}
export default {async fetch(request,env){try{return await handler(request,env);}catch{return reply("Service unavailable",503);}}};


