/* Shared exercise rendering. Profiles preserve each existing lesson's classes and action attributes.
   No call UI, microphone, audio playback or application state is owned here. */
(function(root){
 'use strict';
 const names=Object.freeze({word:'Слова',grammar:'Грамматика',listen:'Аудирование',build:'Конструктор',pronounce:'Произношение',talk:'Разговор'});
 const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function choices(values,render,disabled=false){return values.map((value,i)=>render(value,i,typeof disabled==='function'?!!disabled(i):!!disabled)).join('');}
 function builderModel(q,selected){const pieces=Array.isArray(q.pieces)?q.pieces:[],target=Array.isArray(q.target)?q.target:[],indices=Array.isArray(selected)?selected:[];return {slots:target.map((_,i)=>pieces[indices[i]]||'＿'),selected:indices.map(i=>pieces[i]).filter(x=>x!==undefined),tokens:pieces.map((text,index)=>({text,index,disabled:indices.includes(index)})),ready:indices.length===target.length};}
 function skillRows(report){return Object.entries(report.groups).map(([kind,g])=>({kind,label:names[kind]||kind,value:kind==='pronounce'?(g.practice?'запись выполнена, тоны не оценены':'не проверено'):(g.assessed?g.first+' / '+g.assessed+' с первой попытки':'не проверено')+(g.deferred?' · не проверено: '+g.deferred:'')}));}
 function examHeader(q,index,total,profile){return profile.heading('Экзамен · '+(index+1)+' / '+total)+profile.note(names[q.kind])+profile.prompt(q.q);}
 function choiceExercise(q,profile,options={}){const locked=q.kind==='listen'&&!options.heard;return (q.kind==='listen'?profile.listen(!!options.heard,!!options.failed):'')+profile.wrapChoices(choices(q.choices,profile.choice,locked));}
 function builderExercise(q,selected,profile){const model=builderModel(q,selected);return profile.slots(model)+profile.wrapTokens(model.tokens.map(t=>profile.token(t.text,t.index,t.disabled)).join(''))+profile.builderActions(model.ready);}
 function examReport(tasks,results,profile,legacy=false){const report=root.PandaStreetEngine.report(tasks,results),rows=skillRows(report),count=tasks.filter(q=>q.kind!=='pronounce').length;return profile.report({report,rows,count,legacy});}
 function makeProfile(style){
  const one=style==='lesson1';
  const b1=(text,key,cls='soft',value=null,disabled=false)=>'<button type="button" class="'+cls+'" data-final'+(key?'-'+key:'')+(value===null?'':'="'+esc(value)+'"')+(disabled?' disabled':'')+'>'+esc(text)+'</button>';
  const b2=(text,key,cls='',value='',disabled=false)=>'<button type="button" class="btn '+cls+'" data-action="'+key+'" data-val="'+esc(value)+'"'+(disabled?' disabled':'')+'>'+esc(text)+'</button>';
  const note=text=>'<p class="'+(one?'small':'note')+'">'+esc(text)+'</p>';
  const heading=text=>one?'<h2>🎯 '+esc(text)+'</h2>':'<strong>'+esc(text)+'</strong>';
  return Object.freeze({
   heading,note,prompt:text=>one?'<p>'+esc(text)+'</p>':note(text),
   choice:(text,i,disabled)=>one?b1(text,'','card-choice',i,disabled):b2(text,'examChoice','choice',i,disabled),
   wrapChoices:html=>one?'<div class="grid pg-final-answers">'+html+'</div>':html,
   listen:(heard,failed)=>one?b1('▶ Слушать','audio','soft primary')+'<p class="small" id="final-audio-state">'+(heard?'Выбери перевод.':'Дослушай запись до конца.')+'</p>'+(failed?b1('Аудио недоступно · пропустить без оценки','defer'):''):b2('▶ Слушать','examAudio','primary')+note(heard?'Выбери ответ.':'Дослушай запись до конца.')+(failed?b2('Аудио недоступно · без оценки','examDefer'):''),
   slots:m=>one?'<div class="assemble">'+m.slots.map(x=>'<div class="unit">'+esc(x)+'</div>').join('')+'</div>':'<div class="slot">'+esc(m.selected.join(' ')||'Собери реплику')+'</div>',
   token:(text,i,disabled)=>one?b1(text,'piece','unit',i,disabled):b2(text,'examPick','',i,disabled),
   wrapTokens:html=>'<div class="'+(one?'assemble':'chips')+'">'+html+'</div>',
   builderActions:ready=>one?'<div class="buttons">'+b1('Сброс','clear')+b1('Проверить','build','soft primary',null,!ready)+'</div>':'<div class="actions">'+b2('Сброс','examClear')+b2('Проверить','examBuild','primary','',!ready)+'</div>',
   report:({report,rows,count,legacy})=>one?heading(legacy?'Предыдущее достижение сохранено':'Итог экзамена')+(legacy?'<p>Новый экзамен можно пройти отдельно.</p>':'<p>С первой попытки: '+report.first+' / '+report.assessed+' проверенных заданий. '+(report.assessed<count?'Не все навыки проверены.':'')+'</p>'+rows.map(r=>'<p class="small"><strong>'+esc(r.label)+':</strong> '+esc(r.value)+'</p>').join(''))+'<div class="buttons">'+b1('↻ Пройти '+(count+1)+' заданий заново','retry','soft primary')+'</div>':'<div class="card"><strong>Итог: '+report.first+' / '+report.assessed+' проверенных заданий с первой попытки</strong>'+rows.map(r=>note(r.label+': '+r.value)).join('')+b2('Повторить экзамен','examRetry','primary')+'</div>'
  });
 }
 root.PandaStreetUI=Object.freeze({version:'1.0.0',names,esc,choices,builderModel,skillRows,examHeader,choiceExercise,builderExercise,examReport,makeProfile});
})(globalThis);
