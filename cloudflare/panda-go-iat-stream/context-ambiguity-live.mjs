import assert from 'node:assert/strict';
const base='https://panda-chat-iat-stream-pilot.anton-tuchinn.workers.dev',key=process.env.OWNER_ACCESS_CODE;
assert.ok(key);
const headers={Authorization:'Bearer '+key,'Content-Type':'application/json','X-Panda-Text-Consent':'yes'};
const get=async path=>{const r=await fetch(base+path,{headers,cache:'no-store'});assert.ok(r.ok);return (await r.json()).remaining};
const before=await get('/api/context-status'),speech=await get('/api/status'),whisper=await get('/api/whisper-benchmark-status'),topic=await get('/api/whisper-context-benchmark-status'),nova=await get('/api/nova-benchmark-status');
if(before!==6){console.log('AMBIG CHECK skipped, remaining '+before);process.exit(0)}
const cases=[
 {name:'actual-sha-ya',question:'你早上做了什么？',heard:'我杀牙。',history:[],check:d=>d.mode==='clarify'&&/刷牙/.test(d.reply)&&/[?？]/.test(d.reply)},
 {name:'actual-long-unclear',question:'你早上做了什么？',heard:'我早上几点起床,然后沙洋喝咖啡。',history:[],check:d=>d.mode==='clarify'&&/[?？]/.test(d.reply)&&d.reply!=='你早上做了什么？'&&/刷牙|沙洋|几点|起床时间|什么时间|啥时候|起床.*时间/.test(d.reply)},
 {name:'clear-negative',question:'你早上吃早饭吗？',heard:'我早上不吃早饭。',history:[],check:d=>d.mode==='reply'&&/不吃|没吃|不喜欢吃|不想吃/.test(d.reply)},
 {name:'clear-topic-change',question:'你早上做了什么？',heard:'我喜欢和你聊天。',history:[],check:d=>d.mode==='reply'&&/聊|开心|高兴|喜欢|谢谢/.test(d.reply)},
 {name:'confirmation-continues',question:'你是说你刷牙了吗？',heard:'对，我刷牙了。',history:[{role:'assistant',text:'你早上做了什么？'},{role:'user',text:'我杀牙。'}],check:d=>d.mode==='reply'&&!/你是说/.test(d.reply)},
 {name:'explicit-correction-wins',question:'你是说你刷牙了吗？',heard:'不是刷牙，我洗脸了。',history:[{role:'assistant',text:'你早上做了什么？'},{role:'user',text:'我杀牙。'}],check:d=>d.mode==='reply'&&/洗脸/.test(d.reply)}
];
let rows=[];
for(const entry of cases){const {name,check,...body}=entry;const start=performance.now();
 try{const r=await fetch(base+'/api/context-turn',{method:'POST',headers,body:JSON.stringify(body),signal:AbortSignal.timeout(24000)});const d=await r.json();const pass=r.ok&&d.heard===body.heard&&typeof d.reply==='string'&&check(d);
 rows.push({name,heard:body.heard,pass,http:r.status,mode:d.mode??null,reply:d.reply??null,modelMs:d.modelMs??null,totalMs:Math.round(performance.now()-start),error:d.error??null});}
 catch(e){rows.push({name,pass:false,error:e.name});}
 console.log('AMBIG RESULT '+JSON.stringify(rows.at(-1)));
}
assert.equal(await get('/api/status'),speech);
assert.equal(await get('/api/whisper-benchmark-status'),whisper);
assert.equal(await get('/api/whisper-context-benchmark-status'),topic);
assert.equal(await get('/api/nova-benchmark-status'),nova);
console.log('AMBIG SUMMARY '+JSON.stringify({passed:rows.filter(x=>x.pass).length,total:rows.length,remaining:await get('/api/context-status'),audioQuotasUnchanged:true}));
