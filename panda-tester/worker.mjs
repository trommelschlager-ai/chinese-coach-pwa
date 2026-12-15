// Standalone QR tester gate. Do not deploy over the owner diagnostics Worker.
// Every asset request goes through this handler (assets.run_worker_first=true).
const ENTRY='/panda-voice-pilot.html?call=1&lesson=1&from=hsk1-first&toneSinglePass=1';
const COOKIE='__Host-panda_tester';
const HEX=/^[a-f0-9]{64}$/;
const WEEK=7*86400;
const baseHeaders={'Cache-Control':'private, no-store, max-age=0','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Cross-Origin-Resource-Policy':'same-origin'};
function reply(body,status=200,headers={}){
 return new Response(body,{status,headers:{...baseHeaders,'Content-Type':'text/plain; charset=utf-8',...headers}});
}
function grant(env,now){
 try{
  const g=JSON.parse(env.PANDA_TESTER_GRANT||'null');
  if(!g||!HEX.test(g.hash)||!Number.isSafeInteger(g.issuedAt)||!Number.isSafeInteger(g.expiresAt)||g.issuedAt>now||g.expiresAt<=now||g.expiresAt-g.issuedAt>WEEK||g.expiresAt<=g.issuedAt)return null;
  return g;
 }catch{return null}
}
async function authorized(token,g){
 if(!g||!HEX.test(token||''))return false;
 const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token))),b=>b.toString(16).padStart(2,'0')).join('');
 let diff=0;for(let i=0;i<64;i++)diff|=digest.charCodeAt(i)^g.hash.charCodeAt(i);
 return diff===0;
}
function session(request){
 const hits=(request.headers.get('Cookie')||'').split(';').map(x=>x.trim()).filter(x=>x.startsWith(COOKIE+'='));
 return hits.length===1?hits[0].slice(COOKIE.length+1):'';
}
function isAsset(path){
 if(path==='/panda-voice-pilot.html'||path==='/diagnostics-build.json')return true;
 return /^\/(?:assets|panda-tone-lab-v35\/assets)\/[\p{L}\p{N}._/-]+$/u.test(path)&&
 !path.split('/').slice(1).some(x=>!x||x==='..'||x.startsWith('.'))&&
 !/(?:user-voice|learner-record|credentials|secret|private[-_]?key|password|backup)/i.test(path)&&
 /\.(?:mjs|js|css|json|webp|png|jpe?g|svg|gif|avif|ico|mp3|ogg|wav|m4a|aac|mp4|webm|woff2?|ttf|wasm|data|onnx|bin|txt)$/i.test(path);
}
function invite(){
 const nonce=Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
 const html='<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Panda AI 测试</title><h1>🐼 Panda AI</h1><p id="status">正在打开测试版… / Открываю тестовую версию…</p><form id="join" method="post" action="/redeem"><input type="hidden" name="token" id="token"></form><script nonce="'+nonce+'">const t=location.hash.slice(1);history.replaceState(null,"","/invite");if(/^[a-f0-9]{64}$/.test(t)){document.getElementById("token").value=t;document.getElementById("join").submit()}else{document.getElementById("status").textContent="请使用邀请二维码。 / Открой QR-приглашение."}</script></html>';
 // Same-origin form POSTs need a real Origin for the CSRF check in redeem().
 return reply(html,200,{'Content-Type':'text/html; charset=utf-8','Referrer-Policy':'same-origin','Content-Security-Policy':"default-src 'none'; script-src 'nonce-"+nonce+"'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'"});
}
async function redeem(request,url,g,now){
 if(request.headers.get('Origin')!==url.origin)return reply('Forbidden',403);
 if(!(request.headers.get('Content-Type')||'').startsWith('application/x-www-form-urlencoded'))return reply('Unsupported media type',415);
 const reader=request.body?.getReader();if(!reader)return reply('Invalid invitation',400);
 let size=0;const chunks=[];while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>256){await reader.cancel();return reply('Too large',413)}chunks.push(value)}
 const bytes=new Uint8Array(size);let pos=0;for(const chunk of chunks){bytes.set(chunk,pos);pos+=chunk.length}
 const form=new URLSearchParams(new TextDecoder().decode(bytes)),token=form.get('token')||'';
 if(form.getAll('token').length!==1||!await authorized(token,g))return reply('邀请已失效。 / Приглашение недействительно или просрочено.',401);
 return reply(null,303,{'Location':ENTRY,'Set-Cookie':COOKIE+'='+token+'; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age='+Math.max(0,g.expiresAt-now)});
}
export async function handle(request,env,now=Math.floor(Date.now()/1000)){
 const url=new URL(request.url),method=request.method;
 if(url.protocol!=='https:')return reply('HTTPS required',403);
 const g=grant(env,now);
 if(url.pathname==='/invite'&&method==='GET')return invite();
 if(url.pathname==='/redeem'&&method==='POST')return redeem(request,url,g,now);
 if(method!=='GET'&&method!=='HEAD')return reply('Method not allowed',405);
 let path;try{path=decodeURIComponent(url.pathname)}catch{return reply('Not found',404)}
 if(path==='/')return reply(null,303,{'Location':await authorized(session(request),g)?ENTRY:'/invite'});
 if(!isAsset(path))return reply('Not found',404);
 if(!await authorized(session(request),g))return reply('邀请已失效。 / Требуется действующий QR-пропуск.',401);
 if(!env.ASSETS)return reply('Service unavailable',503);
 if(path==='/panda-voice-pilot.html'&&url.search!==ENTRY.slice(ENTRY.indexOf('?')))return reply(null,303,{'Location':ENTRY});
 const asset=await env.ASSETS.fetch(request);
 if(asset.status>=300&&asset.status<400&&asset.status!==304)return reply('Not found',404);
 const headers=new Headers(asset.headers);
 for(const [key,value] of Object.entries(baseHeaders))headers.set(key,value);
 headers.delete('Set-Cookie');headers.delete('Access-Control-Allow-Origin');
 headers.set('Content-Security-Policy',"frame-ancestors 'none'; object-src 'none'; base-uri 'self'");
 return new Response(asset.body,{status:asset.status,headers});
}
export default {async fetch(request,env){try{return await handle(request,env)}catch{return reply('Service unavailable',503)}}};
