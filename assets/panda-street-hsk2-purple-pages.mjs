import {purpleArt, streetBrand, streetIcon, lockedArt} from './panda-street-hsk2-purple-art.mjs';

const lessonNo=()=>document.body.dataset.streetLessonNumber||'1';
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
  root.append(stylesheet, screen);
  host.replaceChildren(shell);
  const art = rectangle => purpleArt(source, dimensions, rectangle);
  if (heading) {
    const brand = streetBrand('brand');
    const title = element('h1',heading);
    screen.append(brand,element('div','Урок '+lessonNo()+' · '+stage+'/8','stage'),title);
  }
  return {screen, art};
}

export function mountPurpleCover(host, {lesson, start}) {
  const {screen} = page(host);
  screen.classList.add('cover','street-cover-scene');
  const portrait=element('img','','street-cover-portrait');
  portrait.src=new URL('./panda-street-hsk2-purple-refined/cover-street.webp',import.meta.url);
  portrait.alt='Панда и девушка на улице с фонарями';

  const brand=streetBrand('brand street-cover-brand');
  const heading=element('div','','street-cover-heading');
  const title=element('h1',lesson.title[0]);
  title.lang='zh-Hans';
  heading.append(element('strong','Урок '+lesson.number,'street-cover-number'),title,
    element('p',lesson.number===1?'Как дела в последнее время?':lesson.title[2]));

  const facts=element('ul','','facts street-cover-facts');
  for(const [label,icon] of [
    [lesson.number===1?'Спросить, как дела':'Спросить возраст','cover-clock'],
    [lesson.number===1?'Ответить и рассказать':'Поговорить об отношениях','cover-heart'],
    [lesson.number===1?'Использовать ключевые фразы':'Вежливо отказаться','cover-pin'],
    [lesson.number===1?'Простая беседа':'Спросить о доходе','cover-briefcase'],
  ]){
    const row=element('li');
    row.append(lockedArt(icon),document.createTextNode(label));
    facts.append(row);
  }
  const startButton=control('Начать урок',start,'start primary');
  startButton.setAttribute('aria-label','Начать урок');
  startButton.classList.add('original-cover-start');
  startButton.replaceChildren(lockedArt('cover-start'));
  screen.append(portrait,brand,heading,facts,startButton);
  if(lesson.number!==1){screen.dataset.coverAsset='shared-live-layout';return;}
  // Keep the last working cover until the exact, user-approved PNG is imported.
  screen.dataset.coverAsset='loading';
  const original=new Image();
  original.onload=()=>{
    if(!screen.isConnected)return;
    if(original.naturalWidth!==941||original.naturalHeight!==1672){
      screen.dataset.coverAsset='invalid';return;
    }
    mountDecemberCover(screen,original,start);
  };
  original.onerror=()=>{screen.dataset.coverAsset='pending';};
  const neon=new Image();
  neon.onload=()=>{
    if(!screen.isConnected)return;
    if(neon.naturalWidth===941&&neon.naturalHeight===2112){
      mountNeonCover(screen,neon,start);
    }else loadPrevious();
  };
  const loadPrevious=()=>{
    original.src=new URL('../docs/design-lock/lesson1-purple/panda-street-l01-cover-approved-20261204.png',import.meta.url);
  };
  neon.onerror=loadPrevious;
  neon.src=new URL('../docs/design-lock/lesson1-purple/panda-street-l01-cover-neon-final.png',import.meta.url);
}

