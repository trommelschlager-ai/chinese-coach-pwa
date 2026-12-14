/* Plain-text, full-screen Panda navigation. Routes live in the existing course router. */
(() => {
  const entries = [
    ['Panda Go', './panda-go-levels.html'],
    ['Panda Street', './panda-street-levels.html'],
    ['Звонок Panda Go', './panda-voice-pilot.html?call=1&amp;from=hsk1-course&amp;lesson=1'],
    ['Звонок Panda Street', './panda-street-ai-preview.html'],
    ['Чат с Panda Go', './panda-voice-pilot.html'],
    ['Чат с Panda Street', './panda-street-ai-preview.html?open=chat'],
    ['Четыре тона', './panda-tone-exercises.html'],
    ['Прогресс', null, 'progress'],
    ['Профиль', './panda-shared-profile-settings.html']
  ];
  const links = entries.map(([label,href,route],i) => `<li style="--mn-order:${i}">${href
    ? `<a class="pmn-link" href="${href}">${label}</a>`
    : `<button class="pmn-link" type="button" data-route="${route}">${label}</button>`}</li>`).join('');
  const markup = `<article class="pmn-home">
    <div class="pmn-landing pmn-editorial">
<header class="pmn-ed-top">
<button type="button" class="pmn-editorial-nav pmn-open" data-menu-toggle="open" aria-controls="panda-main-menu" aria-expanded="false"><span aria-hidden="true">☰</span> Меню</button><span class="pmn-ed-logo">Panda <em>Go</em></span>
<a class="pmn-ed-profile" href="./panda-shared-profile-settings.html" aria-label="Профиль"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.45"><circle cx="12" cy="7" r="3.2"/><path d="M5.2 20v-2a5 5 0 0 1 5-5h3.6a5 5 0 0 1 5 5v2"/></svg></a></header>
<section class="pmn-ed-hero"><img class="pmn-ed-hero-landscape" src="./assets/panda-editorial-v1/lake-new.webp" alt=""><div><span class="pmn-ed-kicker">Китайский язык</span><h1>Выбери свой курс</h1></div></section>
<section class="pmn-ed-courses" aria-label="Два курса">
<a class="pmn-ed-course pmn-ed-go" href="./panda-go-levels.html">
<img class="pmn-ed-picture" src="./assets/panda-editorial-v1/panda-go-umbrella.webp" alt=""><div><span class="pmn-ed-kicker">Основной курс</span><h2>Panda <em>Go</em></h2><p>Китайский с нуля</p><span class="pmn-ed-cta">К урокам <svg aria-hidden="true" width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12 12 4M6 4h6v6"/></svg></span></div></a>
<a class="pmn-ed-course pmn-ed-street" href="./panda-street-levels.html">
<img class="pmn-ed-picture" src="./assets/street-hsk2-day-v1/lesson-7.webp" alt=""><div><span class="pmn-ed-kicker">Разговорный курс</span><h2>Panda <em>Street</em></h2><p>Китайский для общения</p><span class="pmn-ed-cta">К урокам <svg aria-hidden="true" width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12 12 4M6 4h6v6"/></svg></span></div></a>
</section>
<button type="button" class="pmn-editorial-more pmn-open" data-menu-toggle="open" aria-controls="panda-main-menu" aria-expanded="false">Звонки, чаты и тренажёры <svg aria-hidden="true" width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12 12 4M6 4h6v6"/></svg></button>
    </div>
    <div class="pmn-pane" id="panda-main-menu" hidden>
      <h1 class="pmn-sr">Главное меню Panda Go</h1>
      <div class="pmn-sheet">
        <button type="button" class="pmn-close" data-menu-toggle="close" aria-label="Закрыть меню" aria-controls="panda-main-menu"><svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none"><path d="m6 6 12 12M18 6 6 18" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/></svg></button>
        <nav class="pmn-nav" aria-label="Главное меню"><ul>${links}</ul></nav>
      </div>
    </div>
  </article>`;
  const openers = new WeakMap();
  function setOpen(home, open, source) {
    if(open && source)openers.set(home,source);
    home.querySelector('.pmn-pane').hidden=!open;
    home.querySelector('.pmn-landing').hidden=open;
    home.querySelectorAll('.pmn-open').forEach(b=>b.setAttribute('aria-expanded',String(open)));
    home.closest('.pg-screen')?.scrollTo(0,0);
    (open ? home.querySelector('.pmn-close') : openers.get(home)||home.querySelector('.pmn-open'))?.focus({preventScroll:true});
  }
  document.addEventListener('click', event=>{
    const toggle=event.target.closest?.('[data-menu-toggle]');
    const home=toggle?.closest('.pmn-home');
    if(home) setOpen(home,toggle.dataset.menuToggle==='open',toggle);
  });
  document.addEventListener('keydown', event=>{
    if(event.key!=='Escape'||event.defaultPrevented)return;
    const pane=document.querySelector('.pmn-pane:not([hidden])');
    if(pane&&pane.getClientRects().length){event.preventDefault();setOpen(pane.closest('.pmn-home'),false);}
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
