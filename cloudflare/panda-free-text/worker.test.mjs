import {test} from 'node:test';
import assert from 'node:assert/strict';
import {webcrypto} from 'node:crypto';
import worker from './worker.mjs';
globalThis.crypto ||= webcrypto;
const origin='https://trommelschlager-ai.github.io', token='fake-owner-code-used-only-in-tests-12345';
const question='你喜欢俄罗斯的城市吗？';
const recent='你今天过得怎么样？';
const headers={origin,authorization:'Bearer '+token,'content-type':'application/json','x-panda-consent':'yes'};
function testEnv(reply, quota=true){
 const calls=[],reserves=[];
 const env={FREE_TEXT_ENABLED:'true',OWNER_ACCESS_CODE:token,AI:{run:async (...a)=>{calls.push(a);return reply}},QUOTA:{idFromName:()=>0,get:()=>({fetch:async (...a)=>{reserves.push(a);return new Response('',{status:quota?200:429})}})}};
 return {env,calls,reserves};
}
const out={choices:[{message:{content:'{"zh":"我喜欢圣彼得堡。你呢？","py":"Wǒ xǐhuan Shèng Bǐdébǎo. Nǐ ne?","ru":"Мне нравится Санкт-Петербург. А тебе?"}'},finish_reason:'stop'}]};
const req=(payload,h=headers,path='/api/reply')=>new Request('https://preview.invalid'+path,{method:'POST',headers:h,body:JSON.stringify(payload)});
test('text and bounded history reach the model, not a scenario lookup',async()=>{
 const x=testEnv(out);
 const r=await worker.fetch(req({text:question,history:[{role:'assistant',text:'你好！'}]}),x.env);
 assert.equal(r.status,200);assert.equal((await r.json()).zh,'我喜欢圣彼得堡。你呢？');
 assert.equal(x.calls.length,1);
 assert.equal(x.calls[0][0],'@cf/google/gemma-4-26b-a4b-it');
 assert.equal(x.calls[0][1].chat_template_kwargs.enable_thinking,false);
 const payload=x.calls[0][1];assert.match(payload.messages.at(-1).content,/你喜欢俄罗斯的城市吗/);
 assert.equal(payload.messages.filter(x=>x.role==='system').length,1);
 assert.ok(payload.max_tokens<=180);
 assert.equal(x.reserves.length,1);
});
test('closed by default; denies missing auth, origin, and consent before model',async()=>{
 const x=testEnv(out);
 for(const [h,status,enabled] of [[{...headers,origin:'https://other.invalid'},403,true],[{...headers,authorization:'Bearer wrong'},403,true],[{...headers,'x-panda-consent':'no'},400,true],[headers,503,false]]){
  x.env.FREE_TEXT_ENABLED=enabled?'true':'false';
  assert.equal((await worker.fetch(req({text:recent},h),x.env)).status,status);
 }
 assert.equal(x.calls.length,0);
});
test('no retries after quota or malformed model output',async()=>{
 let x=testEnv(out,false);assert.equal((await worker.fetch(req({text:recent}),x.env)).status,429);assert.equal(x.calls.length,0);
 x=testEnv({response:'not a reply'});assert.equal((await worker.fetch(req({text:recent}),x.env)).status,502);assert.equal(x.calls.length,1);
});
test('payload and history roles are bounded, no duplicated or unauthorized charge',async()=>{
 const x=testEnv(out);
 assert.equal((await worker.fetch(req({text:'甲'.repeat(3600)}),x.env)).status,413);
 assert.equal((await worker.fetch(req({text:recent,history:[{role:'system',text:'bad'}]}),x.env)).status,400);
 assert.equal(x.calls.length,0);assert.equal(x.reserves.length,0);
});
