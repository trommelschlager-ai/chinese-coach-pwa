/* Interior layout only: the exercise renderer and saved progress are untouched. */
(() => {
  const app = document.getElementById('app');
  const area = document.getElementById('pg-content');
  const progress = document.getElementById('pg-progress');
  if (!app || !area || !progress || !['1','2'].includes(document.body.dataset.pgHsk1)) return;
  app.dataset.pgReadable = 'true';
  const hanzi = /^[\p{Script=Han}\s，。！？、；：「」『』（）,.!?]+$/u;
  let frame = 0;
  const fit = () => {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      if (!area.clientHeight) return;
      const overflows = area.scrollHeight > area.clientHeight + 1;
      area.classList.toggle('pg-screen-fits', !overflows);
    });
  };
  const mark = () => {
    area.dataset.pgStage = progress.getAttribute('aria-valuenow') || '';
    for (const button of area.querySelectorAll('.pg3-answers button, .listening-choice')) {
      const text = button.textContent.trim();
      button.classList.toggle('pg-readable-hanzi-choice', hanzi.test(text) && /\p{Script=Han}/u.test(text));
      button.classList.toggle('pg-readable-short-choice', /^[\p{Script=Han}]{1,2}$/u.test(text));
    }
    if (observer) {
      observer.disconnect();
      observer.observe(area);
      for (const child of area.children) if (!child.classList.contains('sr-only')) observer.observe(child);
    }
    fit();
  };
  const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(fit) : null;
  new MutationObserver(mark).observe(area, {childList:true, subtree:true, characterData:true});
  new MutationObserver(mark).observe(progress, {attributes:true, attributeFilter:['aria-valuenow']});
  area.addEventListener('toggle',fit,true);
  area.addEventListener('load',fit,true);
  window.addEventListener('resize',fit,{passive:true});
  window.visualViewport?.addEventListener('resize',fit,{passive:true});
  document.fonts?.ready.then(fit);
  mark();
})();
