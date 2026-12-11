// Retain the last measured voice result independently of the current question
// and live microphone state. Only in-memory derived contours; no audio storage.
export function retainLastVoice(previous, current, heard, enabled=true){
 if(!enabled||current?.status==='off')return null;
 const text=String(heard||'').trim();
 const key=s=>String(s||'').normalize('NFKC').replace(/[\p{P}\s]/gu,'');
 const hasSignal=current?.syllables?.some(s=>s.runs?.some(r=>r.length>=3)||s.shape?.some(Number.isFinite))||current?.pitch?.length>=3;
 if(current?.status==='measured'&&!current.manual&&hasSignal&&text&&(!current.phrase||key(current.phrase)===key(text))){
  return {result:current,heard:text};
 }
 return previous;
}
