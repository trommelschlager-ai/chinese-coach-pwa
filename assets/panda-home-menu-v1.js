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
    <div class="pmn-landing" hidden>
      <header class="pmn-top"><button type="button" class="pmn-open" data-menu-toggle="open" aria-expanded="false" aria-controls="panda-main-menu">Меню</button><span>Panda Go</span></header>
      <div class="pmn-intro"><p lang="zh-Hans">中文</p><p>Китайский, который становится частью жизни</p><button type="button" class="pmn-open" data-menu-toggle="open" aria-expanded="false" aria-controls="panda-main-menu">Открыть меню</button></div>
    </div>
    <div class="pmn-pane" id="panda-main-menu">
      <h1 class="pmn-sr">Главное меню Panda Go</h1>
      <div class="pmn-sheet">
        <button type="button" class="pmn-close" data-menu-toggle="close" aria-label="Закрыть меню" aria-controls="panda-main-menu"><svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none"><path d="m6 6 12 12M18 6 6 18" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/></svg></button>
        <nav class="pmn-nav" aria-label="Главное меню"><ul>${links}</ul></nav>
      </div>
    </div>
  </article>`;
  function setOpen(home, open) {
    home.querySelector('.pmn-pane').hidden=!open;
    home.querySelector('.pmn-landing').hidden=open;
    home.querySelectorAll('.pmn-open').forEach(b=>b.setAttribute('aria-expanded',String(open)));
    home.closest('.pg-screen')?.scrollTo(0,0);
    home.querySelector(open?'.pmn-close':'.pmn-open').focus({preventScroll:true});
  }
  document.addEventListener('click', event=>{
    const toggle=event.target.closest?.('[data-menu-toggle]');
    const home=toggle?.closest('.pmn-home');
    if(home) setOpen(home,toggle.dataset.menuToggle==='open');
  });
  document.addEventListener('keydown', event=>{
    if(event.key!=='Escape'||event.defaultPrevented)return;
    const pane=document.querySelector('.pmn-pane:not([hidden])');
    if(pane&&pane.getClientRects().length){event.preventDefault();setOpen(pane.closest('.pmn-home'),false);}
  });
  window.PandaSplitCourseV1=Object.freeze({markup});
})();
