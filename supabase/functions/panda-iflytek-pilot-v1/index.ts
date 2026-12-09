// Experimental prompted Mandarin ISE only. Not a free-form recognizer.
// Fail closed before audio transmission unless owner auth, enable flag and quota RPC are configured.
const ORIGIN="https://trommelschlager-ai.github.io";
const HOST="ise-api-sg.xf-yun.com",PATH="/v2/ise";
const PROMPTS=["刚看到","我现在不太方便","好，我这就发"];
const env=(key:string)=>Deno.env.get(key)||"";
const b64=(bytes:Uint8Array)=>{let out="";for(let i=0;i<bytes.length;i+=8192)out+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(out)};
const enc=new TextEncoder();
function response(body:unknown,status=200){return new Response(JSON.stringify(body),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store","access-control-allow-origin":ORIGIN,"access-control-allow-headers":"authorization,apikey,content-type","access-control-allow-methods":"POST,OPTIONS",vary:"Origin"}})}
async function signedUrl(){
 const date=new Date().toUTCString();
 const key=await crypto.subtle.importKey("raw",enc.encode(env("IFLYTEK_API_SECRET")),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
 const signature=b64(new Uint8Array(await crypto.subtle.sign("HMAC",key,enc.encode("host: "+HOST+"\ndate: "+date+"\nGET "+PATH+" HTTP/1.1"))));
 const authorization=b64(enc.encode('api_key="'+env("IFLYTEK_API_KEY")+'", algorithm="hmac-sha256", headers="host date request-line", signature="'+signature+'"'));
 const q=new URLSearchParams({authorization,date,host:HOST});return "wss://"+HOST+PATH+"?"+q;
}
function normalize(xml:string){
 if(xml.length>500000||/<!DOCTYPE|<!ENTITY/i.test(xml))throw Error("BAD_VENDOR_RESPONSE");
 // No entity expansion, no raw XML exposure; whitelist numerical fields only.
 const nodes=[];const pattern=/<(read_sentence|sentence|word|syll|phone)\b([^<>]*)>/g;
 for(const m of xml.matchAll(pattern)){
  const a:Record<string,string>={};for(const v of m[2].matchAll(/([a-z_]+)="([^"]*)"/g))a[v[1]]=v[2];
  const row:Record<string,unknown>={tag:m[1]};
  if(a.content&&/^[\p{Script=Han}A-Za-z0-9ü: ]{1,80}$/u.test(a.content))row.content=a.content;
  for(const k of ["tone_score","total_score","phone_score","accuracy_score","fluency_score","integrity_score","perr_msg","beg_pos","end_pos"]){
   if(a[k]!==undefined&&a[k]!==""&&Number.isFinite(Number(a[k])))row[k]=Number(a[k]);
  }
  if(a.is_rejected!==undefined)row.is_rejected=a.is_rejected==="true";
  nodes.push(row);if(nodes.length>250)throw Error("BAD_VENDOR_RESPONSE");
 }
 if(!nodes.length)throw Error("BAD_VENDOR_RESPONSE");return nodes;
}
async function assess(pcm:Uint8Array,prompt:string){
 const ws=new WebSocket(await signedUrl());
 return await new Promise<unknown>((resolve,reject)=>{
 let done=false;const finish=(e?:Error,result?:unknown)=>{if(done)return;done=true;clearTimeout(timeout);try{ws.close()}catch{};if(e)reject(e);else resolve(result)};
 const timeout=setTimeout(()=>finish(Error("TIMEOUT")),25000);
 ws.onerror=()=>finish(Error("VENDOR_ERROR"));ws.onclose=()=>finish(Error("VENDOR_CLOSED"));
 ws.onmessage=e=>{try{if(typeof e.data!=="string")throw Error("BAD_VENDOR_RESPONSE");const d=JSON.parse(e.data);if(d.code!==0)throw Error("VENDOR_ERROR");if(String(d.data?.status)==="2"){const xml=new TextDecoder().decode(Uint8Array.from(atob(d.data.data),c=>c.charCodeAt(0)));finish(undefined,normalize(xml))}}catch{finish(Error("VENDOR_ERROR"))}};
 ws.onopen=async()=>{try{
 ws.send(JSON.stringify({common:{app_id:env("IFLYTEK_APP_ID")},business:{sub:"ise",ent:"cn_vip",category:"read_sentence",cmd:"ssb",text:"\ufeff"+prompt,tte:"utf-8",ttp_skip:true,aue:"raw",auf:"audio/L16;rate=16000",rstcd:"utf8",rst:"entirety",ise_unite:"1",extra_ability:"syll_phone_err_msg;multi_dimension",group:"adult"},data:{status:0,data:""}}));
 for(let i=0;i<pcm.length&&!done;i+=1280){ws.send(JSON.stringify({business:{cmd:"auw",aus:i===0?1:2,aue:"raw"},data:{status:1,data:b64(pcm.subarray(i,i+1280))}}));await new Promise(r=>setTimeout(r,40))}
 if(!done)ws.send(JSON.stringify({business:{cmd:"auw",aus:4,aue:"raw"},data:{status:2,data:""}}));
 }catch{finish(Error("VENDOR_ERROR"))}};
 });
}
Deno.serve(async(req)=>{
 if(req.headers.get("origin")!==ORIGIN)return response({error:"ORIGIN"},403);
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers:{"access-control-allow-origin":ORIGIN,"access-control-allow-methods":"POST,OPTIONS","access-control-allow-headers":"authorization,apikey,content-type",vary:"Origin"}});
 if(req.method!=="POST")return response({error:"METHOD"},405);
 const enabled=env("PANDA_IFLYTEK_PILOT_ENABLED")==="true"&&Date.now()<Date.parse("2027-03-01T00:00:00Z");
 const required=["IFLYTEK_APP_ID","IFLYTEK_API_KEY","IFLYTEK_API_SECRET","PANDA_IFLYTEK_PILOT_UID","SUPABASE_URL","SUPABASE_ANON_KEY","SUPABASE_SERVICE_ROLE_KEY"];
 if(!enabled||required.some(k=>!env(k)))return response({error:"PILOT_DISABLED"},503);
 const token=req.headers.get("authorization");if(!token?.startsWith("Bearer "))return response({error:"AUTH_REQUIRED"},401);
 try{
 const auth=await fetch(env("SUPABASE_URL")+"/auth/v1/user",{headers:{apikey:env("SUPABASE_ANON_KEY"),authorization:token},signal:AbortSignal.timeout(8000)});
 if(!auth.ok)return response({error:"AUTH_REQUIRED"},401);
 const user=await auth.json();if(user.id!==env("PANDA_IFLYTEK_PILOT_UID"))return response({error:"OWNER_ONLY"},403);
 if(!req.body)return response({error:"INVALID_AUDIO"},400);
 const reader=req.body.getReader();let len=0;const chunks:Uint8Array[]=[];
 for(;;){const x=await reader.read();if(x.done)break;len+=x.value.byteLength;if(len>350000){await reader.cancel();return response({error:"INVALID_AUDIO"},413)}chunks.push(x.value)}
 const all=new Uint8Array(len);let pos=0;for(const c of chunks){all.set(c,pos);pos+=c.length}
 let body;try{body=JSON.parse(new TextDecoder().decode(all))}catch{return response({error:"INVALID_AUDIO"},400)}
 if(body?.consent!==true||!Number.isInteger(body.promptId)||body.promptId<0||body.promptId>=PROMPTS.length||typeof body.pcm!=="string"||!/^[-A-Za-z0-9+/=]+$/.test(body.pcm))return response({error:"INVALID_AUDIO"},400);
 let pcm:Uint8Array;try{pcm=Uint8Array.from(atob(body.pcm),c=>c.charCodeAt(0))}catch{return response({error:"INVALID_AUDIO"},400)}
 if(pcm.length<3200||pcm.length>256000||pcm.length%2)return response({error:"INVALID_AUDIO"},400);
 // Atomic total cap, never retry automatically. Failed vendor calls also consume a reserved slot.
 const secret=env("SUPABASE_SERVICE_ROLE_KEY");
 const reserve=await fetch(env("SUPABASE_URL")+"/rest/v1/rpc/panda_iflytek_reserve_v1",{method:"POST",headers:{apikey:secret,authorization:"Bearer "+secret,"content-type":"application/json"},body:"{}",signal:AbortSignal.timeout(8000)});
 if(!reserve.ok)return response({error:"QUOTA_UNAVAILABLE"},503);
 const used=await reserve.json();if(!Number.isInteger(used)||used<1||used>36)return response({error:"PILOT_LIMIT"},429);
 const started=performance.now();const evidence=await assess(pcm,PROMPTS[body.promptId]);
 return response({mode:"research",prompt:PROMPTS[body.promptId],evidence,elapsedMs:Math.round(performance.now()-started),remaining:36-used,canAffectProgress:false});
 }catch{return response({error:"ASSESSMENT_UNAVAILABLE"},503)}
});