// Final user-approved neon cover. The approved artwork is a continuous,
// native-pixel region [0,150,941,1612] in the extended decorative atlas.
// Crop only the added decoration, not the characters or lesson cards.
function mountNeonCover(screen,original,start){
  const ns='http://www.w3.org/2000/svg';
  screen.className='screen cover neon-approved-cover';
  screen.dataset.coverAsset='approved';
  screen.dataset.coverVersion='neon-final';
  const heading=element('h1','Panda Street HSK2. Урок 1. 最近怎么样？ Как дела в последнее время?','cover-accessible');
  const list=element('ul','','cover-accessible');
  for(const label of ['Новые слова','Разговорные фразы','Грамматика и конструкции','Аудирование','Произношение и тоны','AI-звонок с Пандой'])list.append(element('li',label));
  const svg=document.createElementNS(ns,'svg');
  svg.setAttribute('aria-hidden','true');
  svg.setAttribute('viewBox','0 150 941 1612');
  svg.setAttribute('preserveAspectRatio','xMidYMid meet');
  svg.dataset.coverLayer='neon-artwork';
  const art=document.createElementNS(ns,'image');
  art.setAttribute('href',original.src);art.setAttribute('width','941');art.setAttribute('height','2112');
  svg.append(art);
  const begin=control('',start,'neon-cover-start');
  begin.setAttribute('aria-label','Начать урок');
  screen.replaceChildren(heading,svg,list,begin);
  const refresh=()=>{
    if(!screen.isConnected){observer.disconnect();return;}
    const {width,height}=screen.getBoundingClientRect();
    if(!width||!height)return;
    const scale=Math.min(width/941,height/1612);
    const visible=Math.min(2112,height/scale);
    const extra=Math.max(0,visible-1612);
    const top=Math.min(150,Math.max(extra-350,extra*.28));
    const y=150-top;
    const offsetX=(width-941*scale)/2;
    const offsetY=(height-visible*scale)/2;
    svg.setAttribute('viewBox','0 '+y+' 941 '+visible);
    svg.style.left=offsetX+'px';svg.style.top=offsetY+'px';
    svg.style.width=941*scale+'px';svg.style.height=visible*scale+'px';
    // Native bounds of the approved start artwork, including its gold rim.
    begin.style.left=(offsetX+112*scale)+'px';
    begin.style.top=(offsetY+(1420-y)*scale)+'px';
    begin.style.width=716*scale+'px';begin.style.height=146*scale+'px';
    screen.dataset.coverReady='yes';
    screen.dataset.artScale=String(scale);
  };
  const observer=new ResizeObserver(refresh);
  observer.observe(screen);refresh();
  begin.onclick=()=>{observer.disconnect();start();};
}

// Sample the original without recompression. Each band is independently fitted,
// and extra decorative bands fill the remaining height without cropping the scene.
function mountDecemberCover(screen,original,start){
  const source=original.src;
  const ns='http://www.w3.org/2000/svg';
  function band(name,y,height,mode='meet'){
    const svg=document.createElementNS(ns,'svg');
    svg.setAttribute('viewBox','0 '+y+' 941 '+height);
    svg.setAttribute('preserveAspectRatio','xMidYMid '+mode);
    svg.setAttribute('aria-hidden','true');
    svg.dataset.coverLayer=name;
    const img=document.createElementNS(ns,'image');
    img.setAttribute('href',source);
    img.setAttribute('width','941');
    img.setAttribute('height','1672');
    svg.append(img);
    return svg;
  }
  screen.className='screen cover december-approved-cover';
  screen.dataset.coverAsset='approved';
  const heading=element('h1','Panda Street HSK2. Урок 1. 最近怎么样？ Как дела в последнее время?','cover-accessible');
  const top=band('heading',50,397);
  const scene=band('characters',447,444);
  const menu=band('lesson-cards',891,500);
  const list=element('ul','','cover-accessible');
  for(const label of ['Новые слова','Разговорные фразы','Грамматика и конструкции','Аудирование, произношение','Диалог и звонок с Пандой','Спросить, как дела','Ответить и рассказать','Использовать ключевые фразы','Свободный разговор'])list.append(element('li',label));
  const footer=element('div','','december-cover-footer');
  footer.append(band('start-art',1391,281));
  const begin=control('',start,'december-cover-start');
  begin.setAttribute('aria-label','Начать урок');
  footer.append(begin);
  const upper=element('canvas','','december-fill december-fill-top');
  const lower=element('canvas','','december-fill december-fill-bottom');
  upper.setAttribute('aria-hidden','true');
  lower.setAttribute('aria-hidden','true');
  screen.replaceChildren(heading,upper,top,scene,menu,list,footer,lower);
  const cleanup=mountCoverEdgeFill(screen,original,upper,lower);
  begin.onclick=()=>{cleanup();start();};
}

function navigation(screen, back, next, text, marker) {
  const nav = element('nav');
  const previous = control('',back,'image-control nav-arrow');
  const advance = control(text || 'Далее',next,text==='На обложку'?'primary':'image-control nav-arrow');
  previous.setAttribute('aria-label','Назад');
  advance.setAttribute('aria-label', text || 'Далее');
  previous.append(streetIcon('back','gold'));
  if(text!=='На обложку')advance.append(streetIcon('next','gold'));
  nav.append(previous,element('span',marker),advance);
  screen.append(nav);
}

