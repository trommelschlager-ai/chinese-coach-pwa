'use strict';
const courses={
  1:[
    ['你好','nǐ hǎo','Знакомство','Научись здороваться и представляться.','hsk1-first-v189.html?v=440','你好','Представься и поприветствуй собеседника.'],
    ['代词','dàicí','Местоимения','Научись говорить о себе и других.','hsk1-second-v203.html?v=440','我、你、他、她','Скажи несколько фраз о себе и о другом человеке.'],
    ['数字','shùzì','Числа','Научись считать по-китайски.','hsk1-third-v212.html?v=440','一、二、三、十','Назови число, которое услышишь.'],
    ['星期','xīngqī','Дни недели','Научись называть дни недели.','hsk1-fourth-v214.html?v=440','星期一、星期五、星期天','Скажи, какой сегодня день недели.'],
    ['日期','rìqī','Месяцы и даты','Скажи, какое сегодня число.','hsk1-fifth-v227.html?v=440','月、日、号','Назови сегодняшнюю дату.'],
    ['家人','jiārén','Моя семья','Расскажи о своей семье по-китайски.','hsk1-family-v231.html?v=440','爸爸、妈妈、家人','Расскажи, кто есть в твоей семье.'],
    ['天气','tiānqì','Погода','Научись спрашивать и отвечать о погоде.','hsk1-weather-v231.html?v=440','天气、冷、热、下雨','Спроси, какая сегодня погода.']
  ],
  2:[
    ['自我介绍','zìwǒ jièshào','О себе','Расскажи, как тебя зовут и откуда ты.','hsk2-about-me.html','来自、住在、爱好','Расскажи о себе и своих увлечениях.'],
    ['我的一天','wǒ de yì tiān','Мой день','Говори об утре, работе и привычках.','hsk2-lesson1.html','早上、晚上、每天','Расскажи, как обычно проходит твой день.'],
    ['工作和学习','gōngzuò hé xuéxí','Работа и учёба','Расскажи, где ты работаешь или учишься.','hsk2-lesson3-work-study-preview.html','工作、学习','Расскажи, чем занимаешься.'],
    ['我的爱好','wǒ de àihào','Моё хобби','Расскажи об увлечениях и свободном времени.','hsk2-lesson4-hobby-preview.html','爱好、喜欢','Поговори о том, чем любишь заниматься.'],
    ['朋友与见面','péngyou yǔ jiànmiàn','Друзья и встречи','Приглашай друзей и договаривайся о встрече.','hsk2-lesson5-friends-v2.html?rev=20261121','朋友、见面','Предложи другу встретиться.'],
    ['昨天和我的经历','zuótiān hé wǒ de jīnglì','Вчера и мой опыт','Расскажи о вчерашнем дне и своём опыте.','hsk2-lesson6-yesterday-preview.html?v=4','昨天、经历','Расскажи, что ты делал вчера.'],
    ['我的未来计划','wǒ de wèilái jìhuà','Мои планы на будущее','Поговори о планах на учёбу, работу и поездки.','hsk2-lesson7-future-preview.html?cover=v6&rev=mobile-20261126','明天、计划','Расскажи, что собираешься делать.'],
    ['在商店','zài shāngdiàn','В магазине','Спроси цену и выбери товар по-китайски.','hsk2-lesson8-shop-preview.html?rev=shop8-layout-v4','商店、多少钱','Потренируйся спрашивать цену.'],
    ['健康和身体状况','jiànkāng hé shēntǐ zhuàngkuàng','Здоровье и самочувствие','Расскажи, как себя чувствуешь.','hsk2-lesson9-health-preview.html','健康、身体','Спроси собеседника о самочувствии.'],
    ['恋爱与相处','liàn’ài yǔ xiāngchǔ','Любовь и отношения','Поговори о знакомстве, чувствах и отношениях.','hsk2-lesson10-relationships-preview.html','恋爱、相处','Поговори о том, что важно в отношениях.']
  ]
};
const dir='./assets/panda-go-covers-v1/';
const map={1:'./hsk1-map.html',2:'./hsk2-life-course.html?view=map'};
const $=id=>document.getElementById(id);
const params=new URLSearchParams(location.search), level=params.get('level'), number=Number(params.get('lesson'));
const selected=(level==='1'||level==='2')&&Number.isInteger(number)?courses[level][number-1]:null;
function storage(key){try{return localStorage.getItem(key)}catch{return null}}
function parse(key){try{return JSON.parse(storage(key))}catch{return null}}
function hsk1Done(){const n=Number(storage('pg-hsk1-path-v371')||0);return Number.isInteger(n)?Math.min(7,Math.max(0,n)):0}
function hsk2Done(){
  // Same completion criteria as the main lesson map; mini-lesson progress is separate.
  const early=[
    ['pg-hsk2-about-me-preview-v1','panda-go-hsk2-about-me-v1'],
    ['pg-hsk2-my-day-main-v1','panda-go-hsk2-lesson1-word-flow-review-v1'],
    ['pg-hsk2-lesson3-preview-v1','panda-go-hsk2-lesson3-standard-v1']
  ];
  const later=['hobby-v1','friends-v2','yesterday-lesson6-v1','future-lesson7-v1','shop-lesson8-v1','health-lesson9-v1','relationships-lesson10-v1'];
  return early.filter(([flag,key])=>{
    const done=parse(flag)?.completed;
    if(Array.isArray(done)&&done.includes(0))return true;
    const s=parse(key),q=s?.quiz;
    return Array.isArray(q)&&q.length===5&&q.every(row=>Array.isArray(row)&&row.length===6&&row.every(Boolean))&&
      Array.isArray(s.heardWords)&&new Set(s.heardWords).size===6&&s.grammarDone===true&&s.dayDone===true&&
      new Set([...(Array.isArray(s.mic)?s.mic:[]),...(Array.isArray(s.selfSpoken)?s.selfSpoken:[])]).size===6&&
      Array.isArray(s.chat)&&s.chat.length===3;
  }).length+later.filter(key=>{
    const s=parse('panda-go-hsk2-'+key),q=s?.quiz?.[0];
    return Array.isArray(q)&&q.length===8&&q.every(Boolean)&&s.grammarDone===true&&Array.isArray(s.chat)&&s.chat.length===3;
  }).length;
}
function hsk2EntryTarget(lesson){
  const target=new URL(lesson,location.href);
  const keys=['about-me-v1','lesson1-word-flow-review-v1','lesson3-standard-v1','hobby-v1','friends-v2',
    'yesterday-lesson6-v1','future-lesson7-v1','shop-lesson8-v1','health-lesson9-v1','relationships-lesson10-v1'];
  const resume=parse('panda-go-hsk2-'+keys[number-1])?.step;
  // This entry page is already the cover. Keep the saved step, or open words.
  if(!Number.isInteger(resume)||resume<2||resume>8)target.searchParams.set('step','2');
  return target;
}
function renderFinalHsk2(){
  if(level!=='2'||number<2||!selected||typeof window.PandaGoJadeCover!=='function')return false;
  const [, ,title, ,lesson]=selected;
  const scenes=['about','day','work','hobby','friends','yesterday','future','shop','health','relationships'];
  const target=hsk2EntryTarget(lesson);
  const existing=document.querySelector('#panda-hsk2-final-entry .pg-go-final-cover');
  if(existing){existing.querySelector('.cta').href=target;return true;}
  const entry=document.createElement('main');
  entry.id='panda-hsk2-final-entry';
  entry.innerHTML=window.PandaGoJadeCover({number,title,scene:scenes[number-1],completed:[]});
  const layout=entry.querySelector('.pg-go-final-cover');
  if(!layout)return false;
  const button=layout.querySelector('button.cta');
  const start=document.createElement('a');
  start.className='cta';start.href=target;start.textContent=button.textContent;
  button.replaceWith(start);
  document.title='Panda Go · HSK 2 · '+title;
  document.body.classList.add('panda-hsk2-final-entry-page');
  const style=document.createElement('style');
  style.textContent='body.panda-hsk2-final-entry-page{margin:0;background:#f7f0fb} #panda-hsk2-final-entry{width:100%;max-width:none;margin:0;padding:0;background:#f7f0fb;display:grid;place-items:start center} #panda-hsk2-final-entry a.cta{text-decoration:none;width:100%;color:#fff} #panda-hsk2-final-entry .back{text-decoration:none} #panda-hsk2-final-entry .brand{display:block!important;text-align:left!important;color:#160852!important;gap:0!important} #panda-hsk2-final-entry .brand b{display:flex!important} #panda-hsk2-final-entry .brand small{display:block!important;margin-top:.45svh!important} #panda-hsk2-final-entry .pg-go-final-cover :is(h1,h2,p,.brand b,.brand small,.steps){font-family:system-ui,sans-serif!important;color:#160852!important} #panda-hsk2-final-entry .title{border:0!important;background:none!important;box-shadow:none!important} #panda-hsk2-final-entry .art{border-radius:0!important;border:0!important;box-shadow:none!important}';
  document.head.append(style);
  $('cover').hidden=true;$('unavailable').hidden=true;
  $('cover').after(entry);
  return true;
}
function render(){
  if(renderFinalHsk2())return;
  if(level==='1'&&number===1&&$('go-first-approved'))return;
  const locked=selected&&level==='1'&&number>hsk1Done()+1;
  const second=$('go-second-approved');
  const more=level==='1'&&!locked&&number>=3&&number<=7?$('go-cover-'+number):null;
  for(const screen of document.querySelectorAll('[data-cover-lesson]'))screen.hidden=screen!==more;
  const useSecond=!!second&&level==='1'&&number===2&&!locked;
  if(second)second.hidden=!useSecond;
  if(level==='1'&&number>=2&&number<=7)document.body.classList.toggle('go-first',useSecond||!!more);
  document.body.classList.toggle('go-more',!!more);
  $('cover').hidden=!selected||locked||useSecond||!!more;
  $('unavailable').hidden=!!selected&&!locked;
  if(useSecond){document.title='Panda Go · HSK 1 · Местоимения';return;}
  if(more){document.title='Panda Go · HSK 1 · '+more.querySelector('h1').textContent;return;}
  if(!selected||locked){
    $('unavailable-back').href=map[level]||'./panda-go-levels.html';
    if(locked){$('unavailable-title').textContent='Урок пока закрыт';$('unavailable-text').textContent='Сначала заверши урок '+(number-1)+'.'}
    return;
  }
  const [zh,py,title,desc,lesson,sample,speech]=selected;
  document.title='Panda Go · HSK '+level+' · '+title;
  $('back').href=$('level').href=map[level];$('level').textContent='HSK '+level+' ▾';
  $('hanzi').textContent=zh;$('pinyin').textContent=py;$('name').textContent=title;
  $('description').textContent=desc;
  const art=dir+level+'-'+number+'.webp';
  if($('art').getAttribute('src')!==art)$('art').src=art;
  $('art').alt='Иллюстрация к уроку «'+title+'»';
  const target=new URL(lesson,location.href);
  if(level==='1'&&number>=3)target.searchParams.set('from','go-cover');
  if(level==='2')target.href=hsk2EntryTarget(lesson).href;
  $('start').href=target;
  if(!$('tiles').children.length){
    const info=[
      ['Слова','book-open','Примеры слов по теме: '+sample+'.'],
      ['Правило','layers','Посмотри, как устроены фразы по теме «'+title+'».'],
      ['Речь','mic',speech],
      ['Тест','clipboard-check','Проверь, понял ли ты слова и фразы этого урока.'],
      ['Диалог','messages-square','Попробуй применить изученное в коротком разговоре.']
    ];
    for(const [label,icon,copy] of info){
      const btn=document.createElement('button'),img=document.createElement('img');
      btn.type='button';btn.className='tile';img.src=dir+icon+'.svg';img.alt='';
      btn.append(img,label);
      btn.setAttribute('aria-haspopup','dialog');
      btn.addEventListener('click',()=>{$('section-name').textContent=label;$('section-copy').textContent=copy;$('section').showModal()});
      $('tiles').append(btn);
    }
  }
  const p=Math.round(100*(level==='1'?hsk1Done():hsk2Done())/courses[level].length);
  $('progress').value=p;$('percent').textContent=p+'%';
}
render();
addEventListener('pageshow',render);
addEventListener('storage',render);
