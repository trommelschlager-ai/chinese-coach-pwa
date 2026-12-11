import {callToneTarget,callToneGuide} from './panda-ai-call-tone-targets-v1.mjs?v=2';

const key=s=>String(s??'').normalize('NFKC').replace(/[\p{P}\s]/gu,'');
const examples=new Map(Object.entries({
 '我有点忙':[['wǒ',3,null],['yǒu',3,2],['diǎn',3],['máng',2]],
 '有点忙':[['yǒu',3,2],['diǎn',3],['máng',2]],
 '还行吧':[['hái',2],['xíng',2],['ba',0]],
 '我在上班':[['wǒ',3],['zài',4],['shàng',4],['bān',1]],
 '在上班':[['zài',4],['shàng',4],['bān',1]],
 '我在工作':[['wǒ',3],['zài',4],['gōng',1],['zuò',4]],
 '我零二年的':[['wǒ',3],['líng',2],['èr',4],['nián',2],['de',0]],
 '你呢':[['nǐ',3],['ne',0]],
 '我零二年的你呢':[['wǒ',3],['líng',2],['èr',4],['nián',2],['de',0],['nǐ',3],['ne',0]],
 '我今年三十五岁':[['wǒ',3],['jīn',1],['nián',2],['sān',1],['shí',2],['wǔ',3],['suì',4]],
 '我今年四十四岁你呢':[['wǒ',3],['jīn',1],['nián',2],['sì',4],['shí',2],['sì',4],['suì',4],['nǐ',3],['ne',0]],
 '我一个月挣五千块':[['wǒ',3],['yí',1,2],['ge',0],['yuè',4],['zhèng',4],['wǔ',3],['qiān',1],['kuài',4]],
 '我一个月大概挣八千块':[['wǒ',3],['yī',1,2],['ge',0],['yuè',4],['dà',4],['gài',4],['zhèng',4],['bā',1],['qiān',1],['kuài',4]],
 '我的工资是七千块':[['wǒ',3],['de',0],['gōng',1],['zī',1],['shì',4],['qī',1],['qiān',1],['kuài',4]],
 '我还是单身呢':[['wǒ',3],['hái',2],['shì',4],['dān',1],['shēn',1],['ne',0]],
 '这个嘛不太方便说':[['zhè',4],['ge',0],['ma',0],['bú',2],['tài',4],['fāng',1],['biàn',4],['shuō',1]]
}));
export function targetFor(text,hint){
 const zh=key(text),example=examples.get(zh),existing=callToneTarget(zh);
 const han=Array.from(zh);
 if(example)return {zh,syllables:example.map(([py,lexical,...rest],i)=>({han:han[i],py,lexical,expected:rest.length?rest[0]:lexical}))};
 if(existing)return existing;
 if(zh===key(hint?.[0])){
  const tokens=String(hint?.[1]??'').match(/[a-zü\u0100-\u024f\u0300-\u036f]+/giu)??[];
  if(tokens.length===han.length&&han.length<=14){
   const marks=['\u0304','\u0301','\u030c','\u0300'];
   return {zh,referenceOnly:true,syllables:tokens.map((py,i)=>{const lexical=marks.findIndex(m=>py.normalize('NFD').includes(m))+1;return {han:han[i],py,lexical,expected:lexical}})};
  }
 }
 return null;
}
export async function analyze(blob,text,target){
 const Context=window.OfflineAudioContext||window.webkitOfflineAudioContext;
 if(!blob?.size||!Context)return null;
 try{
  const decoded=await new Context(1,1,16000).decodeAudioData(await blob.arrayBuffer());
  if(decoded.duration<.18||decoded.duration>12)return null;
  const samples=Float32Array.from(decoded.getChannelData(0));
  return await new Promise(resolve=>{
   const w=new Worker(new URL('./panda-street-call-tone-worker-v1.mjs?v=1',import.meta.url),{type:'module'});
   const stop=setTimeout(()=>done(null),12000);
   function done(data){clearTimeout(stop);w.terminate();resolve(data?.status==='measured'?data:null)}
   w.onmessage=e=>done(e.data);w.onerror=()=>done(null);
   w.postMessage({text,sampleRate:decoded.sampleRate,samples,reviewedTarget:target?.referenceOnly?null:target},[samples.buffer]);
  });
 }catch{return null}
}
function spark(values,width=46,height=16,dash=false){
 const xmlns='http://www.w3.org/2000/svg',svg=document.createElementNS(xmlns,'svg');svg.setAttribute('viewBox','0 0 '+width+' '+height);svg.setAttribute('aria-hidden','true');
 if(!Array.isArray(values)||values.length<2)return svg;
 let path='',prior=false;
 values.forEach((v,i)=>{const pair=Array.isArray(v),y=pair?v[1]:v;if(!Number.isFinite(y)){prior=false;return}
  const x=pair?v[0]:i/(values.length-1);if(!Number.isFinite(x)){prior=false;return}
  path+=(prior?' L':' M')+(2+Math.min(1,Math.max(0,x))*(width-4)).toFixed(1)+' '+(height/2-Math.max(-1,Math.min(1,y/(pair?10:4)))*(height/2-2)).toFixed(1);prior=true;
 });
 const line=document.createElementNS(xmlns,'path');line.setAttribute('d',path);line.setAttribute('fill','none');line.setAttribute('stroke',dash?'#43c97d':'#55aaff');line.setAttribute('stroke-width',dash?'1.15':'1.8');if(dash)line.setAttribute('stroke-dasharray','2.3 2');svg.append(line);return svg;
}
function el(tag,cls='',txt=''){const x=document.createElement(tag);if(cls)x.className=cls;if(txt)x.textContent=txt;return x}
export function paint(panel,s,recheck=true){
 const {text,target,phase,actual}=s,syllables=target?.syllables??[];
 const row=el('div','street-tone-head');
 const title=phase==='recording'?'Записываю голос…':phase==='processing'?'Строю график голоса…':actual?'Твой голос · '+text:syllables.length?'Тоны образца · '+text:'Шкала тонов · '+text;
 row.append(el('strong','',title));
 if(recheck&&phase!=='recording'&&phase!=='processing'){const b=el('button','','Записать тоны');b.type='button';b.dataset.ui='tone';row.append(b)}
 const kids=[row];
 if(actual?.pitch?.length)kids.push(spark(actual.pitch,240,23));
 if(syllables.length&&syllables.length<=12&&phase!=='recording'&&phase!=='processing'){
  const cells=el('div','street-tone-cells');cells.style.setProperty('--tone-count',String(Math.min(syllables.length,6)));
  syllables.forEach((a,i)=>{
   const cell=el('span','street-tone-cell'),measured=actual?.syllables?.[i]?.shape;
   const tone=a.expected===null?'контекст':a.lexical!==a.expected?a.lexical+' → '+a.expected:String(a.expected);
   cell.append(el('b','',a.han+' '+a.py),el('small','',tone),spark(callToneGuide(a,i,syllables.length),46,16,true));
   if(measured)cell.append(spark(measured,46,16,false));
   cells.append(cell);
  });
  kids.push(cells);
 }
 if(phase!=='recording'&&phase!=='processing'){
  const msg=actual?'Зелёный — образец. Синий — голос ученика. Без подтверждённой оценки.':phase==='unavailable'?'Не удалось выделить голос. Можно записать ещё раз.':syllables.length?'Зелёный — образец, не запись и не оценка.':'Браузер вернул только текст. Запиши голос для графика.';
  kids.push(el('small','street-tone-note',msg));
 }
 panel.replaceChildren(...kids);panel.hidden=false;
}
