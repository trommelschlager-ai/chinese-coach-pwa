const TARGET={"八":1,"来":2,"闪":3,"爸":4};
const HOST='ise-api-sg.xf-yun.com',PATH='/v2/ise';
const U={kind:'uncertain'};
const b64=arr=>{let out='';for(let i=0;i<arr.length;i+=8192)out+=String.fromCharCode(...arr.subarray(i,i+8192));return btoa(out)};
const te=new TextEncoder(),td=new TextDecoder('utf-8',{fatal:true});
export async function sha256(s){return [...new Uint8Array(await crypto.subtle.digest('SHA-256',te.encode(s)))].map(b=>b.toString(16).padStart(2,'0')).join('')}
const attrs=s=>Object.fromEntries([...s.matchAll(/([A-Za-z_][A-Za-z0-9_]*)\s*=\s*["']([^"']*)["']/g)].map(m=>[m[1],m[2]]));
export function decodeIse(xml,target,tone){
 if(typeof xml!=='string'||xml.length>2e6||/<!\s*(?:DOCTYPE|ENTITY)|\0/i.test(xml))return U;
 const papers=[...xml.matchAll(/<rec_paper\b[^>]*>([\s\S]*?)<\/rec_paper>/g)];
 if(papers.length!==1)return U;
 const nodes=[...papers[0][1].matchAll(/<read_syllable\b([^>]*)>([\s\S]*?)<\/read_syllable>/g)];
 if(nodes.length!==1)return U;
 const a=attrs(nodes[0][1]); if(a.except_info!=='0'||['true','1'].includes(a.is_rejected))return U;
 const sylls=[...nodes[0][2].matchAll(/<syll\b([^>]*)>([\s\S]*?)<\/syll>/g)].filter(s=>attrs(s[1]).rec_node_type==='paper');
 if(sylls.length!==1)return U;
 const y=attrs(sylls[0][1]);if(y.content!==target||y.dp_message!=='0'||!(Number(y.end_pos)>Number(y.beg_pos)))return U;
 const phones=[...sylls[0][2].matchAll(/<phone\b([^>]*)\/?\s*>/g)].map(m=>attrs(m[1]));
 const v=phones.filter(p=>p.is_yun==='1');
 if(v.length!==1||phones.some(p=>p.dp_message!=='0')||v[0].mono_tone!=='TONE'+tone)return U;
 const toneScore=Number(a.tone_score),phoneScore=Number(a.phone_score),err=v[0].perr_msg;
 if(!a.tone_score||!a.phone_score||!(toneScore>=0&&toneScore<=100)||!(phoneScore>=0&&phoneScore<=100)||!['0','1','2','3'].includes(err))return U;
 return {kind:'valid',toneScore,phoneScore,error:Number(err)};
}
async function signedUrl(key,secret){
 const date=new Date().toUTCString(),msg='host: '+HOST+'\ndate: '+date+'\nGET '+PATH+' HTTP/1.1';
 const cryptoKey=await crypto.subtle.importKey('raw',te.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);
 const signature=b64(new Uint8Array(await crypto.subtle.sign('HMAC',cryptoKey,te.encode(msg))));
 const auth=b64(te.encode('api_key="'+key+'", algorithm="hmac-sha256", headers="host date request-line", signature="'+signature+'"'));
 return 'https://'+HOST+PATH+'?'+new URLSearchParams({authorization:auth,date,host:HOST});
}
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function callIse(env,pcm,target,tone){
 const response=await fetch(await signedUrl(env.ISE_API_KEY,env.ISE_API_SECRET),{headers:{Upgrade:'websocket'}});
 if(response.status!==101||!response.webSocket)throw Error('provider-unavailable');
 const ws=response.webSocket;
 let timer,settled=false,finishSent=false;
 const result=new Promise((resolve,reject)=>{
  const done=(value,error)=>{if(settled)return;settled=true;clearTimeout(timer);try{ws.close(1000,'done')}catch{};error?reject(Error('provider-unavailable')):resolve(value)};
  timer=setTimeout(()=>done(null,true),18000);
  ws.addEventListener('error',()=>done(null,true));
  ws.addEventListener('close',()=>{if(!settled)done(null,true)});
  ws.addEventListener('message',e=>{
   try{const msg=JSON.parse(typeof e.data==='string'?e.data:td.decode(e.data));
    if(msg.code!==0){done(null,true);return}
    if(msg.data?.status!==2)return;
    if(!finishSent||typeof msg.data.data!=='string'||msg.data.data.length>3e6){done(null,true);return}
    const raw=Uint8Array.from(atob(msg.data.data),c=>c.charCodeAt(0));
    done(decodeIse(td.decode(raw),target,tone),false);
   }catch{done(null,true)}
  });
  ws.accept();
  (async()=>{
   try{ws.send(JSON.stringify({common:{app_id:env.ISE_APP_ID},business:{sub:'ise',ent:'cn_vip',category:'read_syllable',cmd:'ssb',text:'\ufeff'+target,tte:'utf-8',ttp_skip:true,aue:'raw',auf:'audio/L16;rate=16000',rstcd:'utf8',rst:'entirety',ise_unite:'1',extra_ability:'syll_phone_err_msg;pitch;multi_dimension',group:'adult',check_type:'common'},data:{status:0}}));
    for(let i=0;i<pcm.length&&!settled;i+=1280){await sleep(40);if(settled)return;ws.send(JSON.stringify({business:{cmd:'auw',aus:i===0?1:2},data:{status:1,data:b64(pcm.subarray(i,i+1280))}}))}
    if(!settled){await sleep(40);finishSent=true;ws.send(JSON.stringify({business:{cmd:'auw',aus:4},data:{status:2,data:''}}))}
   }catch{done(null,true)}
  })();
 });
 return result;
}
function response(body,status=200){return new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json','Vary':'Origin','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}})}
async function bounded(req,max){let reader=req.body?.getReader();if(!reader)return null;const parts=[];let len=0;try{for(;;){let {done,value}=await reader.read();if(done)break;len+=value.length;if(len>max){await reader.cancel();return null}parts.push(value)}}finally{reader.releaseLock()}let bytes=new Uint8Array(len);let at=0;for(let p of parts){bytes.set(p,at);at+=p.length}return bytes}
function quiet(pcm){let d=new DataView(pcm.buffer,pcm.byteOffset,pcm.byteLength),s=0;for(let i=0;i<pcm.length;i+=2){let x=d.getInt16(i,true)/32768;s+=x*x}return Math.sqrt(s/(pcm.length/2))<.0003}

