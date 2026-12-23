import test from 'node:test';import assert from 'node:assert/strict';import {courseFlightScore} from './flight-ise.mjs';
test('only validated one-syllable targets for authenticated learners, with rate limiting',async()=>{
 const grant={id:'a'}, env={ISE_APP_ID:'x',ISE_API_KEY:'y',ISE_API_SECRET:'z',FLIGHT_SCORE_LIMITER:{limit:async({key})=>({success:key==='flight:a'})}};
 const f=courseFlightScore(async(_e,pcm,word,tone)=>{assert.ok(pcm.length>=6400);assert.equal(word,'来');assert.equal(tone,2);return {kind:'valid',toneScore:100,phoneScore:100,error:0}});
 const req=(word='来')=>new Request('https://course.example/api/panda-flight/score?word='+encodeURIComponent(word),{method:'POST',headers:{Origin:'https://course.example','Content-Type':'application/octet-stream'},body:new Int16Array(4000).fill(3000)});
 assert.equal((await f(req(),env,null)).status,401);
 assert.equal((await f(req('鱼'),env,grant)).status,400);
 assert.equal((await f(req(),env,{id:'b'})).status,429);
 let r=await f(req(),env,grant);assert.equal(r.status,200);assert.equal((await r.json()).toneScore,100);
});
