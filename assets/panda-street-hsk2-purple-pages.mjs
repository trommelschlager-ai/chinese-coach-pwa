import {purpleArt} from './panda-street-hsk2-purple-art.mjs';

const headingCrops = {
  '02-phrases-a.png': [4,48,242,42],
  '03-phrases-b.png': [4,48,243,42],
  '04-writing.png': [7,47,242,37],
  '05-secrets.png': [6,47,239,37],
  '06-constructions.png': [6,48,234,37],
  '18-errors.png': [4,34,156,30],
  '19-progress.png': [3,33,156,28],
  '20-summary.png': [4,41,192,32],
  '21-results.png': [4,34,169,32]
};

const commonCSS = new URL('./panda-street-hsk2-purple-pages.css', import.meta.url);

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function control(text, action, className) {
  const node = element('button', text, className);
  node.type = 'button';
  node.onclick = action;
  return node;
}

function page(host, source, dimensions, heading, stage) {
  const shell = element('div', '', 'purple-page-host');
  const root = shell.attachShadow({mode:'open'});
  const stylesheet = element('link');
  stylesheet.rel = 'stylesheet';
  stylesheet.href = commonCSS;
  const screen = element('section', '', 'screen');
  screen.style.setProperty('--original-frame', 'url("'+new URL('../docs/design-lock/lesson1-purple/screens/'+source,import.meta.url).href+'")');
  root.append(stylesheet, screen);
  host.replaceChildren(shell);
  const art = rectangle => purpleArt(source, dimensions, rectangle);
  if (heading) {
    const brand = art([0, 0, dimensions[0], Math.round(dimensions[0]*.115)]);
    brand.classList.add('brand');
    const title = element('h1',heading);
    const crop = headingCrops[source];
    if(crop && source!=='20-summary.png'){
      title.classList.add('art-heading');
      title.append(art(crop));
    }
    screen.append(brand,element('div','Урок 1 · '+stage+'/8','stage'),title);
  }
  return {screen, art};
}

export function mountPurpleCover(host, {lesson, start}) {
  const {screen,art} = page(host,'00-cover.png',[265,482]);
  screen.classList.add('cover');
  const portrait = art([0, 0, 265, 292]);
  portrait.classList.add('cover-art');
  portrait.setAttribute('preserveAspectRatio','xMidYMin meet');
  portrait.removeAttribute('aria-hidden');
  portrait.setAttribute('role','img');
  portrait.setAttribute('aria-label','Panda Street HSK2. Урок 1. ' + lesson.title.join(' · '));
  const factsPanel = element('div', '', 'cover-facts-panel');
  const streetEdge = art([0, 292, 30, 125]);
  streetEdge.classList.add('cover-street-edge');
  streetEdge.setAttribute('preserveAspectRatio','xMinYMin meet');
  const facts = element('ul', '', 'facts');
  factsPanel.append(streetEdge,facts);
  const labels = [
    lesson.words.length + ' новых слов',
    lesson.phrases.length + ' разговорных фраз',
    'Грамматика и конструкции',
    'Аудирование и произношение',
    'Диалог и звонок с Пандой'
  ];
  const icons = [[53,297,25,24],[53,321,25,22],[52,342,26,22],[52,363,26,22],[52,384,26,23]];
  labels.forEach((label,index) => {
    const row=element('li');
    row.append(art(icons[index]),document.createTextNode(label));
    facts.append(row);
  });
  const startButton = control('Начать урок',start,'start');
  const buttonArt = art([0,417,265,65]);
  startButton.append(buttonArt);
  startButton.classList.add('image-control');
  screen.append(portrait,factsPanel,startButton);
}

function navigation(screen, back, next, text, marker, arrows) {
  const nav = element('nav');
  const previous = control('Назад',back,'image-control nav-arrow');
  const advance = control(text || 'Далее',next,text==='На обложку'?'primary':'image-control nav-arrow');
  const [left,right] = arrows ?? [
    purpleArt('08-listening-a.png',[205,334],[5,294,63,34]),
    purpleArt('08-listening-a.png',[205,334],[141,294,63,34])
  ];
  previous.append(left);
  if(text!=='На обложку')advance.append(right);
  nav.append(previous,element('span',marker),advance);
  screen.append(nav);
}

export function mountPurplePhrases(host, {items, index, available, play, open, back, next}) {
  const isSecond = index > 0;
  const offset = isSecond ? 8 : 0;
  const {screen,art} = page(host,isSecond?'03-phrases-b.png':'02-phrases-a.png',isSecond?[251,482]:[250,482],'Разговорные фразы',2);
  const status = element('output','','status');
  status.setAttribute('role','status');
  const list = element('ol','','phrases');
  list.start = offset+1;
  for (const [position,item] of items.slice(offset,isSecond?undefined:8).entries()) {
    const row = element('li');
    const order = element('span',String(offset+position+1),'order');
    const line = control('',()=>open(offset+position),'line');
    const hanzi = element('strong',item[0]);
    hanzi.lang = 'zh-Hans';
    line.append(hanzi,element('span',item[1]),element('span',item[2]));
    const hear = control('Прослушать '+item[0],()=>play(item,status),'image-control hear');
    hear.disabled = !available(item);
    hear.append(art(isSecond?[183,86,60,37]:[181,86,62,38]));
    row.append(order,line,hear);
    list.append(row);
  }
  screen.append(list,status);
  navigation(screen,back,next,'Далее',(index+1)+'/2',
    [art([5,437,68,39]),art([174,437,70,39])]);
}

