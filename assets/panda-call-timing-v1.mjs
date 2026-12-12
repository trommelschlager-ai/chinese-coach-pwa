// Performance timings only, for this tab. No audio, words, or credentials.
export function createTurnTiming(clock=()=>performance.now()){
 let row=null,last=null;
 const valid=(id)=>row?.id===id;
 let next=0;
 return {
  capture(){row={id:++next,recorded:null,request:null,recognized:null};return next},
  recorded(id){if(valid(id))row.recorded=clock();},
  request(){if(!row||row.recorded===null)return null;row.request=clock();return row.id;},
  recognized(id){if(valid(id)&&row.request!==null)row.recognized=clock();},
  clear(id){if(valid(id))row=null;},
  played(){
   if(!row||row.recognized===null)return null;
   const at=clock();
   last=Object.freeze({prepareMs:Math.round(row.request-row.recorded),recognitionMs:Math.round(row.recognized-row.request),replyMs:Math.round(at-row.recognized),totalMs:Math.round(at-row.recorded)});
   row=null;return last;
  },
  latest:()=>last
 };
}
