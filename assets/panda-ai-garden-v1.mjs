const FACE={"day": {"box": [195, 875, 335, 209], "left": [99, 68, 52, 24, 54], "right": [243, 66, 49, 24, 54], "mouth": [178, 152, 55, 23, 40]}, "night": {"box": [195, 875, 335, 209], "left": [99, 68, 52, 24, 54], "right": [243, 66, 49, 24, 54], "mouth": [178, 152, 55, 23, 40]}};
// Standalone chat only; keep lesson/call screens and their speech pipeline unchanged.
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
    function place(){
      const h=stage.clientHeight,w=stage.clientWidth;
      const plate=pictures[stage.dataset.theme==='day'?'day':'night'];
      if(!plate.naturalWidth||!h||!w)return;
      // Keep the approved illustration at its original proportions. Only the empty sky is cropped on shorter screens.
      const height=w*plate.naturalHeight/plate.naturalWidth;
      stage.style.setProperty('--garden-height',height+'px');
      stage.style.setProperty('--garden-dock',Math.min(h-62,h-height*.148)+'px');
      stage.style.setProperty('--garden-rail',Math.max(h*.39,h-height*.49)+'px');
    }
    let rig;
    const theme=()=>{
      const mode=stage.dataset.theme==='day'?'day':'night';
      if(!pictures[mode].naturalWidth)return;
      if(!stage.hasAttribute('data-garden')){
        stage.prepend(box);dock.append(form,send);rail.append(...actions);stage.append(rail,dock);stage.dataset.garden='v1';
      }
      place();
      if(rig?.mode!==mode){rig?.dispose();rig=animateFace(stage,canvas,pictures[mode],mode);}
    };
    for(const picture of Object.values(pictures)){picture.addEventListener('load',theme,{once:true});}
    field.addEventListener('keydown',event=>{
      if(event.key==='Enter'&&!event.shiftKey&&!event.isComposing&&event.keyCode!==229){event.preventDefault();form.requestSubmit();}
    });
    field.addEventListener('input',()=>send.setAttribute('aria-label',field.value.trim()?'Отправить сообщение':'Открыть ввод текста'));
    const changes=new MutationObserver(theme);changes.observe(stage,{attributes:true,attributeFilter:['data-theme']});
    const resize=new ResizeObserver(place);resize.observe(stage);theme();
    window.addEventListener('pagehide',event=>{if(!event.persisted){rig?.dispose();resize.disconnect();changes.disconnect();}},{once:true});
  }
}

// Same small-area pixel warp as the call animation. Never redraw the background or face outside the eyes/lips.
function animateFace(stage,canvas,img,mode){
  const region=FACE[mode], [x,y,w,h]=region.box;
  let frame=0, original,work,ctx, lastScale=1,lastBlink=1,nextBlink=performance.now()+3900,lastFrame=0;
  canvas.removeAttribute('data-active');
  canvas.width=w;canvas.height=h;
  Object.assign(canvas.style,{left:100*x/img.naturalWidth+'%',top:100*y/img.naturalHeight+'%',width:100*w/img.naturalWidth+'%',height:100*h/img.naturalHeight+'%'});
  try{
    ctx=canvas.getContext('2d',{willReadFrequently:true});
    ctx.drawImage(img,x,y,w,h,0,0,w,h);original=ctx.getImageData(0,0,w,h);work=ctx.createImageData(w,h);
  }catch{return {mode,dispose(){}};}
  stage.dataset.gardenFace='ready';
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  function deform(spec,scale){
    if(scale>.989)return;
    const [cx,cy,rx,inner,outer]=spec;
    const scaled=inner*scale;
    for(let px=Math.max(0,cx-rx);px<Math.min(w,cx+rx);px++){
      const side=Math.max(0,(Math.abs(px-cx)/rx-.53)/.47);
      const weight=1-(side*side*(3-2*side));
      for(let py=Math.max(0,cy-outer);py<Math.min(h,cy+outer);py++){
        const delta=py-cy,d=Math.abs(delta);
        const src=d<scaled?d/scale:inner+(d-scaled)*(outer-inner)/(outer-scaled);
        const pos=py+(Math.sign(delta)*src-delta)*weight;
        const a=Math.max(0,Math.min(h-2,Math.floor(pos))),mix=Math.max(0,Math.min(1,pos-a));
        const ia=(a*w+px)*4, dest=(py*w+px)*4;
        for(let k=0;k<4;k++)work.data[dest+k]=original.data[ia+k]*(1-mix)+original.data[ia+w*4+k]*mix;
      }
    }
  }
  function tick(now){
    frame=requestAnimationFrame(tick);
    if(document.hidden||now-lastFrame<34)return;
    lastFrame=now;
    let eye=1, lip=1;
    const talking=stage.dataset.pose==='talking';
    stage.dataset.gardenLips=talking&&!reduced.matches?'moving':'rest';
    if(!reduced.matches){
      const elapsed=now-nextBlink;
      if(elapsed>=0&&elapsed<190)eye=1-.91*Math.sin(Math.PI*elapsed/190);
      else if(elapsed>=190)nextBlink=now+3700+Math.random()*2300;
      if(talking){
        const level=window.PandaApprovedBridge337?.getAudioLevel?.();
        const value=typeof level==='number'&&Number.isFinite(level)?Math.max(0,Math.min(1,level)):.45+.34*Math.sin(now*.017)+.18*Math.sin(now*.011);
        lip=.39+.57*Math.max(0,Math.min(1,value));
      }
    }
    stage.dataset.gardenEyes=eye<.94?'blinking':'open';
    if(Math.abs(lip-lastScale)>.025||Math.abs(eye-lastBlink)>.025){
      lastScale=lip;lastBlink=eye;
      if(lip>.988&&eye>.988){canvas.removeAttribute('data-active');return;}
      work.data.set(original.data);deform(region.mouth,lip);deform(region.left,eye);deform(region.right,eye);ctx.putImageData(work,0,0);canvas.setAttribute('data-active','');
      stage.dataset.gardenFrames=String(Number(stage.dataset.gardenFrames||0)+1);
    }
  }
  frame=requestAnimationFrame(tick);
  return {mode,dispose(){cancelAnimationFrame(frame);canvas.removeAttribute('data-active');}};
}

