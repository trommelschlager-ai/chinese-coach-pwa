import {tutor} from './teacher.mjs';
// Private, token-gated pilot. No public browser endpoint, no client-side API secret.
const json=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
export default {
 async fetch(request,env){
  const url=new URL(request.url);
  if(url.pathname!=='/tutor'||request.method!=='POST')return json({ok:false,reason:'not-found'},404);
  if(!env.PANDA_PILOT_TOKEN||env.PANDA_PILOT_TOKEN.length<32||!env.AI)return json({ok:false,reason:'disabled'},503);
  if(request.headers.get('Authorization')!=='Bearer '+env.PANDA_PILOT_TOKEN)return json({ok:false,reason:'unauthorized'},401);
  if(!request.headers.get('Content-Type')?.toLowerCase().startsWith('application/json'))return json({ok:false,reason:'content-type'},415);
  if(Number(request.headers.get('Content-Length')||0)>8192)return json({ok:false,reason:'too-large'},413);
  let input;
  try{
   const reader=request.body?.getReader();if(!reader)return json({ok:false,reason:'invalid-input'},400);
   const decoder=new TextDecoder('utf-8',{fatal:true});let body='',bytes=0;
   for(;;){const {done,value}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>8192){await reader.cancel();return json({ok:false,reason:'too-large'},413)}body+=decoder.decode(value,{stream:true})}
   body+=decoder.decode();input=JSON.parse(body);
  }catch{return json({ok:false,reason:'invalid-input'},400)}
  const result=await tutor(input,(model,params)=>env.AI.run(model,params));
  return json(result,result.ok?200:result.reason==='invalid-input'?400:503);
 }
};
