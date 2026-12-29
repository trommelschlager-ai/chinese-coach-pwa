const FORMAT='audio/L16;rate=16000',FRAME=1280,MAX=512000;
const encode=bytes=>btoa(String.fromCharCode(...bytes));
function sleep(ms,signal){
 if(signal.aborted)return Promise.reject(signal.reason);
 return new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>{signal.removeEventListener('abort',stop);resolve()},ms);
  function stop(){clearTimeout(timer);reject(signal.reason);}
  signal.addEventListener('abort',stop,{once:true});
 });
}
export async function* pcmFrames(body,signal){
 const reader=body.getReader();let total=0,used=0,voiced=0,frame=new Uint8Array(FRAME);
 const cancel=()=>{reader.cancel().catch(()=>{});};
 signal?.addEventListener('abort',cancel,{once:true});
 try{
  while(!signal?.aborted){
   const {done,value}=await reader.read();if(done)break;
   total+=value.length;if(total>MAX)throw Error('AUDIO_LIMIT');
   for(let i=0;i<value.length;){
    const n=Math.min(value.length-i,FRAME-used);frame.set(value.subarray(i,i+n),used);used+=n;i+=n;
    if(used===FRAME){const view=new DataView(frame.buffer);for(let j=0;j<used;j+=2)if(Math.abs(view.getInt16(j,true))>=180)voiced++;yield frame;frame=new Uint8Array(FRAME);used=0;}
   }
  }
  if(signal?.aborted)throw Error('CANCELLED');
  if(total<6400||total%2)throw Error('AUDIO_TOO_SHORT_OR_QUIET');
  if(used){const view=new DataView(frame.buffer);for(let j=0;j<used;j+=2)if(Math.abs(view.getInt16(j,true))>=180)voiced++;}
  if(voiced<160)throw Error('AUDIO_TOO_SHORT_OR_QUIET');
  if(used)yield frame.subarray(0,used);
 }finally{signal?.removeEventListener('abort',cancel);cancel();reader.releaseLock();}
}
// Word alternatives are unconfirmed vendor candidates, not confidence estimates.
// Keep the primary transcript on the original code path.
export function collectCandidates(parts,result){
 if(!result||!Number.isInteger(result.sn)||result.sn<0||result.sn>500||!Array.isArray(result.ws))return;
 if(result.pgs==='rpl'&&Array.isArray(result.rg)){
  const [start,end]=result.rg;if(Number.isInteger(start)&&Number.isInteger(end))for(const k of parts.keys())if(k>=start&&k<=end)parts.delete(k);
 }
 parts.set(result.sn,result.ws.map(s=>{
  const cw=Array.isArray(s?.cw)?s.cw:[];
  const top=typeof cw[0]?.w==='string'?cw[0].w:'';
  return [top,...new Set(cw.slice(1,5).map(c=>c?.w).filter(w=>typeof w==='string'&&w.length>0&&w.length<=320&&w!==top))];
 }));
}
export function finalCandidates(parts,primary){
 const slots=[...parts].sort((a,b)=>a[0]-b[0]).flatMap(x=>x[1]);
 const top=slots.map(s=>s[0]);const normalized=s=>s.join('').trim().slice(0,500);
 if(normalized(top)!==primary||!primary)return [];
 const out=new Set();
 // Change only one vendor word slot at a time. Never claim whole-sentence confidence.
 for(let rank=1;rank<5&&out.size<4;rank++)for(let i=0;i<slots.length&&out.size<4;i++){
  if(slots[i][rank]===undefined)continue;
  const variant=top.slice();variant[i]=slots[i][rank];const text=normalized(variant);
  if(text&&text!==primary&&text.length<=320)out.add(text);
 }
 return [...out];
}
export async function streamToVendor(req,env,{open,collect,interval=40,now=()=>performance.now(),diagnostics=null,alternatives=false}){
 if(!req.body)throw Error('AUDIO_TOO_SHORT_OR_QUIET');
 const controller=new AbortController(),signal=controller.signal;
 const abort=()=>controller.abort(Error('CANCELLED'));
 req.signal.addEventListener('abort',abort,{once:true});if(req.signal.aborted)abort();
 const timeout=setTimeout(()=>controller.abort(Error('VENDOR_TIMEOUT')),30000);
 const start=now(),mark=key=>{if(diagnostics)diagnostics[key]=Math.round(now()-start)};if(diagnostics)diagnostics.vendorBytes=0;
 const iter=pcmFrames(req.body,signal);let ws;
 try{
  // Start the vendor connection and the first read at the same time.
  const [,first]=await Promise.all([open(signal).then(socket=>{
   if(signal.aborted){if(socket)try{socket.close(1000,'cancelled')}catch{}throw signal.reason;}
   ws=socket;mark('vendorConnectedMs');
  }),iter.next()]);
  if(!ws)throw Error('VENDOR_CONNECTION');if(first.done)throw Error('AUDIO_TOO_SHORT_OR_QUIET');
  const chunks=new Map(),candidates=new Map();let eos=false;
  const result=new Promise((resolve,reject)=>{
   signal.addEventListener('abort',()=>reject(signal.reason),{once:true});
   ws.addEventListener('close',()=>reject(Error('VENDOR_CLOSED')));
   ws.addEventListener('error',()=>reject(Error('VENDOR_CONNECTION')));
   ws.addEventListener('message',e=>{
    try{
     if(typeof e.data!=='string'||e.data.length>128000)throw Error('VENDOR_RESPONSE');
     const m=JSON.parse(e.data);if(m.code!==0)throw Error('VENDOR_REJECTED');
     collect(chunks,m.data?.result);if(alternatives)collectCandidates(candidates,m.data?.result);
     if(m.data?.status===2){if(!eos)throw Error('VENDOR_EARLY_END');mark('vendorFinalMs');const text=[...chunks].sort((a,b)=>a[0]-b[0]).map(x=>x[1]).join('').trim().slice(0,500);resolve(alternatives?{text,alternatives:finalCandidates(candidates,text)}:text);}
    }catch(err){reject(err);}
   });
  });
  // Always handle a result that races the upload.
  result.catch(()=>{});
  ws.accept();
  const transmit=async()=>{
   let row=first,nextAt=0,index=0;
   while(!row.done){
    if(signal.aborted)throw signal.reason;
    const remaining=nextAt-now();if(remaining>0)await sleep(remaining,signal);
    const message={data:{status:index===0?0:1,format:FORMAT,encoding:'raw',audio:encode(row.value)}};
    if(index===0)Object.assign(message,{common:{app_id:env.PANDA_IAT_APP_ID},business:{language:'zh_cn',domain:'iat',accent:'mandarin',dwa:'wpgs',vad_eos:10000,...(alternatives?{wbest:3}:{})}});
    if(index===0)mark('vendorFirstFrameMs');ws.send(JSON.stringify(message));if(diagnostics){diagnostics.vendorBytes+=row.value.length;diagnostics.vendorLastFrameMs=Math.round(now()-start)}nextAt=now()+interval;index++;row=await iter.next();
   }
   eos=true;mark('vendorEndMs');ws.send(JSON.stringify({data:{status:2,format:FORMAT,encoding:'raw',audio:''}}));
  };
  const [,text]=await Promise.all([transmit(),result]);return text;
 }finally{
  clearTimeout(timeout);req.signal.removeEventListener('abort',abort);controller.abort(Error('CANCELLED'));
  if(ws)try{ws.close(1000,'done')}catch{}
  await iter.return().catch(()=>{});
 }
}