export function mountPurplePhrases(host, {items, index, available, play, open, back, next}) {
  const isSecond = index > 0;
  const expanded=lessonNo()==='2';
  const offset = expanded?index*8:isSecond?8:0;
  const pageCount=expanded?Math.ceil(items.length/8):2;
  const {screen,art} = page(host,isSecond?'03-phrases-b.png':'02-phrases-a.png',isSecond?[251,482]:[250,482],'Разговорные фразы',2);
  screen.classList.add('original-phrases');
  // Original decorative artwork only: keep curriculum text and navigation live.
  const source = isSecond ? '03-phrases-b.png' : '02-phrases-a.png';
  const width = isSecond ? 251 : 250;
  screen.style.setProperty('--original-frame', 'url("' + new URL('../docs/design-lock/lesson1-purple/screens/' + source, import.meta.url).href + '")');
  const brand = screen.querySelector('.brand');
  const stage = screen.querySelector('.stage');
  const title = screen.querySelector('h1');
  const originalBrand = art([0,0,width,30]);
  originalBrand.dataset.phraseSkin = 'brand';
  brand.removeAttribute('style');
  brand.replaceChildren(originalBrand);
  brand.setAttribute('role','img');
  brand.setAttribute('aria-label','Panda Street HSK2');
  const band = element('div','','phrase-stage-band');
  const left = art([0,30,61,23]);
  const right = art([width-61,30,61,23]);
  left.dataset.phraseSkin = 'lantern-left';
  right.dataset.phraseSkin = 'lantern-right';
  stage.replaceWith(band);
  band.append(left,stage,right);
  const titleIcon = art([25,53,43,29]);
  titleIcon.dataset.phraseSkin = 'title-icon';
  title.replaceChildren(titleIcon,element('span','Разговорные фразы'),element('small',items.length+'句'));
  title.lastElementChild.lang = 'zh-Hans';
  const style = element('style');
  style.textContent = `
    .screen.original-phrases{isolation:isolate;overflow:hidden;border:7px solid #d38c29;border-image:var(--original-frame) 8 7 8 7 stretch;padding:0 3px 3px;gap:2px;background:linear-gradient(90deg,#ffdfa4,#ffefcc 9%,#fff0cf 91%,#efb45e)}
    .original-phrases .brand{height:auto;min-height:0;flex:none;display:block;margin:-6px -3px 0;width:calc(100% + 6px)}
    .original-phrases .brand svg{display:block;width:100%;height:auto}
    .phrase-stage-band{position:relative;isolation:isolate;width:100%;height:clamp(23px,3.8dvh,34px);display:flex;align-items:center;justify-content:center;flex:none;overflow:hidden;margin-top:-1px;border-radius:0 0 11px 11px;background:linear-gradient(#563024,#a55b29 58%,#e0a14c)}
    .phrase-stage-band>svg{position:absolute;z-index:-1;top:0;width:25%;height:100%;display:block;pointer-events:none}
    .phrase-stage-band>svg:first-child{left:0}
    .phrase-stage-band>svg:last-child{right:0}
    .phrase-stage-band .stage{white-space:nowrap;min-width:43%;text-align:center;padding:2px 12px;font-size:clamp(14px,4.2vw,19px);background:linear-gradient(#fffdf0,#ffe5a7 70%,#ffd17f);box-shadow:inset 0 1px 2px #fff,0 1px 3px #64341b}
    .original-phrases h1{flex:none;display:flex;align-items:center;justify-content:space-between;gap:4px;padding:1px 5px;border:2px solid #d79835;border-radius:99px;background:linear-gradient(#fffdf0,#ffefbb 56%,#ffd48a);box-shadow:inset 0 1px 2px white,0 2px 2px #9f571e99;font-size:clamp(15px,4.8vw,22px);font-weight:900}
    .original-phrases h1 svg{width:clamp(30px,12vw,48px);height:auto;flex:none;display:block}
    .original-phrases h1 small{font-size:.77em;white-space:nowrap}
    .original-phrases .phrases{gap:1px}
    .original-phrases .phrases li{min-height:0;grid-template-columns:clamp(27px,9vw,38px) minmax(0,1fr) clamp(58px,22vw,88px);gap:4px;padding:0 4px;border-radius:clamp(11px,3.8vw,16px);border-color:#d4a36a;background:linear-gradient(155deg,#fffaf0,#fff0d6 64%,#ffe4b6);box-shadow:inset 0 1px 2px #fffdf6,inset 0 -2px 3px #dca35b55,0 1px 2px #95521b44}
    .original-phrases .order{width:100%;aspect-ratio:1;border:1px solid #d1a260;background:radial-gradient(circle at 34% 25%,#fffef1,#ffdf94 75%,#e7ae54);box-shadow:inset 0 1px 2px white,0 2px 2px #b07a3544;font-weight:900}
    .original-phrases .line{min-width:0;min-height:0;gap:0;line-height:1.04;overflow-wrap:anywhere}
    .original-phrases .line strong{font-size:clamp(15px,2.5dvh,23px);font-weight:900}
    .original-phrases .line span{font-size:clamp(10px,1.58dvh,14px);font-weight:620}
    .original-phrases .hear{min-height:44px;height:44px;min-width:0;width:100%;display:flex;align-items:center;justify-content:center}
    .original-phrases .hear svg[data-phrase-skin]{flex:none;width:100%;height:100%;max-height:44px;display:block}
    .original-phrases .hear:disabled{opacity:.45}
    .original-phrases nav .nav-arrow{width:clamp(72px,27vw,105px)}
    .original-phrases nav svg[data-phrase-skin]{height:44px;width:100%}
    .original-phrases nav{flex:none;min-height:44px;margin-top:1px}
    .original-phrases nav .nav-arrow{width:clamp(65px,27vw,105px)}
    .original-phrases nav button>svg{max-height:44px}
    .original-phrases .status:not(:empty){position:absolute;z-index:5;bottom:55px;inset-inline:8px;padding:5px;background:#fff2db;border:1px solid #c99553;border-radius:8px}
    .original-phrases{position:relative}
    @media(max-height:700px){
      .screen.original-phrases{border-width:5px;padding-inline:2px;gap:1px}
      .original-phrases .brand{margin:-4px -2px 0;width:calc(100% + 4px)}
      .phrase-stage-band{height:23px}
      .phrase-stage-band .stage{font-size:14px;padding-block:1px}
      .original-phrases h1 svg{width:32px}
      .original-phrases .phrases li{grid-template-columns:26px minmax(0,1fr) clamp(54px,19vw,72px);gap:3px}
      .original-phrases .line strong{font-size:15px}
      .original-phrases .line span{font-size:10px}
    }
  `;
  screen.getRootNode().append(style);
  const status = element('output','','status');
  status.setAttribute('role','status');
  const list = element('ol','','phrases');
  list.start = offset+1;
  for (const [position,item] of items.slice(offset,expanded?offset+8:isSecond?undefined:8).entries()) {
    const row = element('li');
    const order = element('span',String(offset+position+1),'order');
    const line = control('',()=>open(offset+position),'line');
    const hanzi = element('strong',item[0]);
    hanzi.lang = 'zh-Hans';
    line.append(hanzi,element('span',item[1]),element('span',item[2]));
    const hear = control('Прослушать '+item[0],()=>play(item,status),'image-control hear');
    hear.disabled = !available(item);
    const skin=art(isSecond?[187,90,54,30]:[182,90,58,32]);
    skin.dataset.phraseSkin='audio';
    skin.style.clipPath='inset(5% 3% 6% 3% round 99px)';
    hear.setAttribute('aria-label','Прослушать '+item[0]);
    hear.replaceChildren(skin);
    row.append(order,line,hear);
    list.append(row);
  }
  screen.append(list,status);
  navigation(screen,back,next,'Далее',(index+1)+'/'+pageCount);
  const nav=screen.querySelector('nav');
  for(const [button,kind,rect] of [[nav.firstElementChild,'back',[6,437,68,39]],[nav.lastElementChild,'next',[175,437,69,39]]]){
    const skin=art(isSecond && kind==='next' ? [177,437,68,39] : rect);skin.dataset.phraseSkin=kind;
    skin.style.clipPath='inset(4% 3% 4% 3% round 99px)';
    button.replaceChildren(skin);
  }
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
    const brand=art([0,0,386,31]);brand.classList.add('final-brand');brand.dataset.resultSkin='brand';
    brand.setAttribute('role','img');brand.setAttribute('aria-label','Panda Street HSK2');brand.removeAttribute('aria-hidden');
    const band=element('div','','final-stage-band');band.append(art([0,31,110,24]),element('strong','Урок '+lessonNo()+' · 8/8'),art([276,31,110,24]));
    screen.style.setProperty('--result-frame','url("'+new URL('../docs/design-lock/lesson1-purple/panda-lesson1-08-results.png',import.meta.url).href+'")');
    const title=element('h1','Итоги урока 总结','final-title');
    const titleArt=art([54,53,45,38]);titleArt.dataset.resultSkin='chart';title.prepend(titleArt);
    const body=element('section','','final-body');
    const finished=checks>0 && completed===checks;
    const coreFinished=['Аудирование','Диалог','Конструктор','Street Challenge'].every(label=>rows.some(row=>row.label===label&&row.done));
    const award=element('div','','final-award');
    const medal=art([37,96,72,62]);medal.dataset.resultSkin='medal';award.append(medal);
    const message=element('div');
    message.append(element('h2',finished?'Урок '+lessonNo()+' пройден!':'Итоги урока '+lessonNo()),element('p',finished?'Отличная работа!':coreFinished?'Основные задания выполнены':'Продолжай практику!'));
    award.append(message);
    const metrics=element('div','','final-metrics');
    const listening=rows.find(row=>row.label==='Аудирование');
    for(const [label,value,icon] of [
      ['Фразы','—','speech'],
      ['Аудирование',listening?.value??'—','headphones'],
      ['Произношение','Не оценено','mic']
    ]){
      const metric=element('div','','final-metric');
      const rect=({speech:[59,161,31,29],headphones:[174,161,34,29],mic:[299,159,29,33]})[icon];
      const skin=art(rect);skin.dataset.resultSkin=icon;
      metric.append(skin,element('strong',label),element('span',value));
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
    style.textContent+=`
      .screen.final-results{border:6px solid #d38c29;border-image:var(--result-frame) 11 11 11 11 stretch;border-radius:20px;padding:0 4px 4px;gap:3px;background:linear-gradient(90deg,#ffdfa4,#ffefcc 9%,#fff0cf 91%,#efb45e);box-shadow:none}
      .final-brand{height:auto;aspect-ratio:386/31;width:100%;display:block}
      .final-stage-band{position:relative;isolation:isolate;width:100%;height:clamp(22px,3.8dvh,33px);display:flex;align-items:center;justify-content:center;flex:none;overflow:hidden;border-radius:0 0 11px 11px;background:linear-gradient(#563024,#a55b29 58%,#e0a14c)}
      .final-stage-band>svg{position:absolute;z-index:-1;top:0;width:28%;height:100%;pointer-events:none}
      .final-stage-band>svg:first-child{left:0}.final-stage-band>svg:last-child{right:0}
      .final-stage-band strong{min-width:43%;white-space:nowrap;color:#39190a;text-align:center;font-size:clamp(14px,4.2vw,19px);padding:2px 12px;border:1px solid #b67328;border-radius:999px;background:linear-gradient(#fffdf0,#ffe5a7 70%,#ffd17f);box-shadow:inset 0 1px 2px #fff,0 1px 3px #64341b}
      .final-title{border-radius:999px;background:linear-gradient(#fffdf0,#ffefbb 56%,#ffd48a)}
      .final-metric{background:linear-gradient(#fff9e8,#ffe3a7);border-color:#d5a252;box-shadow:inset 0 1px 2px #fff,0 2px 3px #9f571e44}
      .final-award>svg,.final-metric>svg{mix-blend-mode:multiply}
      /* CI592: keep result rows intact, soften bitmap boundaries and use
         the available vertical space for the approved panda illustration. */
      .final-body{gap:clamp(5px,1.1dvh,10px);background:linear-gradient(#fff6dc,#ffdda0)}
      .final-award{gap:8px;justify-content:flex-start}
      .final-award>svg{width:clamp(58px,22vw,88px);height:auto;max-height:82px;mask-image:radial-gradient(ellipse at center,#000 58%,transparent 77%)}
      .final-title>svg,.final-metric>svg{mask-image:radial-gradient(ellipse at center,#000 55%,transparent 78%)}
      .final-award h2{line-height:1.12}
      .final-award p{line-height:1.17}
      .final-metric{min-height:clamp(68px,10.5dvh,92px);justify-content:center}
      .final-checks li{min-height:clamp(30px,4.6dvh,41px);padding:4px 2px}
      .final-lower{position:relative;justify-content:flex-start;gap:3px}
      .final-checks{flex:none}
      .final-panda{flex:1 1 0;align-self:flex-end;width:62%;height:auto;max-height:32dvh;min-height:0;
        clip-path:polygon(43% 0,100% 0,100% 100%,0 100%,0 57%,26% 47%,37% 30%,43% 12%);
        mask-image:radial-gradient(ellipse at 68% 63%,#000 46%,#000 58%,transparent 88%)}
      .final-nav .primary{min-height:48px;line-height:1.12;box-shadow:inset 0 1px 3px #f4caff,0 2px 3px #8f4b1544}
      @media(max-height:700px){
        .final-body{gap:3px}
        .final-award>svg{max-height:45px}
        .final-metric{min-height:54px}
        .final-checks li{min-height:26px;padding:2px 1px}
        .final-panda{max-height:15dvh;width:54%}
      }

      @media(max-height:700px){.screen.final-results{border-width:5px;padding:0 3px 3px;gap:2px}.final-stage-band{height:22px}.final-stage-band strong{font-size:14px;padding-block:1px}.final-award>svg{height:45px}}
    `;
    screen.append(style,brand,band,title,body,nav);
    return;
  }
  const {screen,art} = page(host,...resultPages[kind],8);
  screen.classList.add('original-recap');
  const original=rect=>purpleArt('01-words.png',[244,482],rect);
  const brand=original([0,0,244,30]);brand.classList.add('recap-original-brand');
  brand.setAttribute('role','img');brand.setAttribute('aria-label','Panda Street HSK2');brand.removeAttribute('aria-hidden');
  screen.querySelector('.brand').replaceWith(brand);
  const stage=screen.querySelector('.stage'),band=element('div','','recap-stage-band');
  stage.replaceWith(band);band.append(original([0,30,61,23]),stage,original([183,30,61,23]));
  const title=screen.querySelector('h1'),label=element('span',resultPages[kind][2]);
  const cn=element('small',({errors:'错误分析',progress:'个人进度',summary:'总结'})[kind]||'总结');cn.lang='zh-Hans';
  title.replaceChildren(streetIcon(kind==='errors'?'book':kind==='progress'?'chart':'trophy','gold'),label,cn);
  screen.style.setProperty('--recap-frame','url("'+new URL('../docs/design-lock/lesson1-purple/screens/01-words.png',import.meta.url).href+'")');
  const recapStyle=element('style');
  recapStyle.textContent=`
    .screen.original-recap{border:6px solid #d38c29;border-image:var(--recap-frame) 8 7 8 7 stretch;border-radius:20px;padding:0 3px 3px;gap:3px;background:linear-gradient(90deg,#ffdfa4,#ffefcc 9%,#fff0cf 91%,#efb45e)}
    .recap-original-brand{width:100%;height:auto;aspect-ratio:244/30;display:block;flex:none}
    .recap-stage-band{position:relative;isolation:isolate;width:100%;height:clamp(23px,3.8dvh,33px);display:flex;align-items:center;justify-content:center;flex:none;overflow:hidden;border-radius:0 0 11px 11px;background:linear-gradient(#563024,#a55b29 58%,#e0a14c)}
    .recap-stage-band>svg{position:absolute;z-index:-1;top:0;width:25%;height:100%;pointer-events:none}
    .recap-stage-band>svg:first-child{left:0}.recap-stage-band>svg:last-child{right:0}
    .recap-stage-band .stage{white-space:nowrap;min-width:43%;text-align:center;font-size:clamp(14px,4.2vw,19px);background:linear-gradient(#fffdf0,#ffe5a7 70%,#ffd17f);box-shadow:inset 0 1px 2px #fff,0 1px 3px #64341b}
    .original-recap h1{display:flex;align-items:center;justify-content:space-between;gap:3px;padding:2px 5px;border-radius:999px;background:linear-gradient(#fffdf0,#ffefbb 56%,#ffd48a);box-shadow:inset 0 1px 2px white,0 2px 2px #9f571e99;font-size:clamp(16px,4.8vw,22px);font-weight:900}
    .original-recap h1 svg{width:clamp(26px,9vw,38px);height:32px;flex:none}
    .original-recap h1 small{font-size:.72em;white-space:nowrap}
    .original-recap .results-list li{border-radius:13px;background:linear-gradient(#fffaf0,#ffe6b4);box-shadow:inset 0 1px 2px #fff}
    .original-recap .completion{width:min(59%,210px)}
    .original-recap .results-errors .results-list li{font-size:clamp(15px,4.4vw,20px);line-height:1.3}
    .original-recap nav .nav-arrow{width:clamp(72px,27vw,105px);height:44px}
    .original-recap nav .nav-arrow svg{width:100%;height:100%;display:block}
    @media(max-height:700px){.screen.original-recap{border-width:5px;gap:2px}.recap-stage-band{height:22px}.recap-stage-band .stage{font-size:14px;padding-block:1px}.original-recap h1 svg{height:25px}.original-recap .completion{width:min(48%,170px)}}
  `;
  screen.getRootNode().append(recapStyle);
  const body = element('section','','results results-'+kind);
  if (kind === 'results') {
    const trophy = art([19,58,139,61]);
    trophy.classList.add('trophy');
    body.append(trophy,element('h2','Итоги прохождения'));
  } else if (kind !== 'errors') {
    const meter = element('div','','completion');
    meter.style.setProperty('--completion-angle', (checks ? completed / checks * 360 : 0) + 'deg');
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
      if(row.done)indicator.append(streetIcon('check','gold'));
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
  const nav=screen.querySelector('nav');
  for(const [button,rect] of [[nav.firstElementChild,[6,437,68,39]],[nav.lastElementChild,[173,437,68,39]]]){
    if(!button.classList.contains('nav-arrow'))continue;
    const skin=original(rect);skin.style.clipPath='inset(5% 3% 5% 3% round 99px)';button.replaceChildren(skin);
  }
}

const teachingPages = {
  writing: ['04-writing.png',[256,391],'Письмо иероглифов',1],
  secrets: ['05-secrets.png',[251,391],'Секреты китайской речи',2],
  constructions: ['06-constructions.png',[246,391],'Разговорные конструкции',2]
};

export function mountPurpleTeaching(host, {kind, rows, back, next, practice, examples, note}) {
  const {screen,art} = page(host,...teachingPages[kind]);
  screen.classList.add('original-teaching');
  const original=rect=>purpleArt('01-words.png',[244,482],rect);
  const oldBrand=screen.querySelector('.brand');
  const brand=original([0,0,244,30]);brand.classList.add('teaching-original-brand');
  brand.setAttribute('role','img');brand.setAttribute('aria-label','Panda Street HSK2');brand.removeAttribute('aria-hidden');
  oldBrand.replaceWith(brand);
  const stage=screen.querySelector('.stage'),band=element('div','','teaching-stage-band');
  stage.replaceWith(band);band.append(original([0,30,61,23]),stage,original([183,30,61,23]));
  const title=screen.querySelector('h1');
  const titleIcon=streetIcon(kind==='writing'?'pen':kind==='secrets'?'bulb':'book','gold');
  const label=element('span',teachingPages[kind][2]);
  const cn=element('small',({writing:'写字',secrets:'语言技巧',constructions:'句型'})[kind]);cn.lang='zh-Hans';
  title.replaceChildren(titleIcon,label,cn);
  screen.style.setProperty('--teaching-frame','url("'+new URL('../docs/design-lock/lesson1-purple/screens/01-words.png',import.meta.url).href+'")');
  const style=element('style');
  style.textContent=`
    .screen.original-teaching{border:6px solid #d38c29;border-image:var(--teaching-frame) 8 7 8 7 stretch;border-radius:20px;padding:0 3px 3px;gap:3px;background:linear-gradient(90deg,#ffdfa4,#ffefcc 9%,#fff0cf 91%,#efb45e)}
    .teaching-original-brand{width:100%;height:auto;aspect-ratio:244/30;display:block;flex:none}
    .teaching-stage-band{position:relative;isolation:isolate;width:100%;height:clamp(23px,3.8dvh,33px);display:flex;align-items:center;justify-content:center;flex:none;overflow:hidden;border-radius:0 0 11px 11px;background:linear-gradient(#563024,#a55b29 58%,#e0a14c)}
    .teaching-stage-band>svg{position:absolute;z-index:-1;top:0;width:25%;height:100%;pointer-events:none}
    .teaching-stage-band>svg:first-child{left:0}.teaching-stage-band>svg:last-child{right:0}
    .teaching-stage-band .stage{white-space:nowrap;min-width:43%;text-align:center;font-size:clamp(14px,4.2vw,19px);background:linear-gradient(#fffdf0,#ffe5a7 70%,#ffd17f);box-shadow:inset 0 1px 2px #fff,0 1px 3px #64341b}
    .original-teaching h1{display:flex;align-items:center;justify-content:space-between;gap:3px;padding:2px 5px;border-radius:999px;background:linear-gradient(#fffdf0,#ffefbb 56%,#ffd48a);box-shadow:inset 0 1px 2px white,0 2px 2px #9f571e99;font-size:clamp(15px,4.5vw,22px);font-weight:900}
    .original-teaching h1 svg{width:clamp(26px,9vw,38px);height:32px;flex:none}
    .original-teaching h1 small{font-size:.72em;white-space:nowrap}
    .original-teaching .teaching-row{border-radius:18px;background:linear-gradient(155deg,#fffaf0,#fff0d6 64%,#ffe4b6);box-shadow:inset 0 1px 2px #fff,0 2px 3px #9f571e44}
    .original-teaching .teaching-copy strong{font-weight:900}
    .original-teaching .teaching-copy span{font-size:clamp(12px,3.6vw,16px);font-weight:600;line-height:1.16}
    .original-teaching nav .nav-arrow{width:clamp(72px,27vw,105px);height:44px}
    .original-teaching nav .nav-arrow svg{width:100%;height:100%;display:block}
    @media(max-height:700px){.screen.original-teaching{border-width:5px;gap:2px}.teaching-stage-band{height:22px}.teaching-stage-band .stage{font-size:14px;padding-block:1px}.original-teaching h1 svg{height:25px}}
  `;
  screen.getRootNode().append(style);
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
      action.append(streetIcon('play','purple'));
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
  navigation(screen,back,next,'Далее',String(teachingPages[kind][3])+'/8');
  const nav=screen.querySelector('nav');
  for(const [button,rect] of [[nav.firstElementChild,[6,437,68,39]],[nav.lastElementChild,[173,437,68,39]]]){
    const skin=original(rect);skin.style.clipPath='inset(5% 3% 5% 3% round 99px)';button.replaceChildren(skin);
  }
}

// Edge extensions are sampled at the artwork's native horizontal scale, not
// enlarged using SVG slice. Adjacent rows match the original exactly.
function mountCoverEdgeFill(screen,original,upper,lower){
  const paint=(canvas,top)=>{
    const {width,height}=canvas.getBoundingClientRect();
    if(!width||height<.5)return;
    const h=Math.max(1,Math.round(height*941/width));
    if(canvas.width===941&&canvas.height===h&&canvas.dataset.painted==='yes')return;
    canvas.width=941;canvas.height=h;
    const ctx=canvas.getContext('2d');
    const n=top?49:100;
    for(let y=0;y<h;y++){
      const d=top?h-1-y:y;
      // Reflect once, with progressively shorter steps. Never tile flowers or paving.
      const offset=Math.min(n-1,Math.floor(n*(1-Math.exp(-d/n))));
      const sy=top?50+offset:1671-offset;
      ctx.drawImage(original,0,sy,941,1,0,y,941,1);
    }
    // Fade distant extensions slightly, never the main art or its joining edge.
    const edge=top?0:h, seam=top?h:0;
    const gradient=ctx.createLinearGradient(0,edge,0,seam);
    gradient.addColorStop(0,top?'rgba(5,16,63,.97)':'rgba(19,12,32,.9)');
    gradient.addColorStop(.48,top?'rgba(5,16,63,.58)':'rgba(19,12,32,.48)');
    gradient.addColorStop(.86,'rgba(0,0,0,0)');
    gradient.addColorStop(1,'rgba(0,0,0,0)');
    ctx.fillStyle=gradient;ctx.fillRect(0,0,941,h);
    canvas.dataset.painted='yes';
  };
  const refresh=()=>{
    if(!screen.isConnected){observer.disconnect();return;}
    paint(upper,true);paint(lower,false);
  };
  const observer=new ResizeObserver(refresh);
  observer.observe(upper);observer.observe(lower);refresh();
  return ()=>observer.disconnect();
}
