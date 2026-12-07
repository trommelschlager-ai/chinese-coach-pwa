import test from 'node:test';
import assert from 'node:assert/strict';
import {enableLocalCallVoice,disableLocalCallVoice,resolveLocalCallAudio,connectStagingCallVoice} from '../assets/panda-call-voice-engine-v1.mjs';
import {createCallVoicePlayer} from '../assets/panda-ai-call-voice-v1.mjs';
const blob=()=>new Blob(['audio'],{type:'audio/mpeg'});
const local=()=>Object.defineProperty(globalThis,'location',{value:{hostname:'localhost'},configurable:true});
const reset=()=>{disableLocalCallVoice();delete globalThis.location};
const event={mode:'classic',level:2,kind:'correct'};
test('public origin cannot enable experimental call generation',()=>{
 Object.defineProperty(globalThis,'location',{value:{hostname:'example.org'},configurable:true});
 try{assert.throws(()=>enableLocalCallVoice({resolve(){}}),/LOCAL_TEST_ONLY/)}finally{reset()}
});
test('adapter preserves character and never caches private turn',async()=>{
 local();try{
 let args;let revoked=0;
 enableLocalCallVoice({async resolve(q){args=q;return {status:'ready',origin:'generated',mode:q.mode,blob:blob()}}});
 const clip=await resolveLocalCallAudio('street','你好',{createUrl:()=> 'blob:test',revokeUrl:()=>revoked++});
 assert.deepEqual(args,{mode:'street',text:'你好',allowCache:false});assert.equal(clip.src,'blob:test');
 clip.release();clip.release();assert.equal(revoked,1);
 }finally{reset()}
});
test('late response after cancellation creates no audio URL',async()=>{
 local();try{
 let finish,current=true;
 enableLocalCallVoice({resolve:()=>new Promise(r=>finish=r)});
 const task=resolveLocalCallAudio('street','你好',{isCurrent:()=>current,createUrl:()=>assert.fail()});
 current=false;finish({status:'ready',origin:'generated',mode:'street',blob:blob()});
 assert.equal(await task,null);
 }finally{reset()}
});
test('wrong character response rejected',async()=>{
 local();try{enableLocalCallVoice({async resolve(){return {status:'ready',origin:'generated',mode:'street',blob:blob()}}});assert.equal(await resolveLocalCallAudio('classic','你好'),null)}finally{reset()}
});
function fixture(exact=null){
 const played=[],states=[],captions=[];let stops=0;
 const player=createCallVoicePlayer({resolveLine:()=>exact,chooseReaction:()=>null,stopMic:()=>stops++,onState:x=>states.push(x),onUtterance:x=>captions.push(x),audioFactory:src=>({play(){played.push(src);this.onplaying?.();queueMicrotask(()=>this.onended?.());return Promise.resolve()},pause(){}})});
 return {player,played,states,captions,stops:()=>stops};
}
test('classic approved recording always wins',async()=>{
 local();try{enableLocalCallVoice({resolve:()=>assert.fail('provider called')});const f=fixture({src:'approved.mp3'});assert.equal((await f.player.playTurn({event,line:{hanzi:'你好',pinyin:'Nǐ hǎo',ru:'Привет'}})).status,'played');assert.deepEqual(f.played,['approved.mp3'])}finally{reset()}
});
test('classic new phrase plays approved profile audio and exact subtitle',async()=>{
 local();try{
 enableLocalCallVoice({async resolve(q){assert.equal(q.mode,'classic');return {status:'ready',origin:'generated',mode:q.mode,blob:blob()}}});
 const f=fixture();const line={hanzi:'新句子',pinyin:'xīn jùzi',ru:'Новое предложение'};
 assert.equal((await f.player.playTurn({event,line})).status,'played');assert.match(f.played[0],/^blob:/);assert.ok(f.states.includes('preparing'));assert.ok(f.stops()>0);assert.ok(f.captions.some(c=>c?.hanzi===line.hanzi&&c.ru===line.ru));assert.equal(f.player.isBusy(),false);
 }finally{reset()}
});
test('classic hanging up while generating prevents playback',async()=>{
 local();try{
 let finish;enableLocalCallVoice({resolve:()=>new Promise(r=>finish=r)});const f=fixture();
 const task=f.player.playTurn({event,line:'你好'});f.player.cancel();finish({status:'ready',origin:'generated',mode:'classic',blob:blob()});
 assert.equal((await task).status,'cancelled');assert.equal(f.played.length,0);assert.equal(f.player.isBusy(),false);
 }finally{reset()}
});
test('unavailable dynamic voice returns text-only status',async()=>{
 local();try{enableLocalCallVoice({async resolve(){return {status:'unavailable',mode:'classic'}}});const f=fixture();assert.equal((await f.player.playTurn({event,line:'你好'})).status,'missing-line');assert.equal(f.player.isBusy(),false);assert.equal(f.played.length,0)}finally{reset()}
});