const resultPages = {
  errors: ['18-errors.png',[164,309],'Разбор ошибок'],
  progress: ['19-progress.png',[162,309],'Мой прогресс'],
  summary: ['20-summary.png',[200,334],'Сводка прохождения'],
  results: ['21-results.png',[177,309],'Итоги урока']
};

export function mountPurpleResults(host, {kind, rows, back, next, completed, checks}) {
  if(kind==='results'){
    const source='../panda-lesson1-08-results.png';
    const {screen,art}=page(host,source,[386,473]);
    screen.classList.add('final-results');
    const brand=art([5,0,376,54]);brand.classList.add('final-brand');
    const title=element('h1','Итоги урока 总结','final-title');
    title.prepend(art([55,54,42,37]));
    const body=element('section','','final-body');
    const finished=checks>0 && completed===checks;
    const coreFinished=['Аудирование','Диалог','Конструктор','Street Challenge'].every(label=>rows.some(row=>row.label===label&&row.done));
    const award=element('div','','final-award');
    award.append(art([29,97,86,62]));
    const message=element('div');
    message.append(element('h2',finished?'Урок 1 пройден!':'Итоги урока 1'),element('p',finished?'Отличная работа!':coreFinished?'Основные задания выполнены':'Продолжай практику!'));
    award.append(message);
    const metrics=element('div','','final-metrics');
    const listening=rows.find(row=>row.label==='Аудирование');
    for(const [label,value,rect] of [
      ['Фразы','—',[55,159,38,34]],
      ['Аудирование',listening?.value??'—',[175,159,34,34]],
      ['Произношение','Не оценено',[296,159,34,34]]
    ]){
      const metric=element('div','','final-metric');
      metric.append(art(rect),element('strong',label),element('span',value));
      metrics.append(metric);
    }
    const progress=element('div','','final-progress');
    progress.append(element('h2','Твой результат'),element('span',completed+' / '+checks+' выполнено'));
    const list=element('ul','','results-list final-checks');
    for(const row of rows){
      const item=element('li'),indicator=element('span',row.done?'✓':'○',row.done?'final-check done':'final-check');
      indicator.setAttribute('aria-label',row.done?'Выполнено':'В процессе');
      item.append(indicator,element('strong',row.label),element('span',row.value,'result-value'));
      list.append(item);
    }
    const panda=art([231,272,151,121]);panda.classList.add('final-panda');
    const lower=element('div','','final-lower');lower.append(list,panda);
    body.append(award,metrics,progress,lower);
    const nav=element('nav','','final-nav');
    nav.append(control('Назад',back),control('На обложку',next,'primary'));
    const style=element('style');
    style.textContent=`
      .final-results{gap:4px;background:linear-gradient(#ffedc5,#ffdfa5);min-height:0;border-image:none;border:4px double #c98b2a;box-shadow:inset 0 0 0 2px #fff3cc}
      .final-brand{display:block;width:100%;height:clamp(38px,9dvh,72px);flex:none}
      .final-title{display:flex;align-items:center;justify-content:center;gap:6px;background:linear-gradient(#fff9e6,#ffd77e);border:2px solid #db9f3c;box-shadow:inset 0 1px 3px #fff;margin:0;padding:3px;font-size:clamp(18px,5.5vw,25px)}
      .final-title svg{width:37px;height:34px;flex:none}
      .final-body{display:flex;flex-direction:column;flex:1;min-height:0;gap:5px;border:2px solid #e4b46e;border-radius:20px;background:linear-gradient(#fff6dc,#ffdda0);padding:5px}
      .final-award{display:flex;align-items:center;justify-content:center;gap:6px}
      .final-award>svg{width:clamp(60px,23vw,100px);height:clamp(54px,11dvh,90px);flex:none}
      .final-award h2,.final-award p,.final-progress h2{margin:0}
      .final-award h2{font-size:clamp(19px,6vw,28px)}
      .final-award p{font-size:clamp(15px,4.6vw,21px);font-weight:750}
      .final-metrics{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px}
      .final-metric{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;text-align:center;padding:4px 2px;border:1px solid #e3b46e;border-radius:15px;background:#fff0d1;box-shadow:0 2px 3px #9b653831;min-width:0}
      .final-metric svg{width:32px;height:31px}
      .final-metric strong{font-size:clamp(10px,3.15vw,14px);overflow-wrap:normal;line-height:1.13}
      .final-metric span{font-size:clamp(11px,3.5vw,17px);font-weight:850;overflow-wrap:anywhere}
      .final-progress{display:flex;justify-content:space-between;align-items:center;gap:4px;padding:2px}
      .final-progress h2{font-size:clamp(16px,5vw,21px)}
      .final-progress span{font-size:12px;font-weight:750}
      .final-lower{display:flex;flex:1;min-height:0;flex-direction:column;justify-content:space-between}
      .final-checks li{display:grid;grid-template-columns:20px minmax(0,1fr) minmax(0,.8fr);gap:4px;font-size:clamp(12px,3.6vw,16px);padding:5px 2px}
      .final-check{display:grid;place-items:center;color:#8b6a3b;font-weight:850;border-radius:50%;width:19px;height:19px}
      .final-check.done{background:#239e18;color:white}
      .final-panda{display:block;min-height:0;max-height:26dvh;height:100%;width:56%;align-self:flex-end;flex:1;clip-path:polygon(43% 0,100% 0,100% 100%,0 100%,0 57%,26% 47%,37% 30%,43% 12%)}
      .final-nav{flex:none;gap:6px;margin-top:0}
      .final-nav .primary{flex:1;border:2px solid #f4c8ff;border-radius:28px;background:linear-gradient(#c64cff,#7900cf 48%,#520096);font-size:clamp(17px,5.3vw,24px);min-height:48px;box-shadow:0 2px 4px #8f4b1544}
      @media(max-height:700px){.final-body{gap:3px;padding:3px}.final-metric svg{width:25px;height:25px}.final-checks li{padding:3px 1px}.final-panda{max-height:13dvh}}
    `;
    screen.append(style,brand,title,body,nav);
    return;
  }
  const {screen,art} = page(host,...resultPages[kind],8);
  const body = element('section','','results results-'+kind);
  if (kind === 'results') {
    const trophy = art([19,58,139,61]);
    trophy.classList.add('trophy');
    body.append(trophy,element('h2','Итоги прохождения'));
  } else if (kind !== 'errors') {
    const meter = element('div','','completion');
    const rectangle = kind === 'progress' ? [19,60,117,107] : [27,69,146,136];
    meter.append(art(rectangle));
    const label = element('div','','completion-label');
    label.append(element('strong',completed+' / '+checks),element('span','этапов с результатом'));
    meter.append(label);
    body.append(meter);
  }
  const list = element('ul','','results-list');
  for(const row of rows){
    const item=element('li');
    if(kind==='errors'){
      item.textContent=row;
    }else{
      const indicator=element('span','','result-indicator');
      indicator.setAttribute('aria-label',row.done?'Выполнено':'В процессе');
      if(row.done)indicator.append(purpleArt('19-progress.png',[162,309],[5,165,18,14]));
      item.append(indicator,element('strong',row.label),element('span',row.value,'result-value'));
    }
    list.append(item);
  }
  body.append(list);
  if(kind==='errors'){
    const coach=art([4,243,50,33]);
    coach.classList.add('review-coach');
    body.append(coach);
  }
  screen.append(body);
  navigation(screen,back,next,kind==='results'?'На обложку':'Далее',({errors:'1/4',progress:'2/4',summary:'3/4',results:'4/4'})[kind]);
}

