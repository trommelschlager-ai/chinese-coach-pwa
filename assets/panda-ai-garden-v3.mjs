// Standalone chat only; keep lesson/call screens and their speech pipeline unchanged.
const clamp=(v,l=0,h=1)=>Math.max(l,Math.min(h,v));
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
// Same piecewise lip interpolation as the call, adapted to the garden's
// two matching source poses. The jaw, nose and fur outside the mask stay fixed.
const lipRows={day:[[142,151,157,181,200,207,222],[142,149,155,161,164,171,222]],
  night:[[143,151,158,182,201,208,222],[143,152,157,163,168,175,222]]};
const lipSteps=16;
function lipTextures(open,closed,pixels,mode,w,h){
  const [openRows,closedRows]=lipRows[mode];
  const colorAt=(data,x,y,c)=>{
    const yi=Math.floor(y),t=y-yi,a=(yi*w+x)*4+c,b=(Math.min(h-1,yi+1)*w+x)*4+c;
    return data[a]+(data[b]-data[a])*t;
  };
  return Array.from({length:lipSteps+1},(_,index)=>{
    const amount=index/lipSteps;
    const frame=new Uint8ClampedArray(open.data);
    if(index===lipSteps)return frame;
    let mix=clamp(amount/.60);mix=mix*mix*(3-2*mix);
    const target=openRows.map((y,i)=>closedRows[i]+(y-closedRows[i])*amount);
    for(let y=target[0],segment=0;y<target[target.length-1];y++){
      while(y>=target[segment+1])segment++;
      const t=(y-target[segment])/(target[segment+1]-target[segment]);
      const p=openRows[segment]+t*(openRows[segment+1]-openRows[segment]);
      const q=closedRows[segment]+t*(closedRows[segment+1]-closedRows[segment]);
      for(let x=101;x<226;x++){
        const i=y*w+x;if(pixels[i]<.01)continue;
        // Gradually taper repositioning toward the lip corners.
        const taper=clamp(pixels[i]*2);
        for(let c=0;c<3;c++){
          const a=colorAt(open.data,x,y+(p-y)*taper,c);
          const b=colorAt(closed.data,x,y+(q-y)*taper,c);
          frame[i*4+c]=b+(a-b)*mix;
        }
      }
    }
    return frame;
  });
}
// Use painted keyframes, not a vertical stretch of the muzzle or eyes. Patches are
// feathered from the exact approved open-face image and the matching closed pose.
const crop={x:208,y:856,w:320,h:226};
const zones=[
  {x:88,y:81,rx:70,ry:59},
  {x:232,y:80,rx:69,ry:59},
  {x:165,y:171,rx:61,ry:52},
];
function feather(z,x,y,start=.72){
  const dist=Math.sqrt(((x-z.x)/z.rx)**2+((y-z.y)/z.ry)**2);
  if(dist>=1)return 0;
  if(dist<=start)return 1;
  const t=(dist-start)/(1-start);
  return 1-t*t*(3-2*t);
}
function animateFace(stage,canvas,img,mode){
  const {x,y,w,h}=crop;
  let raf=0, alive=true, open, closed, work, ctx, nextBlink=performance.now()+3950;
  let last=0, lipMix=1, priorLip=-1, priorBlink=-1, mouths, sound=null, cue=null, token=0;
  function onVoice(event){
    if(!event.detail?.src)return;
    sound=event.detail;cue=null;const generation=++token;
    // Decode in parallel with playback. If unavailable there is no fake chewing.
    envelope(sound.src).then(result=>{if(alive&&generation===token)cue=result}).catch(()=>{});
  }
  window.addEventListener('panda-ai-garden-voice',onVoice);
  const steps=matchMedia('(prefers-reduced-motion: reduce)');
  const sprite=new Image();
  stage.dataset.gardenFace='loading';
  canvas.removeAttribute('data-active');
  canvas.width=w;canvas.height=h;
  Object.assign(canvas.style,{left:100*x/img.naturalWidth+'%',top:100*y/img.naturalHeight+'%',width:100*w/img.naturalWidth+'%',height:100*h/img.naturalHeight+'%'});
  const pixels=zones.map(()=>new Float32Array(w*h));
  for(let iy=0;iy<h;iy++)for(let ix=0;ix<w;ix++)for(let k=0;k<3;k++)pixels[k][iy*w+ix]=feather(zones[k],ix,iy,k===2?.84:.72)*(k===2?Math.min(1,Math.max(0,(iy-141)/13)):1);
  sprite.onload=()=>{
    if(!alive)return;
    try{
      ctx=canvas.getContext('2d',{willReadFrequently:true});
      ctx.drawImage(sprite,0,0,w,h,0,0,w,h);open=ctx.getImageData(0,0,w,h);
      ctx.drawImage(sprite,w,0,w,h,0,0,w,h);closed=ctx.getImageData(0,0,w,h);
      work=ctx.createImageData(w,h);mouths=lipTextures(open,closed,pixels[2],mode,w,h);
      stage.dataset.gardenFace='ready';
      raf=requestAnimationFrame(tick);
    }catch{stage.dataset.gardenFace='static';}
  };
  sprite.onerror=()=>{if(alive)stage.dataset.gardenFace='static'};
  sprite.src=new URL('./panda-ai-garden-v2-'+mode+'-face.webp',import.meta.url).href;
  function tick(now){
    raf=requestAnimationFrame(tick);
    if(document.hidden||now-last<24)return;
    const elapsed=Math.min(50,now-last);last=now;
    const speaking=stage.dataset.pose==='talking'&&!!sound&&!sound.paused&&!sound.ended&&!!cue?.length&&!steps.matches;
    let blink=0;
    if(!steps.matches){
      const dt=now-nextBlink;
      if(dt>=0&&dt<158)blink=Math.min(1,Math.sin(Math.PI*dt/158)*1.34);
      else if(dt>=158)nextBlink=now+3800+Math.random()*2200;
    }
    let desired=1;
    if(speaking){
      const time=sound.currentTime*50,i=Math.min(cue.length-1,Math.floor(time));
      const amplitude=cue[i]+(cue[Math.min(cue.length-1,i+1)]-cue[i])*(time-Math.floor(time));
      desired=.37+.51*amplitude;
    }
    lipMix+=(desired-lipMix)*(1-Math.exp(-elapsed/(speaking?78:95)));
    stage.dataset.gardenLips=speaking?'moving':'rest';
    stage.dataset.gardenMouth=lipMix.toFixed(3);
    stage.dataset.gardenEyes=blink>.2?'blinking':'open';
    if(Math.abs(lipMix-priorLip)<.023&&Math.abs(blink-priorBlink)<.023)return;
    priorLip=lipMix;priorBlink=blink;
    const position=clamp(lipMix)*lipSteps,a=Math.floor(position),b=Math.min(lipSteps,a+1),t=position-a;
    const m0=mouths[a],m1=mouths[b];
    for(let i=0;i<w*h;i++){
      const eyelids=Math.max(pixels[0][i],pixels[1][i]);
      const mouth=pixels[2][i];
      const opacity=Math.min(1,Math.max(eyelids,mouth)*1.12);
      const blend=eyelids*blink;
      const j=i*4;
      for(let c=0;c<3;c++){
        const raw=open.data[j+c],mouthPixel=m0[j+c]+(m1[j+c]-m0[j+c])*t;
        work.data[j+c]=raw+(closed.data[j+c]-raw)*blend+(mouthPixel-raw)*Math.min(1,mouth*1.12);
      }
      work.data[j+3]=255*opacity;
    }
    ctx.putImageData(work,0,0);canvas.setAttribute('data-active','');
    stage.dataset.gardenFrames=String(Number(stage.dataset.gardenFrames||0)+1);
  }
  return {mode,dispose(){alive=false;window.removeEventListener('panda-ai-garden-voice',onVoice);cancelAnimationFrame(raf);canvas.removeAttribute('data-active');}};
}
const params=new URLSearchParams(location.search);
if(params.get('call')!=='1'&&!params.has('scenario')&&!params.has('practice')&&!params.has('from')&&params.get('garden')!=='0'){
  const observer=new MutationObserver(mount);
  observer.observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:['data-pa-layout']});
  mount();
  function mount(){
    const stage=document.getElementById('pg346');
    if(stage?.dataset.paLayout!=='v547')return;
    observer.disconnect();
    const field=stage.querySelector('#pg346-input'),form=stage.querySelector('#pg346-form'),send=stage.querySelector('#pg346-send');
    const actions=['#pg346-topics-btn','.pg500-side-book','#pg346-mic'].map(s=>stage.querySelector(s));
    if(!(field instanceof HTMLTextAreaElement)||!form||!send||actions.some(e=>!e))return;
    const pictures={};
    for(const mode of ['day','night']){
      pictures[mode]=new Image();pictures[mode].src=new URL('./panda-ai-garden-v1-'+mode+'.webp',import.meta.url).href;
    }
    const box=document.createElement('div'),art=document.createElement('div'),canvas=document.createElement('canvas');
    box.className='garden-art';art.className='garden-picture';canvas.className='garden-face';box.setAttribute('aria-hidden','true');art.append(canvas);box.append(art);
    const dock=document.createElement('div'),rail=document.createElement('div');dock.className='garden-dock';rail.className='garden-rail';rail.setAttribute('role','group');rail.setAttribute('aria-label','Быстрые действия Panda AI');
    // Android IME changes the visual viewport, not the scene's coordinate system.
    // Freeze before focus; visually lift just the composer instead of resizing the screen.
    const vv=window.visualViewport, root=document.documentElement;
    const layoutHeight=()=>root.clientHeight||window.innerHeight;
    let stableHeight=layoutHeight(),lastWidth=root.clientWidth;
    let hold=0;
    function place(){
      const h=stableHeight,w=stage.clientWidth;
      const plate=pictures[stage.dataset.theme==='day'?'day':'night'];
      if(!plate.naturalWidth||!h||!w)return;
      // Keep the approved illustration at its original proportions. Only the empty sky is cropped on shorter screens.
      const height=w*plate.naturalHeight/plate.naturalWidth;
      stage.style.setProperty('--garden-height',height+'px');
      stage.style.setProperty('--garden-dock',Math.min(h-62,h-height*.148)+'px');
      stage.style.setProperty('--garden-rail',Math.max(h*.39,h-height*.49)+'px');
    }
    function fitViewport(){
      if(stage.dataset.garden!=='v2')return;
      const w=root.clientWidth, focused=document.activeElement===field;
      if((!focused&&!stage.hasAttribute('data-garden-ime'))||Math.abs(w-lastWidth)>48){
        stableHeight=layoutHeight();
      }
      lastWidth=w;
      stage.style.setProperty('--garden-stable-height',stableHeight+'px');
      stage.style.setProperty('--garden-history-height',Math.round(stableHeight*(stableHeight<650?.22:.28))+'px');
      stage.style.setProperty('--garden-header-height',(stableHeight<650?54:68)+'px');
      const top=vv?.offsetTop||0, visible=vv?.height||window.innerHeight;
      const heightLoss=Math.max(0,stableHeight-visible);
      // Focus precedes Chrome's resize notification. Give IME a visible field from that first frame.
      const pending=focused&&heightLoss<110&&matchMedia('(pointer:coarse)').matches;
      const raise=heightLoss>110?heightLoss:pending?Math.min(310,stableHeight*.40):0;
      stage.toggleAttribute('data-garden-ime',raise>0);
      // The predictive dock lift is not evidence that the keyboard is visible.
      stage.toggleAttribute('data-garden-ime-visible',heightLoss>110);
      stage.style.setProperty('--garden-ime-rise',raise+'px');
      stage.style.setProperty('--garden-viewport-top',(raise>0?Math.max(0,top):0)+'px');
      if(focused&&window.scrollY)window.scrollTo(0,0);
      place();
    }
    function afterBlur(){clearTimeout(hold);hold=setTimeout(fitViewport,180);}
    function cancelViewport(){clearTimeout(hold);vv?.removeEventListener('resize',fitViewport);vv?.removeEventListener('scroll',fitViewport);window.removeEventListener('resize',fitViewport);}
    vv?.addEventListener('resize',fitViewport);vv?.addEventListener('scroll',fitViewport);
    window.addEventListener('resize',fitViewport);window.addEventListener('pageshow',fitViewport);
    field.addEventListener('focus',fitViewport);field.addEventListener('blur',afterBlur);
    // Do not move the send button between pointer-down and click as the input blurs.
    // Preserve the native click handler: one click means one message, including keyboard activation.
    send.addEventListener('pointerdown',event=>{
      if(event.button===0&&document.activeElement===field&&field.value.trim())event.preventDefault();
    });
    send.addEventListener('mousedown',event=>{
      if(event.button===0&&document.activeElement===field&&field.value.trim())event.preventDefault();
    });
    let rig;
    const theme=()=>{
      const mode=stage.dataset.theme==='day'?'day':'night';
      if(!pictures[mode].naturalWidth)return;
      if(!stage.hasAttribute('data-garden')){
        stage.prepend(box);dock.append(form,send);rail.append(...actions);stage.append(rail,dock);stage.dataset.garden='v2';root.dataset.gardenViewport='on';
      }
      fitViewport();
      if(rig?.mode!==mode){rig?.dispose();rig=animateFace(stage,canvas,pictures[mode],mode);}
    };
    for(const picture of Object.values(pictures)){picture.addEventListener('load',theme,{once:true});}
    field.addEventListener('keydown',event=>{
      if(event.key==='Enter'&&!event.shiftKey&&!event.isComposing&&event.keyCode!==229){event.preventDefault();form.requestSubmit();}
    });
    field.addEventListener('input',()=>send.setAttribute('aria-label',field.value.trim()?'Отправить сообщение':'Открыть ввод текста'));
    const changes=new MutationObserver(theme);changes.observe(stage,{attributes:true,attributeFilter:['data-theme']});
    const resize=new ResizeObserver(place);resize.observe(stage);theme();
    window.addEventListener('pagehide',event=>{if(!event.persisted){rig?.dispose();resize.disconnect();changes.disconnect();cancelViewport();}},{once:true});
  }
}

