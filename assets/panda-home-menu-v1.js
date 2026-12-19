/* Plain-text, full-screen Panda navigation. Routes live in the existing course router. */
(() => {
  const practiceEntries = [
    ['Звонок Panda Go', './panda-voice-pilot.html?call=1&amp;from=hsk1-course&amp;lesson=1'],
    ['Звонок Panda Street', './panda-street-ai-preview.html'],
    ['Чат с Panda Go', './panda-voice-pilot.html'],
    ['Чат с Panda Street', './panda-street-ai-preview.html?open=chat'],
    ['Четыре тона', './panda-tone-exercises.html']
  ];
  const menuEntries = [
    ['Практика', null, null, 'panda-practice-menu'],
    ['Прогресс', null, 'progress'],
    ['Профиль', './panda-shared-profile-settings.html']
  ];
  const links = entries => entries.map(([label,href,route,submenu],i) => `<li style="--mn-order:${i}">${href
    ? `<a class="pmn-link" href="${href}">${label}</a>`
    : submenu ? `<button class="pmn-link pmn-practice-open" type="button" data-menu-toggle="open" aria-controls="${submenu}" aria-expanded="false">${label}<span aria-hidden="true">›</span></button>`
    : `<button class="pmn-link" type="button" data-route="${route}">${label}</button>`}</li>`).join('');
  const panel = (id,title,entries,sub=false) => `
    <div class="pmn-pane" id="${id}" aria-labelledby="${id}-title" hidden>
      <div class="pmn-sheet">
        <button type="button" class="pmn-close" data-menu-toggle="${sub?'back':'close'}" aria-label="${sub?'Назад в меню':'Закрыть'}" aria-controls="${id}"><svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none"><path d="${sub?'M17 12H6m5-5-5 5 5 5':'m6 6 12 12M18 6 6 18'}" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/></svg></button>
        <nav class="pmn-nav" aria-labelledby="${id}-title"><h1 class="${sub?'pmn-sr':'pmn-panel-title'}" id="${id}-title">${title}</h1><ul>${links(entries)}</ul></nav>
      </div>
    </div>`;
  const markup = `<article class="pmn-home">
    <div class="pmn-landing pmn-editorial">
<header class="pmn-ed-top">
<button type="button" class="pmn-editorial-nav pmn-open" data-menu-toggle="open" aria-controls="panda-main-menu" aria-expanded="false"><span aria-hidden="true">☰</span> Меню</button><span class="pmn-ed-logo">Panda <em>Go</em></span>
<a class="pmn-ed-profile" href="./panda-shared-profile-settings.html" aria-label="Профиль"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.45"><circle cx="12" cy="7" r="3.2"/><path d="M5.2 20v-2a5 5 0 0 1 5-5h3.6a5 5 0 0 1 5 5v2"/></svg></a></header>
<section class="pmn-ed-courses" aria-label="Курсы и произношение">
<a class="pmn-ed-course pmn-ed-go" href="./panda-go-levels.html">
<img class="pmn-ed-picture" src="./assets/panda-editorial-v1/panda-go-umbrella-hd.webp" alt=""><div><span class="pmn-ed-kicker">Основной курс</span><h2>Panda <em>Go</em></h2><p>Китайский с нуля</p><svg class="pmn-ed-card-arrow" aria-hidden="true" focusable="false" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12 12 4M6 4h6v6"/></svg></div></a>
<a class="pmn-ed-course pmn-ed-street" href="./panda-street-levels.html">
<img class="pmn-ed-picture" src="./assets/panda-editorial-v1/panda-street-station-hd.webp" alt=""><div><span class="pmn-ed-kicker">Разговорный курс</span><h2>Panda <em>Street</em></h2><p>Китайский для общения</p><svg class="pmn-ed-card-arrow" aria-hidden="true" focusable="false" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12 12 4M6 4h6v6"/></svg></div></a>
<a class="pmn-grammar pmn-listen-intro" style="grid-column:1/-1;margin:0;background:#e7f1fa;border-color:#c7deef" href="./panda-tone-voice-note.html?v=two-voice-notes"><span class="pmn-grammar-icon" aria-hidden="true" style="color:#154772;background:#d1e6f6"><svg width="20" height="20" viewBox="0 0 24 24" fill="none"><path d="M4 10v4M8 7v10M12 4v16M16 7v10M20 10v4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></span><span class="pmn-grammar-text"><strong>Поймёшь голосовое на китайском?</strong><small>Попробуй на слух · без микрофона</small></span><svg class="pmn-grammar-arrow" aria-hidden="true" width="17" height="17" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12 12 4M6 4h6v6"/></svg></a>
<a class="pmn-ed-course pmn-ed-tones" href="./panda-tone-course.html"><div class="tone-horizon" aria-label="汤 tāng, 糖 táng, 躺 tǎng, 烫 tàng"><div class="tone-characters"><div class="tone-mark"><svg viewBox="0 0 37 28" aria-hidden="true"><polyline fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" points="4,5 33,5"/></svg><strong lang="zh-Hans" data-glyph="汤">汤</strong><small>tāng</small></div><div class="tone-mark"><svg viewBox="0 0 37 28" aria-hidden="true"><polyline fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" points="4,22 15,18 33,5"/></svg><strong lang="zh-Hans" data-glyph="糖">糖</strong><small>táng</small></div><div class="tone-mark"><svg viewBox="0 0 37 28" aria-hidden="true"><polyline fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" points="4,11 14,23 22,22 33,9"/></svg><strong lang="zh-Hans" data-glyph="躺">躺</strong><small>tǎng</small></div><div class="tone-mark"><svg viewBox="0 0 37 28" aria-hidden="true"><polyline fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" points="4,5 33,23"/></svg><strong lang="zh-Hans" data-glyph="烫">烫</strong><small>tàng</small></div></div></div><div class="tone-text"><span class="pmn-ed-kicker">Курс произношения</span><h2>Четыре <em>тона</em></h2><p>Слушай, различай тоны и тренируй произношение.</p><svg class="pmn-ed-card-arrow" aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12 12 4M6 4h6v6"/></svg></div></a>
</section>
<a class="pmn-grammar" href="./panda-go-grammar.html">
<span class="pmn-grammar-icon" aria-hidden="true"><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round"><path d="M12 6.5C9.5 4.5 6 4 3.5 5v13c3-1 6.2-.5 8.5 1.5 2.3-2 5.5-2.5 8.5-1.5V5c-2.5-1-6-.5-8.5 1.5zm0 0v13"/></svg></span>
<span class="pmn-grammar-text"><strong>Грамматика</strong><small>HSK 1 и HSK 2 · Правила и примеры</small></span>
<svg class="pmn-grammar-arrow" aria-hidden="true" width="17" height="17" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12 12 4M6 4h6v6"/></svg>
</a>
    </div>
    ${panel('panda-main-menu','Меню',menuEntries)}
    ${panel('panda-practice-menu','Практика',practiceEntries,true)}
  </article>`;
  const openers = new WeakMap();
  function setPane(home, pane, source) {
    const screen=home.closest('.pg-screen');
    if(pane && source?.closest('.pmn-landing'))openers.set(home,{source,scroll:screen?.scrollTop||0});
    const previous=openers.get(home);
    home.querySelectorAll('.pmn-pane').forEach(p=>{p.hidden=p!==pane;});
    home.querySelector('.pmn-landing').hidden=Boolean(pane);
    home.querySelectorAll('[data-menu-toggle=open]').forEach(b=>{
      b.setAttribute('aria-expanded',String(Boolean(pane && b.getAttribute('aria-controls')===pane.id)));
    });
    screen?.scrollTo(0,pane?0:previous?.scroll||0);
    (pane ? pane.querySelector(source?.dataset.menuToggle==='back'?'.pmn-practice-open':'.pmn-close')
      : previous?.source||home.querySelector('.pmn-open'))?.focus({preventScroll:true});
    if(!pane)openers.delete(home);
  }
  document.addEventListener('click',event=>{
    const toggle=event.target.closest?.('[data-menu-toggle]');
    const home=toggle?.closest('.pmn-home');
    if(!home)return;
    const action=toggle.dataset.menuToggle;
    const pane=action==='open'?home.querySelector('#'+toggle.getAttribute('aria-controls'))
      : action==='back'?home.querySelector('#panda-main-menu'):null;
    setPane(home,pane,toggle);
  });
  document.addEventListener('keydown',event=>{
    if(event.key!=='Escape'||event.defaultPrevented)return;
    const pane=document.querySelector('.pmn-pane:not([hidden])');
    if(pane&&pane.getClientRects().length){event.preventDefault();pane.querySelector('.pmn-close')?.click();}
  });
  // Mobile serif fallbacks can be wider. Preserve the gap without resizing Panda Go.
  let fitCard, fitFrame=0;
  function fitStreetTitle(){
    fitFrame=0;
    if(!fitCard?.isConnected)return;
    const title=fitCard.querySelector('h2'), art=fitCard.querySelector('.pmn-ed-picture');
    title.style.removeProperty('--pmn-street-title-size');
    const box=art.getBoundingClientRect();
    if(!box.width||!box.height)return;
    const measured=document.createRange();
    measured.selectNodeContents(title);
    const line=measured.getBoundingClientRect();
    const scale=Math.max(box.width/880,box.height/1100);
    // In this original, the jacket starts around x=205 at the title's height.
    const cardBox=fitCard.getBoundingClientRect();
    const safeRight=Math.min(cardBox.left+cardBox.width*.545,box.left+(box.width-880*scale)/2+205*scale-14);
    const room=safeRight-line.left;
    if(room>0&&line.width>room){
      title.style.setProperty('--pmn-street-title-size',
        `${Math.floor(parseFloat(getComputedStyle(title).fontSize)*room/line.width*10)/10}px`);
    }
  }
  const requestFit=()=>{if(!fitFrame)fitFrame=requestAnimationFrame(fitStreetTitle);};
  const fitObserver=new ResizeObserver(requestFit);
  addEventListener("resize",requestFit,{passive:true});
  const mountObserver=new MutationObserver(records=>{
    for(const mutation of records)for(const node of mutation.addedNodes){
      if(node.nodeType!==1)continue;
      const card=node.matches('.pmn-ed-street')?node:node.querySelector('.pmn-ed-street');
      if(card&&card!==fitCard){
        fitObserver.disconnect();
        fitCard=card;
        fitObserver.observe(card);
        requestFit();
        document.fonts?.ready.then(requestFit);
      }
    }
  });
  mountObserver.observe(document.body,{childList:true,subtree:true});
  window.PandaSplitCourseV1=Object.freeze({markup});
})();
