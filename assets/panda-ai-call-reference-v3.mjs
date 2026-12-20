import {attachFace} from './panda-ai-call-face-20261207.mjs?v=4';
// The two owner-provided files are source atlases, not rendered screenshots.
// Each visible region is an independent crop. Interactive pieces are the existing
// semantic buttons, timer, text and form; no invisible hotspot overlay.
import {applyApprovedCallLayout as applyLegacy} from './panda-ai-call-reference-v1.mjs?v=2';
const PORTRAIT=new URL('./panda-ai-call-portrait-20261207.webp',import.meta.url).href;
const ART=new URL('./panda-ai-call-art-20261204/',import.meta.url);
const URLS={incoming:new URL('locked-incoming.webp',ART).href,active:new URL('locked-active.webp',ART).href,patch:new URL('dynamic-sprites.webp',ART).href,clean:new URL('./panda-ai-call-approved-20261206/call-background-empty-696.png',import.meta.url).href};
const G={"sourceHeight":1536,"patchWidth":696,"patchHeight":749,"patches":{"active-badge-level":[0,0,180,61],"active-badge-lesson":[0,61,178,61],"active-timer":[0,122,257,60],"active-phase":[0,182,220,35],"active-question":[0,217,656,209],"active-speed":[0,426,132,131],"active-speak":[0,557,200,192]},"phases":{"incoming":{"width":694,"height":1536,"offsetY":0,"rects":{"hero":[0,120,694,685],"title":[50,836,594,78],"subtitle":[160,924,374,55],"decline":[83,1036,229,258],"answer":[379,1036,230,258]}},"active":{"width":694,"height":1536,"offsetY":0,"rects":{"back":[20,20,91,92],"settings":[578,20,92,92],"badge-level":[166,120,180,61],"badge-lesson":[350,120,178,61],"timer":[218,185,257,60],"phase":[240,249,220,35],"hero":[0,285,694,685],"question":[20,970,656,209],"pinyin":[24,1179,132,131],"translation":[156,1179,128,131],"repeat":[284,1179,128,131],"hint":[412,1179,128,131],"speed":[540,1179,132,131],"speak":[47,1310,200,192],"text":[247,1310,200,192],"hangup":[447,1310,200,192]}}}};
const SEL={incoming:{hero:'.pgc-incoming .pgc-hero',title:'.pgc-incoming h1',subtitle:'.pgc-incoming > p:first-of-type',decline:'.pgc-decline',answer:'.pgc-answer'},active:{back:'.pgc-back',settings:'.pgc-settings','badge-level':'.pgc-badges b','badge-lesson':'.pgc-badges span',timer:'.pgc-timer',phase:'.pgc-phase',hero:'.pgc-active .pgc-hero',question:'.pgc-question',pinyin:'.pgc-pinyin-toggle',translation:'.pgc-translation-toggle',repeat:'.pgc-repeat',hint:'.pgc-write-menu',speed:'.pgc-speed',speak:'.pgc-speak',hangup:'.pgc-hangup',text:'.pgc-hint'}};
const GAPS={incoming:[[0,120],[1310,1536]],active:[[0,20],[112,120],[181,185],[245,249],[284,285],[1502,1536]]};
const fixedArtwork=new Set(['title','subtitle','decline','answer','repeat','hint','hangup']);
const load=src=>new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(Error('Missing approved reference artwork'));img.src=src;});
export function travelCallBoxes(w,h,sharedEnd,safe){
 const footerSize=Math.min(90,Math.max(54,Math.round(h*.103)));
 const footerY=h-footerSize-safe,questionH=Math.min(95,Math.max(78,Math.round(h*.14)));
 const responseRoom=Math.min(274,Math.max(244,Math.round(h*.455)));
 const questionY=Math.min(sharedEnd+5,footerY-questionH-responseRoom-10);
 const photoHeight=Math.min(685*w/694,Math.max(0,questionY-61));
 return {footerSize,footerY,questionH,questionY,photoHeight,photoY:questionY-5-photoHeight};
}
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
// Move the field before giving it focus, so Android does not pan to its
// normal position near the bottom of the full-height call scene.
export function focusCallComposer(details){
 details.open=true;
 details.dispatchEvent(new Event('pgc-prepare-composer'));
 details.querySelector('input').focus({preventScroll:true});
}
export function applyApprovedCallLayout(root){
 if(!root)return;
 Promise.all([load(URLS.incoming),load(URLS.active),load(URLS.patch),load(URLS.clean),load(PORTRAIT)]).then(([a,b,c,d])=>{
  if(a.naturalWidth!==694||a.naturalHeight!==1536||b.naturalWidth!==696||b.naturalHeight!==1536||c.naturalWidth!==696||c.naturalHeight!==749||d.naturalWidth!==696||d.naturalHeight!==1536)throw Error('New artwork dimensions mismatch');
  applyNew(root);
 }).catch(()=>applyLegacy(root));
}
function applyNew(root){
 if(!root||root.classList.contains('pgc-reference-locked'))return;
 root.classList.add('pgc-reference-locked','pgc-reference-20261204');root.dataset.referenceArt='loading';
 const q=s=>root.querySelector(s),screen=q('.pgc-screen');
 const options=q('.pgc-options');
 const speaker=q('.pgc-speaker');speaker.classList.remove('pgc-round');
 speaker.querySelector('span:last-child').textContent='Звук';
 const trigger=q('.pgc-settings'),active=q('.pgc-active');
 const pane=document.createElement('section');pane.id='pgc-call-tool-pane';pane.className='pgc-call-tool-pane';pane.hidden=true;
 pane.setAttribute('role','region');pane.setAttribute('aria-label','Меню звонка');
 const head=document.createElement('div');head.className='pgc-call-tool-head';
 const dismiss=document.createElement('button');dismiss.type='button';dismiss.className='pgc-call-tool-close';dismiss.setAttribute('aria-label','Закрыть меню');dismiss.textContent='×';
 const heading=document.createElement('strong');heading.textContent='Меню звонка';
 const advanced=document.createElement('button');advanced.type='button';advanced.className='pgc-call-tool-advanced';advanced.textContent='Настройки';advanced.setAttribute('aria-label','Дополнительные настройки звонка');
 head.append(dismiss,heading,advanced);pane.append(head);
 const actions=document.createElement('div');actions.className='pgc-call-tool-grid';
 const primaryHint=q('.pgc-hint');
 primaryHint.classList.add('pgc-main-hint');
 primaryHint.setAttribute('aria-label','Подсказка');
 primaryHint.querySelector('i').innerHTML='<svg viewBox="0 0 32 32" width="32" height="32" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M11 23h10m-9 4h8m-6 3h4m-6-10c0-3.1-4-4.1-4-9a8 8 0 1 1 16 0c0 4.9-4 5.9-4 9Z"/></svg>';
 const quickWrite=q('.pgc-text-main');
 if(!quickWrite)active.append(primaryHint);
 const writer=document.createElement('button');writer.type='button';writer.className='pgc-write-menu';writer.setAttribute('aria-label','Написать');
 writer.innerHTML='<i aria-hidden="true">✎</i><span>Написать</span>';
 actions.append(q(SEL.active.pinyin),q(SEL.active.translation));
 if(quickWrite)actions.append(primaryHint);else actions.append(writer);
 actions.append(q(SEL.active.speed),q(SEL.active.repeat),speaker);
 pane.append(actions);active.append(pane);
 trigger.textContent='⋯';trigger.setAttribute('aria-label','Меню звонка');trigger.setAttribute('aria-controls',pane.id);trigger.setAttribute('aria-expanded','false');
 active.append(trigger);
 const setPane=(open,focus=false)=>{pane.hidden=!open;trigger.setAttribute('aria-expanded',String(open));if(focus)(open?dismiss:trigger).focus({preventScroll:true});};
 trigger.addEventListener('click',e=>{e.preventDefault();e.stopImmediatePropagation();setPane(pane.hidden,true)},{capture:true});
 dismiss.onclick=()=>setPane(false,true);
 advanced.onclick=()=>{setPane(false);options.showModal()};
 options.addEventListener('close',()=>trigger.focus({preventScroll:true}));
 for(const button of [primaryHint,q(SEL.active.repeat)])button.addEventListener('click',()=>setPane(false),{capture:true});
 writer.onclick=()=>{
  const bridge=window.PandaApprovedBridge337;
  if(!bridge||bridge.snapshot().active||bridge.callPilot?.tone?.()?.status==='recording')return;
  setPane(false);
  focusCallComposer(q('.pgc-text'));
 };
 const lightDismiss=e=>{if(!pane.hidden&&!pane.contains(e.target)&&e.target!==trigger)setPane(false)};
 const closeKey=e=>{if(e.key==='Escape'&&!pane.hidden){e.preventDefault();setPane(false,true)}};
 root.addEventListener('pointerdown',lightDismiss);root.addEventListener('keydown',closeKey);
 q('.pgc-options h2').textContent='Настройки звонка';
 q('.pgc-hangup').setAttribute('aria-label','Завершить');
 q('.pgc-phase').classList.add('pgc-call-sr-only');
 for(const k of ['badge-level','badge-lesson']){q(SEL.active[k]).classList.add('pgc-call-sr-only');}
 q('.pgc-text summary').hidden=true;
 const notice=document.createElement('p');notice.className='pgc-ref-notice';notice.setAttribute('role','status');notice.textContent='Загружаем оригинальный дизайн…';root.append(notice);
 const existingStyle=document.getElementById('panda-call-reference-css');
 const style=existingStyle||document.createElement('link');if(!existingStyle){style.rel='stylesheet';style.href=new URL('./panda-ai-call-reference-v3.css?v=write-action-dec16',import.meta.url).href;document.head.append(style);}
 // A very small, unit-sum detail filter: no second photo, no added lights.
 const defs=document.createElementNS('http://www.w3.org/2000/svg','svg');
 defs.setAttribute('width','0');defs.setAttribute('height','0');defs.setAttribute('aria-hidden','true');
 defs.style.position='absolute';
 defs.innerHTML='<defs><filter id="pgc-photo-detail" color-interpolation-filters="sRGB"><feConvolveMatrix order="3" kernelMatrix="0 -.035 0 -.035 1.14 -.035 0 -.035 0" edgeMode="duplicate" preserveAlpha="true"/></filter></defs>';
 root.prepend(defs);
 // Replace only the hero container with an accessible image crop. The source
 // rectangle includes the whole approved panda and adjacent street pixels.
 for(const phase of ['incoming','active']){
  const old=q(SEL[phase].hero),hero=document.createElement('div');hero.className='pgc-hero';hero.setAttribute('role','img');hero.setAttribute('aria-label',old.alt);
  const portrait=document.createElement('img');portrait.src=PORTRAIT;portrait.alt='';portrait.setAttribute('aria-hidden','true');portrait.className='pgc-native-portrait';hero.append(portrait);hero.style.filter='url(#pgc-photo-detail)';old.replaceWith(hero);
 
 }
 attachFace(root,q(SEL.active.hero));
 const fullSkies={};
 for(const phase of ['incoming','active']){
  const sky=document.createElement('div');sky.className='pgc-full-sky';sky.setAttribute('aria-hidden','true');
  q('.pgc-'+phase).prepend(sky);fullSkies[phase]=sky;
 }
 const layouts={};
 for(const phase of ['incoming','active']){
  const wrap=q('.pgc-'+phase);const layer=document.createElement('div');layer.className='pgc-ref-tiles';layer.setAttribute('aria-hidden','true');wrap.prepend(layer);
  const tiles=partition(phase).map(rect=>{const el=document.createElement('div');el.className='pgc-ref-tile';layer.append(el);return{el,rect}});
  const pieces=Object.entries(SEL[phase]).filter(([name])=>phase!=='active'||!['repeat','hint','speed','pinyin','translation','badge-level','badge-lesson','phase'].includes(name)).map(([name,selector])=>{const el=phase==='active'&&name==='text'&&quickWrite?quickWrite:q(selector);if(!el)throw Error('Missing call component '+selector);el.classList.add('pgc-ref-piece');el.dataset.refPart=name;if(fixedArtwork.has(name))el.classList.add('pgc-ref-art-control');if(el.tagName==='BUTTON'&&!el.hasAttribute('aria-label'))el.setAttribute('aria-label',el.innerText.trim());return{el,name,rect:G.phases[phase].rects[name]}});
  layouts[phase]={tiles,pieces};
 }
 const mic=q('.pgc-speak');const micGlyph=document.createElement('i');micGlyph.className='pgc-ref-mic-glyph';micGlyph.setAttribute('aria-hidden','true');micGlyph.innerHTML='<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg"><rect x="11" y="2" width="10" height="19" rx="5" fill="white"/><path d="M7 14v2a9 9 0 0 0 18 0v-2M16 25v5M10 30h12" stroke="white" stroke-width="2.5" stroke-linecap="round"/></svg>';mic.prepend(micGlyph);
 const details=q('.pgc-text'),form=q('.pgc-text form'),feedback=q('.pgc-feedback'),status=q('.pgc-status');const textPanel=document.createElement('div');textPanel.className='pgc-ref-text-panel';textPanel.append(form);details.append(textPanel);
 const closeField=document.createElement('button');
 closeField.type='button';closeField.className='pgc-close-field';closeField.textContent='×';
 closeField.setAttribute('aria-label','Закрыть поле ввода');
 Object.assign(closeField.style,{width:'auto',minWidth:'32px',padding:'0 5px',color:'#ffe1a0',background:'#17202b'});
 closeField.onclick=()=>{input.blur();details.open=false;trigger.focus({preventScroll:true})};
 form.append(closeField);
 const responsePanel=document.createElement('div');responsePanel.className='pgc-ref-response';const toneSummary=q('.pgc-tone-summary');responsePanel.append(q('.pgc-own-line'),q('.pgc-voice-transcript'),toneSummary,status,feedback);q('.pgc-active').append(responsePanel);
 const unifiedResponse=root.hasAttribute('data-first-lesson-tone-pilot');
 if(unifiedResponse){
  const toolbar=document.createElement('div');toolbar.className='pgc-response-toolbar';
  toolbar.append(trigger);
  const draft=q('.pgc-voice-draft-actions');
  if(draft)toolbar.append(draft);
  responsePanel.prepend(toolbar);responsePanel.classList.add('pgc-unified-response');
 }
 const input=form.querySelector('input');let lockedHeight=0,lockedWidth=0,footerTop=0,responseTop=0;
 let openingUntil=0,settleTimer=0;
 const touchKeyboard=window.matchMedia('(pointer:coarse)').matches;
 let outerViewport=null,hostFrame=null;
 try{if(window.parent!==window&&window.frameElement){hostFrame=window.frameElement;outerViewport=window.parent.visualViewport;}}catch{}
 function unpinScene(){
  lockedHeight=lockedWidth=openingUntil=0;delete root.dataset.composeScene;
  root.style.height='';root.style.bottom='';
 }
 function pinScene(){
  if(lockedHeight||!root.clientHeight||!footerTop)return;
  lockedHeight=root.clientHeight;lockedWidth=root.clientWidth;
  root.dataset.composeScene='true';root.style.height=lockedHeight+'px';root.style.bottom='auto';
  root.scrollTop=0;
 }
 function visibleSceneBottom(){
  const local=window.visualViewport;
  const top=screen.getBoundingClientRect().top;
  let bottom=(local?local.offsetTop+local.height:window.innerHeight)-top;
  // In an iframe the child's visual viewport can still report its full
  // height while the parent's Android keyboard covers part of that iframe.
  if(outerViewport&&hostFrame){
   const hostTop=hostFrame.getBoundingClientRect().top;
   bottom=Math.min(bottom,outerViewport.offsetTop+outerViewport.height-hostTop-top);
  }
  return Math.max(0,Math.min(root.clientHeight,bottom));
 }
 function placeComposer(){
  if(!footerTop)return;
  const visible=visibleSceneBottom();
  const keyboard=lockedHeight>0&&visible<lockedHeight-80;
  root.dataset.keyboardOpen=String(keyboard);
  const ph=details.open?Math.max(46,textPanel.offsetHeight):46;
  const normal=Math.max(responseTop,footerTop-ph-4);
  const opening=details.open&&touchKeyboard&&openingUntil>performance.now();
  const y=keyboard?Math.max(6,visible-ph-8):opening?Math.min(normal,Math.max(6,lockedHeight*.40-ph)):normal;
  const available=Math.max(0,footerTop-responseTop-5)+'px';
  textPanel.style.top=y+'px';responsePanel.style.top=responseTop+'px';
  if(root.dataset.grammarScene==='travel')responsePanel.style.maxHeight=available;
  else responsePanel.style.height=available;
 }
 function viewportChanged(){
  if(lockedHeight){
   const widthChanged=Math.abs(root.clientWidth-lockedWidth)>20;
   if(widthChanged||(!details.open&&document.activeElement!==input&&visibleSceneBottom()>=lockedHeight-32))unpinScene();
  }
  render();placeComposer();
 }
 function prepareComposer(){
  pinScene();openingUntil=lockedHeight&&touchKeyboard?performance.now()+750:0;
  clearTimeout(settleTimer);if(openingUntil)settleTimer=setTimeout(placeComposer,770);
  placeComposer();
 }
 details.addEventListener('pgc-prepare-composer',prepareComposer);
 input.addEventListener('focus',()=>{if(!lockedHeight)prepareComposer();placeComposer()});
 input.addEventListener('blur',()=>{openingUntil=0;requestAnimationFrame(viewportChanged)});
 details.addEventListener('toggle',viewportChanged);
 window.addEventListener('resize',viewportChanged);
 for(const viewport of [window.visualViewport,outerViewport]){
  viewport?.addEventListener('resize',viewportChanged);
  viewport?.addEventListener('scroll',viewportChanged);
 }
 const question=q('.pgc-question');
 const fitQuestion=()=>{const zh=q('.pgc-zh').textContent.trim(),py=q('.pgc-py').textContent.trim(),ru=q('.pgc-ru').textContent.trim();question.style.setProperty('--zh-ref-size',String(Math.max(26,Math.min(60,540/Math.max(1,Array.from(zh).length)))));question.style.setProperty('--py-ref-size',String(Math.max(19,Math.min(34,920/Math.max(1,py.length)))));question.style.setProperty('--ru-ref-size',String(Math.max(20,Math.min(40,980/Math.max(1,ru.length)))))};
 new MutationObserver(fitQuestion).observe(question,{subtree:true,characterData:true,childList:true});fitQuestion();
 let lastPhase='',lastW=0,lastH=0,ready=false;
 const render=()=>{
  if(!ready)return;const phase=root.dataset.phase==='active'?'active':'incoming',def=G.phases[phase];const vw=root.clientWidth,vh=root.clientHeight;if(!vw||!vh)return;
  if(phase===lastPhase&&vw===lastW&&vh===lastH)return;lastPhase=phase;lastW=vw;lastH=vh;
  const maxW=Math.min(vw,480),gaps=GAPS[phase],gapLen=gaps.reduce((s,[a,b])=>s+b-a,0);
  // Both phases use the incoming-call scale, so the panda crop has identical
  // dimensions before and after the learner answers.
  const s=Math.min(maxW/G.phases.incoming.width,vh/G.phases.incoming.height);
  const w=maxW,h=vh,inner=def.width*s,padX=(w-inner)/2,delta=h-def.height*s;
  const mapY=y=>y*s+gaps.reduce((v,[a,b])=>v+delta*Math.max(0,Math.min(y,b)-a)/gapLen,0);
  root.style.alignItems='';root.style.justifyContent='';const compactTravel=phase==='active'&&root.dataset.grammarScene==='travel';
  root.style.overflowY=phase==='active'?(compactTravel?'clip':'auto'):'';
  screen.style.width=`${w}px`;screen.style.height=`${h}px`;screen.style.setProperty('--ref-u',`${s}px`);screen.style.setProperty('--ref-w',`${w}px`);
  const position=(el,rect)=>{const[x,y,rw,rh]=rect;const top=mapY(y),height=mapY(y+rh)-top;Object.assign(el.style,{left:`${padX+x*s}px`,top:`${top}px`,width:`${rw*s}px`,height:`${height}px`});return{w:rw*s,h:height};};
  const slice=(el,rect,patchName)=>{const sz=position(el,rect);const patch=G.patches[patchName];if(patch){texture(el,URLS.patch,patch,G.patchWidth,G.patchHeight,sz.w,sz.h)}else{const [x,y,rw,rh]=rect;texture(el,URLS[phase],[x,y+def.offsetY,rw,rh],def.width,G.sourceHeight,sz.w,sz.h)}};
  for(const{el,rect}of layouts[phase].tiles){
   // Subpixel overlaps keep adjacent source crops seamless on fractional DPRs.
   const[x,y,rw,rh]=rect,top=mapY(y),height=mapY(y+rh)-top;
   const sx=s,sy=height/rh,pad=.85;
   const l=x>0?pad:0,t=y>0?pad:0,r=x+rw<def.width?pad:0,b=y+rh<def.height?pad:0;
   const tileSource=phase==='active'?URLS.clean:URLS[phase];
   Object.assign(el.style,{left:`${padX+x*s-l}px`,top:`${top-t}px`,width:`${rw*s+l+r}px`,height:`${height+t+b}px`,backgroundImage:`url("${tileSource}")`,backgroundSize:`${def.width*sx}px ${G.sourceHeight*sy}px`,backgroundPosition:`${-x*sx+l}px ${-(y+def.offsetY)*sy+t}px`});
  }
  let sharedEnd=805*s+delta*120/346-(h<710?13:0);
  let footerSize=Math.min(106,Math.max(75,Math.min(w/3-6,h*.126)));
  const safe=Math.max(7,Number.parseFloat(getComputedStyle(screen).getPropertyValue('--pgc-safe-bottom'))||0);
  let footerY=h-footerSize-safe,questionH=Math.min(94,Math.max(70,h*.115));
  if((phase==='active'||root.hasAttribute('data-course-tone-layout'))&&root.hasAttribute('data-first-lesson-tone-pilot')){
   // Leave room for the confirmation buttons, the tone cards and their status.
   sharedEnd=Math.min(sharedEnd,footerY-questionH-195);
  }
  const photoScale=w/694;
  let photoHeight=685*photoScale,photoY=sharedEnd-photoHeight;
  if(compactTravel){
   const boxes=travelCallBoxes(w,h,sharedEnd,safe);
   ({footerSize,footerY,questionH,photoHeight,photoY}=boxes);sharedEnd=boxes.questionY-5;
  }
  const sky=fullSkies[phase],skyStart=sharedEnd-805*photoScale;
  Object.assign(sky.style,{height:Math.max(0,photoY+1)+'px',backgroundImage:`url("${URLS.incoming}")`,backgroundSize:w+'px '+1536*photoScale+'px',backgroundPosition:'0 '+skyStart+'px'});
  const questionY=sharedEnd+5;
  const box=(el,left,top,width,height)=>{Object.assign(el.style,{left:left+'px',top:top+'px',width:width+'px',height:height+'px'});return {w:width,h:height};};
  const activeBox=(el,name,rect)=>{
    if(name==='hero')return box(el,0,photoY,w,photoHeight);
    if(name==='question')return box(el,10,questionY,w-20,questionH);
    if(['speak','text','hangup'].includes(name)){const i=['speak','text','hangup'].indexOf(name);return box(el,(i+.5)*w/3-footerSize/2,footerY,footerSize,footerSize);}
    if(name==='timer')return box(el,w/2-45,43,90,20);
    if(name==='back')return box(el,12,12,42,42);
    if(name==='settings')return box(el,17,questionY+questionH+9,37,35);
    return position(el,rect);
  };
  for(const{el,name,rect}of layouts[phase].pieces){
   // Keep the approved hero visible at exactly the incoming screen's scale.
   const sz=name==='hero'?box(el,0,photoY,w,photoHeight):phase==='active'?activeBox(el,name,rect):position(el,rect);
   if(name==='hero'){
    continue;
   }
   if(phase==='active'&&['pinyin','translation','speak','text','hangup'].includes(name)){el.style.backgroundImage='none';continue;}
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
  if(phase==='active'){
   const quickY=questionY+questionH+5;
   Object.assign(pane.style,{top:quickY+'px',left:'11px',width:(w-22)+'px',maxHeight:Math.max(80,footerY-quickY-3)+'px'});
   responseTop=unifiedResponse?quickY:quickY+42;footerTop=footerY;
   responsePanel.style.setProperty('--pgc-tone-top',quickY+'px');
   responsePanel.style.setProperty('--pgc-tone-bottom',(h-footerY+5)+'px');
   placeComposer();
  }
  if(phase==='incoming'){
   for(const [selector,rect] of [['.pgc-enable-ring',[115,984,464,45]],['.pgc-ready',[60,982,574,44]],['.pgc-ring-status',[60,986,574,42]]])position(q(selector),rect);
  }

 };
 new MutationObserver(render).observe(root,{attributes:true,attributeFilter:['data-phase']});const ro=new ResizeObserver(render);ro.observe(root);
 Promise.all([load(URLS.incoming),load(URLS.active),load(URLS.patch),load(URLS.clean),load(PORTRAIT),new Promise((resolve,reject)=>{if(style.sheet)resolve();else{style.onload=resolve;style.onerror=reject}})]).then(([a,b,c,d])=>{
  if(a.naturalWidth!==G.phases.incoming.width||b.naturalWidth!==696||a.naturalHeight!==G.sourceHeight||b.naturalHeight!==G.sourceHeight||c.naturalWidth!==G.patchWidth||c.naturalHeight!==G.patchHeight||d.naturalWidth!==696||d.naturalHeight!==G.sourceHeight)throw Error('Approved reference dimensions changed');
  ready=true;root.dataset.referenceArt='ready';notice.hidden=true;render();
 }).catch(()=>{root.dataset.referenceArt='error';notice.textContent='Не удалось загрузить утверждённые изображения. Вернись в урок и попробуй снова.'});
 window.addEventListener('pagehide',()=>{ro.disconnect();window.removeEventListener('resize',viewportChanged);clearTimeout(settleTimer);for(const viewport of [window.visualViewport,outerViewport]){viewport?.removeEventListener('resize',viewportChanged);viewport?.removeEventListener('scroll',viewportChanged)}},{once:true});
}
