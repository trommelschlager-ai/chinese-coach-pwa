import {callToneGuide} from './panda-ai-call-tone-targets-v1.mjs?v=2';

const phrases = {
  '今天十一月六号': [['jīn',1,1],['tiān',1,1],['shí',2,2],['yī',1,1],['yuè',4,4],['liù',4,4],['hào',4,4]],
  '我有一个妹妹': [['wǒ',3,2],['yǒu',3,3],['yī',1,2],['ge',0,0],['mèi',4,4],['mei',0,0]],
  '今天很冷': [['jīn',1,1],['tiān',1,1],['hěn',3,2],['lěng',3,3]],
  '你': [['nǐ',3,3]], '好': [['hǎo',3,3]], '我': [['wǒ',3,3]], '是': [['shì',4,4]],
  '学生': [['xué',2,2],['sheng',0,0]], '你好': [['nǐ',3,2],['hǎo',3,3]],
  '我是学生':[['wǒ',3,3],['shì',4,4],['xué',2,2],['sheng',0,0]],
  '你是老师吗':[['nǐ',3,3],['shì',4,4],['lǎo',3,3],['shī',1,1],['ma',0,0]]
};
const takes=new WeakMap(), analyses=new WeakMap();
const ns='http://www.w3.org/2000/svg';
const make=(tag,cls,txt)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(txt)el.textContent=txt;return el};
function spark(points,extent,guide){
  const svg=document.createElementNS(ns,'svg');
  svg.setAttribute('viewBox','0 0 110 44');svg.setAttribute('preserveAspectRatio','none');svg.setAttribute('aria-hidden','true');
  const grid=document.createElementNS(ns,'path');grid.setAttribute('d','M4 9H106 M4 22H106 M4 35H106');grid.setAttribute('class','pg-tone-grid');svg.append(grid);
  const track=document.createElementNS(ns,'path');let d='';
  for(let i=0;i<points.length;i++){
    const [x,y,br]=points[i];if(!Number.isFinite(x)||!Number.isFinite(y))continue;
    d+=(i&&!br?'L':'M')+(5+100*x).toFixed(2)+' '+(22-18*Math.max(-1,Math.min(1,y/extent))).toFixed(2)+' ';
  }
  track.setAttribute('d',d);track.setAttribute('class',guide?'pg-tone-guide':'pg-tone-voice');
  track.setAttribute('vector-effect','non-scaling-stroke');svg.append(track);return svg;
}
const normalized=text=>String(text).replace(/[\p{P}\s]/gu,'');
function render(panel,text,result){
  const zh=normalized(text),spec=phrases[zh];
  const phrase=make('strong','pg-tone-title','Сравнение тонов · '+zh);
  panel.replaceChildren(phrase);panel.hidden=false;
  const hasVoice=result.pitch?.length>1;
  panel.dataset.voice=hasVoice?'measured':'unavailable';
  const extent=hasVoice?Math.max(6,Math.ceil(Math.max(...result.pitch.map(x=>Math.abs(x[1]))))):6;
  const grid=()=>{const g=make('div','pg-tone-slots');g.style.setProperty('--tone-count',spec.length);return g;};
  const cell=(data,guide,empty='—')=>{const c=make('div','pg-tone-cell');c.append(data?.length?spark(data,extent,guide):make('span','pg-tone-empty',empty));return c;};
  panel.append(make('p','pg-tone-caption','Образец · схема тона'));
  const top=grid();
  spec.forEach(([py,lexical,expected],i)=>{
    const wrap=make('div','pg-tone-syllable');
    const label=make('span','pg-tone-syllable-label',Array.from(zh)[i]+' '+py);
    const tone=make('span','pg-tone-number',expected===0?'нейтр.':expected===lexical?String(expected):lexical+' → '+expected);
    const y=callToneGuide({expected},i,spec.length);
    wrap.append(label,tone,cell(y?.map((v,j)=>[j/(y.length-1),v]),true,expected===0?'нейтр.':'—'));
    top.append(wrap);
  });
  panel.append(top,make('p','pg-tone-caption pg-tone-caption-voice','Твой голос · запись'));
  if(hasVoice && result.parts?.length===spec.length){
    const bottom=grid();result.parts.forEach(part=>bottom.append(cell(part,false)));
    panel.append(bottom,make('p','pg-tone-note',spec.length===1?'Относительная высота голоса. Это не оценка.':'Границы слогов приблизительные. Это не оценка.'));
  } else if(hasVoice){
    panel.append(cell(result.pitch,false),make('p','pg-tone-note','Общая линия записи: слоги не удалось надёжно разделить. Без оценки.'));
  } else {
    panel.append(make('p','pg-tone-note',result.reason==='duration'?'Для графика нужна короткая запись: одно слово или фраза до 12 секунд.':'Не удалось выделить голос. Попробуй говорить ближе к микрофону и запиши ещё раз.'));
  }
}
async function analyze(blob,count){
  const Context=window.OfflineAudioContext||window.webkitOfflineAudioContext;
  if(!blob?.size||blob.size>4000000||!Context||!window.Worker)return {reason:'unsupported'};
  const decoded=await new Context(1,1,16000).decodeAudioData(await blob.arrayBuffer());
  if(decoded.duration<.15||decoded.duration>12)return {reason:'duration'};
  const samples=Float32Array.from(decoded.getChannelData(0));
  return new Promise(resolve=>{
    const worker=new Worker(new URL('./panda-go-tone-compare-yin-v1.worker.mjs',import.meta.url),{type:'module'});
    const timer=setTimeout(()=>finish({reason:'timeout'}),9000);
    const finish=result=>{clearTimeout(timer);worker.terminate();resolve(result);};
    worker.onmessage=e=>finish(e.data||{reason:'analysis'});
    worker.onerror=()=>finish({reason:'analysis'});
    worker.postMessage({samples,rate:decoded.sampleRate,count},[samples.buffer]);
  });
}
export async function showToneComparison(panel,text,blob){
  if(!panel?.isConnected||!phrases[normalized(text)])return;
  const take={};
  takes.set(panel,take);
  panel.hidden=false;panel.dataset.voice='processing';panel.dataset.tonePalette='yin';
  panel.replaceChildren(make('p','pg-tone-caption','Строю линию твоего голоса…'));
  let result;
  try{
    if(blob?.size){
      if(!analyses.has(blob))analyses.set(blob,analyze(blob,phrases[normalized(text)].length).catch(()=>({reason:'analysis'})));
      result=await analyses.get(blob);
    }else result={reason:'quiet'};
  }catch{result={reason:'analysis'};}
  if(panel.isConnected&&takes.get(panel)===take){
    render(panel,text,result);
    // Reveal a new comparison without scrolling the page or moving the navigation bar.
    requestAnimationFrame(()=>requestAnimationFrame(()=>{
      if(!panel.isConnected||takes.get(panel)!==take)return;
      const stage=panel.closest('#pg-content');
      if(!stage||getComputedStyle(stage).overflowY==='clip')return;
      const frame=stage.getBoundingClientRect(),box=panel.getBoundingClientRect();
      const gap=box.bottom-frame.bottom+9;
      if(gap>0)stage.scrollTop+=box.height<=frame.height-18?gap:Math.max(0,box.top-frame.top-7);
    }));
  }
}

// Recording controls already owned by the lesson. No extra microphone,
// recognition, storage or completion gate. The panel is tied to this DOM take.
export function mountRecordedTone(anchor,text,blob){
 if(!anchor?.isConnected||!phrases[normalized(text)]||!blob?.size)return;
 const parent=anchor.parentElement;
 parent.querySelector('[data-go-recorded-tone]')?.remove();
 const panel=make('div','pg-tone-compare');panel.hidden=true;
 panel.dataset.goRecordedTone='';panel.setAttribute('aria-live','polite');
 anchor.insertAdjacentElement('afterend',panel);
 return showToneComparison(panel,text,blob);
}
