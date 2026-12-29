import {streamToVendor} from './stream.mjs';
// One authenticated, consented utterance per browser socket; no credential in URL.
export function attachOwnerSocket(socket,env,{authorize,reserve,open,collect,stream=streamToVendor}){
 const abort=new AbortController();const start=performance.now(),ms=()=>Math.round(performance.now()-start),diagnostics={};let trace=false,alternatives=false;let state='auth',total=0,voiced=0,remaining,controller,started=false,ended=false,closed=false;
 const body=new ReadableStream({start(c){controller=c}});
 const send=x=>{if(!closed)socket.send(JSON.stringify(x))};
 const cleanup=()=>{if(closed)return;closed=true;clearTimeout(timer);abort.abort();try{controller.error(Error('CANCELLED'))}catch{};try{socket.close(1000,'done')}catch{}};
 const report=()=>trace?{diagnostics:{...diagnostics,receivedBytes:total}}:{};
 const fail=code=>{if(closed)return;try{send({type:'error',code,remaining,...report()})}finally{cleanup()}};
 const timer=setTimeout(()=>fail('TIMEOUT'),38000);
 const run=async()=>{
  try{
   diagnostics.reserveStartMs=ms();remaining=await reserve();diagnostics.reserveEndMs=ms();
   if(closed)return;
   diagnostics.streamStartMs=ms();const text=await stream({body,signal:abort.signal},env,{open,collect,diagnostics:trace?diagnostics:null,alternatives});
   if(!closed){send({type:'result',...(alternatives?text:{text}),remaining,...report()});cleanup()}
  }catch(e){const code=String(e?.message||'');fail(/^(LIMIT|QUOTA|AUDIO_[A-Z_]+|VENDOR_[A-Z_]+|CANCELLED)$/.test(code)?code:'VENDOR_CONNECTION')}
 };
 socket.addEventListener('close',cleanup);socket.addEventListener('error',cleanup);
 let queue=Promise.resolve(),pending=0;
 async function handle(data){
  if(closed)return;
  if(state==='auth'){
   state='authenticating';
   try{
    if(typeof data!=='string'||data.length>600){fail('UNAUTHORIZED');return}
    const m=JSON.parse(data);
    if(m.type!=='start'||m.consent!==true||typeof m.code!=='string'||m.code.length>200||!(await authorize(m.code))){fail('UNAUTHORIZED');return}
    if(closed)return;trace=m.diagnostics===true;alternatives=m.alternatives===true;diagnostics.authorizedMs=ms();state='ready';send({type:'ready'});
   }catch{fail('UNAUTHORIZED')}
   return;
  }
  if(state!=='ready'||ended){fail('PROTOCOL');return}
  if(typeof data==='string'){
   if(data!=='end'){fail('PROTOCOL');return}
   ended=true;diagnostics.receivedEndMs=ms();
   if(!started){fail('AUDIO_TOO_SHORT_OR_QUIET');return}
   try{controller.close()}catch{fail('PROTOCOL')}
   return;
  }
  // Cloudflare may deliver binary frames as Blob, ArrayBuffer, or an ArrayBuffer view.
  // Validate size before conversion; the serial message queue keeps end behind all audio.
  let bytes;
  try{
   const tag=Object.prototype.toString.call(data);
   const size=tag==='[object Blob]'?data.size:data?.byteLength;
   if(!Number.isInteger(size)||size===0||size>8192||size%2){fail('AUDIO_FORMAT');return}
   if(tag==='[object Blob]')bytes=new Uint8Array(await data.arrayBuffer());
   else if(ArrayBuffer.isView(data))bytes=new Uint8Array(data.buffer,data.byteOffset,data.byteLength);
   else if(tag==='[object ArrayBuffer]')bytes=new Uint8Array(data);
   else {fail('AUDIO_FORMAT');return}
   if(bytes.length!==size){fail('AUDIO_FORMAT');return}
  }catch{fail('AUDIO_FORMAT');return}
  if(closed)return;
  if(total===0)diagnostics.receivedFirstMs=ms();diagnostics.receivedLastMs=ms();total+=bytes.length;
  if(total>512000){fail('AUDIO_LIMIT');return}
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  for(let i=0;i<bytes.length;i+=2)if(Math.abs(view.getInt16(i,true))>=180)voiced++;
  controller.enqueue(bytes);
  // Do not spend quota or connect to iFLYTEK for silent or too-short input.
  if(!started&&total>=6400&&voiced>=160){started=true;void run()}
 }
 socket.addEventListener('message',e=>{
  if(closed)return;
  // Bound queued events, including an abusive client that sends before authorization.
  const data=e.data;
  if(typeof data==='string'){if(data.length>600){fail(state==='auth'?'UNAUTHORIZED':'PROTOCOL');return}}
  else {const size=data?.size??data?.byteLength;if(!Number.isInteger(size)||size<1||size>8192||size%2){fail(state==='auth'?'UNAUTHORIZED':'AUDIO_FORMAT');return}}
  if(++pending>128){fail('AUDIO_LIMIT');return}
  queue=queue.then(()=>handle(data)).catch(()=>fail('PROTOCOL')).finally(()=>{pending--});
  return queue;
 });
 return {cancel:cleanup};
}
