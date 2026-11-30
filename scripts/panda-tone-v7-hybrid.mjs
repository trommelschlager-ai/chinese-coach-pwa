// Frozen experimental decision rule; not loaded by lessons.
// A tone-specific check supplements V6 acoustic distance; disagreement abstains.
// Thresholds are exploratory, predeclared before OMPAL evaluation.
export function hybrid({expected,distance,mirror,pronounced,pronProb}){
 if(![1,2,3,4].includes(expected)||!Number.isFinite(distance))return 'uncertain';
 const v6=distance<=1.5?'accept':distance>=3.5?'reject':'uncertain';
 const neural=Number.isFinite(pronProb)&&pronounced!=null?(pronounced===expected&&pronProb>=.6?'accept':pronounced!==expected&&pronProb<=.2?'reject':'uncertain'):'uncertain';
 const shape=[1,2,3,4].includes(mirror)?(mirror===expected?'accept':'reject'):'uncertain';
 // No special trust in a third-tone classifier on nonfinal half-thirds.
 const secondary=expected===3?shape:neural;
 if(v6===secondary&&v6!=='uncertain')return v6;
 return 'uncertain';
}
