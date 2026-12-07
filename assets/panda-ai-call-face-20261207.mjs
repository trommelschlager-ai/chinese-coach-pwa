// Fixed portrait, with only three bounded texture areas repainted.
const W=694,H=685,STRIP=247,N=10;
const boxes=[
 {x:278,y:528-120,w:143,h:122,sx:0,sy:0},
 {x:174,y:423-120,w:156,h:125,sx:0,sy:122},
 {x:365,y:423-120,w:156,h:125,sx:156,sy:122}
];
const clamp=(v,l=0,h=1)=>Math.max(l,Math.min(h,v));
const ease=v=>{const t=clamp(v);return t*t*(3-2*t)};
const decodeCues=new Map();
async function envelope(src){
 const url=new URL(src,location.href);
 if(url.protocol!=='data:'&&url.origin!==location.origin)return null;
 if(!decodeCues.has(url.href)){
  if(decodeCues.size>=8)decodeCues.delete(decodeCues.keys().next().value);
  decodeCues.set(url.href,(async()=>{
   const Context=window.OfflineAudioContext||window.webkitOfflineAudioContext;if(!Context)return null;
   const response=await fetch(url.href,{signal:AbortSignal.timeout(6000)});if(!response.ok)return null;
   const bytes=await response.arrayBuffer();if(bytes.byteLength>1500000)return null;
   const buffer=await new Context(1,1,16000).decodeAudioData(bytes);
   const v=buffer.getChannelData(0),step=buffer.sampleRate/50,half=step*.95;
   const r=Float32Array.from({length:Math.ceil(v.length/step)},(_,i)=>{
    let e=0,n=0;for(let j=Math.max(0,Math.floor(i*step-half));j<Math.min(v.length,i*step+half);j++){e+=v[j]*v[j];n++}
    return n?Math.sqrt(e/n):0;
   });
   const scores=[...r].filter(x=>x>.007).sort((a,b)=>a-b);
   const max=scores[Math.floor(.84*scores.length)]||.06;
   return Float32Array.from(r,(_,i)=>.06+.84*Math.pow(clamp(((r[Math.max(0,i-1)]+2*r[i]+r[Math.min(r.length-1,i+1)])/4-.009)/max),.72));
  })().catch(()=>null));
 }
 return await decodeCues.get(url.href);
}
export function attachFace(root,hero){
 const canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;canvas.className='pgc-locked-face';canvas.setAttribute('aria-hidden','true');
 const c=canvas.getContext('2d',{alpha:false});
 if(!c||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const sprite=new Image(),plate=new Image();
 sprite.src=new URL('panda-ai-call-facial-sprites-20261207.webp',import.meta.url);
 plate.src=new URL('panda-ai-call-portrait-20261207.webp',import.meta.url);
 let sound=null,cue=null,raf=0,ready=false,spoken=false,mouth=1,token=0,nextBlink=performance.now()+2400,last=0;
 const draw=(b,v)=>{
  const p=clamp(v)*N,a=Math.floor(p),j=Math.min(N,a+1),f=p-a;
  c.globalAlpha=1;c.drawImage(sprite,b.sx,b.sy+STRIP*a,b.w,b.h,b.x,b.y,b.w,b.h);
  if(f>0){c.globalAlpha=f;c.drawImage(sprite,b.sx,b.sy+STRIP*j,b.w,b.h,b.x,b.y,b.w,b.h);c.globalAlpha=1}
 };
 const live=()=>root.dataset.phase==='active'&&!document.hidden;
 const schedule=()=>{if(!raf&&ready&&live())raf=requestAnimationFrame(step)};
 function step(now){
  raf=0;if(!live())return;
  const dt=last?Math.min(50,now-last):16;last=now;
  const playing=!!sound&&!sound.paused&&!sound.ended&&sound.readyState>=2;
  let m=root.dataset.pandaListening==='true'?1:(spoken?.075:1);
  if(playing&&cue?.length&&root.dataset.pandaListening!=='true'){
   const f=sound.currentTime*50,i=Math.min(cue.length-1,Math.floor(f));m=cue[i]+(cue[Math.min(cue.length-1,i+1)]-cue[i])*(f-Math.floor(f));
   spoken=true;root.dataset.faceMotion='speech';
  }else if(!playing&&spoken){root.dataset.faceMotion='idle'}
  mouth+=(m-mouth)*(1-Math.exp(-dt/32));
  const blinkT=now-nextBlink;
  const eye=blinkT<0?0:ease(blinkT/87)*(1-ease((blinkT-91)/116));
  if(blinkT>244)nextBlink=now+3800+Math.random()*1800;
  root.dataset.facePose=root.dataset.pandaListening==='true'?'listening':playing&&cue?.length?'speaking':'idle';
  draw(boxes[0],mouth);draw(boxes[1],eye);draw(boxes[2],eye);
  schedule();
 }
 const onVoice=async e=>{
  if(!live()||!e.detail?.currentSrc)return;
  const audio=e.detail;if(sound===audio&&cue)return;
  const id=++token;sound=audio;cue=null;
  const result=await envelope(audio.currentSrc);
  if(id===token){cue=result;schedule()}
 };
 const observer=new MutationObserver(schedule);
 window.addEventListener('panda-ai-classic-voice-playing',onVoice);
 document.addEventListener('visibilitychange',schedule);
 observer.observe(root,{attributes:true,attributeFilter:['data-phase']});
 Promise.all([sprite.decode(),plate.decode()]).then(()=>{
  c.drawImage(plate,0,0,W,H);hero.append(canvas);ready=true;schedule();
 }).catch(()=>{});
 window.addEventListener('pagehide',()=>{
  cancelAnimationFrame(raf);observer.disconnect();window.removeEventListener('panda-ai-classic-voice-playing',onVoice);
  document.removeEventListener('visibilitychange',schedule);
 },{once:true});
}
