// OMPAL published aggregate tone labels only. No fake individual reviewer votes or audio scores.
function inventoryOmpal(data){
 if(!data||typeof data!=="object"||Array.isArray(data))throw new TypeError("Expected OMPAL annotation object");
 const counts={utterances:0,tokens:0,correct:0,incorrect:0,unknown:0,multiOrNonHan:0,singleHanCorrect:0,singleHanIncorrect:0};
 for(const [id,utterance] of Object.entries(data)){
  if(!/^\d+$/.test(id)||!Array.isArray(utterance?.words))throw new TypeError("Invalid annotation row");
  counts.utterances++;
  for(const w of utterance.words){
   counts.tokens++;const tone=w?.tone;
   if(tone===1)counts.correct++;else if(tone===0)counts.incorrect++;else counts.unknown++;
   const single=Array.isArray(w?.text)&&w.text.every(x=>typeof x==="string")&&/^\p{Script=Han}$/u.test(w.text.join(""));
   if(!single)counts.multiOrNonHan++;else if(tone===1)counts.singleHanCorrect++;else if(tone===0)counts.singleHanIncorrect++;
  }
 }
 return {...counts,acousticAccuracy:null,releaseAuthorized:false};
}
export {inventoryOmpal};
