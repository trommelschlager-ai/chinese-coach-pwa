
(()=>{'use strict';
const base=new URL('./',document.currentScript.src);
const x={"info":[["最近怎么样？","Zuìjìn zěnmeyàng?","Как дела в последнее время?","50% 50%"],["聊聊个人生活","Liáoliao gèrén shēnghuó","Личные вопросы","50% 75%"],["开口就聊！","Kāikǒu jiù liáo!","Начни говорить!","50% 63%"],["周末一起去吗？","Zhōumò yìqǐ qù ma?","Пойдём вместе на выходных?","50% 57%"]],"labels":["Новые слова","Разговорные фразы","Аудирование","Произношение и тоны","Диалог с пандой","Конструктор предложений","Street Challenge","Моя история и итоги"],"grammar":[["又……又……","И… и…"],["动词 + 得","Как выполняется действие"],["一边……一边……","Одновременно"],["一……就……","Как только… сразу…"],["虽然……但是……","Хотя… но…"],["Ответь панде","Разговор"]],"coords":[[2.9,52.4,45.8,8.5],[50.8,52.4,46.6,8.5],[2.9,61.7,45.8,8.4],[50.8,61.7,46.6,8.4],[2.9,70.8,45.8,8.5],[50.8,70.8,46.6,8.5],[2.9,80,45.8,8.5],[50.8,80,46.6,8.5]]};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const img=k=>'<img alt="" src="'+esc(new URL(k+'.webp',base).href)+'">';
const box=([l,y,w,h])=>'--pc-x:'+l+'%;--pc-y:'+(100*(y*16.72+96)/1768).toFixed(8)+'%;--pc-w:'+w+'%;--pc-h:'+(100*h*16.72/1768).toFixed(8)+'%';
const route=[1,3,5,6,7,10,12,13];
const fallbackRoute=[1,2,3,4,5,6,6,7];
function attributes(n,i){
 if(n===1)return 'data-street-jump="'+route[i]+'"';
 if(n===2)return 'data-action="go" data-val="'+i+'"';
 if(n===3)return 'data-cover-stage="'+fallbackRoute[i]+'" data-cover-mode="'+(i===5?'oral':'test')+'"';
 return 'data-action="go:'+i+'"';
}
const amberPath=/\/street-hsk2-lesson1-preview(?:\/index\.html|\/)?$/;
function amberCover(){
 if(!document.getElementById('street-amber-cover-style')){
  const style=document.createElement('style');style.id='street-amber-cover-style';
  style.textContent=".app[data-step=\"0\"]:has(.ss2-wrap)>:is(header,.bar,footer),.app[data-step=\"0\"]:has(.ss2-wrap) :is(#pg5-kicker,#pg5-title,#pg5-subtitle){visibility:hidden}\n.ss2-wrap{position:fixed!important;inset:0!important;z-index:2147483000;display:flex;justify-content:center;overflow:auto;text-align:center;background:#131a35;color:#f5f9ff;font:16px/1.3 system-ui,sans-serif;overscroll-behavior:contain}\n.ss2-wrap *{box-sizing:border-box}\n.ss2-page{position:relative;width:min(100%,480px);height:100dvh;min-height:440px;display:grid;grid-template-rows:minmax(0,1fr) auto auto;background:linear-gradient(#637a9c,#31476f 52%,#1b294b 67%,#131a35 92%)}\n.ss2-header{position:absolute;z-index:2;top:max(11px,env(safe-area-inset-top));left:13px;right:13px;display:grid;grid-template-columns:44px minmax(0,1fr) 44px;align-items:center;color:#112942;font-size:clamp(12px,4.1vw,17px);font-weight:800}\n.ss2-header>span{justify-self:center;padding:6px 10px;border-radius:99px;background:#fff1dfeb;white-space:nowrap}\n.ss2-header em{color:#824a19;font-style:normal}\n.ss2-wrap .ss2-back{display:grid;place-items:center;background:#ffffffdc;border:1px solid #fff;border-radius:50%;width:44px;height:44px;color:#17324e;text-decoration:none}\n.ss2-wrap .ss2-art{margin:0;display:grid;width:100%;height:100%;min-height:0;overflow:hidden;mask-image:linear-gradient(#000 84%,transparent)}\n.ss2-wrap .ss2-art img{display:block;width:100%;height:100%;min-height:0;object-fit:cover;object-position:50% 55%}\n.ss2-copy{z-index:1;width:100%;padding:2px clamp(14px,5vw,26px) 0}\n.ss2-wrap .ss2-cn{font-size:clamp(1.97rem,9.45vw,3.15rem);font-weight:750;margin:0;line-height:1.04;letter-spacing:.045em}\n.ss2-wrap .ss2-py{font-size:clamp(1.08rem,4.6vw,1.43rem);font-weight:650;color:#f2cda4;margin:3px 0 7px}\n.ss2-wrap #ss2-title{font-size:clamp(1.6rem,6.65vw,2.25rem);line-height:1.07;margin:0;color:#f5f9ff;font-weight:800;letter-spacing:-.04em;text-wrap:balance}\n.ss2-wrap .ss2-desc{font-size:clamp(.88rem,4.1vw,1.09rem);max-width:35ch;margin:9px auto 3px;color:#f0f6ff;text-wrap:balance}\n.ss2-wrap details{max-width:387px;margin:auto}\n.ss2-wrap summary{list-style:none;display:flex;align-items:center;justify-content:center;gap:9px;min-height:42px;font-weight:740;color:#f2cda4;cursor:pointer;font-size:clamp(.95rem,4.2vw,1.15rem)}\n.ss2-wrap summary::-webkit-details-marker{display:none}\n.ss2-wrap summary:after{content:\"\";width:.48em;height:.48em;border-right:2px solid;border-bottom:2px solid;transform:translateY(-2px) rotate(45deg)}\n.ss2-wrap details[open]>summary:after{transform:translateY(2px) rotate(225deg)}\n.ss2-wrap .ss2-stages{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px;margin:1px 0 6px}\n.ss2-wrap .ss2-stages button{display:grid;place-content:center;padding:5px;min-height:36px;border:1px solid #b2d3f352;border-radius:10px;background:#ffffff0c;color:#f5f9ff;font:650 .79rem/1.1 system-ui,sans-serif;cursor:pointer}\n.ss2-footer{z-index:1;padding:6px clamp(15px,5vw,24px) max(12px,env(safe-area-inset-bottom))}\n.ss2-wrap .ss2-start{width:100%;min-height:52px;border-radius:999px;border:0;background:linear-gradient(#fffaf2,#f5dec2);color:#241d27;font:800 clamp(1.19rem,5.3vw,1.59rem)/1 system-ui,sans-serif;cursor:pointer;transition:transform 120ms ease}\n.ss2-wrap .ss2-start:active{transform:scale(.975)}\n.ss2-wrap :focus-visible{outline:3px solid #ffc485;outline-offset:3px}\n@media(max-height:650px){.ss2-copy .ss2-desc{margin-top:6px}.ss2-wrap .ss2-stages button{min-height:29px;font-size:.72rem}.ss2-wrap .ss2-stages{gap:4px}.ss2-wrap .ss2-cn{font-size:1.94rem}.ss2-wrap #ss2-title{font-size:1.58rem}.ss2-footer{padding-top:4px}.ss2-wrap .ss2-start{min-height:47px}}\n@media(prefers-reduced-motion:reduce){.ss2-wrap .ss2-start{transition:none}.ss2-wrap .ss2-start:active{transform:none}}\n.ss2-wrap.puc-r1[data-theme=\"street\"],.ss2-wrap{background:#eaf2f6;color:#192f43}\n.ss2-wrap .ss2-page{background:linear-gradient(#b6cce0,#c3d7e4 54%,#e7f0f4 70%,#f6f9fa 100%);color:#192f43}\n.ss2-wrap .ss2-header>span{background:#f8fcfded}.ss2-wrap .ss2-header em{color:#3e647d}\n.ss2-wrap .ss2-art{background:#b9cfdd}\n.ss2-wrap #ss2-title{color:#192f43}.ss2-wrap .ss2-py,.ss2-wrap summary{color:#3d6079}\n.ss2-wrap .ss2-desc{color:#243c50}\n.ss2-wrap .ss2-stages :is(button,a,span.ss2-stage){background:#ffffffb5;border-color:#9fb7c5;color:#273f52;text-decoration:none}\n.ss2-wrap .ss2-start{background:linear-gradient(#375b75,#25465f);color:#fff;box-shadow:0 3px 9px #344c6d36;border:1px solid #27485f;text-decoration:none}\n.ss2-wrap a.ss2-start{display:grid;place-items:center}\n.ss2-wrap .ss2-stages a,.ss2-wrap .ss2-stages span.ss2-stage{display:grid;place-content:center;padding:5px;min-height:36px;border:1px solid #9fb7c5;border-radius:10px;font:650 .79rem/1.1 system-ui,sans-serif}\n.ss2-wrap .ss2-stages button>span,.ss2-wrap .ss2-stages a>span{pointer-events:none}\n.ss2-wrap .ss2-cn.ss2-cn-long{font-size:clamp(1.52rem,7.35vw,2.85rem)}\n.ss2-wrap :focus-visible{outline-color:#305775}\n@media(max-height:650px){.ss2-wrap .ss2-stages a,.ss2-wrap .ss2-stages span.ss2-stage{min-height:29px;font-size:.72rem}}\n@media(max-height:620px){.ss2-wrap details[open] .ss2-stages{max-height:min(155px,27dvh);overflow-y:auto;overscroll-behavior:contain}}\n";
  document.head.append(style);
  document.addEventListener('error',event=>{
   const image=event.target;
   if(image?.matches?.('.ss2-art img[data-ss2-fallback]')){
    delete image.dataset.ss2Fallback;image.src=new URL('hero1.webp',base).href;
   }
  },true);
 }
 const back=new URL('../../panda-street-hsk2-course.html?view=map',base);
 return `<section class="ss2-wrap" aria-label="Обложка урока Panda Street"><div class="ss2-page">
  <div class="ss2-header"><a class="ss2-back" href="${esc(back.href)}" aria-label="К списку уроков Panda Street HSK 2"><svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3 5 8l5 5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></a><span>Panda <em>Street</em> · HSK&nbsp;2 · Урок&nbsp;1</span></div>
  <figure class="ss2-art"><img src="${esc(new URL('../street-hsk2-day-v1/lesson-1.webp',base).href)}" alt="Панда Стрит ждёт друга за чаем на вечерней улице" data-ss2-fallback fetchpriority="high"></figure>
  <section class="ss2-copy" aria-labelledby="ss2-title"><p class="ss2-cn" lang="zh-Hans">最近怎么样？</p><p class="ss2-py" lang="zh-Latn">zuìjìn zěnmeyàng?</p><h1 id="ss2-title">Как дела в последнее время?</h1>
   <p class="ss2-desc">Научишься узнавать, как дела, и отвечать не только «хорошо».</p>
   <details><summary>Все этапы урока</summary><div class="ss2-stages" aria-label="Этапы урока">${x.labels.map((s,i)=>'<button type="button" '+attributes(1,i)+'>'+esc(s)+'</button>').join('')}</div></details></section>
  <div class="ss2-footer"><button class="ss2-start" type="button" ${attributes(1,0)}>Начать урок →</button></div>
 </div></section>`;
}
function render(n,progress=4){
 if(n===1&&amberPath.test(location.pathname))return amberCover();
 const [zh,py,ru,focus]=x.info[n-1];
 const back=new URL('../../panda-street-hsk2-course.html?view=map',base);
 const safeProgress=Math.min(100,Math.max(4,Number(progress)||4));
 let out='<section class="pc-cover" data-lesson="'+n+'" aria-label="Обложка урока '+n+'" style="--pc-focus:'+focus+';--pc-progress:'+safeProgress+'%">';
 out+='<header class="pc-brand"><a class="pc-home" aria-label="К списку уроков Panda Street HSK2" href="'+esc(back.href)+'">'+img('brand')+'</a><div><strong>Panda Street <span class="pc-level">HSK2</span></strong><small>Китайский для общения</small></div><b class="pc-num">Урок '+n+'</b></header>';
 out+='<div class="pc-progress" aria-hidden="true"><i></i></div><span class="pc-kicker">ЖИВОЙ КИТАЙСКИЙ</span><div class="pc-title"><h1 class="pc-zh" lang="zh-Hans">'+esc(zh)+'</h1><p class="pc-py" lang="zh-Latn">'+esc(py)+'</p><p class="pc-ru">'+esc(ru)+'</p></div><figure class="pc-illustration">'+img('hero'+n)+'</figure>';
 out+=x.coords.map((r,i)=>{
  const sub=n===3?x.grammar[i]:null, name=sub?sub.join(' · '):x.labels[i];
  return '<button type="button" class="pc-tile" style="'+box(r)+'" '+attributes(n,i)+' aria-label="'+esc(name)+'">'+img('tile'+i)+(sub?'<span class="pc-tile-copy"><b>'+esc(sub[0])+'</b><small>'+esc(sub[1])+'</small></span>':'')+'</button>';
 }).join('');
 out+='<button type="button" class="pc-start" style="'+box([4,90.3,92,8])+'" '+attributes(n,0)+' aria-label="Начать урок">'+img('start')+'</button></section>';
 return out;
}
globalThis.PandaStreetUnifiedCover=Object.freeze({render});
})();

;(()=>{
 if(!/\/street-hsk2-lesson1-preview(?:\/index\.html|\/)?$/.test(location.pathname))return;
 const src=document.currentScript?.src;
 if(!src||document.getElementById('panda-unified-lesson-cover-loader'))return;
 const script=document.createElement('script');
 script.id='panda-unified-lesson-cover-loader';script.src=new URL('../panda-unified-lesson-covers-v1.js?v=2',src).href;
 document.head.append(script);
})();
