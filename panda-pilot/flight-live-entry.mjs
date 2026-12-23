// Patch only exact, already protected entry pages from the existing R2 source.
// If a known marker changed, return the original unchanged; never replace its design.
const patches={
 "hsk1-first-v189.html":[['</body>','<script defer src="./panda-flight/lesson-entry-v35.js?v=35"></script>\n</body>']],
 "panda-go-lesson-cover.html":[['</body>','<script defer src="./panda-flight/lesson-entry-v35.js?v=35"></script>\n</body>']],
 "hsk1-map.html":[['<a href="./hsk1-pronunciation.html">Тренажёр</a>','<a href="./hsk1-pronunciation.html">Тренажёр</a>\n<a href="./panda-flight/validated-lanterns.html?from=map">Полёт тонов</a>']],
 "panda-tone-exercises.html":[['Три коротких шага: слушай, узнавай направление и повторяй своим голосом.','Четыре шага: слушай, узнавай направление, повторяй и пройди полёт.'],['</main>','<section class="card" aria-labelledby="flight-title"><div class="track"><h2 id="flight-title">4. Полёт тонов</h2></div><p class="intro">Произнеси четыре слова. За правильное слово и тон Панда зажигает фонарики.</p><a class="go primary" href="./panda-flight/validated-lanterns.html?from=lesson">Начать полёт</a></section>\n</main>']],
 "panda-tone-ma-practice.html":[['<span class="tag">🎙 ТОНЫ · ПИЛОТ</span>','<a class="tag" style="text-decoration:none;color:inherit;white-space:nowrap" href="./panda-flight/validated-lanterns.html?from=lesson">Полёт тонов</a>']],
 "assets/hsk1-tone-practice-bridge-v463.js":[["dialog.addEventListener('close',stop);","dialog.addEventListener('close',stop);\n window.addEventListener('message',e=>{if(e.origin===location.origin&&['panda-flight-return','panda-flight-complete'].includes(e.data)&&e.source===dialog.querySelector('iframe')?.contentWindow&&dialog.open)dialog.close();});"]],
 "assets/panda-tone-lesson-entry-v469.js":[["dialog.addEventListener('close',cleanup);","dialog.addEventListener('close',cleanup);\n window.addEventListener('message',e=>{if(e.origin===location.origin&&['panda-flight-return','panda-flight-complete'].includes(e.data)&&e.source===dialog.querySelector('iframe')?.contentWindow&&dialog.open)dialog.close();});"]]
};
export function isFlightEntry(key){return Object.hasOwn(patches,key)}
export function patchFlightEntry(key,text){
 if(!isFlightEntry(key)||typeof text!=='string')return text;
 let next=text;
 for(const [old,replacement] of patches[key]){if(next.includes(replacement))continue;if(!next.includes(old))continue;next=next.replace(old,replacement)}
 if(key.startsWith("assets/"))next=next.replaceAll("e.data==='panda-flight-return'","['panda-flight-return','panda-flight-complete'].includes(e.data)");
 if(key==="hsk1-map.html"){
   next=next.replace(/<a href="\.\/panda-flight\/validated-lanterns\.html\?from=map">Полёт тонов<\/a>\s*/g,'');
   const card='<a id="panda-flight-map-card" href="./panda-flight/validated-lanterns.html?from=map" style="display:flex;align-items:center;gap:10px;padding:6px 12px;min-height:58px;border:1px solid #adcee9;border-radius:16px;background:linear-gradient(#eff9ff,#d7e9fb);color:#234e7a;text-decoration:none;box-shadow:0 3px 0 #adc9e366"><img src="./panda-flight/panda.webp" alt="" style="width:62px;height:44px;object-fit:contain"><span><strong style="font-size:17px">Полёт тонов</strong><small style="display:block;font-size:12px">4 тона · голосовая игра</small></span><span style="margin-left:auto;font-size:22px">›</span></a>';
   if(!next.includes('id="panda-flight-map-card"')){
     const body=next.search(/<body\b[^>]*>/i),start=body<0?0:body;
     let head=next.slice(0,start),markup=next.slice(start);
     const list=/<(?:section|div|nav)\b[^>]*\bid\s*=\s*["']lessons["'][^>]*>/i;
     if(list.test(markup))markup=markup.replace(list,m=>card+m);
     else if(/<\/header>/i.test(markup))markup=markup.replace(/<\/header>/i,m=>m+card);
     else if(/<main\b[^>]*>/i.test(markup))markup=markup.replace(/<main\b[^>]*>/i,m=>m+card);
     else if(/<body\b[^>]*>/i.test(markup))markup=markup.replace(/<body\b[^>]*>/i,m=>m+card);
     else markup=card+markup;
     next=head+markup;
   }
 }
 return next;
}

