// Session-local display state; never retain the audio itself.
export function createToneDisplayMemory(){
 let last=null;
 return Object.freeze({
  clear(){last=null;},
  select(result,heard=''){
   if(result.status==='off'){last=null;return {result,heard,retained:false};}
   if(result.manual)return {result,heard,retained:false};
   const measured=result.status==='measured'&&(result.pitch?.some(p=>Array.isArray(p)&&p.every(Number.isFinite))||result.syllables?.some(s=>s.shape?.some(Number.isFinite)));
   if(measured){
    // An unconfirmed contour has no syllable association. Preserve that fact.
    last={result,heard:result.phrase?String(result.phrase):''};
    return {...last,retained:false};
   }
   if(last)return {...last,retained:true,currentStatus:result.status};
   return {result,heard,retained:false};
  }
 });
}
