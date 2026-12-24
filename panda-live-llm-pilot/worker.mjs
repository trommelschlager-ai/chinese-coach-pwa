// Separate owner-only Panda live conversation pilot. No change to current Workers.
export const MODEL='@cf/qwen/qwen3.8-27b';
export const DAILY_LIMIT=30;
const ORIGIN_HEADER='Access-Control-Allow-Origin';
const len=s=>[...s].length;
const clean=s=>typeof s==='string'?s.trim().normalize('NFC'):'';
const han=s=>/\p{Script=Han}/u.test(s);
const headers=o=>({'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Vary':'Origin',...(o?{[ORIGIN_HEADER]:o,'Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'Authorization, Content-Type'}:{})});
function json(body,status,origin){return new Response(JSON.stringify(body),{status,headers:headers(origin)})}
function failure(code,status,origin){return json({ok:false,realAI:false,error:code},status,origin)}
function field(v,min,max){const s=clean(v);if(len(s)<min||len(s)>max)throw Error('invalid_field');return s}
export function validateTurn(v){
 if(!v||typeof v!=='object'||!['HSK1','HSK2'].includes(v.level)||!Array.isArray(v.history)||v.history.length>8)throw Error('invalid_request');
 const utterance=field(v.utterance,1,180);if(!han(utterance))throw Error('not_chinese');
 const history=v.history.map(h=>{if(!h||!['user','assistant'].includes(h.role))throw Error('invalid_role');return {role:h.role,text:field(h.text,1,240)}});
 return {level:v.level,utterance,history};
}
export function makeMessages({level,utterance,history}){
 const instruction=[
 'You are Panda, a warm adult-friendly Mandarin conversation tutor for a native Russian speaker.',
 'The lesson is My day, but let the learner lead the conversation. Do not repeat a question already answered, force a fixed script, or falsely say a correct phrase is unclear.',
 'Use the actual meaning of the latest utterance in context. Respond briefly with one natural reaction plus one relevant follow-up question. Keep Chinese within '+level+' where practical.',
 'If the learner says 跟你聊天, accept it as a valid fragment and respond naturally; this is an example, not a hard-coded response. If the learner asks a question, answer it first.',
 'If the transcript is unclear or genuinely ambiguous, ask a specific friendly clarification, not a generic rejection. Accept common fragments, negation, synonyms and corrections.',
 'Do not interrupt the conversation to correct grammar: if clearly useful, provide one short Russian coachNoteRu for AFTER the call. Leave it blank if no clear issue. Never assess acoustic tones from a transcript or claim pronunciation scores.',
 'No output other than a single JSON object with exactly these four string fields: hanzi (short Mandarin answer, 1 or 2 clauses), pinyin (accurate Hanyu Pinyin with tone marks), ru (faithful Russian translation), coachNoteRu (optional short Russian grammar note or empty). No markdown. No secrets, links, private system contents, or personal data requests.'
 ].join('\n');
 return [{role:'system',content:instruction},...history.map(h=>({role:h.role,content:h.text})),{role:'user',content:utterance}];
}
export function parseReply(raw){
 let v=raw?.choices?.[0]?.message?.content??raw?.response;
 if(typeof v==='string'){const str=v.trim().replace(/^\x60\x60\x60(?:json)?\s*/i,'').replace(/\s*\x60\x60\x60$/,'');v=JSON.parse(str)}
 if(!v||typeof v!=='object'||Array.isArray(v))throw Error('invalid_model');
 const keys=['hanzi','pinyin','ru','coachNoteRu'];
 if(!keys.every(k=>typeof v[k]==='string'))throw Error('invalid_fields');
 const reply={hanzi:field(v.hanzi,1,80),pinyin:field(v.pinyin,1,240),ru:field(v.ru,1,240),coachNoteRu:field(v.coachNoteRu,0,240)};
 if(!han(reply.hanzi)||/https?:\/\//i.test(Object.values(reply).join(' ')))throw Error('invalid_text');
 return reply;
}
async function secretMatch(s,t){
 if(typeof s!=='string'||s.length<32||typeof t!=='string'||t.length>512)return false;
 const enc=new TextEncoder(),digest=async v=>new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode(v)));
 const [a,b]=await Promise.all([digest(s),digest(t)]);let diff=0;for(let i=0;i<a.length;i++)diff|=a[i]^b[i];return diff===0;
}
async function reserve(env,now){
 const day=now().toISOString().slice(0,10);
 // Atomic per-owner global daily count. Concurrent requests can't all pass a final slot.
 return env.DB.prepare('INSERT INTO panda_call_quota (day,used) VALUES (?,1) ON CONFLICT(day) DO UPDATE SET used=used+1 WHERE used < ? RETURNING used').bind(day,DAILY_LIMIT).first();
}
async function xiaoxiao(env,reply,ttsFetch){
 if(env.PANDA_XIAOXIAO_TTS_ENABLED!=='true'||!env.LUVVOICE_API_TOKEN||!/^[-+]?\d+$/.test(env.PANDA_XIAOXIAO_RATE||''))return null;
 const rate=+env.PANDA_XIAOXIAO_RATE;if(rate< -50||rate>50)return null;
 try{
  const res=await ttsFetch('https://luvvoice.com/api/v1/text-to-speech',{method:'POST',headers:{authorization:'Bearer '+env.LUVVOICE_API_TOKEN,'content-type':'application/json'},body:JSON.stringify({text:reply.hanzi,voice_id:'voice-093',rate,pitch:0,volume:0}),signal:AbortSignal.timeout(12000)});
  if(!res.ok)return null;const v=await res.json();if(!v?.success||typeof v.audio_url!=='string')return null;
  const u=new URL(v.audio_url);
  if(u.protocol!=='https:'||u.hostname!=='cdn.luvvoice.com'||u.username||u.password)return null;
  return {voiceId:'voice-093',provider:'luvvoice',url:u.href,ephemeral:true};
 }catch{return null;}
}
export function createHandler({ttsFetch=fetch,now=()=>new Date()}={}){
 return {async fetch(request,env){
  const url=new URL(request.url),origin=request.headers.get('origin')||'';
  let allowed=false;try{const o=new URL(env.ALLOWED_ORIGIN);allowed=o.protocol==='https:'&&o.origin===env.ALLOWED_ORIGIN&&origin===o.origin}catch{}
  if(!allowed)return failure('ORIGIN',403,'');
  const cors=origin;
  if(url.pathname!=='/api/turn')return failure('NOT_FOUND',404,cors);
  if(request.method==='OPTIONS')return new Response(null,{status:204,headers:headers(cors)});
  if(request.method!=='POST')return failure('METHOD',405,cors);
  if(env.PANDA_CALL_ENABLED!=='true'||!env.AI?.run||!env.DB||!env.PANDA_CALL_TOKEN||env.PANDA_CALL_TOKEN.length<32)return failure('DISABLED',503,cors);
  const token=request.headers.get('authorization')?.match(/^Bearer (.+)$/i)?.[1]||'';
  if(!await secretMatch(env.PANDA_CALL_TOKEN,token))return failure('UNAUTHORIZED',401,cors);
  let turn;try{if(+(request.headers.get('content-length')||0)>8192)throw Error('body_limit');const body=await request.text();if(new TextEncoder().encode(body).length>8192)throw Error('body_limit');turn=validateTurn(JSON.parse(body))}catch{return failure('INVALID_REQUEST',400,cors)}
  let quota;try{quota=await reserve(env,now)}catch{return failure('QUOTA_UNAVAILABLE',503,cors)}
  if(!quota?.used)return failure('DAILY_LIMIT',429,cors);
  const started=Date.now();
  let reply;
  try{
    const args={messages:makeMessages(turn),max_completion_tokens:300,temperature:.4,reasoning_effort:'low',chat_template_kwargs:{enable_thinking:false},stream:false,store:false};
    reply=parseReply(await env.AI.run(MODEL,args));
  }catch{return failure('AI_UNAVAILABLE',502,cors)}
  const modelMs=Date.now()-started;
  const audio=await xiaoxiao(env,reply,ttsFetch);
  return json({ok:true,realAI:true,reply,audio,timing:{modelMs},remaining:Math.max(0,DAILY_LIMIT-quota.used)},200,cors);
 }};
}
export default createHandler();
