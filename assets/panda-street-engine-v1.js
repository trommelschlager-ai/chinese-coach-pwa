/* Panda Street HSK2 Engine 1.0 — pure shared learning rules; no artwork, audio or DOM. */
(function(root){
 'use strict';
 function missing(requirements){return requirements.filter(row=>!row[0]);}
 function matchTokens(pieces,indices,target){
  if(!Array.isArray(pieces)||!Array.isArray(indices)||!Array.isArray(target)||indices.length!==target.length||new Set(indices).size!==indices.length)return false;
  return indices.every((index,i)=>Number.isInteger(index)&&index>=0&&index<pieces.length&&pieces[index]===target[i]);
 }
 function report(checks,results){
  const groups={};for(let i=0;i<checks.length;i++){const kind=checks[i].kind,r=results[i],g=groups[kind]||(groups[kind]={total:0,assessed:0,first:0,practice:0,deferred:0});g.total++;if(r==='first'||r==='retry'){g.assessed++;if(r==='first')g.first++;}if(r==='practice')g.practice++;if(r==='deferred')g.deferred++;}
  const totals=Object.values(groups).reduce((a,g)=>({assessed:a.assessed+g.assessed,first:a.first+g.first}),{assessed:0,first:0});return {...totals,groups};
 }
 function completed(items,records,key){return items.every((_,i)=>records?.[key(i)]===true);}
 function normalize(text){return String(text??'').normalize('NFC').replace(/[\s\p{P}]/gu,'');}
 function shuffleIndices(length,random=Math.random){const out=Array.from({length},(_,i)=>i);for(let i=out.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[out[i],out[j]]=[out[j],out[i]];}return out;}
 function firstResult(errors,index){return errors?.[index]?'retry':'first';}
 root.PandaStreetEngine=Object.freeze({version:'1.0.0',missing,matchTokens,report,completed,normalize,shuffleIndices,firstResult});
})(globalThis);
