// Private live evaluation. Only the checked-in synthetic benchmark is sent.
import {readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {MODEL,tutor} from './teacher.mjs';

const contextual={
 '不经常。':[{role:'panda',text:'你经常去公园吗？'}]
};
export async function runBenchmark({cases,run,limit=3,now=()=>performance.now()}){
 if(!Number.isInteger(limit)||limit<1||limit>29)throw new Error('limit must be 1–29');
 const rows=[];
 for(const c of cases.slice(0,limit)){
  const start=now();let transportError=null;let usage=null;
  const result=await tutor({text:c.text,source:'typed',level:2,history:contextual[c.text]??[]},async(model,params)=>{
   try{const r=await run(model,params);usage=r?.usage??null;return r;}
   catch(e){transportError=['auth','quota','timeout','http','network'].includes(e?.code)?e.code:'network';throw e;}
  });
  rows.push({text:c.text,expected:c.expected,note:c.note,latencyMs:Math.round(now()-start),
   contractPassed:result.ok,status:result.answer?.status??null,answer:result.answer??null,
   failure:transportError??result.reason??null,usage,linguisticReview:'pending'});
  if(transportError)break; // never retry or continue on unexpected provider failure
 }
 return {model:MODEL,attempted:rows.length,contractPassed:rows.filter(x=>x.contractPassed).length,
  linguisticAccuracy:null,rows};
}
export function cloudflareRunner({account,token,fetchImpl=fetch}){
 if(!/^[a-f0-9]{32}$/i.test(account??'')||!token)throw new Error('Missing valid Cloudflare account ID or API token');
 return async(model,params)=>{
  let response;
  try{response=await fetchImpl('https://api.cloudflare.com/client/v4/accounts/'+account+'/ai/run/'+model,{
   method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(params),
   signal:AbortSignal.timeout(30000)
  });}catch(e){throw Object.assign(new Error('Provider unavailable'),{code:e.name==='TimeoutError'?'timeout':'network'});}
  if(!response.ok)throw Object.assign(new Error('Provider rejected request'),{code:[401,403].includes(response.status)?'auth':[402,429].includes(response.status)?'quota':'http'});
  const data=await response.json();
  if(data.success!==true||!data.result)throw Object.assign(new Error('Provider rejected request'),{code:'http'});
  return data.result;
 };
}
async function main(){
 const args=process.argv.slice(2);
 const limit=Number(args[0]??3);if(!Number.isInteger(limit)||limit<1||limit>29)throw new Error('limit must be 1–29');
 const cases=JSON.parse(await readFile(new URL('./benchmark.json',import.meta.url),'utf8'));
 const run=cloudflareRunner({account:process.env.CLOUDFLARE_ACCOUNT_ID,token:process.env.CLOUDFLARE_API_TOKEN});
 const report=await runBenchmark({cases,run,limit});
 const path=args[1]??'panda-live-benchmark.private.json';
 await writeFile(path,JSON.stringify(report,null,2)+'\n',{mode:0o600,flag:'wx'});
 console.log(JSON.stringify({attempted:report.attempted,contractPassed:report.contractPassed,linguisticAccuracy:null,report:path}));
 if(report.attempted!==Math.min(limit,cases.length)||report.contractPassed!==report.attempted)process.exitCode=1;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 main().catch(()=>{console.error('Live benchmark stopped. Check private credentials, output path and provider availability. No credential printed.');process.exitCode=1;});
}
