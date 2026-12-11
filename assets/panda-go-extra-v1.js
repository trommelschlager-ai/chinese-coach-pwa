/* Panda Go bonus practice shell. Exercise data, course controls and scores belong to the lesson. */
(() => {
  'use strict';
  const esc = s => String(s ?? '').replace(/[&<>"']/g,c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function init({number,title,art,back:backURL,forward}) {
    if (new URLSearchParams(location.search).get('practice') !== 'extra') return null;
    document.body.classList.add('pg-go-extra');
    let bar, indicator;
    return {
      mount({top,headLabel,chapter}) {
        headLabel.innerHTML = '<strong>🐼 Panda Go · HSK2</strong><small>Урок ' + number + ' · ' + esc(title) + '</small>';
        const progress = document.createElement('div');
        progress.className = 'pg-extra-progress';
        progress.setAttribute('aria-hidden','true');
        bar = document.createElement('i');
        progress.append(bar);
        top.after(progress);
        indicator = chapter;
      },
      progress(number,total) {
        bar.style.width = (number ? 100 * number / total : 0) + '%';
        if(number) indicator.textContent = number+' / '+total;
      },
      back() { location.href = backURL; },
      list({tests,testHelp,total,correctCount,extended}) {
        return '<section class="pg-extra-intro"><div><h1>Доп. практика</h1><p>Выбери тест: '+tests.length+' вариантов по '+total+' заданий.</p></div>'+
          '<img src="./assets/hsk2-go-final/'+esc(art)+'" alt=""></section><div class="test-list">'+tests.map((title,i)=>{
            const done=correctCount(i);
            return '<button type="button" class="test-card" data-quiz-type="'+i+'"><span class="badge">'+(i+1)+'</span>'+
              '<span><strong>'+esc(title)+'</strong><small>'+esc(testHelp[i])+'</small></span><span class="orb'+(done===total?' done':'')+
              '" aria-label="Выполнено '+done+' из '+total+'">'+(done===total?'✓':done+'/'+total)+'</span></button>';
          }).join('')+'</div><div class="pg-extra-actions">'+(extended?'<button type="button" class="soft" data-quiz-extended>Все доп. тесты</button>':'')+
          '<button type="button" class="soft" data-step="5">'+esc(forward)+' →</button></div>';
      }
    };
  }
  window.PandaGoExtra = Object.freeze({init});
})();
