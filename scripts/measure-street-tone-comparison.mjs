import {createInterface} from 'node:readline';
import {analyzePrompt} from '../assets/panda-tone-validator-v6.mjs';
import {classifyMandarinTone} from './external-toneClassifier.ts';
for await (const line of createInterface({input:process.stdin,crlfDelay:Infinity})){
 const q=JSON.parse(line);
 try{
 const raw=Buffer.from(q.pcm,'base64');
 const x=Float32Array.from({length:raw.length/4},(_,i)=>raw.readFloatLE(i*4));
 const a=analyzePrompt({sampleRate:16000,getChannelData:()=>x},[q.char]);
 const heuristic=classifyMandarinTone(q.praat);
 console.log(JSON.stringify({id:q.id,shape:a.syllables[0]?.contour?.shape??null,status:a.status,heuristic}));
 }catch(e){console.log(JSON.stringify({id:q.id,error:String(e)}))}
}