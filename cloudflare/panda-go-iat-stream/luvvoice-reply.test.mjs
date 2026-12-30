import test from 'node:test';
import assert from 'node:assert/strict';
import * as tts from './luvvoice-reply.mjs';
const reply='你刷完牙后会洗脸吗？';
const mp3=Uint8Array.from([0xff,0xfb,0x90,0x64,...Array(413).fill(0)]);
const b64=Buffer.from(mp3).toString('base64');
const env={PANDA_LUVVOICE_PILOT:'yes',PANDA_LUVVOICE_API_TOKEN:'test-token',PANDA_LUVVOICE_RATE:'-20',PANDA_LUVVOICE_VOLUME:'0',PANDA_LUVVOICE_PITCH:'0'};
const fixture=(response={success:true,audio_data:b64})=>{const calls=[];return {calls,request:async(url,opts)=>{calls.push({url,opts});return Response.json(response)}}};
test('dynamic reply uses documented API, approved preset, exact generated text, server token',async()=>{
 const {calls,request}=fixture();
 const generated=await tts.resolveReplyVoice({reply,voice:null},env,{consent:true,request});
 assert.equal(calls.length,1);const {url,opts}=calls[0];
 assert.equal(url,'https://luvvoice.com/api/v1/text-to-speech');assert.equal(opts.headers.Authorization,'Bearer test-token');
 assert.deepEqual(JSON.parse(opts.body),{text:reply,voice_id:'voice-093',voice_type:'standard',rate:-20,pitch:0,volume:0});
 assert.equal(generated.voice.zh,reply);assert.equal(generated.voice.audioBase64,b64);assert.equal(generated.voice.origin,'luvvoice-pilot');
 assert.ok(Number.isFinite(generated.ttsMs));assert.equal(JSON.stringify(generated).includes('test-token'),false);
});
test('no spending and no external transcription if switch, token, explicit opt-in or settings are missing',async()=>{
 const {request,calls}=fixture();
 for(const [e,consent] of [[{},true],[{...env,PANDA_LUVVOICE_PILOT:'no'},true],[{...env,PANDA_LUVVOICE_API_TOKEN:''},true],[env,false],[{...env,PANDA_LUVVOICE_RATE:undefined},true]]){
  const input={heard:'私人的录音',reply,voice:null};
  assert.deepEqual(await tts.resolveReplyVoice(input,e,{consent,request}),input);
 }
 assert.equal(calls.length,0);
});
test('exact approved clip always wins, no generation cost',async()=>{
 const {request,calls}=fixture(),input={reply,voice:{zh:reply,audioBase64:b64}};
 assert.deepEqual(await tts.resolveReplyVoice(input,env,{consent:true,request}),input);assert.equal(calls.length,0);
});
test('provider failures or invalid MP3 preserve exact original reply as text without retries',async()=>{
 for(const request of [async()=>Response.json({error:'payment'},{status:402}),async()=>Response.json({success:true,audio_data:'SGVsbG8='}),async()=>Response.json({success:true,audio_url:'https://evil.test/audio.mp3'}),async()=>{throw Error('offline')} ]){
  let n=0;const result=await tts.resolveReplyVoice({heard:'我刷牙',reply,voice:null},env,{consent:true,request:async(...a)=>{n++;return request(...a)}});
  assert.equal(n,1);assert.equal(result.heard,'我刷牙');assert.equal(result.reply,reply);assert.equal(result.voice,null);assert.equal(result.ttsUnavailable,true);
 }
});
test('only allow the documented CDN and no authorization forwarded to its signed MP3 URL',async()=>{
 const calls=[];const signed='https://cdn.luvvoice.com/audio/reply.mp3?signature=example';
 const request=async(url,opts)=>{calls.push({url,opts});return calls.length===1?Response.json({success:true,audio_url:signed}):new Response(mp3,{headers:{'Content-Type':'audio/mpeg'}})};
 const result=await tts.resolveReplyVoice({reply,voice:null},env,{consent:true,request});
 assert.equal(result.voice.audioBase64,b64);assert.equal(calls[1].url,signed);assert.equal(calls[1].opts.headers?.Authorization,undefined);assert.equal(calls[1].opts.redirect,'error');
});
