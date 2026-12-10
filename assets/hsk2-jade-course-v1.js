(() => {
  const sections = ['Слова', 'Правило', 'Речь', 'Тест', 'Рассказ и диалог'];

  window.PandaGoJadeArt = (scene, index, cssClass = '') => {
    const x = (index % 4) * 240;
    const y = Math.floor(index / 4) * 240;
    return `<svg class="${cssClass} jade-lesson-art" viewBox="${x} ${y} 240 240" aria-hidden="true" focusable="false">
      <image href="./assets/hsk2-premium/${scene}-words.webp" width="960" height="480"/>
    </svg>`;
  };

  window.PandaGoJadeScene = (scene, cssClass = '') =>
    `<img class="${cssClass} jade-lesson-art" src="./assets/hsk2-premium/${scene}.webp" alt="" loading="lazy" decoding="async">`;

const rows={
1:['О себе','自我介绍','zìwǒ jièshào','рассказывать о себе',[
['Познакомишься с ключевыми фразами:','как представиться, сказать, откуда ты и чем занимаешься.'],
['Выучишь базовые слова','и новые выражения.'],
['Потренируешь','произношение и тоны.'],
['Соберёшь','простые предложения и мини-диалог.']]],
2:['Мой день','我的一天','wǒ de yì tiān','рассказывать о своём распорядке дня',[
['Выучишь 6 слов и выражений','о повседневных делах.'],['Спросишь, во сколько','собеседник встаёт.'],['Расскажешь, что делаешь','утром, после подъёма и вечером.'],['Составишь короткий рассказ','о своём обычном дне.']]],
3:['Работа и учёба','工作和学习','gōngzuò hé xuéxí','говорить о работе и учёбе',[
['Выучишь 6 слов и выражений','о работе и учёбе.'],['Расскажешь, где','работаешь или учишься.'],['Построишь фразу:','кто + 在 + место + действие.'],['Ответишь на вопрос,','говоришь ли ты по-китайски.']]],
4:['Моё хобби','我的爱好','wǒ de àihào','говорить о любимых занятиях',[
['Выучишь 8 слов и выражений','о хобби.'],['Расскажешь, что любишь делать,','с 喜欢 + занятие.'],['Поговоришь о привычках','и планах на выходные.'],['Составишь короткий рассказ','о своём свободном времени.']]],
5:['Друзья и встречи','朋友与见面','péngyou yǔ jiànmiàn','договариваться о встрече с друзьями',[
['Выучишь 8 слов и выражений','о встречах.'],['Пригласишь друга','с 一起 и частицей 吧.'],['Спросишь, когда удобно','и во сколько встретиться.'],['Разыграешь мини-диалог','о встрече.']]],
6:['Вчера и мой опыт','昨天和我的经历','zuótiān hé wǒ de jīnglì','рассказывать о прошлом',[
['Выучишь 8 выражений','о прошлом и опыте.'],['Расскажешь, что сделал вчера,','с частицей 了.'],['Скажешь, что не делал,','с 没有, а об опыте — с 过.'],['Составишь короткий рассказ','о вчерашнем дне.']]],
7:['Мои планы на будущее','我的未来计划','wǒ de wèilái jìhuà','говорить о будущих планах',[
['Выучишь 8 слов и выражений','о планах.'],['Скажешь, что собираешься делать,','с 打算.'],['Поговоришь о желаниях и подготовке','с 想 и 准备.'],['Расскажешь о планах','на завтра или на следующую неделю.']]],
8:['В магазине','在商店','zài shāngdiàn','общаться в магазине',[
['Выучишь 8 слов и выражений','о покупках.'],['Спросишь цену','и скажешь, какой цвет нравится.'],['Попросишь примерить вещь','и скажешь, если дорого.'],['Потренируешь короткий диалог','с продавцом.']]],
9:['Здоровье и самочувствие','健康和身体状况','jiànkāng hé shēntǐ zhuàngkuàng','говорить о самочувствии',[
['Выучишь 8 слов и выражений','о здоровье.'],['Спросишь, как собеседник себя чувствует,','и опишешь симптомы.'],['Дашь простой совет','с 应该 + действие.'],['Скажешь, что хочешь отдохнуть','или сходить к врачу.']]],
10:['Любовь и отношения','恋爱与相处','liàn’ài yǔ xiāngchǔ','знакомиться и приглашать на встречу',[
['Выучишь 8 слов и выражений','о знакомстве и отношениях.'],['Скажешь, что тебе нравится,','и пригласишь на встречу.'],['Согласишься или вежливо откажешься','от приглашения.'],['Договоришься о месте встречи','в мини-диалоге.']]]
};

  // Approved portrait template for Go 2–10 only. The rest of the lesson state
  // and delegated step controls are intentionally unchanged.
  function finalGoCover(number, scene, artwork) {
    const [title,zh,py,intro,list]=rows[number];
    const num=String(number).padStart(2,'0');
    const icons='./assets/hsk2-go-final/';
    if(!document.getElementById('pg-go-final-css')){
      const style=document.createElement('style');
      style.id='pg-go-final-css';
      style.textContent=".pg-go-final-cover{position:relative;width:min(100vw,540px);height:100svh;min-height:540px;overflow:hidden;container-type:inline-size;background:linear-gradient(145deg,#fbf7fa,#f5ecfb 79%,#f7eff9);display:grid;grid-template-rows:8.2% 11.2% 34.2% 34% 12.4%;isolation:isolate}\n.pg-go-final-cover .head{display:grid;grid-template-columns:10cqw minmax(0,1fr) auto;align-items:center;gap:0 3.1cqw;margin:0 3cqw;padding:1.9svh 0 0;position:relative}\n.pg-go-final-cover .back{width:9.4cqw;aspect-ratio:1;display:grid;place-items:center;background:#f3e8fa;border:1px solid #e9d4f8;border-radius:50%;color:#8309c2}\n.pg-go-final-cover .back svg{width:4.7cqw}\n.pg-go-final-cover .brand{line-height:1.08;min-width:0;align-self:center}\n.pg-go-final-cover .brand b{display:flex;align-items:center;gap:1.4cqw;font-size:4cqw;line-height:1.08;letter-spacing:-.04em;font-weight:850;white-space:nowrap}\n.pg-go-final-cover .logo{width:5.15cqw;height:auto;mix-blend-mode:multiply}\n.pg-go-final-cover .brand small{display:block;font-size:3.14cqw;white-space:nowrap;margin-top:.45svh;letter-spacing:-.035em;overflow:hidden;text-overflow:ellipsis}\n.pg-go-final-cover .steps{font-size:3.5cqw;font-weight:780;align-self:center;white-space:nowrap}\n.pg-go-final-cover .bar{grid-column:1/-1;height:1.03svh;border-radius:999px;background:#ead6f7;margin-top:.65svh}\n.pg-go-final-cover .bar:before{content:\"\";display:block;height:100%;width:6.8%;background:#fc00a1;border-radius:999px}\n.pg-go-final-cover .title{text-align:center;padding:.9svh 3cqw 0;display:flex;flex-direction:column;justify-content:center;gap:1.35svh;align-items:center;z-index:1}\n.pg-go-final-cover h1{font-size:7.65cqw;line-height:1;letter-spacing:-.046em;font-weight:900;margin:0;white-space:nowrap}\n.pg-go-final-cover h1.medium{font-size:6.75cqw}\n.pg-go-final-cover h1.long{font-size:5.75cqw}\n.pg-go-final-cover .chip{display:flex;align-items:center;justify-content:center;gap:1.4cqw;border-radius:99px;padding:1.03svh 5.3cqw;background:linear-gradient(100deg,#e0fabc,#d5fdc6,#dcfbd0);color:#155301;white-space:nowrap;font-size:4.55cqw;font-weight:650;line-height:1.13;letter-spacing:-.025em}\n.pg-go-final-cover .chip.compact{font-size:3.85cqw;padding-inline:3.7cqw}\n.pg-go-final-cover .chip [lang=zh-Hans]{font-weight:850}\n.pg-go-final-cover .art{position:relative;overflow:hidden;margin:-1svh 0 -1.2svh;background:#f4dffc}\n.pg-go-final-cover .art img{display:block;width:100%;height:100%;object-fit:cover;object-position:center 53%;mask-image:linear-gradient(to bottom,transparent 0%,#000 8%,#000 97%,transparent 100%);}\n.pg-go-final-cover .summary{position:relative;margin:0 2.55cqw;border-radius:6.2cqw;background:linear-gradient(135deg,#fffefd,#faf7fd 65%,#f9f3fc);box-shadow:0 1.35cqw 2.2cqw #c06ee54a,0 1px 0 #fff inset;z-index:2;padding:1.35svh 4.5cqw 1.35svh;display:flex;flex-direction:column;min-height:0}\n.pg-go-final-cover h2{display:flex;align-items:center;gap:1.6cqw;margin:0 0 .7svh;white-space:nowrap;font-size:4.65cqw;line-height:1.17;font-weight:875;letter-spacing:-.038em}\n.pg-go-final-cover .book{width:7.2cqw;height:6cqw;object-fit:contain;mix-blend-mode:multiply}\n.pg-go-final-cover .clipboard{position:absolute;right:2.8cqw;top:1.05svh;width:16.25cqw;height:auto;mix-blend-mode:multiply}\n.pg-go-final-cover .intro{font-size:4.02cqw;line-height:1.15;letter-spacing:-.033em;margin:0;width:85%}\n.pg-go-final-cover ul{display:grid;flex:1;align-content:space-evenly;gap:.55svh;list-style:none;padding:0;margin:.55svh 0 0}\n.pg-go-final-cover li{display:grid;grid-template-columns:6.25cqw minmax(0,1fr);gap:3.65cqw;font-size:3.96cqw;line-height:1.12;font-weight:535;letter-spacing:-.025em}\n.pg-go-final-cover li strong{font-weight:850}\n.pg-go-final-cover li img{width:6.25cqw;height:6.25cqw;object-fit:contain;mix-blend-mode:multiply;margin-top:.35svh}\n.pg-go-final-cover footer{display:grid;align-items:start;padding:2.03svh 2.9cqw 0;position:relative;z-index:2}\n.pg-go-final-cover .cta{display:flex;justify-content:center;align-items:center;gap:2cqw;height:6.2svh;border-radius:99px;color:white;background:linear-gradient(#fa68cc,#ff24b9 54%,#fb00a1 75%);box-shadow:0 .95cqw 0 #b50268,0 1.7cqw 1.9cqw #f410ab63,inset 0 1px 1px #ffe3f5;font-size:5.9cqw;line-height:1;font-weight:850;letter-spacing:-.044em}\n@media(max-height:675px){.pg-go-final-cover .summary{padding-top:1.05svh;padding-bottom:.8svh}\n.pg-go-final-cover .intro{font-size:3.83cqw}\n.pg-go-final-cover li{font-size:3.82cqw}\n}\n.pg-go-final-cover{grid-template-columns:minmax(0,1fr)}\n.pg-go-final-cover .title,.pg-go-final-cover .summary,.pg-go-final-cover .head,.pg-go-final-cover footer,.pg-go-final-cover .art{min-width:0}\n.pg-go-final-cover h1.long{font-size:5.48cqw}\n.pg-go-final-cover .chip.compact{font-size:3.58cqw;max-width:96%}\n.pg-go-final-cover .clipboard{mask-image:radial-gradient(ellipse farthest-side,#000 88%,transparent 100%)}\n\nhtml body.hsk2-jade-lesson #app#app[data-view='1']:has(.pg-go-final-cover) {\n  background:#f7f0fb!important; min-height:0!important; height:100svh!important; max-height:100svh!important; overflow:hidden!important;\n}\nhtml body.hsk2-jade-lesson #app#app[data-view='1']:has(.pg-go-final-cover) #pg433#pg433 {\n  display:flex!important; height:100%!important; min-height:0!important; max-height:100%!important;\n  flex-direction:column!important; overflow:hidden!important; background:#f7f0fb!important;\n  padding:0!important; gap:0!important;\n}\nhtml body.hsk2-jade-lesson #app#app[data-view='1']:has(.pg-go-final-cover) #pg433#pg433 > :is(.pg433-header,.pg433-footer,.pg433-tabs,.pg433-progress) {display:none!important}\nhtml body.hsk2-jade-lesson #app#app[data-view='1'] #pg433#pg433 .pg433-content:has(>.pg-go-final-cover) {\n display:flex!important; justify-content:center!important; align-items:flex-start!important;\n flex:1 1 0%!important; height:100%!important; max-height:100%!important; min-height:0!important;\n padding:0!important; margin:0!important; border:0!important; background:#f7f0fb!important; overflow:auto!important;\n}\n.pg-go-final-cover{font-family:system-ui,'Noto Sans CJK SC',sans-serif;box-sizing:border-box;width:100%;max-width:540px;margin:0 auto;flex:none;min-height:0}\n.pg-go-final-cover *{box-sizing:border-box}\n.pg-go-final-cover a.back{text-decoration:none}\n.pg-go-final-cover button.cta{border:0;width:100%;cursor:pointer;padding:0}\n.pg-go-final-cover button.cta:active{transform:translateY(2px);box-shadow:0 .35cqw 0 #b50268,0 .8cqw 1cqw #f410ab63}\n.pg-go-final-cover :is(a.back,button.cta):focus-visible{outline:2px solid #7309b5;outline-offset:3px}\n.pg-go-final-cover ul{margin:.55svh 0 0!important;padding:0!important;list-style:none!important}\n.pg-go-final-cover ul li{margin:0!important;padding:0!important}\nhtml body.hsk2-jade-lesson #app#app[data-view='1'] #pg433#pg433 .pg-go-final-cover,\nhtml body.hsk2-jade-lesson #app#app[data-view='1'] #pg433#pg433 .pg-go-final-cover :is(h1,h2,p,li,strong,small,.brand b) {color:#160852!important}\nhtml body.hsk2-jade-lesson #app#app[data-view='1'] #pg433#pg433 .pg-go-final-cover > footer {\n display:grid!important;grid-template-columns:minmax(0,1fr)!important;align-items:start!important;\n position:relative!important;inset:auto!important;width:100%!important;margin:0!important;\n height:auto!important;padding:2.03svh 2.9cqw 0!important;background:none!important;border:0!important;box-shadow:none!important;\n}\nhtml body.hsk2-jade-lesson #app#app[data-view='1'] #pg433#pg433 .pg-go-final-cover button.cta {\n display:flex!important;align-items:center!important;justify-content:center!important;position:relative!important;inset:auto!important;\n flex:none!important;width:100%!important;max-width:none!important;min-width:0!important;border:0!important;\n margin:0!important;padding:0!important;color:#fff!important;white-space:nowrap;overflow:visible;\n font-family:inherit!important;text-transform:none!important;\n}\n.pg-go-final-cover .summary h2{margin:0 0 .7svh!important}\n@media(min-width:621px){.pg-go-final-cover{width:min(100%,50svh,540px)}}\n@media(max-height:559px){.pg-go-final-cover{min-height:500px}}\n";
      style.textContent += ".pg-go-final-cover{display:flex;flex-direction:column;height:100dvh;min-height:0;max-width:460px;color:#180a60;background:linear-gradient(165deg,#f8f2ff,#f5edff 58%,#fbf3ff)}\n.pg-go-final-cover .head{flex:none;grid-template-columns:clamp(32px,9.5cqw,46px) minmax(0,1fr) auto;gap:0 2.55cqw;margin:0 3.2cqw;padding:5px 0 0}\n.pg-go-final-cover .back{width:100%;color:#6422a7;background:#f1e5fc;border-color:#e6d4fa}\n.pg-go-final-cover .back svg{width:45%}\n.pg-go-final-cover .brand b{font-size:clamp(15px,4.1cqw,22px);letter-spacing:-.025em;gap:1cqw}\n.pg-go-final-cover .logo{width:5.15cqw}\n.pg-go-final-cover .brand small{font-size:clamp(11px,3.3cqw,16px);line-height:1.1;color:#200e69;margin-top:2px}\n.pg-go-final-cover .steps{font-size:clamp(13px,3.5cqw,17px);color:#180a60}\n.pg-go-final-cover .bar{height:7px;margin-top:4px;background:#ead8f8}\n.pg-go-final-cover .bar:before{width:4.2%;min-width:12px;background:linear-gradient(115deg,#fb74e6,#ff00bd)}\n.pg-go-final-cover .title{flex:none;gap:clamp(6px,1.15dvh,10px);padding:clamp(8px,1.35dvh,15px) 2.5cqw 0}\n.pg-go-final-cover .title h1{font-size:8.05cqw;letter-spacing:-.034em;font-weight:850;line-height:1.08;color:#180a60}\n.pg-go-final-cover .title h1.medium{font-size:7.05cqw}\n.pg-go-final-cover .title h1.long{font-size:5.75cqw}\n.pg-go-final-cover .chip{display:block;text-align:center;max-width:100%;padding:.30em .74em;border-radius:99px;background:#dcf6c1;color:#0c4c16;font-size:4.55cqw;line-height:1.22;letter-spacing:-.022em}\n.pg-go-final-cover .chip.compact{font-size:3.85cqw;max-width:100%}\n.pg-go-final-cover .art{flex:1 1 0;min-height:0;margin:2px 0 0;background:none;display:grid;place-items:center;isolation:isolate;mask-image:linear-gradient(#0000,#000 6%,#000 97%,#0000)}\n.pg-go-final-cover .art:before,.about-cover-hero:before{content:\"\";position:absolute;inset:0;background:var(--cover-scene) center/100% 100% no-repeat;filter:blur(3px);transform:scale(1.017);z-index:-1}\n.pg-go-final-cover .art img,.about-cover-hero img{display:block;width:auto;height:auto;max-width:100%;max-height:100%;min-width:0;min-height:0;object-fit:contain;mask-image:linear-gradient(90deg,transparent 0%,#000 8%,#000 92%,transparent);border:0}\n.pg-go-final-cover .summary{flex:none;margin:0 2.45cqw 4px;padding:clamp(8px,1.16dvh,12px) 3.85cqw;border:1px solid #eadbf9;border-radius:clamp(19px,6cqw,32px);background:linear-gradient(135deg,#faf7ff,#f7efff);box-shadow:0 4px 9px #ab64d66b,-2px -1px 6px #66547b3d;color:#180a60}\n.pg-go-final-cover .summary h2{font-size:4.52cqw;line-height:1.03;letter-spacing:-.037em;gap:.34em;margin:0 0 .27em!important;font-weight:850}\n.pg-go-final-cover .book{width:1.56em;height:1.4em;flex:none}\n.pg-go-final-cover .clipboard{width:18%;max-width:88px;top:clamp(5px,1dvh,11px);right:1.7cqw;mix-blend-mode:normal;mask-image:none}\n.pg-go-final-cover .intro,.pg-go-final-cover li{font-size:clamp(13px,3.8cqw,17px);letter-spacing:-.015em;line-height:1.11;font-weight:400}\n.pg-go-final-cover .intro{width:auto;margin:0 16% .42em 0}\n.pg-go-final-cover ul{display:grid;flex:none;gap:.30em;margin:0!important}\n.pg-go-final-cover li{grid-template-columns:1.38em minmax(0,1fr);gap:.51em}\n.pg-go-final-cover li img{width:1.38em;height:1.38em;margin-top:.06em}\n.pg-go-final-cover .cta{height:auto;min-height:clamp(41px,5.6dvh,53px);background:linear-gradient(#ff7cdc,#ff02bc 82%);box-shadow:0 4px 0 #a10a79,0 7px 15px #e7359b50;letter-spacing:0;font-size:clamp(18px,5.3cqw,29px);font-weight:850;line-height:1.08}\n.pg-go-final-cover button.cta{border:1px solid #ff82ee}\n.pg-go-final-cover footer,html body.hsk2-jade-lesson #app#app[data-view='1'] #pg433#pg433 .pg-go-final-cover > footer{flex:none;padding:4px 3.2cqw 10px!important}\n@media(max-height:675px){\n.pg-go-final-cover .intro,.pg-go-final-cover li{font-size:clamp(11.5px,3.7cqw,14px)}\n.pg-go-final-cover .title{gap:4px;padding-top:7px}\n.pg-go-final-cover .title .chip{padding:.23em .65em}\n.pg-go-final-cover .summary{padding-block:7px}\n.pg-go-final-cover ul{gap:3px}\n}\n@media(min-width:621px){.pg-go-final-cover{width:min(100%,52dvh,460px)}}\n.pg-go-final-cover .summary{min-height:clamp(182px,32dvh,282px)}\n.pg-go-final-cover .summary ul{flex:1;align-content:space-evenly}\n";
      document.head.append(style);
      document.addEventListener('error',e=>{
        const img=e.target;
        if(img?.matches?.('.pg-go-final-cover .art img[data-cover-fallback]')){
          const next=img.getAttribute('data-cover-fallback');
          img.removeAttribute('data-cover-fallback');
          img.src=next;
        }
      },true);
    }
    const art=artwork || `${icons}art${num}.webp`;
    const fallback=artwork ? '' : ` data-cover-fallback="./assets/hsk2-premium/${scene}.webp"`;
    const headingClass=([7,9,10].includes(number)||title.length>21)?'long':title.length>15?'medium':'';
    return `<section class="pg-go-final-cover" data-cover-lesson="${number}" aria-labelledby="jade-title">
      <div class="head"><a class="back" href="./hsk2-life-course.html?view=map" aria-label="К списку уроков HSK 2">
        <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.65" stroke-linecap="round" stroke-linejoin="round"><path d="m14 6-6 6 6 6"/></svg></a>
        <div class="brand"><b><img class="logo" src="${icons}logo.png" alt="">Panda Go · HSK2</b><small>Урок ${number} · ${title}</small></div>
        <strong class="steps">1 / 8</strong><div class="bar" aria-hidden="true"></div>
      </div>
      <div class="title"><h1 id="jade-title" class="${headingClass}">Урок ${number} · ${title}</h1><div class="chip ${py.length>24?'compact':''}"><span lang="zh-Hans">${zh}</span> · <span lang="zh-Latn">${py}</span></div></div>
      <div class="art" style="--cover-scene:url(${art})"><img src="${art}" alt="" fetchpriority="high"${fallback}></div>
      <section class="summary"><h2><img class="book" src="${icons}book.png" alt="">Краткое содержание урока</h2>
        <img class="clipboard" src="${icons}clipboard-cutout.png" alt=""><p class="intro">На этом уроке ты научишься ${intro} по-китайски:</p>
        <ul>${list.map(([lead,tail])=>'<li><img src="'+icons+'tick.png" alt=""><span><strong>'+lead+'</strong> '+tail+'</span></li>').join('')}</ul>
      </section><footer><button class="cta" type="button" data-step="2">Начать урок →</button></footer>
    </section>`;
  }
  window.PandaGoJadeCover = ({ number, title, chinese, scene, completed, artwork }) => {
    if (Object.hasOwn(rows, number)) return finalGoCover(number, scene, artwork);
    const percent = Math.round(completed.filter(Boolean).length * 100 / sections.length);
    return `<section class="jade-cover" aria-labelledby="jade-title">
      <div class="jade-cover-art">
        <img src="./assets/hsk2-premium/${scene}.webp" width="600" height="400" alt="" fetchpriority="high">
        <div class="jade-cover-title">
          <small>HSK 2 · Урок ${number}</small>
          <h1 id="jade-title">${title}</h1>
          <p lang="zh-Hans">${chinese}</p>
        </div>
      </div>
      <div class="jade-progress">
        <label for="jade-progress">Прогресс урока</label><strong>${percent}%</strong>
        <progress id="jade-progress" max="100" value="${percent}"></progress>
      </div>
      <ul class="jade-plan" aria-label="Содержание урока">
        ${sections.map((section, index) => `<li>${completed[index] ? '<span aria-label="Пройдено">✓</span>' : ''}<b>${section}</b></li>`).join('')}
      </ul>
    </section>`;
  };
})();

