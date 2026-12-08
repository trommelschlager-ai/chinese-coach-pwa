import {wordPitchShared} from './panda-pitch-v35-shared.mjs';
import {analyzeCallPromptV30,describeToneEvidence,analyzeAlignedPrompt} from './panda-tone-validator-v6.mjs?v=38';
import {pauseSeparatedRegions} from './panda-pause-regions-v1.mjs';
import {alignFromReference} from './panda-sentence-align-v4.mjs';
import {prepareStreetASR} from './panda-street-tone-evidence-v1.mjs';
// Worker-only acoustic diagnostics. No grades, network audio upload or progress.
const buffer=(samples,rate)=>({sampleRate:rate,getChannelData:()=>samples});
self.onmessage=({data})=>{
 const {id,phase}=data;
 try{
  if(phase==='measure'){
   const raw=data.samples,rate=data.rate,tokens=Array.from(data.text||'');
   if(!(raw instanceof Float32Array)||!Number.isFinite(rate)||rate<8000||rate>48000||raw.length>rate*12||!tokens.length||tokens.length>20)throw Error('unsupported-input');
   const prep=prepareStreetASR(raw);if(!prep)throw Error('invalid-samples');
   const audio=buffer(prep.samples,rate),points=wordPitchShared(audio);
   let analysis;
   if(tokens.length===1){
    const regions=pauseSeparatedRegions(prep.samples,rate,1);
    analysis=regions?{...analyzeAlignedPrompt(audio,tokens,[{token:tokens[0],...regions[0]}],{precomputedPitch:points}),
       boundarySource:'isolated-region-estimated',canAffectProgress:false}
       :{status:'isolated-region-unverified',boundarySource:null,syllables:[],points,grade:null,canAffectProgress:false};
   }else analysis=analyzeCallPromptV30(audio,tokens,{precomputedPitch:points});
   self.postMessage({id,ok:true,analysis,evidence:describeToneEvidence(analysis),gain:prep.gain,duration:raw.length/rate,grade:null});
  }else if(phase==='align'){
   const {reference,learner,referenceBounds,learnerBounds}=data;
   const result=alignFromReference(buffer(reference.samples,reference.rate),buffer(learner.samples,learner.rate),referenceBounds,learnerBounds);
   self.postMessage({id,ok:true,result,grade:null});
  }else throw Error('unsupported-phase');
 }catch(e){self.postMessage({id,ok:false,error:String(e.message||e),grade:null});}
};
