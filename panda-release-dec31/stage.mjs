import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const OUT='.panda-release',plan=JSON.parse(fs.readFileSync(OUT+'/stage-plan.json','utf8'));
const token=process.env.CLOUDFLARE_API_TOKEN,account=process.env.CLOUDFLARE_ACCOUNT_ID;
const result={status:'blocked',verified:0,uploaded:0,total:plan.files.length};
function save(){fs.writeFileSync(OUT+'/stage-result.json',JSON.stringify(result,null,2));console.log('PANDA_REMOTE_STAGE '+JSON.stringify(result))}
if(!token||!account){result.reason='cloudflare-credentials-not-configured';save();process.exit(0)}
assert(/^[a-f0-9]{32}$/i.test(account),'Cloudflare account ID invalid');
assert.equal(plan.bucket,'panda-go-hsk1-pilot-private');
assert.equal(plan.prefix,'panda-go-releases/dec31-98e2b4a/');
assert(plan.files.every(x=>x.key===plan.prefix+x.path&&x.key.startsWith(plan.prefix)));
const url='https://api.cloudflare.com/client/v4/accounts/'+account+'/r2/buckets/'+plan.bucket;
const hash=(kind,buf)=>createHash(kind).update(buf).digest('hex');
const etag=s=>String(s||'').replace(/^"|"$/g,'').toLowerCase();
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function api(route,{method='GET',body}={}){
 for(let i=0;i<7;i++){
  const r=await fetch(url+route,{method,body,headers:{Authorization:'Bearer '+token,...(body?{'Content-Type':'application/octet-stream'}:{})},signal:AbortSignal.timeout(120000)});
  if(r.status===429||r.status>=500){const n=Number(r.headers.get('retry-after'));await r.arrayBuffer().catch(()=>{});await sleep(Number.isFinite(n)&&n>0?Math.min(n*1000,120000):Math.min(1000*2**i,30000));continue}
  return r;
 }
 throw Error('Cloudflare request did not recover');
}
async function json(route){let r=await api(route);if(!r.ok)throw Error('Cloudflare permission or request error '+r.status);let x=await r.json();assert(x.success===true);return x.result}
try{
 const bucket=await json('');assert.equal(bucket.name,plan.bucket);
 const managed=await json('/domains/managed'),custom=await json('/domains/custom');
 assert.equal(managed.enabled,false,'Managed bucket has public access enabled');
 assert(Array.isArray(custom.domains)&&custom.domains.every(d=>d.enabled===false),'Custom domain may expose bucket');
 // Only the isolated prefix is ever written. Existing release objects are never overwritten.
 const existing=new Map();let cursor;
 do {
  const query='/objects?prefix='+encodeURIComponent(plan.prefix)+(cursor?'&cursor='+encodeURIComponent(cursor):'');
  const r=await api(query);if(!r.ok)throw Error('List prefix rejected '+r.status);const x=await r.json();assert(x.success===true);
  const rows=x.result?.objects??x.result;assert(Array.isArray(rows));for(const row of rows)existing.set(row.key,row);
  cursor=x.result_info?.cursor??x.result?.cursor; if(!x.result_info?.is_truncated&&!x.result?.truncated&&!x.result_info?.truncated)cursor=null;
 }while(cursor);
 for(const [key,row] of existing){const f=plan.files.find(x=>x.key===key);assert(f,'Unexpected file in isolated prefix');assert.equal(Number(row.size),f.bytes,'Existing prefix object size changed');if(etag(row.etag)!==f.md5){const r=await api('/objects/'+encodeURIComponent(key));assert(r.ok);assert.equal(hash('sha256',Buffer.from(await r.arrayBuffer())),f.sha256,'Existing prefix object mismatch');}}
 let pos=0,failed;
 const work=async()=>{while(!failed&&pos<plan.files.length){const f=plan.files[pos++];try{
   if(existing.has(f.key)){result.verified++;continue}
   const b=fs.readFileSync(f.local);assert.equal(hash('sha256',b),f.sha256);assert.equal(b.length,f.bytes);
   const route='/objects/'+encodeURIComponent(f.key);
   const r=await api(route,{method:'PUT',body:b});if(!r.ok)throw Error('R2 upload failed '+r.status);const x=await r.json();assert(x.success===true);
   if(Number(x.result?.size)!==f.bytes||etag(x.result?.etag)!==f.md5){
      const got=await api(route);assert(got.ok);assert.equal(hash('sha256',Buffer.from(await got.arrayBuffer())),f.sha256);
   }
   result.uploaded++;result.verified++;if(result.verified%100===0)console.log('Verified private objects '+result.verified+'/'+result.total);
 }catch(e){failed=e}}};
 await Promise.all(Array.from({length:4},work));
 if(failed)throw failed;
 assert.equal(result.verified,plan.files.length);
 result.status='staged_not_deployed';delete result.reason;save();
}catch(e){result.status='stage_failed';result.reason=String(e.message).slice(0,300);save();process.exitCode=1}
