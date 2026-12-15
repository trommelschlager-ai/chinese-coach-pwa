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
 const html=`<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Panda AI · Вход</title>
 <style nonce="${nonce}">*{box-sizing:border-box}body{margin:0;padding:24px 16px;min-height:100svh;display:grid;place-items:center;background:#edf5fc;color:#173653;font:16px/1.5 system-ui,sans-serif}main{background:#fff;border-radius:22px;box-shadow:0 8px 28px #17365318;padding:26px;width:min(100%,380px)}h1{font-size:28px;margin:0 0 10px}p{margin:0 0 18px}button{width:100%;min-height:48px;border:0;border-radius:14px;background:#143f65;color:white;font:inherit;font-weight:700;padding:9px 10px}button small{display:block;font-weight:400}button:disabled{opacity:.65}button:focus-visible{outline:3px solid #ae5b18;outline-offset:3px}#help{font-size:14px;margin:14px 0 0;color:#405770}#status:not(:empty){margin-top:14px}</style>
 <main><h1>🐼 Panda AI</h1><p>Чтобы открыть звонок, выбери фото с QR-приглашением.<br><span lang="zh-CN">请选择邀请二维码图片以进入通话。</span></p>
 <button id="choose" type="button">Выбрать QR из галереи<small lang="zh-CN">从相册选择二维码</small></button>
 <input id="photo" type="file" accept="image/*" hidden><p id="status" role="status"></p>
 <p id="help">Есть ссылка-приглашение? Просто нажми на неё в чате.</p>
 <form id="join" method="post" action="/redeem"><input type="hidden" name="token" id="token"></form>
 <noscript>Для входа нужен браузер с JavaScript. / 请使用支持 JavaScript 的浏览器。</noscript></main>
 <script nonce="${nonce}">(()=>{"use strict";
 const el=id=>document.getElementById(id),photo=el("photo"),button=el("choose"),status=el("status"),nonce=document.currentScript.nonce;
 const valid=value=>/^[a-f0-9]{64}$/.test(value);
 function enter(token){el("token").value=token;button.disabled=true;status.textContent="Открываю звонок… / 正在打开通话…";el("join").submit()}
 const fragment=location.hash.slice(1);history.replaceState(null,"","/invite");if(valid(fragment)){enter(fragment);return}
 if(fragment)status.textContent="Это не приглашение Panda AI. / 这不是 Panda AI 邀请。";
 button.addEventListener("click",()=>photo.click());
 let decoder;
 function getDecoder(){
  if(typeof window.jsQR==="function")return Promise.resolve(window.jsQR);
  if(!decoder)decoder=new Promise((resolve,reject)=>{
   const s=document.createElement("script");s.nonce=nonce;s.src="/invite-qr.js";s.onload=()=>typeof window.jsQR==="function"?resolve(window.jsQR):reject();s.onerror=reject;document.head.append(s)
  }).catch(err=>{decoder=null;throw err});
  return decoder;
 }
 function decodeInvitation(raw){
  try{const u=new URL(raw.trim());return u.origin===location.origin&&u.pathname==="/invite"&&!u.search&&!u.username&&!u.password&&valid(u.hash.slice(1))?u.hash.slice(1):null}catch{return null}
 }
 async function readImage(file){
  const objectURL=URL.createObjectURL(file);
  try{const img=new Image();await new Promise((ok,fail)=>{img.onload=ok;img.onerror=fail;img.src=objectURL});
   const scale=Math.min(1,1600/Math.max(img.naturalWidth,img.naturalHeight)),canvas=document.createElement("canvas");canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));const ctx=canvas.getContext("2d",{willReadFrequently:true});ctx.drawImage(img,0,0,canvas.width,canvas.height);
   const pixels=ctx.getImageData(0,0,canvas.width,canvas.height),scan=await getDecoder();return scan(pixels.data,pixels.width,pixels.height)?.data;
  }finally{URL.revokeObjectURL(objectURL)}
 }
 photo.addEventListener("change",async()=>{
  const file=photo.files[0];photo.value="";if(!file)return;
  if(!file.type.startsWith("image/")||file.size>12*1024*1024){status.textContent="Выбери JPEG или PNG до 12 МБ. / 请选择不超过 12 MB 的图片。";return}
  button.disabled=true;status.textContent="Читаю QR… / 正在读取二维码…";
  try{const raw=await readImage(file);const token=raw&&decodeInvitation(raw);if(token){enter(token);return}
   status.textContent=raw?"Этот QR не от Panda AI. / 这不是 Panda AI 的二维码。":"QR не найден. Выбери чёткое фото целиком. / 未找到二维码，请选择完整清晰的图片。";
  }catch{status.textContent="Не удалось прочитать фото. Можно открыть ссылку-приглашение из чата。 / 无法读取图片，请尝试打开聊天中的邀请链接。";}
  button.disabled=false;
 });
 })();</script></html>`;
 // Keep the same-origin Origin header on the redemption form.
 return reply(html,200,{'Content-Type':'text/html; charset=utf-8','Referrer-Policy':'same-origin','X-Panda-Tone-View':'shared-scale-v1','Content-Security-Policy':"default-src 'none'; script-src 'nonce-"+nonce+"'; style-src 'nonce-"+nonce+"'; img-src blob:; form-action 'self'; base-uri 'none'; frame-ancestors 'none'"});
}
async function publicDecoder(request,env){
 if(!env.ASSETS)return reply('Service unavailable',503);
 const r=await env.ASSETS.fetch(request);
 if(!r.ok)return reply('Not found',404);
 return reply(r.body,200,{'Content-Type':'application/javascript; charset=utf-8'});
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
 if(url.pathname==='/invite'&&method==='GET')return await authorized(session(request),g)?reply(null,303,{'Location':ENTRY}):invite();
 if(url.pathname==='/invite-qr.js'&&method==='GET')return publicDecoder(request,env);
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