test('cache-enabled call adapter persists only exact reviewed reusable phrases',async()=>{
 local();try{const seen=[];enableLocalCallVoice({async resolve(q){seen.push(q);return {status:'missing',mode:q.mode}}},{cacheReusable:true});
 for(const text of ['好，那你先忙吧！','好，那你先忙吧？','我叫小明。'])await resolveLocalCallAudio('street',text);
 assert.deepEqual(seen.map(x=>x.allowCache),[true,false,false]);}finally{reset()}
});

test('expanded public vocabulary and ordinary replies are automatically reusable; private or unseen text is not',async()=>{
 const {isReusableVoiceText,reusableVoiceCount}=await import('../assets/panda-voice-reusable-catalog-v1.mjs');
 assert.ok(reusableVoiceCount>1500);
 for(const text of ['你好','学习','现在','你叫什么名字？','你为什么想学中文？','好，那你先忙吧！'])assert.equal(isReusableVoiceText(text),true,text);
 for(const text of ['我叫小明。','我叫安东。','我的电话号码是123456789。','好，那你先忙吧？'])assert.equal(isReusableVoiceText(text),false,text);
 local();try{const seen=[];enableLocalCallVoice({async resolve(q){seen.push(q);return {status:'missing',mode:q.mode}}},{cacheReusable:true});
 for(const text of ['学习','你叫什么名字？','我叫安东。'])await resolveLocalCallAudio('classic',text);
 assert.deepEqual(seen.map(x=>x.allowCache),[true,true,false]);}finally{reset()}
});

test('private HTTPS staging sends only static public text, same origin and temporary bearer',async()=>{
 Object.defineProperty(globalThis,'location',{value:{hostname:'voice.example.test',protocol:'https:',origin:'https://voice.example.test'},configurable:true});
 Object.defineProperty(globalThis,'isSecureContext',{value:true,configurable:true});
 try{let calls=0;const api=await connectStagingCallVoice({providerId:'azure-speech-stage-v1',getAccessToken:async()=> 'temporary-test-token',cache:new Map(),request:async(url,opts)=>{calls++;assert.equal(url,'https://voice.example.test/v1/tts');assert.equal(opts.headers.authorization,'Bearer temporary-test-token');assert.deepEqual(JSON.parse(opts.body),{mode:'street',text:'学习'});return new Response(blob(),{headers:{'content-type':'audio/mpeg','x-panda-voice':'zh-CN-YunjianNeural'}});}});
 assert.equal(await resolveLocalCallAudio('street','我叫安东。'),null);const c=await resolveLocalCallAudio('street','学习',{createUrl:()=> 'blob:test'});assert.equal(c.src,'blob:test');c.release();assert.equal(calls,1);api.disconnect();assert.equal(await resolveLocalCallAudio('street','学习'),null);
 }finally{reset();delete globalThis.isSecureContext;}
});
test('staging cannot activate on public Github Pages or insecure origin',async()=>{
 Object.defineProperty(globalThis,'isSecureContext',{value:true,configurable:true});
 try{for(const loc of [{hostname:'trommelschlager-ai.github.io',protocol:'https:'},{hostname:'voice.example.test',protocol:'http:'}]){Object.defineProperty(globalThis,'location',{value:loc,configurable:true});await assert.rejects(connectStagingCallVoice({}),/PRIVATE_HTTPS_STAGE_REQUIRED/);}}finally{reset();delete globalThis.isSecureContext;}
});
