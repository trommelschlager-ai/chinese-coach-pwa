import assert from 'node:assert/strict';
const base='https://panda-chat-iat-stream-pilot.anton-tuchinn.workers.dev';
const owner=process.env.OWNER_ACCESS_CODE;if(!owner)throw Error('No owner access');
const headers={Authorization:'Bearer '+owner,'Content-Type':'application/json','X-Panda-Text-Consent':'yes'};
const get=async path=>{const r=await fetch(base+path,{headers});assert.ok(r.ok,'status request '+r.status);return r.json()};
const initial=(await get('/api/context-status')).remaining;
const speech=(await get('/api/status')).remaining;
if(initial!==12){console.log('Context smoke already started; remaining '+initial);process.exit(0);}
const examples=[
 {name:'ambiguity',question:'你早上做了什么？',heard:'我傻呀。',history:[],expect:d=>d.mode==='clarify'&&/[?？]/.test(d.reply)},
 {name:'confirmation',question:'你是说你刷牙了吗？',heard:'对，我刷牙了。',history:[{role:'assistant',text:'你早上做了什么？'},{role:'user',text:'我傻呀。'}],expect:d=>d.mode==='reply'&&!/没刷牙|不刷牙/.test(d.reply)},
 {name:'negation',question:'你早上刷牙了吗？',heard:'没有，我没刷牙。我直接去上班了。',history:[],expect:d=>d.mode==='reply'&&!/刷得|刷完|已经刷了/.test(d.reply)},
 {name:'unexpected-food',question:'你早上做了什么？',heard:'我吃了面条，喝了咖啡。',history:[],expect:d=>d.mode==='reply'&&/面|咖啡|早餐|早饭|吃|喝|好吃/.test(d.reply)},
 {name:'topic-change',question:'你喜欢吃什么？',heard:'我不饿，我想聊聊猫。',history:[],expect:d=>d.mode==='reply'&&/猫/.test(d.reply)},
 {name:'memory',question:'你想问些什么？',heard:'你记得我住在哪个城市吗？',history:[{role:'user',text:'我住在上海。'},{role:'assistant',text:'上海很好！'}],expect:d=>d.mode==='reply'&&/上海/.test(d.reply)}
];
const rows=[];
for(const example of examples){
 const {name,expect,...body}=example, start=performance.now();
 try{
 const r=await fetch(base+'/api/context-turn',{headers,method:'POST',body:JSON.stringify(body),signal:AbortSignal.timeout(24000)});
 const d=await r.json();const pass=r.ok&&d.heard===body.heard&&expect(d);
 const row={name,pass,http:r.status,mode:d.mode,reply:d.reply,modelMs:d.modelMs,totalMs:Math.round(performance.now()-start),error:d.error};rows.push(row);console.log('PANDA_CONTEXT '+JSON.stringify(row));
 }catch(e){rows.push({name,pass:false,error:e.name});console.log('PANDA_CONTEXT '+JSON.stringify(rows.at(-1)))}
}
const remaining=(await get('/api/context-status')).remaining,asrAfter=(await get('/api/status')).remaining;
console.log('PANDA_CONTEXT_SUMMARY '+JSON.stringify({passed:rows.filter(x=>x.pass).length,total:rows.length,contextBefore:initial,contextAfter:remaining,speechBefore:speech,speechAfter:asrAfter}));
assert.equal(asrAfter,speech,'must not spend speech calls');assert.equal(remaining,initial-examples.length,'bounded text requests');
assert.ok(rows.every(r=>r.pass),'one or more context cases failed; see exact case results');