// Mounted only after the existing course grant check, never a public API.
export function courseFlightScore(score=callIse) {
 return async (request, env, grant) => {
  const u=new URL(request.url);
  if(!grant?.id) return response({kind:'unauthorized'},401);
  if(request.method!=='POST'||request.headers.get('Origin')!==u.origin) return response({kind:'forbidden'},403);
  if(!env.FLIGHT_SCORE_LIMITER||!env.ISE_APP_ID||!env.ISE_API_KEY||!env.ISE_API_SECRET) return response({kind:'unavailable'},503);
  const word=u.searchParams.get('word');
  if(!Object.hasOwn(TARGET,word)) return response({kind:'invalid-target'},400);
  if(request.headers.get('Content-Type')!=='application/octet-stream') return response({kind:'invalid-body'},415);
  if(Number(request.headers.get('Content-Length'))>128000) return response({kind:'too-large'},413);
  const pcm=await bounded(request,128000);
  if(!pcm) return response({kind:'too-large'},413);
  if(pcm.length<6400||pcm.length%2) return response({kind:'invalid-duration'},400);
  if(quiet(pcm)) return response({kind:'silent'});
  if(!(await env.FLIGHT_SCORE_LIMITER.limit({key:'flight:'+grant.id})).success) return response({kind:'busy'},429);
  try{return response(await score(env,pcm,word,TARGET[word]))}catch{return response({kind:'unavailable'},502)}
 };
}
export const authenticatedFlightScore = courseFlightScore();
