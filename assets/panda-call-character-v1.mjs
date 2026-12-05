// Animate only local face pixels of the approved V36 artwork.
// No new background, no moving body, no microphone and no synthesized mouth loop.
export const FACE_CROP=Object.freeze({x:275,y:712,width:300,height:174});
const HERO={x:0,y:568,width:842,height:425};
const FEATURES=[
 {x:425,y:837,inner:26,outer:44,radius:66,kind:'mouth'},
 {x:350,y:766,inner:22,outer:35,radius:50,kind:'eye'},
 {x:493,y:766,inner:22,outer:35,radius:50,kind:'eye'}
];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function facePose(level,blink=1){
 return {mouth:.22+.78*clamp(Number.isFinite(level)?level:0,0,1),eye:clamp(blink,.12,1)};
}
export function blinkScale(now){
 const t=((now%6400)+6400)%6400;
 return t>=6100&&t<=6340?1-.88*Math.sin((t-6100)/240*Math.PI):1;
}
function mappedY(y,c,inner,outer,scale){
 const d=Math.abs(y-c);if(d>=outer)return y;
 const target=inner*scale;
 const value=d<target?d/scale:inner+(d-target)*(outer-inner)/(outer-target);
 return c+Math.sign(y-c)*value;
}
// All coordinates are in source-art pixels. Preserve the crop edges and alpha.
export function warpFace(source,target,pose){
 const {width:w,height:h,x:ox,y:oy}=FACE_CROP;
 target.set(source);
 for(const f of FEATURES){
  const scale=f.kind==='mouth'?pose.mouth:pose.eye;if(scale>=.999)continue;
  const cx=f.x-ox,cy=f.y-oy;
  for(let x=Math.max(0,Math.floor(cx-f.radius));x<Math.min(w,Math.ceil(cx+f.radius));x++){
   const t=clamp((Math.abs(x-cx)/f.radius-.5)/.5,0,1),weight=1-t*t*(3-2*t);
   for(let y=Math.max(0,Math.floor(cy-f.outer));y<Math.min(h,Math.ceil(cy+f.outer));y++){
    const m=clamp(y+(mappedY(y,cy,f.inner,f.outer,scale)-y)*weight,0,h-1);
    const y1=Math.floor(m),y2=Math.min(h-1,y1+1),mix=m-y1;
    const k=(y*w+x)*4,a=(y1*w+x)*4,b=(y2*w+x)*4;
    for(let ch=0;ch<4;ch++)target[k+ch]=source[a+ch]*(1-mix)+source[b+ch]*mix;
   }
  }
 }
}
export function mountApprovedCallCharacter(root,{readLevel=()=>0}={}){
 if(!root||root.dataset.tonePilot!=='true')return ()=>{};
 const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)');
 const image=new Image();let canvas=null,ctx=null,original=null,output=null,frame=0,last=0,mouth=-1,eye=-1,smoothed=0,disposed=false;
 const dispose=()=>{disposed=true;cancelAnimationFrame(frame);canvas?.remove();delete root.dataset.characterAnimation;};
 image.onload=()=>{
  if(disposed||image.naturalWidth!==842||image.naturalHeight!==1867)return;
  const hero=root.querySelector('.pgc-active .pgc-hero');if(!hero)return;
  try{
   canvas=document.createElement('canvas');canvas.width=FACE_CROP.width;canvas.height=FACE_CROP.height;
   canvas.className='pgc-animated-face';canvas.setAttribute('aria-hidden','true');
   Object.assign(canvas.style,{position:'absolute',left:(FACE_CROP.x-HERO.x)/HERO.width*100+'%',top:(FACE_CROP.y-HERO.y)/HERO.height*100+'%',width:FACE_CROP.width/HERO.width*100+'%',height:FACE_CROP.height/HERO.height*100+'%',pointerEvents:'none',display:'none'});
   ctx=canvas.getContext('2d');if(!ctx)return;
   ctx.drawImage(image,FACE_CROP.x,FACE_CROP.y,FACE_CROP.width,FACE_CROP.height,0,0,canvas.width,canvas.height);
   original=ctx.getImageData(0,0,canvas.width,canvas.height);output=ctx.createImageData(canvas.width,canvas.height);
   hero.append(canvas);root.dataset.characterAnimation='ready';
   const tick=now=>{
    if(disposed)return;frame=requestAnimationFrame(tick);
    const visible=root.dataset.phase==='active'&&!document.hidden&&!reduced?.matches;
    canvas.style.display=visible?'block':'none';
    if(!visible){smoothed=0;return;}
    if(now-last<33)return;last=now;
    let level=0;try{level=clamp(Number(readLevel())||0,0,1);}catch{}
    smoothed=level>smoothed?smoothed+(level-smoothed)*.72:smoothed+(level-smoothed)*.55;
    const p=facePose(smoothed,blinkScale(now));
    if(Math.abs(p.mouth-mouth)<.015&&Math.abs(p.eye-eye)<.015)return;
    mouth=p.mouth;eye=p.eye;warpFace(original.data,output.data,p);ctx.putImageData(output,0,0);
    canvas.dataset.mouth=mouth.toFixed(3);canvas.dataset.eye=eye.toFixed(3);
   };
   frame=requestAnimationFrame(tick);
  }catch{dispose();}
 };
 image.src=new URL('./panda-tone-approved-art-20261204/tone-approved-active.webp',import.meta.url).href;
 window.addEventListener('pagehide',dispose,{once:true});return dispose;
}
