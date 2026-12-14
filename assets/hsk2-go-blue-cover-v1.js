/* Presentation only, scoped to Panda Go HSK 2 lessons 2–10 by its entry page. */
(() => {
 'use strict';
 const original=window.PandaGoJadeCover;
 const rows={
  2:['我的一天','wǒ de yì tiān','Расскажи, как проходит твой обычный день.','Панда берёт завтрак у реки'],
  3:['工作和学习','gōngzuò hé xuéxí','Расскажи, где работаешь или учишься.','Панда идёт по кампусу с тетрадью'],
  4:['我的爱好','wǒ de àihào','Расскажи, чем любишь заниматься в свободное время.','Панда рисует горы у озера'],
  5:['朋友与见面','péngyou yǔ jiànmiàn','Пригласи друга и договорись о времени встречи.','Панда встречает друга у моста'],
  6:['昨天和我的经历','zuótiān hé wǒ de jīnglì','Расскажи, что было вчера, и поделись своим опытом.','Панда рассматривает снимок из похода'],
  7:['我的未来计划','wǒ de wèilái jìhuà','Расскажи о своих планах на ближайшие дни.','Панда с чемоданом на перроне'],
  8:['在商店','zài shāngdiàn','Спроси цену, выбери цвет и попроси примерить вещь.','Панда выбирает свитер в магазине'],
  9:['健康和身体状况','jiànkāng hé shēntǐ zhuàngkuàng','Опиши, как себя чувствуешь, и дай простой совет.','Панда отдыхает с тёплой кружкой'],
  10:['恋爱与相处','liàn’ài yǔ xiāngchǔ','Пригласи на встречу или вежливо откажись.','Панда дарит цветок на набережной']
 };
 const esc=value=>String(value??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
 const stages=['Новые слова','Грамматика','Аудирование','Произношение','Практика и диалоги','Звонок с Пандой'];
 window.PandaGoJadeCover=options=>{
  const number=Number(options.number);
  const row=rows[number];
  if(!row)return original(options);
  const [zh,py,description,alt]=row;
  return `<section class="pg2a-blue" aria-labelledby="pg2a-title">
   <header><a class="pg2a-back" href="./hsk2-life-course.html?view=map" aria-label="К списку уроков HSK 2"><svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3 5 8l5 5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></a><span>Panda <em>Go</em> · HSK&nbsp;2 · Урок&nbsp;${number}</span></header>
   <figure class="pg2a-art"><img src="./assets/hsk2-go-blue-v1/lesson-${number}.webp" data-pg2a-fallback="./assets/hsk2-go-final/art${String(number).padStart(2,'0')}.webp" width="880" height="1100" alt="${esc(alt)}" fetchpriority="high"></figure>
   <section class="pg2a-copy"><p class="pg2a-cn${zh.length>6?' pg2a-long-cn':''}" lang="zh-Hans">${esc(zh)}</p><p class="pg2a-py" lang="zh-Latn">${esc(py)}</p><h1 id="pg2a-title">${esc(options.title)}</h1><p class="pg2a-desc">${esc(description)}</p>
    <details><summary>Все этапы урока</summary><ol aria-label="Этапы урока">${stages.map(s=>`<li>${s}</li>`).join('')}</ol><p class="pg2a-note">Звонок по желанию · в конце итоги урока</p></details>
   </section>
   <footer><button class="pg2a-start cta" type="button">Начать урок →</button></footer>
  </section>`;
 };
 document.addEventListener('error',event=>{
  const image=event.target;
  if(image?.matches?.('.pg2a-art img[data-pg2a-fallback]')){
   const fallback=image.dataset.pg2aFallback;
   delete image.dataset.pg2aFallback;
   if(fallback)image.src=fallback;
  }
 },true);
})();
