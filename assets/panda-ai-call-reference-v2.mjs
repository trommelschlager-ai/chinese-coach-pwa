// The two owner-provided files are source atlases, not rendered screenshots.
// Each visible region is an independent crop. Interactive pieces are the existing
// semantic buttons, timer, text and form; no invisible hotspot overlay.
import {applyApprovedCallLayout as applyLegacy} from './panda-ai-call-reference-v1.mjs?v=2';
const ART=new URL('./panda-ai-call-art-20261204/',import.meta.url);
const BASE_URLS={incoming:new URL('locked-incoming.webp',ART).href,active:new URL('locked-active.webp',ART).href,patch:new URL('dynamic-sprites.webp',ART).href};
const BASE_G={"sourceHeight":1536,"patchWidth":696,"patchHeight":749,"patches":{"active-badge-level":[0,0,180,61],"active-badge-lesson":[0,61,178,61],"active-timer":[0,122,257,60],"active-phase":[0,182,220,35],"active-question":[0,217,656,209],"active-speed":[0,426,132,131],"active-speak":[0,557,200,192]},"phases":{"incoming":{"width":694,"height":1536,"offsetY":0,"rects":{"hero":[0,120,694,685],"title":[50,836,594,78],"subtitle":[160,924,374,55],"decline":[83,1036,229,258],"answer":[379,1036,230,258]}},"active":{"width":696,"height":1536,"offsetY":0,"rects":{"back":[20,85,91,92],"settings":[578,85,92,92],"badge-level":[166,191,180,61],"badge-lesson":[350,191,178,61],"timer":[218,256,257,60],"phase":[240,319,220,35],"hero":[0,355,696,356],"question":[20,711,656,209],"pinyin":[24,925,132,131],"translation":[156,925,128,131],"repeat":[284,925,128,131],"hint":[412,925,128,131],"speed":[540,925,132,131],"speak":[47,1064,200,192],"text":[247,1064,200,192],"hangup":[447,1064,200,192]}}}};
const BASE_SEL={incoming:{hero:'.pgc-incoming .pgc-hero',title:'.pgc-incoming h1',subtitle:'.pgc-incoming > p:first-of-type',decline:'.pgc-decline',answer:'.pgc-answer'},active:{back:'.pgc-back',settings:'.pgc-settings','badge-level':'.pgc-badges b','badge-lesson':'.pgc-badges span',timer:'.pgc-timer',phase:'.pgc-phase',hero:'.pgc-active .pgc-hero',question:'.pgc-question',pinyin:'.pgc-pinyin-toggle',translation:'.pgc-translation-toggle',repeat:'.pgc-repeat',hint:'.pgc-hint',speed:'.pgc-speed',speak:'.pgc-speak',hangup:'.pgc-hangup',text:'.pgc-text summary'}};
const BASE_GAPS={incoming:[[0,120],[1310,1536]],active:[[0,70],[1260,1536]]};
const fixedArtwork=new Set(['title','subtitle','decline','answer','back','settings','pinyin','translation','repeat','hint','hangup','text']);
const load=src=>new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(Error('Missing approved reference artwork'));img.src=src;});
function partition(phase,G,GAPS){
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
// Approved 2026-12-04 tone layout; all scene and button pixels derive from the
// owner-selected reference. Only dynamic label interiors are blanked.
const TONE_GEOMETRY={"sourceWidth":842,"sourceHeight":1867,"patchWidth":842,"patchHeight":1153,"rects":{"back":[24,94,112,112],"settings":[708,94,114,112],"badge-level":[72,202,232,76],"badge-lesson":[308,202,230,76],"timer":[540,202,244,76],"tone":[24,282,794,241],"phase":[315,526,212,42],"hero":[0,568,842,425],"question":[20,993,802,240],"pinyin":[24,1239,168,166],"translation":[192,1239,153,166],"repeat":[345,1239,153,166],"hint":[498,1239,153,166],"speed":[651,1239,167,166],"speak":[54,1405,246,236],"text":[300,1405,243,236],"hangup":[543,1405,244,236]},"patches":{"active-badge-level":[0,0,232,76],"active-badge-lesson":[0,76,230,76],"active-timer":[0,152,244,76],"active-tone":[0,228,794,241],"active-phase":[0,469,212,42],"active-question":[0,511,802,240],"active-speed":[0,751,167,166],"active-speak":[0,917,246,236]},"sourcePngSha256":"82a6deca2be6b979041c9cbadba56d95d96b228cf23a7ce9956acffb1ae5b501","files":{"tone-approved-active.webp":{"sha256":"ae2aabace2b10695a6f07387901b19581f183cc112fbcc1673e10111daf77fec","bytes":502122},"tone-approved-sprites.webp":{"sha256":"f388bb1cbe37b5547f01192372c8a0ba73b2ea0741660adff4544e158cb9cc94","bytes":65078}}};
const TONE_ART=new URL('./panda-tone-approved-art-20261204/',import.meta.url);
function selectedLayout(root){
 const tone=root.dataset.tonePilot==='true';
 if(!tone)return {tone,G:BASE_G,URLS:BASE_URLS,SEL:BASE_SEL,GAPS:BASE_GAPS};
 return {tone,
 G:{...BASE_G,patchWidth:TONE_GEOMETRY.patchWidth,patchHeight:TONE_GEOMETRY.patchHeight,patches:TONE_GEOMETRY.patches,phases:{...BASE_G.phases,active:{width:TONE_GEOMETRY.sourceWidth,height:TONE_GEOMETRY.sourceHeight,offsetY:0,rects:{...TONE_GEOMETRY.rects,question:[20,993,802,412],pinyin:[48,1293,180,92],translation:[237,1293,180,92],hint:[426,1293,180,92],speed:[615,1293,180,92],repeat:[718,1024,76,76]}}}},
 URLS:{...BASE_URLS,active:new URL('tone-approved-active.webp',TONE_ART).href,patch:new URL('tone-approved-sprites.webp',TONE_ART).href},
 SEL:{...BASE_SEL,active:{...BASE_SEL.active,tone:'.pgc-tone-summary'}},
 GAPS:{...BASE_GAPS,active:[[0,80],[1641,1867]]}};
}
export function applyApprovedCallLayout(root){
 if(!root)return;
 const layout=selectedLayout(root),{G,URLS,tone}=layout;
 Promise.all([load(URLS.incoming),load(URLS.active),load(URLS.patch)]).then(([a,b,c])=>{
  if(a.naturalWidth!==G.phases.incoming.width||a.naturalHeight!==G.phases.incoming.height||b.naturalWidth!==G.phases.active.width||b.naturalHeight!==G.phases.active.height||c.naturalWidth!==G.patchWidth||c.naturalHeight!==G.patchHeight)throw Error('Approved artwork dimensions mismatch');
  applyNew(root,layout);
 }).catch(()=>{
  if(!tone){applyLegacy(root);return;}
  root.dataset.referenceArt='error';const notice=document.createElement('p');notice.className='pgc-ref-notice';notice.setAttribute('role','alert');notice.textContent='Не удалось загрузить утверждённый макет Panda Tone AI.';root.append(notice);
 });
}
function applyNew(root,{tone,G,URLS,SEL,GAPS}){
 if(!root||root.classList.contains('pgc-reference-locked'))return;
 root.classList.add('pgc-reference-locked','pgc-reference-20261204');if(tone)root.classList.add('pgc-tone-reference');root.dataset.referenceArt='loading';
 const q=s=>root.querySelector(s),screen=q('.pgc-screen');
 if(tone){root.classList.add('pgc-compact-v23');const repeat=q('.pgc-repeat');repeat.querySelector('i').textContent='🔊';const hint=q('.pgc-hint');hint.setAttribute('aria-expanded','false');const dialog=q('.pgc-hints');dialog.addEventListener('close',()=>hint.setAttribute('aria-expanded','false'));hint.addEventListener('click',()=>requestAnimationFrame(()=>hint.setAttribute('aria-expanded',String(dialog.open))));}
 const speaker=q('.pgc-speaker');speaker.classList.remove('pgc-round');q('.pgc-options .pgc-close').before(speaker);
 q('.pgc-text summary').setAttribute('aria-label','Написать');
 const notice=document.createElement('p');notice.className='pgc-ref-notice';notice.setAttribute('role','status');notice.textContent='Загружаем оригинальный дизайн…';root.append(notice);
 const style=document.createElement('link');style.rel='stylesheet';style.href=new URL('./panda-ai-call-reference-v2.css?v=23',import.meta.url).href;document.head.append(style);
 // Replace only the hero container with an accessible image crop. The source
 // rectangle includes the whole approved panda and adjacent street pixels.
 for(const phase of ['incoming','active']){
  const old=q(SEL[phase].hero),hero=document.createElement('div');hero.className='pgc-hero';hero.setAttribute('role','img');hero.setAttribute('aria-label',old.alt);old.replaceWith(hero);
 }
 const layouts={};
 for(const phase of ['incoming','active']){
  const wrap=q('.pgc-'+phase);const layer=document.createElement('div');layer.className='pgc-ref-tiles';layer.setAttribute('aria-hidden','true');wrap.prepend(layer);
  const tiles=partition(phase,G,GAPS).map(rect=>{const el=document.createElement('div');el.className='pgc-ref-tile';layer.append(el);return{el,rect}});
  const pieces=Object.entries(SEL[phase]).map(([name,selector])=>{const el=q(selector);if(!el)throw Error('Missing call component '+selector);el.classList.add('pgc-ref-piece');el.dataset.refPart=name;if(fixedArtwork.has(name)&&!(tone&&phase==='active'&&['pinyin','translation','repeat','hint'].includes(name)))el.classList.add('pgc-ref-art-control');if(el.tagName==='BUTTON'&&!el.hasAttribute('aria-label'))el.setAttribute('aria-label',el.innerText.trim());return{el,name,rect:G.phases[phase].rects[name]}});
  layouts[phase]={tiles,pieces};
 }
 const mic=q('.pgc-speak');const micGlyph=document.createElement('i');micGlyph.className='pgc-ref-mic-glyph';micGlyph.setAttribute('aria-hidden','true');micGlyph.innerHTML='<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg"><rect x="11" y="2" width="10" height="19" rx="5" fill="white"/><path d="M7 14v2a9 9 0 0 0 18 0v-2M16 25v5M10 30h12" stroke="white" stroke-width="2.5" stroke-linecap="round"/></svg>';mic.prepend(micGlyph);
 const details=q('.pgc-text'),form=q('.pgc-text form'),feedback=q('.pgc-feedback'),status=q('.pgc-status');const textPanel=document.createElement('div');textPanel.className='pgc-ref-text-panel';textPanel.append(form);details.append(textPanel);
 const responsePanel=document.createElement('div');responsePanel.className='pgc-ref-response';const toneSummary=q('.pgc-tone-summary');if(tone){q('.pgc-active').append(toneSummary);responsePanel.append(status,feedback)}else responsePanel.append(toneSummary,status,feedback);q('.pgc-active').append(responsePanel);
 const input=form.querySelector('input');let lockedHeight=0,lockedWidth=0,footerTop=0;
 function pinScene(){if(lockedHeight)return;lockedHeight=root.clientHeight;lockedWidth=root.clientWidth;if(!lockedHeight)return;root.style.height=lockedHeight+'px';root.style.bottom='auto';}
 function placeComposer(){if(!footerTop)return;const vv=window.visualViewport;const visibleBottom=Math.min(root.clientHeight,(vv?vv.offsetTop+vv.height:window.innerHeight)-screen.getBoundingClientRect().top);const keyboard=lockedHeight>0&&visibleBottom<lockedHeight-90;root.dataset.keyboardOpen=String(keyboard);const panelH=details.open?Math.max(46,textPanel.offsetHeight):46;const y=keyboard?Math.max(6,Math.min(footerTop,visibleBottom-panelH-8)):footerTop;textPanel.style.top=y+'px';responsePanel.style.top=footerTop+'px';responsePanel.style.maxHeight=Math.max(0,root.clientHeight-footerTop-5)+'px';}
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
  // Fit the unmodified artwork and controls at one common scale. Only empty
  // vertical gaps absorb aspect-ratio differences. No deformation of the panda.
  const controlsBottom=phase==='active'?(tone?1641:1256):0;
  const footerShare=phase==='active'?(tone?80:70)/gapLen:0;
  const footerFit=phase==='active'?Math.max(.15,(vh*(1-footerShare)-(tone?48:66))/(controlsBottom-def.height*footerShare)):Infinity;
  const s=Math.min(maxW/def.width,vh/(def.height-.80*gapLen),footerFit),w=def.width*s,h=vh,delta=h-def.height*s;
  const mapY=y=>y*s+gaps.reduce((v,[a,b])=>v+delta*Math.max(0,Math.min(y,b)-a)/gapLen,0);
  screen.style.width=`${w}px`;screen.style.height=`${h}px`;screen.style.setProperty('--ref-u',`${s}px`);screen.style.setProperty('--ref-w',`${w}px`);
  const position=(el,rect)=>{const[x,y,rw,rh]=rect;const top=mapY(y),height=mapY(y+rh)-top;Object.assign(el.style,{left:`${x*s}px`,top:`${top}px`,width:`${rw*s}px`,height:`${height}px`});return{w:rw*s,h:height};};
  const slice=(el,rect,patchName)=>{const sz=position(el,rect);if(tone&&['active-question','active-pinyin','active-translation','active-repeat','active-hint','active-speed'].includes(patchName)){el.style.backgroundImage='none';return}const patch=G.patches[patchName];if(patch){texture(el,URLS.patch,patch,G.patchWidth,G.patchHeight,sz.w,sz.h)}else{const [x,y,rw,rh]=rect;texture(el,URLS[phase],[x,y+def.offsetY,rw,rh],def.width,def.height,sz.w,sz.h)}};
  for(const{el,rect}of layouts[phase].tiles){
   // Subpixel overlaps keep adjacent source crops seamless on fractional DPRs.
   const[x,y,rw,rh]=rect,top=mapY(y),height=mapY(y+rh)-top;
   const sx=s,sy=height/rh,pad=.85;
   const l=x>0?pad:0,t=y>0?pad:0,r=x+rw<def.width?pad:0,b=y+rh<def.height?pad:0;
   Object.assign(el.style,{left:`${x*s-l}px`,top:`${top-t}px`,width:`${rw*s+l+r}px`,height:`${height+t+b}px`,backgroundImage:`url("${URLS[phase]}")`,backgroundSize:`${def.width*sx}px ${def.height*sy}px`,backgroundPosition:`${-x*sx+l}px ${-(y+def.offsetY)*sy+t}px`});
  }
  for(const{el,name,rect}of layouts[phase].pieces){slice(el,rect,phase+'-'+name);if(name==='speak'){const[x,y,rw,rh]=rect;el.style.setProperty('--ref-record-image',`url("${URLS.active}")`);el.style.setProperty('--ref-record-size',`${def.width*s}px ${def.height*s}px`);el.style.setProperty('--ref-record-position',`${-x*s}px ${-(y+def.offsetY)*s}px`)}}
  if(phase==='active'){footerTop=mapY(controlsBottom)+6;placeComposer()}
  if(phase==='incoming'){
   for(const [selector,rect] of [['.pgc-enable-ring',[115,984,464,45]],['.pgc-ready',[60,982,574,44]],['.pgc-ring-status',[60,986,574,42]]])position(q(selector),rect);
  }
  // Extend the edge artwork only when a short mobile viewport requires a
  // slightly narrower proportion-locked composition. Desktop stays centered.
  for(const [el,isLeft]of [[leftExt,true],[rightExt,false]]){
   const margin=vw<=480?(vw-w)/2:0;el.replaceChildren();el.style.display=margin>0.5?'block':'none';if(margin<=0.5)continue;
   Object.assign(el.style,{width:`${margin+0.5}px`,height:`${h}px`,left:isLeft?`${-margin}px`:`${w-0.5}px`,top:'0'});
   const bands=[...new Set([0,def.height,...gaps.flat()])].sort((a,b)=>a-b);
   for(let i=0;i<bands.length-1;i++){const y=bands[i],rh=bands[i+1]-y,div=document.createElement('div'),height=mapY(y+rh)-mapY(y);Object.assign(div.style,{position:'absolute',inset:'auto 0 auto 0',top:`${mapY(y)}px`,height:`${height}px`});texture(div,URLS[phase],[isLeft?2:def.width-10,y+def.offsetY,8,rh],def.width,def.height,margin+0.5,height);el.append(div)}
  }
 };
 new MutationObserver(render).observe(root,{attributes:true,attributeFilter:['data-phase']});const ro=new ResizeObserver(render);ro.observe(root);
 Promise.all([load(URLS.incoming),load(URLS.active),load(URLS.patch),new Promise((resolve,reject)=>{if(style.sheet)resolve();else{style.onload=resolve;style.onerror=reject}})]).then(([a,b,c])=>{
  if(a.naturalWidth!==G.phases.incoming.width||b.naturalWidth!==G.phases.active.width||a.naturalHeight!==G.phases.incoming.height||b.naturalHeight!==G.phases.active.height||c.naturalWidth!==G.patchWidth||c.naturalHeight!==G.patchHeight)throw Error('Approved reference dimensions changed');
  ready=true;root.dataset.referenceArt='ready';notice.hidden=true;render();
 }).catch(()=>{root.dataset.referenceArt='error';notice.textContent='Не удалось загрузить утверждённые изображения. Вернись в урок и попробуй снова.'});
 window.addEventListener('pagehide',()=>{ro.disconnect();window.removeEventListener('resize',viewportChanged);window.visualViewport?.removeEventListener('resize',viewportChanged);window.visualViewport?.removeEventListener('scroll',placeComposer)},{once:true});
}
