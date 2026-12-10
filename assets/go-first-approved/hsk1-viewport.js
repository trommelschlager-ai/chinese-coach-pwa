(() => {
  const params = new URLSearchParams(location.search);
  const lesson = Number(params.get('lesson'));
  if (params.get('level') !== '1' || !Number.isInteger(lesson) || lesson < 1 || lesson > 7) return;
  const root = document.documentElement;
  const viewport = window.visualViewport;
  const supportedWindow = matchMedia('(max-width:620px) and (min-height:430px)');
  function fit() {
    if (!supportedWindow.matches || (viewport && Math.abs(viewport.scale - 1) > 0.025)) {
      root.classList.remove('go-hsk1-viewport', 'go-hsk1-compact');
      root.style.removeProperty('--go-cover-visible-height');
      return;
    }
    const height = Math.floor(Math.min(innerHeight, root.clientHeight || innerHeight, viewport?.height ?? innerHeight));
    if (!Number.isFinite(height) || height < 430) {
      root.classList.remove('go-hsk1-viewport', 'go-hsk1-compact');
      root.style.removeProperty('--go-cover-visible-height');
      return;
    }
    root.style.setProperty('--go-cover-visible-height', height + 'px');
    root.classList.add('go-hsk1-viewport');
    root.classList.toggle('go-hsk1-compact', height <= 550);
  }
  fit();
  window.addEventListener('resize', fit, {passive:true});
  window.addEventListener('pageshow', fit);
  viewport?.addEventListener('resize', fit, {passive:true});
})();
