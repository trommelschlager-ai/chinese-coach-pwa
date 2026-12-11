/* Read-only recap presentation. Completion, scores, retries and call navigation remain in the lesson controllers. */
(()=>{
'use strict';
const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const lessons={
 1:['Твои первые фразы по-китайски!','Ты умеешь поздороваться, представиться и различать четыре тона.',[['你好！','Привет!'],['我是学生。','Я студент.'],['好','Ты знаешь порядок черт.']],'./hsk1-second-v203.html'],
 2:['Ты уже говоришь по-китайски!','Ты умеешь использовать местоимения, говорить о профессии и задавать простые вопросы.',[['我是老师。','Я учитель.'],['你是老师吗？','Ты учитель?'],['您','Вежливое «Вы»']],'./hsk1-third-v212.html'],
 3:['Ты умеешь считать по-китайски!','Теперь ты можешь назвать любое целое число от 0 до 100.',[['十九','19'],['三十五','35'],['一百','100']],'./hsk1-fourth-v214.html'],
 4:['Ты знаешь дни недели!','Ты умеешь спрашивать, какой сегодня день недели, и говорить о вчера и завтра.',[['今天星期几？','Какой сегодня день недели?'],['星期一','Понедельник'],['星期天','Воскресенье']],'./hsk1-fifth-v227.html'],
 5:['Ты умеешь называть даты!','Ты знаешь названия месяцев и порядок слов в китайской дате.',[['四月','Апрель'],['十一月','Ноябрь'],['今天几月几号？','Какое сегодня число?']],'./hsk1-family-v231.html'],
 6:['Ты умеешь говорить о семье!','Ты можешь представить близких и сказать, кто у тебя есть.',[['我有一个妹妹。','У меня есть младшая сестра.'],['这是我爷爷。','Это мой дедушка по отцу.'],['没有','Нет / не иметь']],'./hsk1-weather-v231.html'],
 7:['Ты умеешь говорить о погоде!','Ты можешь спросить о погоде и ответить простыми фразами.',[['今天天气怎么样？','Какая сегодня погода?'],['今天很冷。','Сегодня холодно.'],['明天下雨。','Завтра будет дождь.']],null]
};
const practiceNames=['','Первые шаги','Местоимения','Числа','Дни недели','Месяцы и даты','Моя семья','Погода'];
const practiceArt=['','1-garden','2-eye-contact','3','4','5','6','7-umbrella'];
function practice(n,extra) {
 return '<button type="button" class="pg-go-recap-optional pg-go-extra-open" data-go-extra-open aria-haspopup="dialog">Дополнительная практика <span aria-hidden="true">›</span></button>'+
  '<dialog class="pg-go-extra-dialog" aria-labelledby="pg-go-extra-heading"><header class="pg-go-extra-head">'+
  '<button type="button" class="pg-go-extra-icon" data-go-extra-close aria-label="К итогам урока">‹</button><div><strong>🐼 Panda Go · HSK1</strong><small>Урок '+n+' · '+practiceNames[n]+'</small></div></header>'+
  '<div class="pg-go-extra-bar" aria-hidden="true"><i></i></div><div class="pg-go-extra-scroll">'+
  '<section class="pg-go-extra-intro"><div><h1 id="pg-go-extra-heading">Доп. практика</h1><p>Выбери, что хочешь повторить.</p></div>'+
  '<img src="./assets/go-first-approved/lesson-'+practiceArt[n]+'.webp" alt=""></section>'+
  '<div class="pg-go-recap-extra">'+extra+'</div></div>'+
  '<footer class="pg-go-extra-foot"><button type="button" data-go-extra-close>К итогам урока →</button></footer></dialog>';
}
document.addEventListener('click',e=>{
 const btn=e.target.closest('[data-go-extra-open],[data-go-extra-close]');
 if(!btn) return;
 const dialog=btn.closest('.pg-go-recap')?.querySelector('.pg-go-extra-dialog');
 if(!dialog) return;
 if(btn.hasAttribute('data-go-extra-close')) {if(dialog.open) dialog.close();}
 else if(!dialog.open) dialog.showModal();
});
const restart={1:'id="repeat-course"',2:'data-restart',3:'data-restart',4:'data-restart',5:'data-restart-lesson',6:'data-restart-lesson',7:'data-restart-lesson'};
function render(n,{score,total,legacy=false,extra=''}={}){
 const [title,lead,skills,next]=lessons[n];
 const hasScore=Number.isInteger(score)&&Number.isInteger(total)&&total>0&&score>=0&&score<=total;
 const result=hasScore?'<strong>🏆 '+score+' из '+total+'</strong><span>правильно с первой попытки</span>':
  '<strong>✓ '+(legacy?'Результат сохранён':'Урок пройден')+'</strong>';
 const call='./panda-voice-pilot.html?call=1&amp;from=hsk1-course&amp;lesson='+n+'&amp;entry=lesson-call-step';
 return '<article class="pg-go-recap" aria-labelledby="pg-go-recap-title">'+
  '<p class="pg-go-recap-kicker">Урок '+n+' · пройден</p>'+
  '<h1 class="pg-go-recap-title" id="pg-go-recap-title">'+escape(title)+' 🐼</h1>'+
  '<p class="pg-go-recap-lead">'+escape(lead)+'</p>'+
  '<div class="pg-go-recap-card"><div class="pg-go-recap-score">'+result+'</div>'+
  '<div class="pg-go-recap-skills"><h2>Что ты уже умеешь</h2>'+skills.map(([zh,ru])=>'<p><strong lang="zh-Hans">'+escape(zh)+'</strong><span>'+escape(ru)+'</span></p>').join('')+'</div>'+
  (extra?practice(n,extra):'')+
  '<p class="pg-go-recap-tip">💡 Завтра повтори слова ещё раз.</p>'+
  '<div class="pg-lesson-complete-actions"><a class="pg-end-back" href="'+call+'">🐼 Звонок с Panda AI</a>'+
  '<button class="pg-end-repeat" type="button" '+restart[n]+'>↻ Повторить урок</button>'+
  '<a class="pg-end-next" href="'+(next||'./hsk1-map.html')+'">'+(next?'Следующий урок →':'К карте HSK1 →')+'</a>'+
  (next?'<a class="pg-end-back" href="./hsk1-map.html">Назад к урокам</a>':'')+'</div></div></article>';
}
window.PandaGoHsk1Recap=Object.freeze({render});
})();
