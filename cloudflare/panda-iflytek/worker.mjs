// Isolated research bridge. Public assessment remains disabled.
const VERSION="cf-pilot-20261209-10";
const HOST="ise-api-sg.xf-yun.com",PATH="/v2/ise";
const enc=new TextEncoder();
const headers={"content-type":"application/json; charset=utf-8","cache-control":"no-store","x-content-type-options":"nosniff"};
const json=(body,status=200)=>new Response(JSON.stringify(body),{status,headers});
function b64(bytes){let s="";for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(s)}
const hex=bytes=>Array.from(bytes,b=>b.toString(16).padStart(2,"0")).join("");
function equal(a,b){if(typeof a!=="string"||typeof b!=="string"||a.length!==b.length)return false;let diff=0;for(let i=0;i<a.length;i++)diff|=a.charCodeAt(i)^b.charCodeAt(i);return diff===0}
async function url(env){
 const date=new Date().toUTCString();
 const key=await crypto.subtle.importKey("raw",enc.encode(env.IFLYTEK_API_SECRET),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
 const sig=b64(new Uint8Array(await crypto.subtle.sign("HMAC",key,enc.encode("host: "+HOST+"\ndate: "+date+"\nGET "+PATH+" HTTP/1.1"))));
 const auth=b64(enc.encode('api_key="'+env.IFLYTEK_API_KEY+'", algorithm="hmac-sha256", headers="host date request-line", signature="'+sig+'"'));
 return "https://"+HOST+PATH+"?"+new URLSearchParams({authorization:auth,date,host:HOST});
}
function parse(raw){
 if(typeof raw!=="string"||raw.length>500000||/<!DOCTYPE|<!ENTITY/i.test(raw))throw Error("BAD_XML");
 const nodes=[...raw.matchAll(/<(read_syllable|read_word|read_sentence|sentence)\b([^<>]*)>/g)];
 let toneScore=null,rejected=false;
 for(const m of nodes){const v=m[2].match(/\btone_score="([0-9.]+)"/);if(toneScore===null&&v&&Number.isFinite(Number(v[1])))toneScore=Number(v[1]);if(/\bis_rejected="true"/i.test(m[2]))rejected=true}
 if(toneScore===null||toneScore<0||toneScore>100)throw Error("MISSING_TONE");
 const evidence=[];
 for(const m of raw.matchAll(/<(read_sentence|sentence|word|syll|phone)\b([^<>]*)>/g)){
  const attrs=Object.fromEntries([...m[2].matchAll(/([a-z_]+)="([^"]*)"/g)].map(v=>[v[1],v[2]]));
  const row={tag:m[1]};
  if(attrs.content&&/^[\p{Script=Han}A-Za-z0-9ü: ]{1,80}$/u.test(attrs.content))row.content=attrs.content;
  if(attrs.symbol&&/^[A-Za-z0-9ü: ]{1,24}$/.test(attrs.symbol))row.symbol=attrs.symbol;
  for(const k of ["tone_score","total_score","phone_score","perr_msg","beg_pos","end_pos","mono_tone"]){
   if(attrs[k]!==undefined&&attrs[k]!==""&&Number.isFinite(Number(attrs[k])))row[k]=Number(attrs[k]);
  }
  if(attrs.is_rejected!==undefined)row.is_rejected=attrs.is_rejected==="true";
  evidence.push(row);
  if(evidence.length>250)throw Error("BAD_VENDOR_RESPONSE");
 }
 return {toneScore,rejected,evidence};
}
async function assess(env,pcm,prompt){
 const resp=await fetch(await url(env),{headers:{Upgrade:"websocket"},redirect:"manual",signal:AbortSignal.timeout(12000)});
 const ws=resp.webSocket;if(!ws)throw Error("UPGRADE_FAILED");
 return await new Promise((resolve,reject)=>{
 let done=false;let timer;
 const finish=(err,result)=>{if(done)return;done=true;clearTimeout(timer);try{ws.close(1000,"complete")}catch{};if(err)reject(err);else resolve(result)};
 timer=setTimeout(()=>finish(Error("TIMEOUT")),25000);
 ws.addEventListener("error",()=>finish(Error("SOCKET_ERROR")));
 ws.addEventListener("close",()=>finish(Error("SOCKET_CLOSED")));
 ws.addEventListener("message",e=>{try{
  if(typeof e.data!=="string"||e.data.length>800000)throw Error("BAD_FRAME");
  const d=JSON.parse(e.data);if(d.code!==0){finish(Error("VENDOR_"+(Number.isInteger(d.code)?d.code:"ERROR")));return}
  if(String(d.data?.status)==="2"){const raw=new TextDecoder().decode(Uint8Array.from(atob(d.data.data),c=>c.charCodeAt(0)));finish(null,parse(raw))}
 }catch{finish(Error("BAD_VENDOR_RESPONSE"))}});
 try{ws.accept()}catch{finish(Error("SOCKET_ACCEPT"));return}
 (async()=>{try{
  ws.send(JSON.stringify({common:{app_id:env.IFLYTEK_APP_ID},business:{sub:"ise",ent:"cn_vip",category:"read_sentence",cmd:"ssb",text:"\ufeff"+prompt,tte:"utf-8",ttp_skip:true,aue:"raw",auf:"audio/L16;rate=16000",rstcd:"utf8",rst:"entirety",ise_unite:"1",extra_ability:"syll_phone_err_msg;multi_dimension",group:"adult"},data:{status:0,data:""}}));
  for(let i=0;i<pcm.length&&!done;i+=1280){ws.send(JSON.stringify({business:{cmd:"auw",aus:i===0?1:2,aue:"raw"},data:{status:1,data:b64(pcm.subarray(i,i+1280))}}));await new Promise(r=>setTimeout(r,40))}
  if(!done)ws.send(JSON.stringify({business:{cmd:"auw",aus:4,aue:"raw"},data:{status:2,data:""}}));
 }catch{finish(Error("SEND_FAILED"))}})();
 });
}

// Persisted single global cap for the owner pilot. A reserved request is never refunded.
const LIMIT=36, PROMPTS=["刚看到","我现在不太方便","好，我这就发"];
export class PilotQuota {
 constructor(state){this.sql=state.storage.sql;this.sql.exec("CREATE TABLE IF NOT EXISTS quota (id INTEGER PRIMARY KEY, used INTEGER NOT NULL)");this.sql.exec("INSERT OR IGNORE INTO quota(id,used) VALUES(1,0)")}
 async fetch(request){
  const path=new URL(request.url).pathname;
  if(request.method==="POST"&&path==="/reserve"){
   const rows=this.sql.exec("UPDATE quota SET used=used+1 WHERE id=1 AND used<36 RETURNING used").toArray();
   return rows.length?json({used:rows[0].used,remaining:LIMIT-rows[0].used}):json({error:"PILOT_LIMIT",remaining:0},429);
  }
  if(request.method==="GET"&&path==="/status"){const used=this.sql.exec("SELECT used FROM quota WHERE id=1").one().used;return json({used,remaining:LIMIT-used})}
  return json({error:"METHOD"},405);
 }
}
function configured(env){return typeof env.OWNER_ACCESS_CODE==="string"&&env.OWNER_ACCESS_CODE.length>=32&&env.PILOT_ENABLED==="true"&&Date.now()<Date.parse("2027-03-01T00:00:00Z")&&!!env.QUOTA&&!!env.IFLYTEK_APP_ID&&!!env.IFLYTEK_API_KEY&&!!env.IFLYTEK_API_SECRET}
async function boundedPCM(request){
 const size=Number(request.headers.get("content-length"));
 if(!Number.isInteger(size)||size<3200||size>256000||size%2||!request.body)return null;
 const rd=request.body.getReader(),pcm=new Uint8Array(size);let offset=0;
 try{for(;;){const {done,value}=await rd.read();if(done)break;if(offset+value.byteLength>size){await rd.cancel();return null}pcm.set(value,offset);offset+=value.byteLength}}catch{return null}
 if(offset!==size)return null;
 let peak=0;const dv=new DataView(pcm.buffer);
 for(let i=0;i<size;i+=2)peak=Math.max(peak,Math.abs(dv.getInt16(i,true)));
 return peak>=100?pcm:null;
}
export default {async fetch(request,env={}){
 const u=new URL(request.url);
 if(request.method==="GET"&&(u.pathname==="/pilot"||u.pathname==="/pilot/")){
  if(!env.ASSETS)return json({error:"ASSETS_NOT_CONFIGURED"},503);
  const asset=new URL("/pilot/index.html",u.origin);
  const r=await env.ASSETS.fetch(new Request(asset,{method:"GET"}));
  if(r.status>=300&&r.status<400){
   const next=new URL(r.headers.get("location")||"/pilot/",u.origin);
   if(next.origin!==u.origin)return json({error:"ASSET_REDIRECT"},503);
   return env.ASSETS.fetch(new Request(next,{method:"GET"}));
  }
  return r;
 }
 if(request.method==="GET"&&["/assets/panda-street-call-incoming-approved.webp","/assets/panda-street-call-active-approved.webp"].includes(u.pathname)&&env.ASSETS)return env.ASSETS.fetch(request);
 if(request.method==="GET"&&(u.pathname==="/diagnostic"||u.pathname==="/diagnostic/"||u.pathname==="/diagnostic/index.html"||u.pathname==="/diagnostic/diagnostic.mjs"||/^\/diagnostic\/modules\/panda-[a-z0-9-]+\.mjs$/.test(u.pathname))){
  if(!env.ASSETS)return json({error:"ASSETS_NOT_CONFIGURED"},503);
  const path=u.pathname==="/diagnostic"||u.pathname==="/diagnostic/"?"/diagnostic/index.html":u.pathname;
  return env.ASSETS.fetch(new Request(new URL(path,u.origin),{method:"GET"}));
 }
 if(request.method==="GET"&&(u.pathname==="/"||u.pathname==="/health"))return json({service:"panda-iflytek",version:VERSION,status:"ok",assessmentEnabled:false,ownerPilotConfigured:configured(env)});
 if(u.pathname!=="/pilot/status"&&u.pathname!=="/pilot/assess")return json({error:"PILOT_DISABLED",assessmentEnabled:false},503);
 if(!configured(env))return json({error:"PILOT_DISABLED"},503);
 if(request.headers.get("origin")!==null&&request.headers.get("origin")!==u.origin)return json({error:"ORIGIN"},403);
 if(!equal(request.headers.get("authorization"),"Bearer "+env.OWNER_ACCESS_CODE))return json({error:"UNAUTHORIZED"},403);
 const quota=env.QUOTA.get(env.QUOTA.idFromName("owner-pilot-v1-global"));
 try{
  if(u.pathname==="/pilot/status"&&request.method==="GET"){
   const r=await quota.fetch("https://quota.internal/status");if(!r.ok)return json({error:"QUOTA_UNAVAILABLE"},503);
   return json({mode:"research",remaining:(await r.json()).remaining,canAffectProgress:false});
  }
  if(u.pathname!=="/pilot/assess"||request.method!=="POST")return json({error:"METHOD"},405);
  const id=u.searchParams.get("promptId");
  if(!/^[012]$/.test(id||"")||request.headers.get("x-panda-consent")!=="yes"||request.headers.get("content-type")!=="application/octet-stream")return json({error:"INVALID_REQUEST"},400);
  const pcm=await boundedPCM(request);if(!pcm)return json({error:"INVALID_AUDIO"},400);
  const r=await quota.fetch("https://quota.internal/reserve",{method:"POST"});
  if(r.status===429)return json({error:"PILOT_LIMIT",remaining:0},429);
  if(!r.ok)return json({error:"QUOTA_UNAVAILABLE"},503);
  const q=await r.json();if(!Number.isInteger(q.used)||q.used<1||q.used>LIMIT)return json({error:"QUOTA_UNAVAILABLE"},503);
  // Only set by local test command. Deployment explicitly leaves this variable absent.
  if(env.PILOT_TEST_MODE==="local-no-vendor")return json({mode:"dry-run",remaining:q.remaining,vendorRequests:0,canAffectProgress:false});
  const start=Date.now();
  try{
   const evidence=await assess(env,pcm,PROMPTS[Number(id)]);
   return json({mode:"research",prompt:PROMPTS[Number(id)],...evidence,remaining:q.remaining,elapsedMs:Date.now()-start,canAffectProgress:false});
  }catch{return json({error:"ASSESSMENT_UNAVAILABLE",remaining:q.remaining},502)}
 }catch{return json({error:"QUOTA_UNAVAILABLE"},503)}
}};
