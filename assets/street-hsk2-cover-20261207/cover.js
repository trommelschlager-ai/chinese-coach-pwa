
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
function render(n,progress=4){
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
 script.id='panda-unified-lesson-cover-loader';script.src=new URL('../panda-unified-lesson-covers-v1.js?v=1',src).href;
 document.head.append(script);
})();
