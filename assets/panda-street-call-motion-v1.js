/* Local animation layered over the unchanged approved Street portrait (775 × 470).
   No generated or rerouted audio; only a time-indexed envelope from public lesson MP3s. */
(()=>{
 'use strict';
 const W=775,H=470;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const clips=new Map();
 let portrait=null,canvas=null,holder=null,source=null,tts=null,epoch=0,raf=0,wake=0,lastPaint=0,mark=-1,reflectionCall=null,prev=0;
 const interpolation=(a,b,t)=>a+(b-a)*t;
 const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
 const lensPaths=[
  'M268 152Q269 124 302 122Q336 117 360 128Q380 140 369 163Q359 199 321 204Q279 210 270 177Z',
  'M405 137Q419 120 452 121Q495 118 504 151Q512 184 485 204Q449 214 419 185Q404 170 405 137Z'
 ].map(s=>new Path2D(s));
 const patch={x:304,y:263,w:168,h:91};
 const mouthCanvas=document.createElement('canvas');
 mouthCanvas.width=patch.w;mouthCanvas.height=patch.h;
 const jaw=mouthCanvas.getContext('2d',{willReadFrequently:true});
 let original=null,frames=null;
 function buildFrames(){
  if(!portrait||portrait.naturalWidth!==W||portrait.naturalHeight!==H||original)return;
  jaw.drawImage(portrait,patch.x,patch.y,patch.w,patch.h,0,0,patch.w,patch.h);
  original=jaw.getImageData(0,0,patch.w,patch.h);
  frames=Array.from({length:11},(_,i)=>{
   const amount=i/10, data=jaw.createImageData(patch.w,patch.h);
   for(let y=0;y<patch.h;y++)for(let x=0;x<patch.w;x++){
    const horizontal=Math.exp(-Math.pow((x-84)/43,4));
    const dy=(y-32);
    // Drop and return the lower lip without deforming the nose or the glasses.
    const influence=dy>=-4?Math.exp(-Math.pow((dy-15)/18,2)):0;
    const fromY=clamp(y-20*amount*horizontal*influence,0,patch.h-1);
    const y0=Math.floor(fromY),y1=Math.min(patch.h-1,y0+1),f=fromY-y0;
    const idx=(y*patch.w+x)*4,p0=(y0*patch.w+x)*4,p1=(y1*patch.w+x)*4;
    for(let k=0;k<3;k++)data.data[idx+k]=interpolation(original.data[p0+k],original.data[p1+k],f);
    const mask=Math.max(0,Math.min(1,(50-Math.abs(dy))/14))*Math.max(0,Math.min(1,(77-Math.abs(x-84))/15));
    data.data[idx+3]=255*mask*amount;
   }
   if(i){jaw.putImageData(data,0,0);
    // A very small shadow between the lips; the face itself stays photographic.
    jaw.save();jaw.globalAlpha=.89*amount;
    jaw.beginPath();jaw.moveTo(48,27);jaw.quadraticCurveTo(68,31,86,28);jaw.quadraticCurveTo(106,25,122,27);
    jaw.bezierCurveTo(114,34+12*amount,102,39+18*amount,85,40+17*amount);
    jaw.bezierCurveTo(66,39+15*amount,56,33+12*amount,48,27);jaw.closePath();
    const inside=jaw.createLinearGradient(0,29,0,45+17*amount);
    inside.addColorStop(0,'#100807');inside.addColorStop(.51,'#200d0d');inside.addColorStop(1,'#4c241d');
    jaw.fillStyle=inside;jaw.fill();jaw.restore();return jaw.getImageData(0,0,patch.w,patch.h);
   }
   return data;
  });
 }
 function audioEnvelope(src){
  let key;try{const u=new URL(src,document.baseURI);const embedded=/^data:audio\/mpeg;base64,[A-Za-z0-9+/=]+$/.test(src)&&src.length<1000000;if(!embedded&&(u.origin!==location.origin||!u.pathname.endsWith('.mp3')))return Promise.resolve(null);key=u.href}catch{return Promise.resolve(null);}
  if(clips.has(key))return clips.get(key);
  const task=(async()=>{
   const Context=window.OfflineAudioContext||window.webkitOfflineAudioContext;if(!Context)return null;
   const reply=await fetch(key,{cache:'force-cache'});if(!reply.ok)return null;
   const buff=await new Context(1,1,16000).decodeAudioData(await reply.arrayBuffer());
   const raw=buff.getChannelData(0),frameSize=Math.max(1,Math.floor(buff.sampleRate*.025)),result=[];
   for(let i=0;i<raw.length;i+=frameSize){let power=0,count=0;
    for(let j=i;j<Math.min(i+frameSize,raw.length);j+=2){power+=raw[j]*raw[j];count++}
    result.push(Math.sqrt(power/Math.max(1,count)));
   }
   const typical=result.filter(x=>x>.0015).sort((a,b)=>a-b);
   const max=Math.max(.018,typical[Math.floor(typical.length*.82)]||.03);
   return result.map(v=>v<.0017?0:clamp(Math.pow(1.13*v/max,.68),0,1));
  })().catch(()=>null);
  if(clips.size>=20)clips.delete(clips.keys().next().value);
  clips.set(key,task);return task;
 }
 function voiceAmount(now){
  if(source?.playing&&!source.audio.paused&&!source.audio.ended&&source.audio.readyState>=2){
   const t=source.audio.currentTime;
   if(source.env){const p=t/.025,n=Math.floor(p);return interpolation(source.env[n]||0,source.env[n+1]||0,p-n);}
   return 0; // Do not simulate syllables while the real audio analysis is unavailable.
  }
  if(tts&&speechSynthesis.speaking&&!speechSynthesis.paused){
   const delta=(now-tts.boundary)/1000;
   return delta<.34?Math.sin(Math.PI*clamp(delta/.34,0,1))*.6:0;
  }
  return 0;
 }
 function tick(now){
  raf=0;if(!canvas?.isConnected||!holder?.isConnected||reduced.matches)return;
  // Preserve the first sweep and its cadence across dialog re-renders.
  const elapsed=now-mark-500;
  const glint=mark<0||elapsed<0?-1:(elapsed%6000)/950;
  const busy=(source?.playing&&!source.audio.paused&&!source.audio.ended)||!!tts||prev>.018||(glint>=0&&glint<=1);
  // 30 paints/sec at most; in the long idle gap don't keep waking the GPU.
  if(now-lastPaint<32){raf=requestAnimationFrame(tick);return;}
  lastPaint=now;
  const gw=holder.clientWidth,gh=holder.clientHeight;
  if(gw&&gh){
   const pixel=Math.min(2,window.devicePixelRatio||1),scale=Math.max(gw/W,gh/H),
    dx=(gw-W*scale)/2,dy=(gh-H*scale)/2;
   const dw=Math.round(gw*pixel),dh=Math.round(gh*pixel);
   if(canvas.width!==dw||canvas.height!==dh){canvas.width=dw;canvas.height=dh;}
   const c=canvas.getContext('2d');c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,dw,dh);
   c.setTransform(pixel*scale,0,0,pixel*scale,pixel*dx,pixel*dy);
   const wanted=voiceAmount(now);prev=interpolation(prev,wanted,wanted>prev?.62:.35);
   const idx=Math.round(clamp(prev,0,1)*10);
   if(idx&&frames){jaw.putImageData(frames[idx],0,0);c.drawImage(mouthCanvas,patch.x,patch.y);}
   const mouth=String(frames?idx:0);if(canvas.dataset.mouth!==mouth)canvas.dataset.mouth=mouth;
   if(frames&&source?.env)canvas.dataset.envelope='mp3';
   canvas.dataset.glint=String(!!frames&&glint>=0&&glint<=1);
   if(frames){
    // Soft reflection sweeps inside the amber lens masks, never over the face.
    const p=glint;
    if(p>=0&&p<=1){
     const step=clamp(p,0,1), opacity=.7*Math.sin(Math.PI*step);
     // Both synced sweeps use lens-local coordinates and independent clipping paths.
     lensPaths.forEach((shape,index)=>{
      const x=(index===0?247:382)+151*step;
      const shine=c.createLinearGradient(x-30,163,x+38,143);
      shine.addColorStop(0,'rgba(255,192,105,0)');
      shine.addColorStop(.39,'rgba(255,198,116,.27)');
      shine.addColorStop(.49,'rgba(255,244,208,.58)');
      shine.addColorStop(.58,'rgba(255,206,132,.51)');
      shine.addColorStop(1,'rgba(255,192,105,0)');
      c.save();c.clip(shape);c.globalAlpha=opacity;
      c.fillStyle=shine;c.fillRect(index===0?264:400,117,136,98);c.restore();
     });
    }
   }
  }
  if(busy)raf=requestAnimationFrame(tick);else wake=setTimeout(()=>{wake=0;raf=requestAnimationFrame(tick)},84);
 }
 function mount(node,callKey=null,showReflection=false){
  if(raf)cancelAnimationFrame(raf);if(wake)clearTimeout(wake);raf=0;wake=0;lastPaint=0;prev=0;holder=node;canvas=node?.querySelector('canvas');portrait=node?.querySelector('img');
  if(!canvas||!portrait||reduced.matches)return;
  if(callKey&&reflectionCall!==callKey){mark=-1;if(showReflection){mark=performance.now();reflectionCall=callKey;}}
  canvas.dataset.mouth='0';
  if(portrait.complete&&portrait.naturalWidth)buildFrames();
  else portrait.addEventListener('load',buildFrames,{once:true});
  raf=requestAnimationFrame(tick);
 }
 function stop(){epoch++;source=null;tts=null;}
 function track(audio){
  const token=++epoch;tts=null;
  const s={audio,env:null,playing:false};source=s;
  audio.addEventListener('playing',()=>{if(token===epoch)s.playing=true});
  audioEnvelope(audio.currentSrc||audio.src).then(env=>{if(token===epoch)s.env=env;});
 }
 function trackTts(utterance){
  const token=++epoch;source=null;tts=null;
  utterance.addEventListener('start',()=>{if(token===epoch)tts={boundary:performance.now()}});
  utterance.addEventListener('boundary',()=>{if(token===epoch&&tts)tts.boundary=performance.now()});
  for(const name of ['end','error'])utterance.addEventListener(name,()=>{if(token===epoch)tts=null});
 }
 reduced.addEventListener?.('change',()=>{if(reduced.matches&&canvas){canvas.getContext('2d').clearRect(0,0,canvas.width,canvas.height);canvas.dataset.mouth='0';canvas.dataset.glint='false'}else if(holder?.isConnected)mount(holder)});
 window.PandaStreetCallVisual=Object.freeze({mount,track,trackTts,stop});
})();

