// The two owner-provided files are source atlases, not rendered screenshots.
// Each visible region is an independent crop. Interactive pieces are the existing
// semantic buttons, timer, text and form; no invisible hotspot overlay.
const ART=new URL('./panda-ai-call-art-20261203/',import.meta.url);
const URLS={incoming:new URL('locked-incoming.webp',ART).href,active:new URL('locked-active.jpg',ART).href,patch:new URL('dynamic-sprites.webp',ART).href};
const G={"width":694,"sourceHeight":1536,"patchWidth":640,"patchHeight":836,"patches":{"incoming-subtitle":[0,0,574,63],"active-badge-level":[0,63,150,56],"active-badge-lesson":[0,119,158,56],"active-timer":[0,175,234,54],"active-phase":[0,229,210,29],"active-question":[0,258,640,244],"active-speed":[0,502,133,144],"active-speak":[0,646,202,190]},"phases":{"incoming":{"height":1486,"offsetY":25,"file":"locked-incoming.webp","rects":{"hero":[0,145,694,660],"title":[55,837,584,87],"subtitle":[60,930,574,63],"decline":[53,1050,255,300],"answer":[387,1050,255,300]}},"active":{"height":1234,"offsetY":151,"file":"locked-active.jpg","rects":{"back":[17,10,78,78],"settings":[594,10,82,78],"badge-level":[190,88,150,56],"badge-lesson":[348,88,158,56],"timer":[230,144,234,54],"phase":[242,199,210,29],"hero":[0,229,694,317],"question":[27,546,640,244],"pinyin":[25,794,133,144],"translation":[158,794,128,144],"repeat":[286,794,128,144],"hint":[414,794,128,144],"speed":[542,794,133,144],"speak":[45,973,202,190],"speaker":[247,973,199,190],"hangup":[446,973,207,190],"text":[177,1170,340,36]}}},"sources":{"incoming":{"name":"41674.webp","sha256":"72a147108f833261ff1125c68fa8f459ca208891411ff4346b77406596aa7940"},"active":{"name":"41675.jpg","sha256":"db56db1989bbfd307f8d992f521f24ec545ea96596ba1f825b06d76b1bd67c99"}}};
const SEL={incoming:{hero:'.pgc-incoming .pgc-hero',title:'.pgc-incoming h1',subtitle:'.pgc-incoming > p:first-of-type',decline:'.pgc-decline',answer:'.pgc-answer'},active:{back:'.pgc-back',settings:'.pgc-settings','badge-level':'.pgc-badges b','badge-lesson':'.pgc-badges span',timer:'.pgc-timer',phase:'.pgc-phase',hero:'.pgc-active .pgc-hero',question:'.pgc-question',pinyin:'.pgc-pinyin-toggle',translation:'.pgc-translation-toggle',repeat:'.pgc-repeat',hint:'.pgc-hint',speed:'.pgc-speed',speak:'.pgc-speak',speaker:'.pgc-speaker',hangup:'.pgc-hangup',text:'.pgc-text summary'}};
const GAPS={incoming:[[0,35],[805,837],[924,930],[1350,1380]],active:[[0,10],[228,229],[790,794],[938,973],[1163,1170],[1206,1234]]};
const fixedArtwork=new Set(['title','decline','answer','back','settings','pinyin','translation','repeat','hint','speaker','hangup','text']);
const load=src=>new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(Error('Missing approved reference artwork'));img.src=src;});
function partition(phase){
 const {height,rects}=G.phases[phase],boxes=Object.values(rects),edges=[0,height,...boxes.flatMap(([,y,,h])=>[y,y+h]),...GAPS[phase].flat()];
 const ys=[...new Set(edges)].sort((a,b)=>a-b),tiles=[];
 for(let i=0;i<ys.length-1;i++){
  const y=ys[i],h=ys[i+1]-y;
  if(h<=0)continue;
  const occupied=boxes.filter(([,a,,b])=>a<y+h&&a+b>y).map(([x,,w])=>[x,x+w]).sort((a,b)=>a[0]-b[0]);
  let x=0;for(const [a,b] of occupied){if(a>x)tiles.push([x,y,a-x,h]);x=Math.max(x,b)}if(x<G.width)tiles.push([x,y,G.width-x,h]);
 }
 return tiles;
}
function texture(el,src,rect,sourceW,sourceH,w,h){const [x,y,rw,rh]=rect;const sx=w/rw,sy=h/rh;el.style.backgroundImage=`url("${src}")`;el.style.backgroundSize=`${sourceW*sx}px ${sourceH*sy}px`;el.style.backgroundPosition=`${-x*sx}px ${-y*sy}px`;}
export function applyApprovedCallLayout(root){
 if(!root||root.classList.contains('pgc-reference-locked'))return;
 root.classList.add('pgc-reference-locked');root.dataset.referenceArt='loading';
 const q=s=>root.querySelector(s),screen=q('.pgc-screen');
 const notice=document.createElement('p');notice.className='pgc-ref-notice';notice.setAttribute('role','status');notice.textContent='Загружаем оригинальный дизайн…';root.append(notice);
 const style=document.createElement('link');style.rel='stylesheet';style.href=new URL('./panda-ai-call-reference-v1.css',import.meta.url).href;document.head.append(style);
 // Replace only the hero container with an accessible image crop. The source
 // rectangle includes the whole approved panda and adjacent street pixels.
 for(const phase of ['incoming','active']){
  const old=q(SEL[phase].hero),hero=document.createElement('div');hero.className='pgc-hero';hero.setAttribute('role','img');hero.setAttribute('aria-label',old.alt);old.replaceWith(hero);
 }
 const layouts={};
 for(const phase of ['incoming','active']){
  const wrap=q('.pgc-'+phase);const layer=document.createElement('div');layer.className='pgc-ref-tiles';layer.setAttribute('aria-hidden','true');wrap.prepend(layer);
  const tiles=partition(phase).map(rect=>{const el=document.createElement('div');el.className='pgc-ref-tile';layer.append(el);return{el,rect}});
  const pieces=Object.entries(SEL[phase]).map(([name,selector])=>{const el=q(selector);if(!el)throw Error('Missing call component '+selector);el.classList.add('pgc-ref-piece');el.dataset.refPart=name;if(fixedArtwork.has(name))el.classList.add('pgc-ref-art-control');if(el.tagName==='BUTTON'&&!el.hasAttribute('aria-label'))el.setAttribute('aria-label',el.innerText.trim());return{el,name,rect:G.phases[phase].rects[name]}});
  layouts[phase]={tiles,pieces};
 }
 const mic=q('.pgc-speak');const micGlyph=document.createElement('i');micGlyph.className='pgc-ref-mic-glyph';micGlyph.setAttribute('aria-hidden','true');micGlyph.innerHTML='<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg"><rect x="11" y="2" width="10" height="19" rx="5" fill="white"/><path d="M7 14v2a9 9 0 0 0 18 0v-2M16 25v5M10 30h12" stroke="white" stroke-width="2.5" stroke-linecap="round"/></svg>';mic.prepend(micGlyph);
 const details=q('.pgc-text'),form=q('.pgc-text form'),feedback=q('.pgc-feedback'),status=q('.pgc-status');const textPanel=document.createElement('div');textPanel.className='pgc-ref-text-panel';textPanel.append(form,status,feedback);details.append(textPanel);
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
  const s=Math.min(maxW/G.width,vh/(def.height-.80*gapLen)),w=G.width*s,h=vh,delta=h-def.height*s;
  const mapY=y=>y*s+gaps.reduce((v,[a,b])=>v+delta*Math.max(0,Math.min(y,b)-a)/gapLen,0);
  screen.style.width=`${w}px`;screen.style.height=`${h}px`;screen.style.setProperty('--ref-u',`${s}px`);screen.style.setProperty('--ref-w',`${w}px`);
  const position=(el,rect)=>{const[x,y,rw,rh]=rect;const top=mapY(y),height=mapY(y+rh)-top;Object.assign(el.style,{left:`${x*s}px`,top:`${top}px`,width:`${rw*s}px`,height:`${height}px`});return{w:rw*s,h:height};};
  const slice=(el,rect,patchName)=>{const sz=position(el,rect);const patch=G.patches[patchName];if(patch){texture(el,URLS.patch,patch,G.patchWidth,G.patchHeight,sz.w,sz.h)}else{const [x,y,rw,rh]=rect;texture(el,URLS[phase],[x,y+def.offsetY,rw,rh],G.width,G.sourceHeight,sz.w,sz.h)}};
  for(const{el,rect}of layouts[phase].tiles){
   // Subpixel overlaps keep adjacent source crops seamless on fractional DPRs.
   const[x,y,rw,rh]=rect,top=mapY(y),height=mapY(y+rh)-top;
   const sx=s,sy=height/rh,pad=.85;
   const l=x>0?pad:0,t=y>0?pad:0,r=x+rw<G.width?pad:0,b=y+rh<def.height?pad:0;
   Object.assign(el.style,{left:`${x*s-l}px`,top:`${top-t}px`,width:`${rw*s+l+r}px`,height:`${height+t+b}px`,backgroundImage:`url("${URLS[phase]}")`,backgroundSize:`${G.width*sx}px ${G.sourceHeight*sy}px`,backgroundPosition:`${-x*sx+l}px ${-(y+def.offsetY)*sy+t}px`});
  }
  for(const{el,name,rect}of layouts[phase].pieces){slice(el,rect,phase+'-'+name);if(name==='speak'){const[x,y,rw,rh]=rect;el.style.setProperty('--ref-record-image',`url("${URLS.active}")`);el.style.setProperty('--ref-record-size',`${G.width*s}px ${G.sourceHeight*s}px`);el.style.setProperty('--ref-record-position',`${-x*s}px ${-(y+def.offsetY)*s}px`)}}
  if(phase==='incoming'){
   for(const [selector,rect] of [['.pgc-enable-ring',[115,997,464,48]],['.pgc-ready',[60,995,574,45]],['.pgc-ring-status',[60,1000,574,48]]])position(q(selector),rect);
  }
  // Extend the edge artwork only when a short mobile viewport requires a
  // slightly narrower proportion-locked composition. Desktop stays centered.
  for(const [el,isLeft]of [[leftExt,true],[rightExt,false]]){
   const margin=vw<=480?(vw-w)/2:0;el.replaceChildren();el.style.display=margin>0.5?'block':'none';if(margin<=0.5)continue;
   Object.assign(el.style,{width:`${margin+0.5}px`,height:`${h}px`,left:isLeft?`${-margin}px`:`${w-0.5}px`,top:'0'});
   const bands=[...new Set([0,def.height,...gaps.flat()])].sort((a,b)=>a-b);
   for(let i=0;i<bands.length-1;i++){const y=bands[i],rh=bands[i+1]-y,div=document.createElement('div'),height=mapY(y+rh)-mapY(y);Object.assign(div.style,{position:'absolute',inset:'auto 0 auto 0',top:`${mapY(y)}px`,height:`${height}px`});texture(div,URLS[phase],[isLeft?2:684,y+def.offsetY,8,rh],G.width,G.sourceHeight,margin+0.5,height);el.append(div)}
  }
 };
 new MutationObserver(render).observe(root,{attributes:true,attributeFilter:['data-phase']});const ro=new ResizeObserver(render);ro.observe(root);
 Promise.all([load(URLS.incoming),load(URLS.active),load(URLS.patch),new Promise((resolve,reject)=>{if(style.sheet)resolve();else{style.onload=resolve;style.onerror=reject}})]).then(([a,b,c])=>{
  if(a.naturalWidth!==G.width||b.naturalWidth!==G.width||a.naturalHeight!==G.sourceHeight||b.naturalHeight!==G.sourceHeight||c.naturalWidth!==G.patchWidth||c.naturalHeight!==G.patchHeight)throw Error('Approved reference dimensions changed');
  ready=true;root.dataset.referenceArt='ready';notice.hidden=true;render();
 }).catch(()=>{root.dataset.referenceArt='error';notice.textContent='Не удалось загрузить утверждённые изображения. Вернись в урок и попробуй снова.'});
 window.addEventListener('pagehide',()=>ro.disconnect(),{once:true});
}
