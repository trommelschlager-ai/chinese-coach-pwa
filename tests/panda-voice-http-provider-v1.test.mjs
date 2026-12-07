import test from 'node:test';
import assert from 'node:assert/strict';
import {createVoiceHttpProvider} from '../assets/panda-voice-http-provider-v1.mjs';
import {createVoiceEngine} from '../assets/panda-voice-engine-v1.mjs';
const classic='zh-CN-XiaoxiaoNeural',street='zh-CN-YunjianNeural';
const response=(voice=classic,type='audio/mpeg',size=4)=>new Response(new Uint8Array(size),{headers:{'content-type':type,'x-panda-voice':voice}});
const fixture=(extra={})=>createVoiceHttpProvider({endpoint:'http://127.0.0.1:8765/v1/tts',getAccessToken:async()=> 'local-test-token',request:async()=>response(),...extra});
test('sends only mode and phrase, authenticated and uncached',async()=>{
 const p=fixture({request:async(url,opts)=>{assert.equal(opts.headers.authorization,'Bearer local-test-token');assert.equal(opts.cache,'no-store');assert.deepEqual(JSON.parse(opts.body),{mode:'street',text:'你好'});return response(street);}});
 assert.equal((await p.synthesize({mode:'street',text:'你好',profile:{voice:'invalid'}})).type,'audio/mpeg');
});
test('wrong voice rejected',async()=>assert.rejects(fixture({request:async()=>response(street)}).synthesize({mode:'classic',text:'你好'}),/VOICE_MISMATCH/));
test('invalid content type rejected',async()=>assert.rejects(fixture({request:async()=>response(classic,'text/html')}).synthesize({mode:'classic',text:'你好'}),/BAD_AUDIO/));
test('oversize stream rejected',async()=>assert.rejects(fixture({maxBytes:3}).synthesize({mode:'classic',text:'你好'}),/AUDIO_LIMIT/));
test('missing token rejected without network',async()=>assert.rejects(fixture({getAccessToken:async()=>'',request:()=>assert.fail()}).synthesize({mode:'classic',text:'你好'}),/AUTH_REQUIRED/));
test('insecure nonlocal endpoint rejected',()=>assert.throws(()=>fixture({endpoint:'http://example.test/v1/tts'}),/Invalid TTS endpoint/));
test('provider server failure leaves text-only engine result',async()=>{
 const engine=createVoiceEngine({provider:fixture({request:async()=>new Response('',{status:503})}),enableGeneration:true});
 assert.equal((await engine.resolve({mode:'classic',text:'你好'})).status,'unavailable');
});
test('approved audio bypasses network and dynamic cache',async()=>{
 const engine=createVoiceEngine({provider:fixture({request:()=>assert.fail()}),approved:{classic:()=>({src:'approved.mp3'})},enableGeneration:true});
 assert.equal((await engine.resolve({mode:'classic',text:'你好',allowCache:true})).origin,'approved');
});
