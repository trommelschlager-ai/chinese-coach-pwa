from pathlib import Path
import sys
root=Path(sys.argv[1])
def update(path,old,new):
 p=root/path;s=p.read_text()
 if new in s:return
 if old not in s:raise SystemExit('Missing expected course entry marker in '+path)
 p.write_text(s.replace(old,new,1))
# Map and existing tone sequence; original files are never overwritten in storage.
update('hsk1-map.html','<a href="./hsk1-pronunciation.html">Тренажёр</a>','<a href="./hsk1-pronunciation.html">Тренажёр</a>\n<a href="./panda-flight/validated-lanterns.html?from=map">Полёт тонов</a>')
# Older prepared archive already had a link. Normalize it without duplication.
p=root/'hsk1-map.html';s=p.read_text()
s=s.replace('<a href="./panda-flight/validated-lanterns.html">Полёт тонов</a>\n','')
if s.count('Полёт тонов')!=1:raise SystemExit('Duplicate or absent flight map entry')
p.write_text(s)
update('panda-tone-exercises.html','Три коротких шага: слушай, узнавай направление и повторяй своим голосом.','Четыре шага: слушай, узнавай направление, повторяй и пройди полёт.')
update('panda-tone-exercises.html','</main>','<section class="card" aria-labelledby="flight-title"><div class="track"><h2 id="flight-title">4. Полёт тонов</h2></div><p class="intro">Произнеси четыре слова. За правильное слово и тон Панда зажигает фонарики.</p><a class="go primary" href="./panda-flight/validated-lanterns.html?from=lesson">Начать полёт</a></section>\n</main>')
update('panda-tone-ma-practice.html','<span class="tag">🎙 ТОНЫ · ПИЛОТ</span>','<a class="tag" style="text-decoration:none;color:inherit;white-space:nowrap" href="./panda-flight/validated-lanterns.html?from=lesson">Полёт тонов</a>')
# Existing same-origin lesson modal. A success/back message can only come from its own frame.
update('assets/hsk1-tone-practice-bridge-v463.js',"dialog.addEventListener('close',stop);","dialog.addEventListener('close',stop);\n window.addEventListener('message',e=>{if(e.origin===location.origin&&e.data==='panda-flight-return'&&e.source===dialog.querySelector('iframe')?.contentWindow&&dialog.open)dialog.close();});")
update('assets/panda-tone-lesson-entry-v469.js',"dialog.addEventListener('close',cleanup);","dialog.addEventListener('close',cleanup);\n window.addEventListener('message',e=>{if(e.origin===location.origin&&e.data==='panda-flight-return'&&e.source===dialog.querySelector('iframe')?.contentWindow&&dialog.open)dialog.close();});")
