(()=>{
'use strict';
const text=e=>e?.textContent.trim().replace(/\s+/g,' ')||'';
const visible=e=>!!e&&!e.closest('[hidden]')&&e.getClientRects().length>0;
const stages1=[[],['Первые слова и приветствия','Четыре тона','Чтение и письмо','Аудирование и практика'],['Местоимения и профессии','Вопросы с 吗','Аудирование и произношение','Диалог и проверка'],['Числа и счёт','Аудирование','Письмо и составление фраз','Проверка'],['Дни недели и аудирование','Слова о времени и календарь','Письмо и диалог','Составление фраз и проверка'],['Месяцы и даты','Аудирование и составление фраз','Устная практика и проверка'],['Слова о семье','Аудирование и составление фраз','Устная практика и проверка'],['Слова о погоде','Аудирование и составление фраз','Устная практика и проверка']];
const leads1=['','Начни говорить по-китайски с первых фраз.','Научись говорить о себе и о других.','Потренируй числа в простых ситуациях.','Поговори о том, в какой день что происходит.','Научись называть даты по-китайски.','Расскажи о своей семье.','Научись говорить о погоде.'];
const leads2=['','Расскажи о себе и откуда ты.','Опиши свой обычный день.','Расскажи о работе или учёбе.','Поговори о том, чем любишь заниматься.','Договорись с другом о встрече.','Расскажи о вчерашнем дне и своём опыте.','Поговори о своих будущих планах.','Потренируй разговор с продавцом.','Расскажи о том, как себя чувствуешь.','Поговори о знакомстве и отношениях.'];
window.PandaUnifiedGo=cfg=>{
 const one=[...document.querySelectorAll('.go-first-page[data-cover-standard]')].find(visible);
 const two=[...document.querySelectorAll('.pg-go-final-cover[data-cover-lesson]')].find(visible);
 const node=one||two;if(!node)return null;
 const Q=s=>node.querySelector(s),number=one?Number(node.dataset.coverLesson||(node.id==='go-first-approved'?1:node.id==='go-second-approved'?2:0)):Number(node.dataset.coverLesson);
 if(number!==cfg.number)return null;
 const level=one?1:2,start=Q(one?'a.gf-start[href]':'button.cta,a.cta[href]'),back=Q(one?'a.gf-back[href]':'.head a.back[href]'),title=text(Q(one?'.gf-title h1':'.title h1')),art=Q(one?'.gf-art-frame img.gf-art':'.art img'),src=art?.src;
 if(!title||!src||!visible(start)||start.disabled||start.getAttribute('aria-disabled')==='true'||(!one&&start.tagName==='BUTTON'&&typeof start.onclick!=='function'))return null;
 const chip=one?'.gf-cn-chip':'.chip', count=text(Q(one?'.gf-count':'.steps')).match(/(\d+)\s*(?:\/|из)\s*(\d+)/);
 const progress=count&&+count[2]>0?Math.min(100,+count[1]*100/+count[2]):undefined;
 const bullets=[...node.querySelectorAll(one?'.gf-plan li span':'.summary li span')].map(text).filter(Boolean).slice(0,4);
 const tips=one?[...node.querySelectorAll('.gf-examples button[data-clip]')].map(control=>({label:[...control.children].map(text).filter(Boolean).join(' · '),control})):[];
 if(one){const writing=Q('.gf-head a[aria-label=\"Тренажёр письма\"]');if(writing)tips.push({label:'Тренажёр письма',control:writing});const greeting=Q('.gf-head button[data-clip]');if(greeting)tips.push({label:greeting.getAttribute('aria-label')||'Прослушать образец',control:greeting});}
 const names=one?[...stages1[number],...(Q('.gf-call-note')?['Разговор с Panda AI (по желанию)']:[]),'Итоги']:['Слова','Грамматика','Аудирование','Произношение','Практика','Звонок','Результаты'];
 return {node,level,number,title,hanzi:text(Q(chip+' [lang="zh-Hans"]')),pinyin:text(Q(chip+' [lang="zh-Latn"]')),src,alt:art.alt,focus:getComputedStyle(art).objectPosition,avatar:Q(one?'.gf-brand img':'.head .brand img')?.src,progress,lead:(one?leads1:leads2)[number],bullets,tips,stages:names.map(label=>({label})),start,back};
};
})();
(()=>{
'use strict';
const norm=s=>(s||'').replace(/\s+/g,' ').trim();
const txt=(el,s)=>norm(el.querySelector(s)?.textContent);
const direct=e=>norm(Array.from(e?.childNodes||[]).filter(n=>n.nodeType===3).map(n=>n.textContent).join(' '))||norm(e?.textContent);
const shown=e=>e.getClientRects().length&&!e.closest('[hidden]');
const copy=[
[],
[
 ['Начни разговор по-китайски.','Поприветствуешь собеседника.','Спросишь, как дела.','Ответишь живой фразой.','Потренируешься в диалоге.'],
 ['Познакомься и обменяйся контактами.','Представишься.','Спросишь, как зовут собеседника.','Предложишь связаться позже.','Потренируешь диалог.'],
 ['Сделай речь естественнее.','Узнаешь разговорные частицы.','Смягчишь вопрос.','Предложишь пойти вместе.','Отработаешь короткие ответы.'],
 ['Закажи еду и обсуди вкус.','Выучишь фразы о еде.','Закажешь лапшу.','Спросишь цену.','Поговоришь с Пандой.'],
 ['Спроси дорогу и объясни маршрут.','Узнаешь, где метро.','Поймёшь указания.','Объяснишь, куда идти.','Потренируешь диалог.'],
 ['Расскажи про работу и дела.','Спросишь, чем человек занят.','Скажешь, где работаешь.','Объяснишь, когда освободишься.','Потренируешь разговор.'],
 ['Пригласи друга и договорись о встрече.','Спросишь, есть ли время.','Предложишь встретиться.','Договоришься о времени.','Потренируешь диалог.']
],
[
 ['Поддержи живой разговор о делах.','Спросишь, как дела в последнее время.','Расскажешь, чем занят.','Ответишь естественной фразой.','Потренируешь разговор.'],
 ['Поговори о личном, не раскрывая лишнего.','Спросишь о возрасте и годе рождения.','Ответишь на личный вопрос.','Вежливо откажешься отвечать.','Потренируешь разговор.'],
 ['От коротких фраз к рассказу о себе и своём дне.','Разберёшь 5 разговорных конструкций.','Послушаешь и соберёшь фразы.','Ответишь Панде своей фразой.','Пройдёшь челлендж и итоговый тест.'],
 ['Предложи совместные планы на выходные.','Пригласишь собеседника.','Узнаешь, как употреблять 咱们.','Ответишь на приглашение.','Потренируешь диалог.'],
 ['Договорись о месте и времени встречи.','Спросишь, где встретиться.','Предложишь место.','Уточнишь детали.','Отработаешь диалог.'],
 ['Расскажи, что делал вчера.','Спросишь про вчерашний день.','Расскажешь о своих делах.','Потренируешь разговорные ответы.','Отработаешь произношение.'],
 ['Поговори о планах, даже если они меняются.','Спросишь о планах на завтра.','Расскажешь, что собираешься делать.','Скажешь, от чего зависит план.','Предложишь перенести встречу.'],
 ['Освой живые реакции и заимствования.','Обсудишь вечеринку и еду.','Отреагируешь на смешное видео.','Подбодришь собеседника.','Потренируешь разговорные ответы.'],
 ['Расскажи о самочувствии и перенеси встречу.','Спросишь, что случилось.','Объяснишь, что плохо спал.','Пожелаешь отдохнуть.','Предложишь встретиться позже.'],
 ['Поговори о сообщениях и голосовых.','Уточнишь, прочитали ли сообщение.','Предложишь отправить голосовое.','Скажешь, удобно ли говорить.','Объяснишь, когда сможешь ответить.']
]];
window.PandaUnifiedStreet=({level,number})=>{
 const one=level===1,node=[...document.querySelectorAll(one?'.psc-cover':'.pc-cover')].find(shown);
 if(!node)return null;
 const Q=s=>node.querySelector(s),image=Q(one?'.psc-hero img,.psc4-hero img':'.pc-illustration img'),start=Q(one?'.psc-start[data-start]':'.pc-start');
 if(!image?.src||!start)return null;
 const title=one?direct(Q('#psc-title')).replace(/^Урок\s+\d+\s*[·:—-]\s*/,''):txt(node,'.pc-ru');
 const hanzi=txt(node,one?'.psc-chinese strong,.psc-go-chip b,.psc4-zh span':'.pc-zh'),pinyin=txt(node,one?'.psc-chinese span,.psc-go-chip span,.psc4-zh small':'.pc-py');
 const bulletEls=[...node.querySelectorAll('.psc4-summary li')].map(e=>norm(e.textContent)).filter(Boolean);
 const outcomes=copy[level][number-1], list=[...node.querySelectorAll(one?'.psc-section[data-stage-jump]':'.pc-tile')];
 const stages=list.map(control=>({control,icon:one?({phrase:'💬',dialogue:'🗣️',listen:'🎧',tone:'🎙️',grammar:'📖',build:'🧩',ai:'🐼',finish:'📋'})[control.dataset.stageJump]:undefined,label:norm(control.getAttribute('aria-label')||(one?direct(control):control.textContent)).replace(/^\d{2}\s*/, '')})).filter(x=>x.label);
 const val=parseFloat(node.style.getPropertyValue('--pc-progress'));
 return {node,level,number,title,hanzi,pinyin,src:image.currentSrc||image.src,alt:image.alt,focus:node.style.getPropertyValue('--pc-focus').trim()||getComputedStyle(image).objectPosition,avatar:Q('.pc-home img')?.src,progress:Number.isFinite(val)?val:undefined,lead:outcomes[0],bullets:bulletEls.length?bulletEls:outcomes.slice(1),stages,start,back:Q('.psc4-back,.psc-go-head a,.psc-map,.pc-home')};
};
})();
(()=>{
'use strict';
const source=document.currentScript?.src;
if(!source||window.__pandaLessonCoverR1)return;
const u=new URL(location.href),name=u.pathname.split('/').filter(Boolean).at(-1)||'',dir=u.pathname.split('/').filter(Boolean).at(-2)||'';
const q=u.searchParams,sm=name.match(/^panda-street-slang-lesson([1-7])-preview\.html$/),sh=(name==='index.html'?dir:name).match(/^street-hsk2-lesson(10|[1-9])-preview$/);
const cfg=sm?{type:'street',level:1,number:+sm[1]}:sh?{type:'street',level:2,number:+sh[1]}:
 name==='panda-street-hsk2-lesson2.html'?{type:'street',level:2,number:2}:
 name==='panda-go-lesson-cover.html'&&q.get('level')==='1'?{type:'go',level:1,number:+q.get('lesson')}:
 name==='panda-go-hsk2-about.html'?{type:'go',level:2,number:1}:
 name==='panda-go-hsk2-lesson.html'?{type:'go',level:2,number:+q.get('lesson')}:null;
if(!cfg||cfg.number<1||cfg.number>(cfg.level===1?7:10))return;
window.__pandaLessonCoverR1=true;
const url=p=>new URL(p,source).href;
const style=document.createElement('style');
style.textContent=`
.puc-r1-original{visibility:hidden!important;pointer-events:none!important}
body.puc-r1-show{overflow:hidden!important}
.puc-r1{position:fixed!important;inset:0!important;z-index:2147483000;display:flex;justify-content:center;overflow-y:auto;overflow-x:hidden;background:#faeaf6;color:#442047;font:16px/1.2 system-ui,sans-serif;text-align:left;overscroll-behavior:contain}
.puc-r1[data-theme=go]{background:#f5ebfa;color:#38205d}
.puc-r1 *{box-sizing:border-box}
.puc-r1 button,.puc-r1 a{font:inherit;cursor:pointer;color:inherit}
.puc-r1 :is(button,a,summary):focus-visible{outline:3px solid #7227a2;outline-offset:2px}
.puc-r1-main{width:min(100%,540px);min-height:100%;height:max-content;margin:auto;display:grid;grid-template-rows:auto auto minmax(80px,1fr) auto auto;padding:8px 6px max(11px,env(safe-area-inset-bottom));gap:7px;min-height:100dvh}
.puc-r1-head{display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:7px;padding:2px 8px}
.puc-r1-back{border:1px solid #e9bddd;background:#fff5fc;border-radius:50%;width:38px;height:38px;display:grid;place-items:center;text-decoration:none;font-size:25px!important}
.puc-r1-brand{display:flex;align-items:center;gap:6px;min-width:0;font-weight:900;font-size:clamp(16px,4.5vw,21px)}
.puc-r1-brand img{width:30px;height:30px;object-fit:contain;border-radius:9px}
.puc-r1-brand small{font-size:11px;font-weight:650;display:block}
.puc-r1-number{border-radius:18px;background:#fff0fa;box-shadow:0 2px 6px #b45d973c;padding:5px 9px;font-size:13px;font-weight:850;white-space:nowrap}
.puc-r1-meter{grid-column:1/-1;background:#e5c6e5;border-radius:20px;height:6px;overflow:hidden}
.puc-r1-meter>i{display:block;height:100%;background:linear-gradient(#ff7ecf,#e31093);border-radius:20px}
.puc-r1-topic{text-align:center;padding:2px 6px;font-weight:800}
.puc-r1-kicker{display:inline-block;padding:3px 13px;border-radius:30px;background:linear-gradient(#fe77c7,#e51c95);color:#fff;font-size:clamp(11px,3.1vw,15px);font-weight:900;margin-bottom:4px}
.puc-r1-topic h1{font-size:clamp(22px,6.3vw,36px);line-height:1.06;margin:0 0 2px;color:inherit;font-weight:850}
.puc-r1-py{font-size:clamp(12px,3.6vw,17px);color:#70476c;margin:0}
.puc-r1-ru{font-size:clamp(16px,4.8vw,24px);margin:2px 0 0}
.puc-r1-art{min-height:80px;height:clamp(110px,calc(100dvh - 471px),335px);margin:0 -6px -10px;overflow:hidden;position:relative}
.puc-r1-art img{display:block;width:100%;height:100%;object-fit:cover;margin:0;-webkit-mask-image:linear-gradient(to bottom,transparent 0,#000 16px,#000 91%,transparent 100%);mask-image:linear-gradient(to bottom,transparent 0,#000 16px,#000 91%,transparent 100%)}
.puc-r1-art::after{content:'';position:absolute;inset:0;pointer-events:none;-webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px);-webkit-mask-image:linear-gradient(to bottom,#000 0,transparent 18px,transparent calc(100% - 22px),#000 100%);mask-image:linear-gradient(to bottom,#000 0,transparent 18px,transparent calc(100% - 22px),#000 100%)}
.puc-r1-core{position:relative;align-self:start}
.puc-r1-summary{padding:11px 12px;background:#fff;border-radius:18px;box-shadow:0 9px 16px #df4e9b42,0 2px 5px #f17fb05c}
.puc-r1-summary h2{margin:0 0 5px;font-size:clamp(15px,4.6vw,21px);color:inherit;font-weight:850}
.puc-r1-summary p{font-size:clamp(12px,3.8vw,17px);margin:0 0 6px;color:#6a4b6e}
.puc-r1-summary ul{padding:0;margin:0;list-style:none;display:grid;gap:3px}
.puc-r1-summary li{display:grid;grid-template-columns:15px 1fr;gap:5px;align-items:start;font-size:clamp(12px,4vw,17px);line-height:1.18}
.puc-r1-summary li:before{content:'✓';border-radius:50%;background:#973fcb;color:#fff;font-size:11px;font-weight:900;width:15px;height:15px;display:grid;place-items:center}
.puc-r1-details{margin:6px 0 0;padding:0;border:0;box-shadow:none;background:none;border-radius:0}
.puc-r1-details>summary{list-style:none;min-height:44px;display:grid;place-items:center;font-size:clamp(17px,5vw,22px);font-weight:800;color:#693888;cursor:pointer}
.puc-r1-details>summary::-webkit-details-marker{display:none}
.puc-r1-details>summary span{display:inline-flex;align-items:center;gap:10px}
.puc-r1-details>summary span::after{content:'';box-sizing:border-box;display:block;width:11px;height:11px;border-right:3px solid currentColor;border-bottom:3px solid currentColor;transform:translateY(-2px) rotate(45deg)}
.puc-r1-details[open]>summary span::after{transform:translateY(2px) rotate(225deg)}
.puc-r1-core:has(.puc-r1-details[open]) .puc-r1-summary{display:none}
.puc-r1-stages{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px}
.puc-r1-stage{border:1px solid #f0cbe5;background:linear-gradient(#fff9fd,#f8e7f7);border-radius:13px;min-height:44px;padding:5px 6px;display:flex;align-items:center;gap:5px;text-align:left;box-shadow:0 2px 4px #88547731;text-decoration:none;font-weight:750!important;font-size:clamp(11px,3.6vw,15px)!important;overflow-wrap:anywhere}
.puc-r1-stage i{font-style:normal;font-size:16px}
.puc-r1-detail-hint{margin:4px 0 7px;text-align:center;font-size:12px;color:#6a4b6e}
.puc-r1-tip{margin:0 0 3px}
.puc-r1:has(.puc-r1-details[open]) .puc-r1-art{height:clamp(65px,calc(100dvh - 535px),230px)}
.puc-r1-extra{margin:0;padding:0;border:0;box-shadow:none;background:none}.puc-r1-extra summary{display:grid;place-items:center;min-height:38px;color:#693888;font-size:13px;font-weight:750;cursor:pointer}
.puc-r1-start{align-self:end;border-radius:25px;min-height:47px;width:100%;background:linear-gradient(#ff89d3,#ef279c 70%,#e21589);color:white!important;border:1px solid #f28cc7;box-shadow:0 3px 7px #c1308740,inset 0 1px 3px #fff9;display:grid;place-items:center;font-weight:900!important;font-size:clamp(18px,5.6vw,24px)!important;text-decoration:none}
@media(max-height:690px){.puc-r1-main{gap:5px;padding-top:4px}.puc-r1-head{padding-block:0}.puc-r1-summary{padding:8px 10px}.puc-r1-details{margin-top:2px}.puc-r1-art{height:clamp(91px,calc(100dvh - 437px),228px)}}
@media(max-width:350px) and (max-height:610px){.puc-r1-summary li{font-size:12px}.puc-r1-summary p{font-size:12px}.puc-r1-art{height:clamp(80px,calc(100dvh - 458px),150px)}}
.puc-r1-main:not(:has(.puc-r1-details[open])){grid-template-rows:auto auto auto auto minmax(47px,1fr)}
.puc-r1-topic h1{font-size:clamp(24px,7.8vw,40px)}
.puc-r1-py{font-size:clamp(13px,4vw,19px)}
.puc-r1-ru{font-size:clamp(17px,5.1vw,25px)}
.puc-r1-kicker{font-size:clamp(12px,3.4vw,16px)}
.puc-r1-main:not(:has(.puc-r1-details[open])) .puc-r1-art{height:clamp(85px,calc(100dvh - 530px),300px);margin-bottom:-12px}
@media(max-height:690px){.puc-r1-main:not(:has(.puc-r1-details[open])) .puc-r1-art{height:clamp(80px,calc(100dvh - 455px),205px);margin-bottom:-10px}}
@media(max-width:350px) and (max-height:610px){.puc-r1-main:not(:has(.puc-r1-details[open])) .puc-r1-art{height:clamp(80px,calc(100dvh - 470px),135px)}}

/* On portrait phones the flexible row belongs to the illustration, not the footer. */
@media (max-width:620px) and (min-height:480px){
  .puc-r1[data-fit-static] .puc-r1-main:not(:has(.puc-r1-details[open])){
    height:100dvh;
    grid-template-rows:auto auto minmax(65px,1fr) auto auto;
  }
  .puc-r1[data-fit-static] .puc-r1-main:not(:has(.puc-r1-details[open])) .puc-r1-art{
    height:auto;min-height:0;align-self:stretch;
  }
  .puc-r1[data-fit-static] .puc-r1-art>img{
    position:absolute;inset:0;object-position:var(--puc-art-x,50%) var(--puc-art-y,0%)!important;
    -webkit-mask-image:linear-gradient(to bottom,transparent 0,#000 8px,#000 92%,transparent 100%);
    mask-image:linear-gradient(to bottom,transparent 0,#000 8px,#000 92%,transparent 100%);
  }
  .puc-r1[data-fit-static] .puc-r1-art::after{display:none}
}
`;
const dom=(t,c,txt)=>{const e=document.createElement(t);if(c)e.className=c;if(txt!=null)e.textContent=txt;return e;};
let view=null,native=null,queued=false;
const clear=()=>{if(native)native.classList.remove('puc-r1-original');view?.remove();view=native=null;document.body.classList.remove('puc-r1-show');};
const proxy=(control,cls,label,icon)=>{
 const e=dom(control?.tagName==='A'?'a':control?'button':'span',cls);
 if(e.tagName==='A')e.href=control.href;if(e.tagName==='BUTTON'){e.type='button';e.disabled=!!control.disabled;}
 if(icon){const i=dom('i',null,icon);i.setAttribute('aria-hidden','true');e.append(i);}e.append(dom('span',null,label));
 if(control)e.addEventListener('click',ev=>{if(e.tagName==='A'&&(ev.metaKey||ev.ctrlKey||ev.shiftKey||ev.altKey))return;ev.preventDefault();if(control.isConnected)control.click();schedule();});
 return e;
};
const art=(src,alt)=>{const i=dom('img');i.src=src;i.alt=alt||'';return i;};
const streetDayDescriptions={
 2:'Задавай личные вопросы и учись вежливо отвечать.',
 3:'Собирай живые фразы из разговорных конструкций.',
 4:'Расскажи о своих увлечениях и пригласи друга на выходных.',
 5:'Договорись с другом, где и во сколько встретиться.',
 6:'Расскажи, чем занимался вчера.',
 7:'Спроси о завтрашних планах и расскажи о своих.',
 8:'Потренируй разговорные реакции и заимствованные слова.',
 9:'Спроси, что случилось, и расскажи о самочувствии.',
 10:'Спроси, увидел ли собеседник сообщение, и ответь ему.'
};
const streetDayCard=a=>{
 const beginner=a.level===1;
 const p=dom('div','puc-r1 ss2-wrap');if(beginner)p.dataset.level='1';p.dataset.theme='street';p.dataset.lesson=String(a.number);p.setAttribute('aria-label','Обложка урока Panda Street');
 const page=dom('div','ss2-page');p.append(page);
 const head=dom('header','ss2-header');
 const back=a.back?proxy(a.back,'ss2-back','‹'):dom('a','ss2-back','‹');
 if(!a.back)back.href=url(beginner?'../panda-street-hsk1-map.html':'../panda-street-hsk2-course.html?view=map');
 back.setAttribute('aria-label','К списку уроков');
 const brand=dom('span',null,'Panda ');brand.append(dom('em',null,'Street'),document.createTextNode(' · HSK '+a.level+' · Урок '+a.number));
 head.append(back,brand);
 const artPath='./street-hsk'+a.level+'-day-v1/lesson-'+a.number;
 const sceneVersion=beginner?0:[4,8].includes(a.number)?4:a.number===9?2:0;
 const illustration=dom('figure','ss2-art'),photo=art(url(artPath+(sceneVersion?'-scene-v'+sceneVersion:'')+'.webp'),a.alt||'Панда Стрит');
 const fallbacks=[...(sceneVersion===4?[url(artPath+'-scene-v3.webp'),url(artPath+'-scene-v2.webp')]:[]),...(sceneVersion?[url(artPath+'.webp')]:[]),a.src];
 if(!beginner&&[3,10].includes(a.number))p.classList.add('ss2-clear-portrait');
 if(a.number===10){
  photo.addEventListener('load',()=>illustration.style.setProperty('--ss2-fill','url('+JSON.stringify(photo.currentSrc||photo.src)+')'));
 }
 photo.fetchPriority='high';photo.addEventListener('error',()=>{const next=fallbacks.shift();if(next)photo.src=next;});illustration.append(photo);
 const copy=dom('section','ss2-copy');
 if(a.hanzi){const zh=dom('p','ss2-cn'+(a.hanzi.length>=8?' ss2-cn-long':''),a.hanzi);zh.lang='zh-Hans';copy.append(zh);}
 if(a.pinyin){const py=dom('p','ss2-py',a.pinyin);py.lang='zh-Latn';copy.append(py);}
 const title=dom('h1',null,a.title||a.hanzi);title.id='ss2-title';copy.append(title,dom('p','ss2-desc',(!beginner&&streetDayDescriptions[a.number])||a.lead));
 if(a.stages?.length){
  const d=dom('details'), list=dom('div','ss2-stages');list.setAttribute('aria-label','Этапы урока');d.append(dom('summary',null,'Все этапы урока'),list);
  for(const s of a.stages)list.append(proxy(s.control,'ss2-stage',s.label));
  copy.append(d);
 }
 const footer=dom('div','ss2-footer');
 const label=/продолжить/i.test(a.start.textContent||a.start.getAttribute('aria-label')||'')?'Продолжить урок →':'Начать урок →';
 footer.append(proxy(a.start,'ss2-start',label));
 page.append(head,illustration,copy,footer);return p;
};
const card=a=>{
 if(cfg.type==='street'&&a.number>1)return streetDayCard(a);
 const p=dom('div','puc-r1');p.dataset.theme=cfg.type;p.dataset.lesson=String(a.number);
 const main=dom('main','puc-r1-main');p.append(main);
 const head=dom('header','puc-r1-head');
 const dest=cfg.type==='go'?(a.level===1?'../hsk1-map.html':'../hsk2-life-course.html?view=map'):(a.level===1?'../panda-street-hsk1-map.html':'../panda-street-hsk2-course.html?view=map');
 const back=a.back?proxy(a.back,'puc-r1-back','‹'):dom('a','puc-r1-back','‹');if(!a.back)back.href=url(dest);back.setAttribute('aria-label','К списку уроков');
 const brand=dom('div','puc-r1-brand'), name=dom('div',null,cfg.type==='go'?'Panda Go':'Panda Street');name.append(dom('small',null,'HSK '+a.level));brand.append(art(a.avatar||url('../assets/panda-go-covers-v1/avatar.webp'),''),name);
 const m=dom('div','puc-r1-meter'),fill=dom('i');fill.style.width=Math.max(3,Math.min(100,+a.progress||4))+'%';m.append(fill);m.setAttribute('aria-hidden','true');
 head.append(back,brand,dom('span','puc-r1-number','Урок '+a.number),m);main.append(head);
 const topic=dom('section','puc-r1-topic');topic.append(dom('span','puc-r1-kicker',cfg.type==='go'?'КИТАЙСКИЙ ПО ШАГАМ':'РАЗГОВОРНЫЙ КИТАЙСКИЙ'));
 const title=dom('h1',null,a.hanzi||a.title);if(a.hanzi)title.lang='zh-Hans';topic.append(title);if(a.pinyin){const py=dom('p','puc-r1-py',a.pinyin);py.lang='zh-Latn';topic.append(py);}if(a.hanzi&&a.title)topic.append(dom('p','puc-r1-ru',a.title));
 const pic=dom('figure','puc-r1-art');const img=art(a.src,a.alt||'Иллюстрация урока');if(a.focus)img.style.objectPosition=a.focus;if(cfg.type==='street'&&cfg.level===1&&a.number===1)img.style.objectPosition='50% 36%';if(!(cfg.type==='go'&&a.level===2&&a.number===1))p.dataset.fitStatic='';
 const [fx,fy]=img.style.objectPosition.trim().split(/\s+/);
 if(/^\d+(?:\.\d+)?%$/.test(fx))pic.style.setProperty('--puc-art-x',fx);
 if(cfg.type==='street'){
  if(/^\d+(?:\.\d+)?%$/.test(fy))pic.style.setProperty('--puc-art-y',fy);
  const streetX=cfg.level===1?({2:'25%',3:'36%',4:'28%',5:'25%',6:'42%',7:'38%'})[a.number]:a.number===1?'29%':null;
  if(streetX)pic.style.setProperty('--puc-art-x',streetX);
 }
 if(cfg.type==='go'&&cfg.level===1&&[3,4].includes(a.number))pic.style.setProperty('--puc-art-x','35%');
 pic.append(img);
 const contents=dom('div','puc-r1-core'), summary=dom('section','puc-r1-summary'); summary.append(dom('h2',null,'Краткое содержание урока'));
 if(a.lead)summary.append(dom('p',null,a.lead));const list=dom('ul');for(const b of a.bullets||[])list.append(dom('li',null,b));summary.append(list);contents.append(summary);
 const d=dom('details','puc-r1-details'), toggle=dom('summary');toggle.append(dom('span',null,'Все этапы урока'));d.append(toggle);
 const stages=dom('nav','puc-r1-stages');stages.setAttribute('aria-label','Этапы урока');
 for(const [j,s] of (a.stages||[]).entries())stages.append(proxy(s.control,'puc-r1-stage',s.label,s.icon||['📖','💬','🎧','🎙️','🐼','🧩','🏆','📋'][j%8]));
 if((a.stages||[]).some(x=>!x.control))d.append(dom('p','puc-r1-detail-hint','Этапы открываются по ходу урока.'));
 d.append(stages);
 if(a.tips?.length){const extra=dom('details','puc-r1-extra');extra.append(dom('summary',null,'Послушать примеры из урока'));const tips=dom('div','puc-r1-stages puc-r1-tip');for(const t of a.tips)tips.append(proxy(t.control,'puc-r1-stage',t.label,'🔊'));extra.append(tips);d.append(extra);}
 if(a.stages?.length||a.tips?.length)contents.append(d);
 const start=proxy(a.start,'puc-r1-start',/продолжить/i.test(a.start.textContent||a.start.getAttribute('aria-label')||'')?'Продолжить урок →':'Начать урок →');
 main.append(topic,pic,contents,start);return p;
};
function sync(){
 queued=false;
 const fn=cfg.type==='go'?window.PandaUnifiedGo:window.PandaUnifiedStreet;
 const a=typeof fn==='function'?fn(cfg):null;
 if(!a?.node||!a?.start||!a.src||!a.bullets?.length){if(view)clear();return;}
 if(native===a.node&&view?.isConnected)return;
 if(view)clear();
 view=card(a);native=a.node;document.body.append(view);native.classList.add('puc-r1-original');document.body.classList.add('puc-r1-show');
}
function schedule(){if(!queued){queued=true;requestAnimationFrame(sync);}}
if(cfg.type==='street'&&cfg.number>1)style.textContent+=".app[data-step=\"0\"]:has(.ss2-wrap)>:is(header,.bar,footer),.app[data-step=\"0\"]:has(.ss2-wrap) :is(#pg5-kicker,#pg5-title,#pg5-subtitle){visibility:hidden}\n.ss2-wrap{position:fixed!important;inset:0!important;z-index:2147483000;display:flex;justify-content:center;overflow:auto;text-align:center;background:#131a35;color:#f5f9ff;font:16px/1.3 system-ui,sans-serif;overscroll-behavior:contain}\n.ss2-wrap *{box-sizing:border-box}\n.ss2-page{position:relative;width:min(100%,480px);height:100dvh;min-height:440px;display:grid;grid-template-rows:minmax(0,1fr) auto auto;background:linear-gradient(#637a9c,#31476f 52%,#1b294b 67%,#131a35 92%)}\n.ss2-header{position:absolute;z-index:2;top:max(11px,env(safe-area-inset-top));left:13px;right:13px;display:grid;grid-template-columns:44px minmax(0,1fr) 44px;align-items:center;color:#112942;font-size:clamp(12px,4.1vw,17px);font-weight:800}\n.ss2-header>span{justify-self:center;padding:6px 10px;border-radius:99px;background:#fff1dfeb;white-space:nowrap}\n.ss2-header em{color:#824a19;font-style:normal}\n.ss2-wrap .ss2-back{display:grid;place-items:center;background:#ffffffdc;border:1px solid #fff;border-radius:50%;width:44px;height:44px;color:#17324e;text-decoration:none}\n.ss2-wrap .ss2-art{margin:0;display:grid;width:100%;height:100%;min-height:0;overflow:hidden;mask-image:linear-gradient(#000 84%,transparent)}\n.ss2-wrap .ss2-art img{display:block;width:100%;height:100%;min-height:0;object-fit:cover;object-position:50% 55%}\n.ss2-copy{z-index:1;width:100%;padding:2px clamp(14px,5vw,26px) 0}\n.ss2-wrap .ss2-cn{font-size:clamp(1.97rem,9.45vw,3.15rem);font-weight:750;margin:0;line-height:1.04;letter-spacing:.045em}\n.ss2-wrap .ss2-py{font-size:clamp(1.08rem,4.6vw,1.43rem);font-weight:650;color:#f2cda4;margin:3px 0 7px}\n.ss2-wrap #ss2-title{font-size:clamp(1.6rem,6.65vw,2.25rem);line-height:1.07;margin:0;color:#f5f9ff;font-weight:800;letter-spacing:-.04em;text-wrap:balance}\n.ss2-wrap .ss2-desc{font-size:clamp(.88rem,4.1vw,1.09rem);max-width:35ch;margin:9px auto 3px;color:#f0f6ff;text-wrap:balance}\n.ss2-wrap details{max-width:387px;margin:auto}\n.ss2-wrap summary{list-style:none;display:flex;align-items:center;justify-content:center;gap:9px;min-height:42px;font-weight:740;color:#f2cda4;cursor:pointer;font-size:clamp(.95rem,4.2vw,1.15rem)}\n.ss2-wrap summary::-webkit-details-marker{display:none}\n.ss2-wrap summary:after{content:\"\";width:.48em;height:.48em;border-right:2px solid;border-bottom:2px solid;transform:translateY(-2px) rotate(45deg)}\n.ss2-wrap details[open]>summary:after{transform:translateY(2px) rotate(225deg)}\n.ss2-wrap .ss2-stages{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px;margin:1px 0 6px}\n.ss2-wrap .ss2-stages button{display:grid;place-content:center;padding:5px;min-height:36px;border:1px solid #b2d3f352;border-radius:10px;background:#ffffff0c;color:#f5f9ff;font:650 .79rem/1.1 system-ui,sans-serif;cursor:pointer}\n.ss2-footer{z-index:1;padding:6px clamp(15px,5vw,24px) max(12px,env(safe-area-inset-bottom))}\n.ss2-wrap .ss2-start{width:100%;min-height:52px;border-radius:999px;border:0;background:linear-gradient(#fffaf2,#f5dec2);color:#241d27;font:800 clamp(1.19rem,5.3vw,1.59rem)/1 system-ui,sans-serif;cursor:pointer;transition:transform 120ms ease}\n.ss2-wrap .ss2-start:active{transform:scale(.975)}\n.ss2-wrap :focus-visible{outline:3px solid #ffc485;outline-offset:3px}\n@media(max-height:650px){.ss2-copy .ss2-desc{margin-top:6px}.ss2-wrap .ss2-stages button{min-height:29px;font-size:.72rem}.ss2-wrap .ss2-stages{gap:4px}.ss2-wrap .ss2-cn{font-size:1.94rem}.ss2-wrap #ss2-title{font-size:1.58rem}.ss2-footer{padding-top:4px}.ss2-wrap .ss2-start{min-height:47px}}\n@media(prefers-reduced-motion:reduce){.ss2-wrap .ss2-start{transition:none}.ss2-wrap .ss2-start:active{transform:none}}\n.ss2-wrap.puc-r1[data-theme=\"street\"],.ss2-wrap{background:#eaf2f6;color:#192f43}\n.ss2-wrap .ss2-page{background:linear-gradient(#b6cce0,#c3d7e4 54%,#e7f0f4 70%,#f6f9fa 100%);color:#192f43}\n.ss2-wrap .ss2-header>span{background:#f8fcfded}.ss2-wrap .ss2-header em{color:#3e647d}\n.ss2-wrap .ss2-art{background:#b9cfdd}\n.ss2-wrap #ss2-title{color:#192f43}.ss2-wrap .ss2-py,.ss2-wrap summary{color:#3d6079}\n.ss2-wrap .ss2-desc{color:#243c50}\n.ss2-wrap .ss2-stages :is(button,a,span.ss2-stage){background:#ffffffb5;border-color:#9fb7c5;color:#273f52;text-decoration:none}\n.ss2-wrap .ss2-start{background:linear-gradient(#375b75,#25465f);color:#fff;box-shadow:0 3px 9px #344c6d36;border:1px solid #27485f;text-decoration:none}\n.ss2-wrap a.ss2-start{display:grid;place-items:center}\n.ss2-wrap .ss2-stages a,.ss2-wrap .ss2-stages span.ss2-stage{display:grid;place-content:center;padding:5px;min-height:36px;border:1px solid #9fb7c5;border-radius:10px;font:650 .79rem/1.1 system-ui,sans-serif}\n.ss2-wrap .ss2-stages button>span,.ss2-wrap .ss2-stages a>span{pointer-events:none}\n.ss2-wrap .ss2-cn.ss2-cn-long{font-size:clamp(1.52rem,7.35vw,2.85rem)}\n.ss2-wrap :focus-visible{outline-color:#305775}\n@media(max-height:650px){.ss2-wrap .ss2-stages a,.ss2-wrap .ss2-stages span.ss2-stage{min-height:29px;font-size:.72rem}}\n@media(max-height:620px){.ss2-wrap details[open] .ss2-stages{max-height:min(155px,27dvh);overflow-y:auto;overscroll-behavior:contain}}\n";
if(cfg.type==='street'&&cfg.level===1&&cfg.number>1)style.textContent+=`
.ss2-wrap[data-level="1"] .ss2-copy>details{padding:0;margin:0 auto;background:none;border:0;box-shadow:none}
.ss2-wrap[data-level="1"] .ss2-art{mask-image:linear-gradient(#000 93%,transparent)}
.ss2-wrap[data-level="1"] .ss2-art img{object-position:50% 24%}
.ss2-wrap[data-level="1"] .ss2-header>span{max-width:100%;font-size:clamp(11px,4.1vw,17px)}
.ss2-wrap[data-level="1"] .ss2-back{font-size:0}
.ss2-wrap[data-level="1"] .ss2-back::after{content:'';width:8px;height:8px;border:solid currentColor;border-width:0 0 2px 2px;transform:translateX(2px) rotate(45deg)}
.ss2-wrap[data-level="1"] details[open] .ss2-stages{max-height:min(160px,25dvh);overflow-y:auto;overscroll-behavior:contain}
@media(max-height:620px){
 .ss2-wrap[data-level="1"] .ss2-copy summary{min-height:34px}
 .ss2-wrap[data-level="1"] .ss2-art img{object-position:50% 0}
 .ss2-wrap[data-level="1"] .ss2-header{top:max(8px,env(safe-area-inset-top));align-items:start;grid-template-columns:36px minmax(0,1fr) 36px}
 .ss2-wrap[data-level="1"] .ss2-header>span{padding:4px 8px;font-size:clamp(10px,3.55vw,13px);line-height:1.19}
 .ss2-wrap[data-level="1"] .ss2-back{width:36px;height:36px}
}
`;
if(cfg.type==='street'&&cfg.level===1&&[2,5].includes(cfg.number))style.textContent+=`
.ss2-wrap[data-level="1"] .ss2-art img{object-position:50% 0}
.ss2-wrap[data-level="1"] .ss2-header{top:max(5px,env(safe-area-inset-top));align-items:start;grid-template-columns:36px minmax(0,1fr) 36px}
.ss2-wrap[data-level="1"] .ss2-header>span{padding:3px 8px;font-size:clamp(11px,3.53vw,15px);line-height:1.16}
.ss2-wrap[data-level="1"] .ss2-back{width:36px;height:36px}
`;
if(cfg.type==='street'&&cfg.level===2&&[2,3].includes(cfg.number))style.textContent+=`
.ss2-wrap.puc-r1 .ss2-copy>details{padding:0;margin:0 auto;background:none;border:0;box-shadow:none}
`;
if(cfg.type==='street'&&cfg.level===2&&[3,10].includes(cfg.number))style.textContent+=`
.ss2-wrap.ss2-clear-portrait .ss2-page{grid-template-rows:auto minmax(0,1fr) auto auto}
.ss2-wrap.ss2-clear-portrait .ss2-header{position:relative;inset:auto;margin:max(8px,env(safe-area-inset-top)) 13px 4px}
.ss2-wrap.ss2-clear-portrait .ss2-header>span{font-size:clamp(.73rem,3.65vw,1rem)}
.ss2-wrap.ss2-clear-portrait .ss2-art{position:relative;background:linear-gradient(#b7cde0,#c1d6e3);mask-image:linear-gradient(#000 92%,transparent)}
.ss2-wrap.ss2-clear-portrait .ss2-art::before{content:'';position:absolute;inset:-18px;pointer-events:none;background:var(--ss2-fill,none) center center/cover no-repeat;filter:blur(22px);opacity:.42}
.ss2-wrap.ss2-clear-portrait .ss2-art img{position:relative;width:auto;max-width:100%;justify-self:center;object-fit:contain;object-position:center;mask-image:linear-gradient(90deg,transparent,#000 7%,#000 93%,transparent)}
.ss2-wrap.ss2-clear-portrait[data-lesson="3"] .ss2-art{container-type:size;mask-image:linear-gradient(#000 96%,transparent)}
.ss2-wrap.ss2-clear-portrait[data-lesson="3"] .ss2-page{grid-template-rows:minmax(0,1fr) auto auto}
.ss2-wrap.ss2-clear-portrait[data-lesson="3"] .ss2-header{position:absolute;inset:max(10px,env(safe-area-inset-top)) 13px auto;margin:0}
.ss2-wrap.ss2-clear-portrait[data-lesson="3"] .ss2-header>span{background:#f8fcfded;font-size:clamp(12px,4.1vw,17px)}
.ss2-wrap.ss2-clear-portrait[data-lesson="3"] .ss2-back{font-size:0}
.ss2-wrap.ss2-clear-portrait[data-lesson="3"] .ss2-back::after{content:'';width:8px;height:8px;border:solid currentColor;border-width:0 0 2px 2px;transform:translateX(2px) rotate(45deg)}
.ss2-wrap.ss2-clear-portrait[data-lesson="3"] .ss2-art::before{display:none}
.ss2-wrap.ss2-clear-portrait[data-lesson="3"] .ss2-art img{width:100%;object-fit:cover;object-position:50% 0%;mask-image:none}
@container (min-aspect-ratio:1/1){.ss2-wrap.ss2-clear-portrait[data-lesson="3"] .ss2-art img{padding-top:35px;object-fit:contain;object-position:50% 0%}}
@media(max-height:650px){
 .ss2-wrap.ss2-clear-portrait[data-lesson="3"] .ss2-copy summary{min-height:34px}
 .ss2-wrap.ss2-clear-portrait[data-lesson="3"] details[open] .ss2-stages button{min-height:24px}
}
`;
const boot=()=>{document.head.append(style);new MutationObserver(records=>{if(records.some(r=>!r.target.closest?.('.puc-r1')))schedule();}).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden','class','src','aria-hidden']});schedule();};
if(document.body)boot();else addEventListener('DOMContentLoaded',boot,{once:true});
})();