const teachingPages = {
  writing: ['04-writing.png',[256,391],'Письмо иероглифов',1],
  secrets: ['05-secrets.png',[251,391],'Секреты китайской речи',2],
  constructions: ['06-constructions.png',[246,391],'Разговорные конструкции',2]
};

export function mountPurpleTeaching(host, {kind, rows, back, next, practice, examples, note}) {
  const {screen,art} = page(host,...teachingPages[kind]);
  const list = element('div','','teaching');
  if(kind==='writing')list.classList.add('writing-cards');
  for (const row of rows) {
    const card = element('article','','teaching-row');
    const text = element('div','','teaching-copy');
    const hanzi = element('strong',row.title);
    hanzi.lang = 'zh-Hans';
    text.append(hanzi,element('span',row.pinyin),element('span',row.text));
    if(kind==='writing')card.append(text);
    if (row.art) {
      const icon = art(row.art);
      icon.classList.add('teaching-icon');
      card.append(icon);
    }
    if(kind!=='writing')card.append(text);
    if(row.action){
      const action=control(row.actionLabel,row.action,'image-control writing-play');
      action.append(art([203,100,45,43]));
      card.append(action);
    }
    list.append(card);
  }
  screen.append(list);
  if (note) {
    const hints = element('div',note,'teaching-note');
    const source = kind === 'writing' ? [10,293,85,58] : kind === 'secrets' ? [9,298,80,54] : [8,298,86,66];
    const panda = art(source);
    hints.prepend(panda);
    screen.append(hints);
  }
  if (practice) {
    const actions=element('div','','teaching-actions');
    if(examples)actions.append(control('Примеры',examples));
    actions.append(control('К упражнению',practice,'primary'));
    screen.append(actions);
  }
  navigation(screen,back,next,'Далее',undefined,kind==='writing'
    ? [art([9,353,68,33]),art([184,353,67,33])] : undefined);
}
