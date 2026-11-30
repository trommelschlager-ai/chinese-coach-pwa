/* Panda Go: approved scenic cover, one canvas, six original routes. */
(()=>{
 'use strict';
 const script=document.currentScript;
 const source=new Image();
 source.src=new URL('panda-home-scenic-v1.png',script.src).href;
 const W=941,H=1482,FOOTER=174;
 const bounds=[[30,522,882,110],[30,642,882,108],[26,764,890,116],[26,892,890,116],[24,1036,438,158],[478,1036,442,158]];
 const css=document.createElement('style');
 css.textContent=`
 #pg130 .pg-screen.pg-premium-main-menu{height:100dvh!important;max-height:none!important;padding:0!important;overflow:hidden!important;background:#052a1b!important}
 #pg130 .pg-premium-main-menu .pg-six-stage.pg-scenic-stage{position:absolute!important;left:50%!important;top:0!important;width:min(100cqw,100cqh * 941 / 1482)!important;height:100cqh!important;aspect-ratio:auto!important;transform:translateX(-50%)!important;overflow:hidden!important}
 #pg130 .pg-scenic-stage .pg-scenic-canvas{position:absolute;inset:0;display:block;width:100%;height:100%;max-width:none;pointer-events:none}
 #pg130 .pg-scenic-stage .pg-six-menu{position:absolute;inset:0;z-index:2;pointer-events:none}
 #pg130 .pg-scenic-stage .pg-six-hit{pointer-events:auto}
 `;
 document.head.append(css);
 let active=null,resize=null;
 function mount(){
  const stage=document.querySelector('#pg130 .pg-premium-main-menu .pg-six-stage');
  if(!stage){if(resize)resize.disconnect();active=null;return;}
  if(!source.complete||source.naturalWidth!==W||source.naturalHeight!==H||stage===active)return;
  const old=stage.querySelector('.pg-six-art');
  const hits=[...stage.querySelectorAll('.pg-six-hit')];
  if(!old||hits.length!==6)return;
  if(resize)resize.disconnect();
  active=stage;
  stage.classList.add('pg-scenic-stage');
  const canvas=document.createElement('canvas');canvas.className='pg-scenic-canvas';canvas.setAttribute('aria-hidden','true');
  old.replaceWith(canvas);
  function draw(){
   const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;
   const dpr=Math.min(window.devicePixelRatio||1,3),s=Math.min(w/W,h/H),iw=W*s,ih=H*s,x=(w-iw)/2;
   canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
   const ctx=canvas.getContext('2d');ctx.setTransform(dpr,0,0,dpr,0,0);ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
   ctx.fillStyle='#052a1b';ctx.fillRect(0,0,w,h);
   // The entire approved artwork is drawn once, without any crop or distortion.
   ctx.drawImage(source,x,0,iw,ih);
   // Only the extra screen height uses a reflected strip of the SAME lower scene.
   // No other image, no controls repeated, no scaling of the scenery relative to the cover.
   const sh=FOOTER*s;let y=ih,flip=true;
   while(y<h-0.01){
    ctx.save();ctx.translate(x,y+(flip?sh:0));if(flip)ctx.scale(1,-1);
    ctx.drawImage(source,0,H-FOOTER,W,FOOTER,0,0,iw,sh);ctx.restore();
    y+=sh;flip=!flip;
   }
   hits.forEach((a,i)=>{const [bx,by,bw,bh]=bounds[i];a.style.setProperty('--x',((x+bx*s)/w*100)+'%');a.style.setProperty('--y',(by*s/h*100)+'%');a.style.setProperty('--w',(bw*s/w*100)+'%');a.style.setProperty('--h',(bh*s/h*100)+'%');});
  }
  draw();if('ResizeObserver' in window){resize=new ResizeObserver(draw);resize.observe(stage);}else window.addEventListener('resize',draw,{passive:true});
 }
 source.addEventListener('load',mount);
 new MutationObserver(mount).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});
 mount();
})();