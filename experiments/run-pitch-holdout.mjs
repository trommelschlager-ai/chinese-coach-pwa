import fs from 'node:fs';
import {wordPitch as v3} from '../assets/panda-tone-popup-premium-v1.mjs';
import {wordPitch as v4} from './panda-pitch-v4-harmonic.mjs';
import {wordPitch as v5} from './panda-pitch-v5-fusion.mjs';
const items=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
const result=items.map(({id,rate,samples})=>{
 const buf={sampleRate:rate,getChannelData:()=>Float32Array.from(samples)};
 return {id,v3:v3(buf),v4:v4(buf),v5:v5(buf)};
});
fs.writeFileSync(process.argv[3],JSON.stringify(result));
