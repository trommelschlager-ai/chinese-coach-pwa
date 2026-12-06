// The two owner-provided files are source atlases, not rendered screenshots.
// Each visible region is an independent crop. Interactive pieces are the existing
// semantic buttons, timer, text and form; no invisible hotspot overlay.
import {applyApprovedCallLayout as applyLegacy} from './panda-ai-call-reference-v1.mjs?v=2';
const ART=new URL('./panda-ai-call-art-20261204/',import.meta.url);
const URLS={incoming:new URL('locked-incoming.webp',ART).href,active:new URL('locked-active.webp',ART).href,patch:new URL('dynamic-sprites.webp',ART).href,clean:new URL('./panda-ai-call-approved-20261206/call-background-empty-696.png',import.meta.url).href};
const MOTION_STATES=['idle','idle-blink','talk-small','talk-medium','talk-wide','talk-small-blink','talk-medium-blink','talk-wide-blink'];
const motionUrl=state=>new URL('./panda-ai-call-approved-20261206/panda-'+state+'.webp',import.meta.url).href;
const G={"sourceHeight":1536,"patchWidth":696,"patchHeight":749,"patches":{"active-badge-level":[0,0,180,61],"active-badge-lesson":[0,61,178,61],"active-timer":[0,122,257,60],"active-phase":[0,182,220,35],"active-question":[0,217,656,209],"active-speed":[0,426,132,131],"active-speak":[0,557,200,192]},"phases":{"incoming":{"width":694,"height":1536,"offsetY":0,"rects":{"hero":[0,120,694,685],"title":[50,836,594,78],"subtitle":[160,924,374,55],"decline":[83,1036,229,258],"answer":[379,1036,230,258]}},"active":{"width":694,"height":1536,"offsetY":0,"rects":{"back":[20,20,91,92],"settings":[578,20,92,92],"badge-level":[166,120,180,61],"badge-lesson":[350,120,178,61],"timer":[218,185,257,60],"phase":[240,249,220,35],"hero":[0,285,694,685],"question":[20,970,656,209],"pinyin":[24,1179,132,131],"translation":[156,1179,128,131],"repeat":[284,1179,128,131],"hint":[412,1179,128,131],"speed":[540,1179,132,131],"speak":[47,1310,200,192],"text":[247,1310,200,192],"hangup":[447,1310,200,192]}}}};
const SEL={incoming:{hero:'.pgc-incoming .pgc-hero',title:'.pgc-incoming h1',subtitle:'.pgc-incoming > p:first-of-type',decline:'.pgc-decline',answer:'.pgc-answer'},active:{back:'.pgc-back',settings:'.pgc-settings','badge-level':'.pgc-badges b','badge-lesson':'.pgc-badges span',timer:'.pgc-timer',phase:'.pgc-phase',hero:'.pgc-active .pgc-hero',question:'.pgc-question',pinyin:'.pgc-pinyin-toggle',translation:'.pgc-translation-toggle',repeat:'.pgc-repeat',hint:'.pgc-hint',speed:'.pgc-speed',speak:'.pgc-speak',hangup:'.pgc-hangup',text:'.pgc-text summary'}};
const GAPS={incoming:[[0,120],[1310,1536]],active:[[0,20],[112,120],[181,185],[245,249],[284,285],[1502,1536]]};
const fixedArtwork=new Set(['title','subtitle','decline','answer','pinyin','translation','repeat','hint','hangup','text']);
const load=src=>new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(Error('Missing approved reference artwork'));img.src=src;});
function partition(phase){
 const {width,height,rects}=G.phases[phase],boxes=Object.values(rects),edges=[0,height,...boxes.flatMap(([,y,,h])=>[y,y+h]),...GAPS[phase].flat()];
 const ys=[...new Set(edges)].sort((a,b)=>a-b),tiles=[];
 for(let i=0;i<ys.length-1;i++){
  const y=ys[i],h=ys[i+1]-y;
  if(h<=0)continue;
  const occupied=boxes.filter(([,a,,b])=>a<y+h&&a+b>y).map(([x,,w])=>[x,x+w]).sort((a,b)=>a[0]-b[0]);
  let x=0;for(const [a,b] of occupied){if(a>x)tiles.push([x,y,a-x,h]);x=Math.max(x,b)}if(x<width)tiles.push([x,y,width-x,h]);
 }
 return tiles;
}
function texture(el,src,rect,sourceW,sourceH,w,h){const [x,y,rw,rh]=rect;const sx=w/rw,sy=h/rh;el.style.backgroundImage=`url("${src}")`;el.style.backgroundSize=`${sourceW*sx}px ${sourceH*sy}px`;el.style.backgroundPosition=`${-x*sx}px ${-y*sy}px`;}
export function applyApprovedCallLayout(root){
 if(!root)return;
 Promise.all([load(URLS.incoming),load(URLS.active),load(URLS.patch),load(URLS.clean)]).then(([a,b,c,d])=>{
  if(a.naturalWidth!==694||a.naturalHeight!==1536||b.naturalWidth!==696||b.naturalHeight!==1536||c.naturalWidth!==696||c.naturalHeight!==749||d.naturalWidth!==696||d.naturalHeight!==1536)throw Error('New artwork dimensions mismatch');
  applyNew(root);
 }).catch(()=>applyLegacy(root));
}
function applyNew(root){
 if(!root||root.classList.contains('pgc-reference-locked'))return;
 root.classList.add('pgc-reference-locked','pgc-reference-20261204');root.dataset.referenceArt='loading';
 const q=s=>root.querySelector(s),screen=q('.pgc-screen');
 const speaker=q('.pgc-speaker');speaker.classList.remove('pgc-round');q('.pgc-options .pgc-close').before(speaker);
 q('.pgc-text summary').setAttribute('aria-label','Написать');
 const notice=document.createElement('p');notice.className='pgc-ref-notice';notice.setAttribute('role','status');notice.textContent='Загружаем оригинальный дизайн…';root.append(notice);
 const style=document.createElement('link');style.rel='stylesheet';style.href=new URL('./panda-ai-call-reference-v2.css?v=15',import.meta.url).href;document.head.append(style);
 // Replace only the hero container with an accessible image crop. The source
 // rectangle includes the whole approved panda and adjacent street pixels.
 for(const phase of ['incoming','active']){
  const old=q(SEL[phase].hero),hero=document.createElement('div');hero.className='pgc-hero';hero.setAttribute('role','img');hero.setAttribute('aria-label',old.alt);old.replaceWith(hero);
 }
 const pandaFrame=document.createElement('img');pandaFrame.className='pgc-call-speaking-panda';pandaFrame.alt='';pandaFrame.decoding='async';pandaFrame.hidden=true;q(SEL.active.hero).append(pandaFrame);
 let motionFrames=null,speaking=false,blink=false,mouthIndex=0,mouthTimer=0,blinkTimer=0,blinkReleaseTimer=0;
 const mouthStates=['talk-small','talk-medium','talk-wide','talk-medium','talk-small'];
 const paintPanda=()=>{if(!motionFrames)return;const state=speaking?mouthStates[mouthIndex]:'idle';pandaFrame.src=motionFrames[state+(blink?'-blink':'')];};
 const scheduleBlink=()=>{clearTimeout(blinkTimer);if(document.hidden||root.dataset.phase!=='active')return;blinkTimer=setTimeout(()=>{blink=true;paintPanda();blinkReleaseTimer=setTimeout(()=>{blink=false;paintPanda();scheduleBlink()},125)},5100+Math.random()*1800)};
 const syncPanda=()=>{if(!motionFrames)return;const active=root.dataset.phase==='active',nextSpeaking=active&&root.dataset.pandaSpeaking==='true';if(nextSpeaking!==speaking){speaking=nextSpeaking;clearInterval(mouthTimer);mouthTimer=0;mouthIndex=0;if(speaking)mouthTimer=setInterval(()=>{mouthIndex=(mouthIndex+1)%mouthStates.length;paintPanda()},145);paintPanda()}if(active&&!blinkTimer)scheduleBlink();if(!active){clearTimeout(blinkTimer);clearTimeout(blinkReleaseTimer);blinkTimer=blinkReleaseTimer=0;blink=false;speaking=false;clearInterval(mouthTimer);mouthTimer=0;paintPanda()}};
 const motionObserver=new MutationObserver(syncPanda);motionObserver.observe(root,{attributes:true,attributeFilter:['data-phase','data-panda-speaking']});
 const motionReady=Promise.all(MOTION_STATES.map(async state=>{const frame=await load(motionUrl(state));if(frame.naturalWidth!==756||frame.naturalHeight!==756)throw Error('Approved panda frame dimensions changed');if(frame.decode)await frame.decode().catch(()=>{});return[state,frame.src]})).then(entries=>Object.fromEntries(entries));
 const layouts={};
 for(const phase of ['incoming','active']){
  const wrap=q('.pgc-'+phase);const layer=document.createElement('div');layer.className='pgc-ref-tiles';layer.setAttribute('aria-hidden','true');wrap.prepend(layer);
  const tiles=partition(phase).map(rect=>{const el=document.createElement('div');el.className='pgc-ref-tile';layer.append(el);return{el,rect}});
  const pieces=Object.entries(SEL[phase]).map(([name,selector])=>{const el=q(selector);if(!el)throw Error('Missing call component '+selector);el.classList.add('pgc-ref-piece');el.dataset.refPart=name;if(fixedArtwork.has(name))el.classList.add('pgc-ref-art-control');if(el.tagName==='BUTTON'&&!el.hasAttribute('aria-label'))el.setAttribute('aria-label',el.innerText.trim());return{el,name,rect:G.phases[phase].rects[name]}});
  layouts[phase]={tiles,pieces};
 }
 const mic=q('.pgc-speak');const micGlyph=document.createElement('i');micGlyph.className='pgc-ref-mic-glyph';micGlyph.setAttribute('aria-hidden','true');micGlyph.innerHTML='<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg"><rect x="11" y="2" width="10" height="19" rx="5" fill="white"/><path d="M7 14v2a9 9 0 0 0 18 0v-2M16 25v5M10 30h12" stroke="white" stroke-width="2.5" stroke-linecap="round"/></svg>';mic.prepend(micGlyph);
 const details=q('.pgc-text'),form=q('.pgc-text form'),feedback=q('.pgc-feedback'),status=q('.pgc-status');const textPanel=document.createElement('div');textPanel.className='pgc-ref-text-panel';textPanel.append(form);details.append(textPanel);
 const responsePanel=document.createElement('div');responsePanel.className='pgc-ref-response';const toneSummary=q('.pgc-tone-summary');responsePanel.append(toneSummary,status,feedback);q('.pgc-active').append(responsePanel);
 const input=form.querySelector('input');let lockedHeight=0,lockedWidth=0,footerTop=0;
 function pinScene(){if(lockedHeight)return;lockedHeight=root.clientHeight;lockedWidth=root.clientWidth;if(!lockedHeight)return;root.style.height=lockedHeight+'px';root.style.bottom='auto';}
 function placeComposer(){if(!footerTop)return;const vv=window.visualViewport;const visibleBottom=Math.min(root.clientHeight,(vv?vv.offsetTop+vv.height:window.innerHeight)-screen.getBoundingClientRect().top);const keyboard=lockedHeight>0&&visibleBottom<lockedHeight-90;root.dataset.keyboardOpen=String(keyboard);const panelH=details.open?Math.max(46,textPanel.offsetHeight):46;const y=keyboard?Math.max(6,Math.min(footerTop,visibleBottom-panelH-8)):footerTop;textPanel.style.top=y+'px';responsePanel.style.top=footerTop+'px';responsePanel.style.maxHeight=Math.max(0,screen.clientHeight-footerTop-5)+'px';}
 function viewportChanged(){if(lockedHeight){const vv=window.visualViewport;const nowH=vv?.height??window.innerHeight;const widthChanged=Math.abs(root.clientWidth-lockedWidth)>20;const restored=nowH>=lockedHeight-45;if(widthChanged||(document.activeElement!==input&&restored)){lockedHeight=0;lockedWidth=0;root.style.height='';root.style.bottom='';}}render();placeComposer();}
 input.addEventListener('focus',()=>{pinScene();placeComposer()});input.addEventListener('blur',()=>{requestAnimationFrame(viewportChanged)});details.addEventListener('toggle',placeComposer);window.addEventListener('resize',viewportChanged);window.visualViewport?.addEventListener('resize',viewportChanged);window.visualViewport?.addEventListener('scroll',placeComposer);
 const question=q('.pgc-question');
 const fitQuestion=()=>{const zh=q('.pgc-zh').textContent.trim(),py=q('.pgc-py').textContent.trim(),ru=q('.pgc-ru').textContent.trim();question.style.setProperty('--zh-ref-size',String(Math.max(26,Math.min(60,540/Math.max(1,Array.from(zh).length)))));question.style.setProperty('--py-ref-size',String(Math.max(19,Math.min(34,920/Math.max(1,py.length)))));question.style.setProperty('--ru-ref-size',String(Math.max(20,Math.min(40,980/Math.max(1,ru.length)))))};
 new MutationObserver(fitQuestion).observe(question,{subtree:true,characterData:true,childList:true});fitQuestion();
 const leftExt=document.createElement('div'),rightExt=document.createElement('div');for(const el of [leftExt,rightExt]){el.className='pgc-ref-extension';el.setAttribute('aria-hidden','true');screen.prepend(el)}
 let lastPhase='',lastW=0,lastH=0,ready=false;
 const render=()=>{
  if(!ready)return;const phase=root.dataset.phase==='active'?'active':'incoming',def=G.phases[phase];const vw=root.clientWidth,vh=root.clientHeight;if(!vw||!vh)return;
  if(phase===lastPhase&&vw===lastW&&vh===lastH)return;lastPhase=phase;lastW=vw;lastH=vh;
  const maxW=Math.min(vw,480),gaps=GAPS[phase],gapLen=gaps.reduce((s,[a,b])=>s+b-a,0);
  // Both phases use the incoming-call scale, so the panda crop has identical
  // dimensions before and after the learner answers.
  const incomingGapLen=GAPS.incoming.reduce((sum,[a,b])=>sum+b-a,0);
  const s=Math.min(maxW/G.phases.incoming.width,vh/(G.phases.incoming.height-.80*incomingGapLen));
  const w=def.width*s,h=vh,delta=h-def.height*s;
  const mapY=y=>y*s+gaps.reduce((v,[a,b])=>v+delta*Math.max(0,Math.min(y,b)-a)/gapLen,0);
  root.style.alignItems=phase==='active'?'flex-start':'';root.style.justifyContent=phase==='active'?'flex-start':'';root.style.overflowY=phase==='active'?'auto':'';
  screen.style.width=`${w}px`;screen.style.height=`${h}px`;screen.style.setProperty('--ref-u',`${s}px`);screen.style.setProperty('--ref-w',`${w}px`);
  const position=(el,rect)=>{const[x,y,rw,rh]=rect;const top=mapY(y),height=mapY(y+rh)-top;Object.assign(el.style,{left:`${x*s}px`,top:`${top}px`,width:`${rw*s}px`,height:`${height}px`});return{w:rw*s,h:height};};
  const slice=(el,rect,patchName)=>{const sz=position(el,rect);const patch=G.patches[patchName];if(patch){texture(el,URLS.patch,patch,G.patchWidth,G.patchHeight,sz.w,sz.h)}else{const [x,y,rw,rh]=rect;texture(el,URLS[phase],[x,y+def.offsetY,rw,rh],def.width,G.sourceHeight,sz.w,sz.h)}};
  for(const{el,rect}of layouts[phase].tiles){
   // Subpixel overlaps keep adjacent source crops seamless on fractional DPRs.
   const[x,y,rw,rh]=rect,top=mapY(y),height=mapY(y+rh)-top;
   const sx=s,sy=height/rh,pad=.85;
   const l=x>0?pad:0,t=y>0?pad:0,r=x+rw<def.width?pad:0,b=y+rh<def.height?pad:0;
   const tileSource=phase==='active'?URLS.clean:URLS[phase];
   Object.assign(el.style,{left:`${x*s-l}px`,top:`${top-t}px`,width:`${rw*s+l+r}px`,height:`${height+t+b}px`,backgroundImage:`url("${tileSource}")`,backgroundSize:`${def.width*sx}px ${G.sourceHeight*sy}px`,backgroundPosition:`${-x*sx+l}px ${-(y+def.offsetY)*sy+t}px`});
  }
  for(const{el,name,rect}of layouts[phase].pieces){
   // Keep the approved hero visible at exactly the incoming screen's scale.
   const sz=position(el,rect);
   if(phase==='active'&&name==='hero'){
    texture(el,URLS.incoming,G.phases.incoming.rects.hero,G.phases.incoming.width,G.sourceHeight,sz.w,sz.h);continue;
   }
   if(phase==='active'&&['badge-level','badge-lesson','timer','phase','question','back','settings'].includes(name)){el.style.backgroundImage='none';el.style.backgroundColor='transparent';continue}
   const patch=G.patches[phase+'-'+name];
   if(patch){texture(el,URLS.patch,patch,G.patchWidth,G.patchHeight,sz.w,sz.h)}
   else{
    // Keep moved controls' art crops anchored to original atlas coordinates;
    // only their on-screen positions change.
    let sourceRect=rect;
    if(phase==='active'&&['pinyin','translation','repeat','hint'].includes(name))sourceRect=[rect[0],925,rect[2],rect[3]];
    if(phase==='active'&&['text','hangup'].includes(name))sourceRect=[rect[0],1064,rect[2],rect[3]];
    const [x,y,rw,rh]=sourceRect;
    texture(el,URLS[phase],[x,y+def.offsetY,rw,rh],def.width,G.sourceHeight,sz.w,sz.h);
   }
   if(name==='speak'){const[x,y,rw,rh]=rect;el.style.setProperty('--ref-record-image',`url("${URLS.active}")`);el.style.setProperty('--ref-record-size',`${def.width*s}px ${G.sourceHeight*s}px`);el.style.setProperty('--ref-record-position',`${-x*s}px ${-(y+def.offsetY)*s}px`)}
  }
  if(phase==='active'){footerTop=mapY(1502)+2;placeComposer()}
  if(phase==='incoming'){
   for(const [selector,rect] of [['.pgc-enable-ring',[115,984,464,45]],['.pgc-ready',[60,982,574,44]],['.pgc-ring-status',[60,986,574,42]]])position(q(selector),rect);
  }
  // Extend the edge artwork only when a short mobile viewport requires a
  // slightly narrower proportion-locked composition. Desktop stays centered.
  for(const [el,isLeft]of [[leftExt,true],[rightExt,false]]){
   const margin=vw<=480?(vw-w)/2:0;el.replaceChildren();el.style.display=margin>0.5?'block':'none';if(margin<=0.5)continue;
   Object.assign(el.style,{width:`${margin+0.5}px`,height:`${h}px`,left:isLeft?`${-margin}px`:`${w-0.5}px`,top:'0'});
   const bands=[...new Set([0,def.height,...gaps.flat()])].sort((a,b)=>a-b);
   for(let i=0;i<bands.length-1;i++){const y=bands[i],rh=bands[i+1]-y,div=document.createElement('div'),height=mapY(y+rh)-mapY(y);Object.assign(div.style,{position:'absolute',inset:'auto 0 auto 0',top:`${mapY(y)}px`,height:`${height}px`});texture(div,phase==='active'?URLS.clean:URLS[phase],[isLeft?2:def.width-10,y+def.offsetY,8,rh],def.width,G.sourceHeight,margin+0.5,height);el.append(div)}
  }
 };
 new MutationObserver(render).observe(root,{attributes:true,attributeFilter:['data-phase']});const ro=new ResizeObserver(render);ro.observe(root);
 Promise.all([load(URLS.incoming),load(URLS.active),load(URLS.patch),load(URLS.clean),motionReady,new Promise((resolve,reject)=>{if(style.sheet)resolve();else{style.onload=resolve;style.onerror=reject}})]).then(([a,b,c,d,frames])=>{
  if(a.naturalWidth!==G.phases.incoming.width||b.naturalWidth!==696||a.naturalHeight!==G.sourceHeight||b.naturalHeight!==G.sourceHeight||c.naturalWidth!==G.patchWidth||c.naturalHeight!==G.patchHeight||d.naturalWidth!==G.phases.active.width||d.naturalHeight!==G.sourceHeight)throw Error('Approved reference dimensions changed');
  motionFrames=frames;pandaFrame.src=motionFrames.idle;pandaFrame.hidden=false;syncPanda();
  ready=true;root.dataset.referenceArt='ready';notice.hidden=true;render();
 }).catch(()=>{root.dataset.referenceArt='error';notice.textContent='Не удалось загрузить утверждённые изображения. Вернись в урок и попробуй снова.'});
 window.addEventListener('pagehide',()=>{motionObserver.disconnect();clearInterval(mouthTimer);clearTimeout(blinkTimer);clearTimeout(blinkReleaseTimer);ro.disconnect();window.removeEventListener('resize',viewportChanged);window.visualViewport?.removeEventListener('resize',viewportChanged);window.visualViewport?.removeEventListener('scroll',placeComposer)},{once:true});
}
