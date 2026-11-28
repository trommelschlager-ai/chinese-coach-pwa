import {toneTarget,reviewAlignedSyllables,ABOUT_ME_DIAGNOSTIC_TEXTS,ISOLATED_DIAGNOSTIC_TEXTS} from './panda-tone-validator-context-v01.mjs';


export function parseLocalDiagnostic(raw,expectedText){
 if(typeof raw!=='string'||raw.length>2000000)throw new TypeError('Файл слишком большой или недоступен.');
 const data=JSON.parse(raw);
 if(!data||typeof data!=='object'||Array.isArray(data)||data.format!=='panda-dual-praat-v1')throw new TypeError('Требуется JSON двух измерений Praat.');
 const target=toneTarget(expectedText), actual=toneTarget(data.text);
 if(!target||!actual||target.zh!==actual.zh)throw new TypeError('Текст файла не совпадает с заданием.');
 if(!Array.isArray(data.points)||data.points.length>10000||!Number.isFinite(data.duration)||data.duration<=0||data.duration>30)throw new TypeError('Некорректная запись.');
 // File claims alone never verify the speaker, words, or boundaries.
 return reviewAlignedSyllables({text:target.zh,points:data.points,duration:data.duration,intervals:data.intervals,boundarySource:'manual',textVerified:false});
}
export function mountValidatorDiagnostic(host,{listenReference,onTarget}={}){
 const make=(tag,txt)=>{const n=document.createElement(tag);if(txt!==undefined)n.textContent=txt;return n;};
 const root=make('details');root.dataset.pandaValidator='';root.append(make('summary','PANDA TONE VALIDATOR · диагностика'));
 root.append(make('p','Экспериментальный режим. Образцы — для прослушивания. Микрофон работает локально. Оценка тонов пока отключена.'));
 const select=make('select');select.setAttribute('aria-label','Задание для записи');for(const [label,texts] of [['Урок «О себе»',ABOUT_ME_DIAGNOSTIC_TEXTS],['Контрольные слоги',ISOLATED_DIAGNOSTIC_TEXTS],['PANDA MIRROR',['麻']]]){const group=make('optgroup');group.label=label;for(const zh of texts){const t=toneTarget(zh);const option=make('option',zh+' · '+t.syllables.map(s=>s.pinyin).join(' '));option.value=zh;group.append(option);}select.append(group);}root.append(select);
 const learn=make('p'),output=make('div');output.setAttribute('role','status');
 const button=make('button','🔊 Прослушать образец');button.type='button';button.className='soft';
 const input=make('input');input.type='file';input.accept='.json,application/json';input.setAttribute('aria-label','Локальный диагностический файл Praat');let generation=0;
 function refresh(){generation++;input.value='';output.replaceChildren();button.disabled=ISOLATED_DIAGNOSTIC_TEXTS.includes(select.value);const t=toneTarget(select.value);onTarget?.(t);learn.textContent=t.syllables.map(s=>s.han+' '+s.pinyin+' · '+(s.lexical===0?'нейтральный тон':s.lexical+'-й тон')).join(' | ');}
 select.addEventListener('change',refresh);button.addEventListener('click',async()=>{try{await listenReference?.(select.value);}catch{output.textContent='Не удалось прослушать образец.';}});
 input.addEventListener('change',async()=>{const file=input.files?.[0],ticket=++generation,text=select.value;output.replaceChildren();if(!file)return;
  try{if(file.size>2000000)throw Error('Файл слишком большой.');const result=parseLocalDiagnostic(await file.text(),text);if(ticket!==generation||!root.isConnected)return;
   if(result.status==='manual-boundaries-required'){output.textContent='Требуются границы каждого слога.';return;}
   for(const s of result.syllables){const q=({usable:'Измерение устойчиво',uncertain:'Измерение нестабильно',insufficient:'Недостаточно данных'})[s.acoustic.q];const row=make('p',s.han+' '+s.pinyin+' — '+q+(Number.isFinite(s.acoustic.delta)?' · изменение высоты '+s.acoustic.delta.toFixed(1)+' пт':''));output.append(row);}
   output.append(make('p','Границы и текст требуют проверки. Баллы за произношение не начисляются.'));
  }catch(e){if(ticket===generation&&root.isConnected)output.textContent=e.message||'Не удалось прочитать файл.';}
 });
 const patterns=make('details');patterns.append(make('summary','Тоны в связной речи'));
 for(const [text,example] of [['你好','ní hǎo · первый из двух третьих тонов становится вторым'],['一天','yì tiān · 一 перед первым тоном'],['一个','yí ge · 一 перед исходным четвёртым тоном 个'],['不是','bú shì · 不 перед четвёртым тоном'],['不来','bù lái · 不 сохраняет четвёртый тон'],['妈妈','māma · второй слог краткий, нейтральный']]){
   if(toneTarget(text))patterns.append(make('p',text+' · '+example));
 }
 root.append(learn,button,patterns,make('p','Для разработчика: открыть локальный JSON с двумя измерениями Praat и границами слогов. Файл не отправляется и не сохраняется.'),input,output);refresh();host.append(root);return root;
}
