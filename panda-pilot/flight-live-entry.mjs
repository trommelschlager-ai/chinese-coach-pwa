// Patch only exact, already protected entry pages from the existing R2 source.
// If a known marker changed, return the original unchanged; never replace its design.
const patches={
 "hsk1-map.html":[['<a href="./hsk1-pronunciation.html">Тренажёр</a>','<a href="./hsk1-pronunciation.html">Тренажёр</a>\n<a href="./panda-flight/validated-lanterns.html?from=map">Полёт тонов</a>']],
 "panda-tone-exercises.html":[['Три коротких шага: слушай, узнавай направление и повторяй своим голосом.','Четыре шага: слушай, узнавай направление, повторяй и пройди полёт.'],['</main>','<section class="card" aria-labelledby="flight-title"><div class="track"><h2 id="flight-title">4. Полёт тонов</h2></div><p class="intro">Произнеси четыре слова. За правильное слово и тон Панда зажигает фонарики.</p><a class="go primary" href="./panda-flight/validated-lanterns.html?from=lesson">Начать полёт</a></section>\n</main>']],
 "panda-tone-ma-practice.html":[['<span class="tag">🎙 ТОНЫ · ПИЛОТ</span>','<a class="tag" style="text-decoration:none;color:inherit;white-space:nowrap" href="./panda-flight/validated-lanterns.html?from=lesson">Полёт тонов</a>']],
 "assets/hsk1-tone-practice-bridge-v463.js":[["dialog.addEventListener('close',stop);","dialog.addEventListener('close',stop);\n window.addEventListener('message',e=>{if(e.origin===location.origin&&e.data==='panda-flight-return'&&e.source===dialog.querySelector('iframe')?.contentWindow&&dialog.open)dialog.close();});"]],
 "assets/panda-tone-lesson-entry-v469.js":[["dialog.addEventListener('close',cleanup);","dialog.addEventListener('close',cleanup);\n window.addEventListener('message',e=>{if(e.origin===location.origin&&e.data==='panda-flight-return'&&e.source===dialog.querySelector('iframe')?.contentWindow&&dialog.open)dialog.close();});"]]
};
export function isFlightEntry(key){return Object.hasOwn(patches,key)}
export function patchFlightEntry(key,text){
 if(!isFlightEntry(key)||typeof text!=='string')return text;
 let next=text;
 for(const [old,replacement] of patches[key]){if(next.includes(replacement))continue;if(!next.includes(old))continue;next=next.replace(old,replacement)}
 if(key==="hsk1-map.html"&&!next.includes("Полёт тонов")){const a='<a href="./panda-flight/validated-lanterns.html?from=map">Полёт тонов</a>';next=next.replace(/(<nav[^>]*aria-label="Практика HSK 1"[^>]*>[\s\S]*?)(<\/nav>)/, "$1"+a+"$2")}
 return next;
}
