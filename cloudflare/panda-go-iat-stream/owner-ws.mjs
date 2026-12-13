import {streamToVendor} from './stream.mjs';
// One authenticated, consented utterance per browser socket; no credential in URL.
export function attachOwnerSocket(socket,env,{authorize,reserve,open,collect,stream=streamToVendor}){
 const abort=new AbortController();let state='auth',total=0,voiced=0,remaining,controller,started=false,ended=false,closed=false;
 const body=new ReadableStream({start(c){controller=c}});
 const send=x=>{if(!closed)socket.send(JSON.stringify(x))};
 const cleanup=()=>{if(closed)return;closed=true;clearTimeout(timer);abort.abort();try{controller.error(Error('CANCELLED'))}catch{};try{socket.close(1000,'done')}catch{}};
 const fail=code=>{if(closed)return;try{send({type:'error',code,remaining})}finally{cleanup()}};
 const timer=setTimeout(()=>fail('TIMEOUT'),22000);
 const run=async()=>{
  try{
   remaining=await reserve();
   if(closed)return;
   const text=await stream({body,signal:abort.signal},env,{open,collect});
   if(!closed){send({type:'result',text,remaining});cleanup()}
  }catch(e){const code=String(e?.message||'');fail(/^(LIMIT|QUOTA|AUDIO_[A-Z_]+|VENDOR_[A-Z_]+|CANCELLED)$/.test(code)?code:'VENDOR_CONNECTION')}
 };
 socket.addEventListener('close',cleanup);socket.addEventListener('error',cleanup);
 socket.addEventListener('message',async e=>{
  if(closed)return;
  if(state==='auth'){
   state='authenticating';
   try{
    if(typeof e.data!=='string'||e.data.length>600){fail('UNAUTHORIZED');return}
    const m=JSON.parse(e.data);
    if(m.type!=='start'||m.consent!==true||typeof m.code!=='string'||m.code.length>200||!(await authorize(m.code))){fail('UNAUTHORIZED');return}
    if(closed)return;state='ready';send({type:'ready'});
   }catch{fail('UNAUTHORIZED')}
   return;
  }
  if(state!=='ready'||ended){fail('PROTOCOL');return}
  if(typeof e.data==='string'){
   if(e.data!=='end'){fail('PROTOCOL');return}
   ended=true;
   if(!started){fail('AUDIO_TOO_SHORT_OR_QUIET');return}
   try{controller.close()}catch{fail('PROTOCOL')}
   return;
  }
  if(!(e.data instanceof ArrayBuffer)||e.data.byteLength===0||e.data.byteLength>8192||e.data.byteLength%2){fail('AUDIO_FORMAT');return}
  const bytes=new Uint8Array(e.data);total+=bytes.length;
  if(total>256000){fail('AUDIO_LIMIT');return}
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  for(let i=0;i<bytes.length;i+=2)if(Math.abs(view.getInt16(i,true))>=180)voiced++;
  controller.enqueue(bytes);
  // Do not spend quota or connect to iFLYTEK for silent or too-short input.
  if(!started&&total>=6400&&voiced>=160){started=true;void run()}
 });
 return {cancel:cleanup};
}
