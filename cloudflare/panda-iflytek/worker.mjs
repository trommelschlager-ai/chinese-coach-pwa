// Isolated research bridge. Public assessment remains disabled.
const VERSION="cf-pilot-20261209-7";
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
export default {async fetch(request,env={}){
 const u=new URL(request.url);
 if(request.method==="GET"&&(u.pathname==="/"||u.pathname==="/health"))return json({service:"panda-iflytek",version:VERSION,status:"ok",assessmentEnabled:false});
 if(u.pathname!=="/internal/ise-sentences"||request.method!=="POST")return json({error:"PILOT_DISABLED",assessmentEnabled:false},503);
 const expiry=Number(env.PILOT_EXPIRES);
 if(!env.PILOT_AUTH||!Number.isFinite(expiry)||Date.now()>=expiry||expiry-Date.now()>600000||Date.now()>=Date.parse("2027-03-01T00:00:00Z"))return json({error:"SMOKE_DISABLED"},503);
 if(!equal(request.headers.get("authorization"),"Bearer "+env.PILOT_AUTH))return json({error:"UNAUTHORIZED"},403);
 if(!env.IFLYTEK_APP_ID||!env.IFLYTEK_API_KEY||!env.IFLYTEK_API_SECRET||!env.PILOT_PCM_MATRIX)return json({error:"NOT_CONFIGURED"},503);
 const size=Number(request.headers.get("content-length"));
 if(!Number.isInteger(size)||size<3200||size>256000||size%2||!request.body)return json({error:"INVALID_AUDIO"},400);
 const rd=request.body.getReader();let offset=0;const pcm=new Uint8Array(size);
 try{for(;;){const {done,value}=await rd.read();if(done)break;if(offset+value.byteLength>size){await rd.cancel();return json({error:"INVALID_AUDIO"},400)}pcm.set(value,offset);offset+=value.byteLength}}catch{return json({error:"INVALID_AUDIO"},400)}
 const prompt=u.searchParams.get("prompt"),chars=["我是学生","今天下雨","你是老师吗"];
 if(!chars.includes(prompt))return json({error:"INVALID_PROMPT"},400);
 let hashes;try{hashes=JSON.parse(env.PILOT_PCM_MATRIX)}catch{return json({error:"NOT_CONFIGURED"},503)}
 if(offset!==size||!Array.isArray(hashes)||hashes.length!==3||!hashes.every(h=>typeof h==="string"&&/^[a-f0-9]{64}$/.test(h)))return json({error:"INVALID_AUDIO"},400);
 const digest=hex(new Uint8Array(await crypto.subtle.digest("SHA-256",pcm)));
 if(!equal(digest,hashes[chars.indexOf(prompt)]))return json({error:"INVALID_AUDIO"},400);
 // Authenticated, validated dry-run: never opens an ISE connection.
 if(u.searchParams.get("mode")==="ready")return json({mode:"ready",version:VERSION,hashVerified:true,vendorRequests:0});
 const start=Date.now();
 try {
  const evidence=await assess(env,pcm,prompt);
  return json({mode:"research",prompt,...evidence,elapsedMs:Date.now()-start,canAffectProgress:false});
 }catch(e){
  const code=String(e?.message||"");
  return json({error:/^(UPGRADE_FAILED|SOCKET_ERROR|SOCKET_CLOSED|SOCKET_ACCEPT|TIMEOUT|SEND_FAILED|BAD_VENDOR_RESPONSE|VENDOR_[0-9]+)$/.test(code)?code:"ASSESSMENT_UNAVAILABLE"},502);
 }
}};
