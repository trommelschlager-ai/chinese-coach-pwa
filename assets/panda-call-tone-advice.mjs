// Shapes are relative semitones. Estimate the speaker's movement from this turn only.
function reliable(s){
 const a=s?.shape;
 return !s?.traceOnly && a?.length===5 && a.every(Number.isFinite)
  && a.every((v,i)=>!i||Math.abs(v-a[i-1])<=6);
}
export function movementThreshold(syllables){
 const ranges=syllables.filter(reliable).map(({shape:a})=>Math.max(...a)-Math.min(...a)).sort((a,b)=>a-b);
 return ranges.length<3?1.5:Math.max(1.1,Math.min(2,ranges[Math.floor(ranges.length/2)]*.4));
}
export function toneAdvice(s,expected,final,threshold){
 if(!reliable(s)||![1,2,3,4].includes(expected))return '';
 const a=s.shape,delta=a[4]-a[0],low=Math.min(...a.slice(1,4));
 const dip=a[0]-low>=threshold && a[4]-low>=threshold;
 if(expected===3){
  if(dip)return 'Слышен изгиб вниз и вверх.';
  if(delta<=-threshold)return final?'Голос идёт вниз. Для полного третьего тона слегка подними голос в конце.':'Голос идёт вниз. Здесь можно закончить слог низко.';
  return final?'Сначала опусти голос, затем слегка подними.':'Опусти голос и задержись внизу.';
 }
 if(expected===1)return Math.max(...a)-Math.min(...a)>threshold*1.5?'Попробуй удержать голос ровно.':'Голос звучит ровно.';
 if(expected===2)return delta>=threshold?'Слышен подъём голоса.':'Подними голос к концу слога.';
 return delta<=-threshold?'Слышно снижение голоса.':'Опусти голос к концу слога.';
}
