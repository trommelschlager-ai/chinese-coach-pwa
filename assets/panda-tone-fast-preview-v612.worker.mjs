import {measurePreview} from './panda-tone-fast-preview-v612.mjs';
self.onmessage=({data})=>{try{const start=performance.now(),result=measurePreview(data.samples,data.sampleRate);self.postMessage({...result,analysisMs:performance.now()-start});}catch{self.postMessage({status:'unavailable',runs:[],duration:0,grade:null,canAffectProgress:false});}};
