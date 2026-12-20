// Readable explanations and prerecorded Russian narration. No device TTS.
const explanations=Object.freeze({
 'hsk1-have':{
  file:'family',
  text:'有 (yǒu) значит «есть». Чтобы сказать «нет», поставь 没 (méi) перед 有.',
  zh:'我没有哥哥。',py:'Wǒ méiyǒu gēge.',ru:'У меня нет старшего брата.'
 },
 both:{
  file:'market',
  text:'Хочешь назвать два качества одной вещи? Поставь 又 (yòu) перед каждым.',
  zh:'又好看又舒服。',py:'Yòu hǎokàn yòu shūfu.',ru:'И красивая, и удобная.'
 },
 experience:{
  file:null,
  text:'Когда говоришь об опыте, добавь 过 (guo) после глагола. Если такого опыта не было, поставь 没 (méi) перед глаголом.',
  zh:'我没去过上海。',py:'Wǒ méi qù guo Shànghǎi.',ru:'Я не бывал в Шанхае.'
 }
});
export function createGrammarExplanation({doc=document,beforePlay=()=>{}}={}){
 const make=(tag,text)=>{const node=doc.createElement(tag);if(text)node.textContent=text;return node;};
 const details=make('details');details.className='pgc-grammar-explanation';details.hidden=true;
 const summary=make('summary','Объясни по-русски');
 const body=make('div');body.className='pgc-grammar-explanation-body';
 const explanation=make('p'),example=make('p'),zh=make('strong'),py=make('span'),ru=make('span');
 example.className='pgc-grammar-example';zh.lang='zh-CN';example.append(zh,py,ru);
 const button=make('button','Послушать объяснение');button.type='button';
 const status=make('small');status.setAttribute('role','status');
 body.append(explanation,example,button,status);details.append(summary,body);
 let id=null,clip=null;
 function stop(){
  const previous=clip;clip=null;
  if(previous){previous.onended=previous.onerror=null;previous.pause();}
  button.textContent='Послушать объяснение';status.textContent='';
 }
 function setTopic(next){
  const safe=Object.hasOwn(explanations,next)?next:null;
  if(id===safe)return;
  stop();id=safe;details.open=false;details.hidden=!id;
  if(!id)return;
  const entry=explanations[id];
  button.hidden=!entry.file;
  explanation.textContent=entry.text;zh.textContent=entry.zh;py.textContent=entry.py;ru.textContent=entry.ru;
 }
 async function togglePlayback(){
  if(!id||!details.open||!explanations[id].file)return;
  if(clip){stop();return;}
  beforePlay();
  const a=new Audio(new URL('./panda-grammar-ru/'+explanations[id].file+'.mp3',import.meta.url).href);clip=a;
  const fail=()=>{if(clip===a){stop();status.textContent='Запись не загрузилась. Объяснение есть выше.';}};
  a.onended=()=>{if(clip===a)stop();};a.onerror=fail;
  button.textContent='Остановить объяснение';
  try{await a.play();}catch{fail();}
 }
 details.addEventListener('toggle',()=>{
  if(!details.open){stop();return;}
  const panel=details.closest('.pgc-ref-response');
  if(panel)doc.defaultView?.requestAnimationFrame(()=>{if(details.open)panel.scrollTop=Math.max(panel.scrollTop,details.offsetTop-panel.clientHeight+Math.min(details.offsetHeight,panel.clientHeight)+6);});
 });
 button.addEventListener('click',togglePlayback);
 return {details,setTopic,stop};
}
