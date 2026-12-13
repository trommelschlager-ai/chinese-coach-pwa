(() => {
  'use strict';
  function el(tag, name, text) {
    const node = document.createElement(tag);
    if (name) node.className = name;
    if (text) node.textContent = text;
    return node;
  }
  function mount({backHref} = {}) {
    const panel = el('dialog', 'street-pastel-list');
    const heading = el('h2', '', 'Все уроки Panda Street');
    heading.id = 'street-pastel-title';
    panel.setAttribute('aria-labelledby', heading.id);
    const rows = el('ol', 'street-pastel-rows');
    rows.tabIndex = 0;
    rows.setAttribute('aria-label', 'Список уроков');
    const note = el('p', 'street-pastel-note');
    const scroll = el('div', 'street-pastel-scroll');
    scroll.append(rows, note);
    const close = el(backHref ? 'a' : 'button', 'street-pastel-close', backHref ? 'К выбору уровня' : 'Закрыть');
    if (backHref) {
      close.href = backHref;
      close.style.cssText = 'display:grid;place-items:center;text-decoration:none;box-sizing:border-box';
    } else {
      close.type = 'button';
    }
    const footer = el('div', 'street-pastel-foot');
    footer.append(close);
    panel.append(heading, scroll, footer);
    document.body.append(panel);
    let focusBefore;
    if (!backHref) close.addEventListener('click', () => panel.close());
    else panel.addEventListener('cancel', (event) => { event.preventDefault(); location.assign(backHref); });
    panel.addEventListener('click', (e) => {
      if (backHref || e.target !== panel) return;
      const r = panel.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) panel.close();
    });
    panel.addEventListener('close', () => {
      if (focusBefore?.isConnected && focusBefore.getClientRects().length) focusBefore.focus();
    });
    return {
      open(title, lessons, footerNote = '', opener = document.activeElement) {
        focusBefore = opener;
        heading.textContent = title;
        note.textContent = footerNote;
        note.hidden = !footerNote;
        rows.replaceChildren(...lessons.map(({title: label, href, action, locked}, i) => {
          const li = el('li', 'street-pastel-item');
          const row = el(locked ? 'div' : href ? 'a' : 'button', 'street-pastel-row');
          if (href && !locked) row.href = href;
          if (!locked && !href) {
            row.type = 'button';
            row.addEventListener('click', () => {
              panel.close();
              action?.();
            });
          }
          if (locked) row.classList.add('is-locked');
          const number = el('span', 'street-pastel-num', String(i + 1).padStart(2, '0'));
          const title = el('strong', '', label);
          const copy = el('span', 'street-pastel-copy');
          copy.append(title);
          if (locked) copy.append(el('small', '', 'Заверши разговор в предыдущем уроке.'));
          const end = el('span', 'street-pastel-end', locked ? '🔒' : '›');
          end.setAttribute('aria-hidden', 'true');
          if (locked) {
            const status = el('span', 'street-pastel-sr', 'Закрыт. ');
            copy.prepend(status);
          }
          row.append(number, copy, end);
          li.append(row);
          return li;
        }));
        if (!panel.open) panel.showModal();
        scroll.scrollTop = 0;
        if (backHref) heading.tabIndex = -1;
        (backHref ? heading : close).focus({preventScroll:true});
      }
    };
  }
  window.StreetPastelList = {mount};
})();
