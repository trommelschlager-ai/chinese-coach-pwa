(() => {
  'use strict';
  if(/^hsk2-.*\.html$/.test(location.pathname.split('/').pop())){
    const moduleUrl=new URL('./panda-go-lesson-incoming-v1.mjs?v=1',document.currentScript.src);
    import(moduleUrl).then(m=>m.mountHsk2()).catch(()=>{});
  }
  const root = document.querySelector('#app,.pg3-app,main');
  if (!root || !window.MutationObserver) return;
  if (getComputedStyle(document.documentElement).getPropertyValue("--pg-whole-audio-css-ready").trim() !== "1") return;

  // Standalone model/word/phrase tiles only. Never promote a whole quiz,
  // a selection control, or a card with a microphone/recorder.
  const cards = [
    '.example', '.word', '.bubble', '.pg6-grandparent-card', '.pg6-grandparent-phrase', '.pg6-grandparent-review > div',
    '.sheet', '.dialogue-line', '.pg-v414-line', '.tone-item', '.pg3-word',
    '.pg13-focused', '.pg13-concept', '.pg4-example', '.pg4-dict-line', '.pg4-dayline',
    '.phrase', '.word-card', '.word-row', '.about-personal-line',
    '[class*="about-myday-word"]', '[class*="approved-phrase"]',
    'article[class*="vocab-row"]', 'article[class*="vocab-card"]',
    '.pg-standard-speech-row', '.pg-rule-card', '.lesson-word', '.lesson-line'
  ].join(',');
  const model = 'button[data-play],button[data-say],button[data-tone-play],button[data-audio],button[data-sound],button[data-approved-sound],button[data-device-sound]';
  const interactive = 'button,a,input,select,textarea,summary,label,[tabindex],[role="button"],audio[controls]';
  const text = '[lang="zh-Hans"],.han,.hanzi,.cn,.pg3-sentence,.pg13-big-cn,.tone-symbol,.pinyin,.py';
  const enhanced = new Map();

  function undo(card, entry) {
    const {button, helper, controls, parent, next} = entry;
    if (button.parentNode === card && parent !== card && card.contains(parent)) {
      parent.insertBefore(button, next?.parentNode === parent ? next : null);
    }
    button.classList.remove('pg-whole-audio-hit');
    controls.forEach(control => control.classList.remove('pg-whole-audio-accessory'));
    helper?.classList.remove('pg-whole-audio-empty');
    card.classList.remove('pg-whole-audio-card');
  }
  function update() {
    for (const [card, entry] of enhanced) {
      if (!root.contains(card) || !card.contains(entry.button)) {
        undo(card, entry);
        enhanced.delete(card);
      }
    }
    for (const button of root.querySelectorAll(model)) {
      if (button.disabled || button.getAttribute('aria-disabled') === 'true' || button.hidden) continue;
      const card = button.parentElement?.closest(cards);
      if (!card || !root.contains(card) || enhanced.has(card) ||
          card.matches('button,a,[role="button"]') ||
          card.parentElement?.closest('button,a,[role="button"]') ||
          card.querySelectorAll(model).length !== 1) continue;

      // Listening tests have a blind prompt; don't expose the hidden target in
      // their accessible name. They and any tile without visible text stay as is.
      const copy = [...card.querySelectorAll(text)].find(el => !button.contains(el) && !el.closest('[hidden]'));
      const caption = copy?.textContent.trim();
      if (!caption || card.closest('.exercise,.pg3-question,.lesson-listening,.pg13-answers,.pg415-live-test')) continue;
      const controls = [...card.querySelectorAll(interactive)].filter(el => el !== button);
      if (controls.some(el => !el.matches('button[data-flag]'))) continue;

      const parent = button.parentElement, next = button.nextSibling;
      // The real button keeps its original click and keyboard handlers. Moving it
      // to the card's top level only gives it a stable CSS containing block.
      if (!button.getAttribute('aria-label')) button.setAttribute('aria-label', 'Прослушать: ' + caption);
      button.classList.add('pg-whole-audio-hit');
      if (parent !== card) card.append(button);
      const helper = parent !== card && parent.matches('.buttons,.lesson-audio-label,.pg13-audio-center,.approved-story-audio') &&
        !parent.children.length && !parent.textContent.trim() ? parent : null;
      helper?.classList.add('pg-whole-audio-empty');
      controls.forEach(control => control.classList.add('pg-whole-audio-accessory'));
      card.classList.add('pg-whole-audio-card');
      enhanced.set(card, {button, helper, controls, parent, next});
    }
  }
  const observer = new MutationObserver(update);
  update();
  observer.observe(root, { subtree:true, childList:true });
})();
