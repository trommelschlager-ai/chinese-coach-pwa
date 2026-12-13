/* Approved Panda Go home artwork. Keep each printed button a real, named control. */
(()=>{
 const artwork='./assets/panda-home-approved-light-dec13.webp';
 // Keep all illustrated content at its original scale. Only three strips
 // of background between cards absorb extra height on tall phones.
 const bands=[0,222,239,1183,1198,1504,1519,1672];
 const artBands=bands.slice(0,-1).map((y,i)=>{
  const height=bands[i+1]-y;
  return `<svg class="psm-art-band" viewBox="0 ${y} 941 ${height}" preserveAspectRatio="none" style="--band:${height/1672}"><image href="${artwork}" x="0" y="0" width="941" height="1672" /></svg>`;
 }).join('');
 const make=(label,bounds,href,route,extra='')=>{
  const [x,y,w,h]=bounds,style=`--px:${100*x/941}%;--py:${100*y/1672}%;--pw:${100*w/941}%;--ph:${100*h/1672}%;--py-ratio:${y/1672};--ph-ratio:${h/1672};--lift:${y>=1519?1:.3}`;
  return href
   ? `<a class="psm-art-action" aria-label="${label}" href="${href}" style="${style}" ${extra}><span>${label}</span></a>`
   : `<button type="button" class="psm-art-action" aria-label="${label}" data-route="${route}" style="${style}" ${extra}><span>${label}</span></button>`;
 };
 const entries=[
  ['Начать обучение · Panda Go',[27,882,433,94],'./panda-go-levels.html'],
  ['Начать практику · Panda Street',[482,882,433,94],'./panda-street-levels.html'],
  ['Звонок Panda Go',[27,977,433,98],'./panda-voice-pilot.html?call=1&amp;from=hsk1-course&amp;lesson=1'],
  ['Звонок Panda Street',[482,977,433,98],'./panda-street-ai-preview.html'],
  ['Чат с Panda Go',[27,1076,433,82],'./panda-voice-pilot.html'],
  ['Чат с Panda Street',[482,1076,433,82],'./panda-street-ai-preview.html?open=chat']
 ];
 const bottom=[
  ['Главная',[26,1519,288,126],null,'home','aria-current="page"'],
  ['Прогресс',[319,1519,299,126],null,'progress'],
  ['Профиль',[622,1519,295,126],'./panda-shared-profile-settings.html']
 ];
 const markup=`<article class="psm-approved-home" data-art-state="pending">
  <h1 class="psm-readable-heading">Panda Go — китайский, который становится частью жизни</h1>
  <img class="psm-approved-art" src="${artwork}" alt="" width="941" height="1672" fetchpriority="high" draggable="false">
  <div class="psm-art-bands" aria-hidden="true">${artBands}</div>
  <nav class="psm-approved-links" aria-label="Курсы и разговорная практика">${entries.map(x=>make(...x)).join('')}</nav>
  <div class="psm-readable-heading" aria-label="Примеры тренировки тонов">Четыре тона: xī, xí, xǐ, xì. Тоны в разговоре: пример сравнения с образцом.</div>
  <nav class="psm-approved-bottom" aria-label="Навигация">${bottom.map(x=>make(...x)).join('')}</nav>
 </article>`;
 function update(img){
  const stage=img.closest('.psm-approved-home');if(!stage||!img.complete)return;
  stage.dataset.artState=img.naturalWidth?'ready':'fallback';
 }
 document.addEventListener('load',e=>{if(e.target?.matches?.('.psm-approved-art'))update(e.target)},true);
 document.addEventListener('error',e=>{if(e.target?.matches?.('.psm-approved-art'))update(e.target)},true);
 new MutationObserver(changes=>{
  for(const c of changes) for(const node of c.addedNodes) if(node.nodeType===1){
   if(node.matches('.psm-approved-art'))update(node);
   else if(node.matches('.psm-approved-home')){const img=node.querySelector('.psm-approved-art');if(img)update(img);}
  }
 }).observe(document.body,{childList:true,subtree:true});
 window.PandaSplitCourseV1=Object.freeze({markup});
})();