// Load the Street HSK2 exercise palette only on the published Street HSK2 lessons.
(() => {
 const path=location.pathname;
 const nested=path.match(/\/street-hsk2-lesson(10|[1-9])-preview\/(?:index\.html)?$/);
 const lesson=nested?Number(nested[1]):/\/panda-street-hsk2-lesson2\.html$/.test(path)?2:0;
 const source=document.currentScript?.src;
 if(!lesson||!source)return;
 document.documentElement.dataset.streetHsk2Palette=String(lesson);
 const style=document.createElement('link');
 style.rel='stylesheet';
 style.href=new URL('panda-street-hsk2-blue-exercises-v1.css',source).href;
 document.head.append(style);

 // Lesson 3's older renderer exposes the exercise by heading, not by stage.
 if(lesson!==3)return;
 const app=document.getElementById('app');
 if(!app)return;
 const sync=()=>{
  const listening=Array.from(app.querySelectorAll('h2')).some(el=>el.textContent.trim()==='Послушай без текста') &&
   Array.from(app.querySelectorAll('button')).some(el=>el.textContent.trim()==='К самостоятельным фразам');
  app.toggleAttribute('data-street-lesson3-listening',listening);
 };
 new MutationObserver(sync).observe(app,{childList:true,subtree:true});
 sync();
})();
