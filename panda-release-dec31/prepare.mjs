import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const OUT='.panda-release', ART='.verified-preflight', OLD='.panda-original/panda-pilot';
const COURSE='98e2b4afa4dd4f753644586255e5a8ab4e561e5e', SECURITY='78df997a72e56730887d53e8e7977b38fb182d0e';
const PREFIX='panda-go-releases/dec31-98e2b4a/';
const sha=b=>createHash('sha256').update(b).digest('hex');
const md5=b=>createHash('md5').update(b).digest('hex');
const manifest=JSON.parse(fs.readFileSync(ART+'/protected-release-files.json','utf8'));
const report=JSON.parse(fs.readFileSync(ART+'/protected-preflight-report.json','utf8'));
assert.equal(manifest.courseCommit,COURSE);assert.equal(manifest.baseSecurityCommit,SECURITY);
assert.equal(report.fullHsk1.status,0);assert.equal(report.fullHsk2.status,0);assert.equal(report.pages.length,19);
assert(report.pages.every(p=>p.pass));assert.deepEqual(report.denied,[]);assert.deepEqual(report.missing,[]);
assert.equal(manifest.files.length,2481);
fs.mkdirSync(OUT,{recursive:true});
const files=[];
for(const x of manifest.files){
  assert(typeof x.path==='string'&&/^[\p{L}\p{N}._/-]+$/u.test(x.path)&&x.path.split('/').every(p=>p&&!p.startsWith('.'))&&!/backup|(?:^|\/)(?:tools|course-security|ai-worker)(?:\/|$)/i.test(x.path));
  assert(!['index.html','sw.js','assets/offline-pack.json'].includes(x.path));
  const stat=fs.lstatSync(x.path);assert(stat.isFile()&&!stat.isSymbolicLink());
  const buf=fs.readFileSync(x.path);assert.equal(buf.length,x.bytes,x.path);assert.equal(sha(buf),x.sha256,x.path);
  files.push({path:x.path,local:x.path,key:PREFIX+x.path,bytes:buf.length,sha256:x.sha256,md5:md5(buf)});
}
const index=fs.readFileSync(ART+'/protected-index-candidate.html');
const oldIndex=fs.readFileSync(OLD+'/index.html','utf8');
assert.equal(index.toString(),oldIndex.replace('</html>','<p><a href="/hsk2-life-course.html?view=map">Panda Go HSK2</a></p></html>'));
fs.writeFileSync(OUT+'/index.html',index);
files.push({path:'index.html',local:OUT+'/index.html',key:PREFIX+'index.html',bytes:index.length,sha256:sha(index),md5:md5(index)});
for(const f of ['hsk1-files.mjs','call-files.mjs','call-runtime.mjs','wrangler.example.jsonc'])fs.copyFileSync(OLD+'/'+f,OUT+'/'+f);
const paths=files.map(x=>x.path);
fs.writeFileSync(OUT+'/release-files.mjs','export const RELEASE_PREFIX='+JSON.stringify(PREFIX)+';\nexport const RELEASE_FILES=new Set('+JSON.stringify(paths)+');\nexport const RELEASE_ID="panda-go-dec31-98e2b4a";\n');
let allowed=fs.readFileSync(OLD+'/allowed-files.mjs','utf8');
assert(allowed.includes('...CALL_RUNTIME_PATHS])'));allowed='import { RELEASE_FILES } from "./release-files.mjs";\n'+allowed.replace('...CALL_RUNTIME_PATHS])','...CALL_RUNTIME_PATHS, ...RELEASE_FILES])');
fs.writeFileSync(OUT+'/allowed-files.mjs',allowed);
let worker=fs.readFileSync(OLD+'/worker.mjs','utf8');
worker='import { RELEASE_PREFIX, RELEASE_FILES, RELEASE_ID } from "./release-files.mjs";\n'+worker;
assert(worker.includes('const isCodeAsset ='));worker=worker.replace('const isCodeAsset =','const storageKey = RELEASE_FILES.has(file.key) ? RELEASE_PREFIX+file.key : file.key;\n  const isCodeAsset =');
for(const [from,to] of [['env.COURSE.head(file.key)','env.COURSE.head(storageKey)'],['env.COURSE.get(file.key,','env.COURSE.get(storageKey,']]){
  assert(worker.includes(from));worker=worker.replaceAll(from,to);
}
worker=worker.replace('"Cache-Control":"private, no-store"','"Cache-Control":"private, no-store","X-Panda-Release":RELEASE_ID');
fs.writeFileSync(OUT+'/worker.mjs',worker);
const total=files.reduce((n,x)=>n+x.bytes,0);
const plan={courseCommit:COURSE,securityCommit:SECURITY,bucket:'panda-go-hsk1-pilot-private',worker:'panda-go-hsk1-security-pilot',prefix:PREFIX,files,totalBytes:total};
assert(new Set(files.map(x=>x.key)).size===files.length);assert(total<500*1024*1024,'Package over bounded staging limit');
fs.writeFileSync(OUT+'/stage-plan.json',JSON.stringify(plan,null,2));
const {default:handler}=await import(path.resolve(OUT+'/worker.mjs'));
const token='b'.repeat(64), grant={id:'fixture',session_expires:Math.floor(Date.now()/1000)+7*86400,access_expires:Math.floor(Date.now()/1000)+7*86400};
let readKeys=[];const limit={async limit(){return{success:true}}};
const env={DB:{prepare(sql){return{bind(...a){return{async first(){if(sql.startsWith('SELECT'))return a[0]===sha(token)?grant:null;if(sql.startsWith('UPDATE grants SET session_expires='))return {session_expires:grant.session_expires};return null}}}}}},COURSE:{async head(k){readKeys.push(k);return {size:100}},async get(k,o){readKeys.push(k);return o?.range?{size:100,body:'0123456789',range:{offset:2,length:10}}:{size:100,body:'ok'}}},LOGIN_LIMITER:limit,CONTENT_LIMITER:limit,CODE_ASSET_LIMITER:limit};
const req=(k,auth=false,opts={})=>handler.fetch(new Request('https://pilot.example/'+k,{...opts,headers:{...(auth?{Cookie:'__Host-course_session='+token}:{}),...opts.headers}}),env);
for(const k of ['index.html','hsk1-map.html','hsk2-life-course.html','panda-go-hsk2-lesson.html','assets/hsk2-user-voice/20261114-words-b-v338.mp3']){let n=readKeys.length;assert.equal((await req(k)).status,303);assert.equal(readKeys.length,n);let r=await req(k,true,{method:'HEAD'});assert.equal(r.status,200);assert.equal(readKeys.at(-1),PREFIX+k);assert.equal(r.headers.get('X-Panda-Release'),'panda-go-dec31-98e2b4a');assert.match(r.headers.get('Cache-Control'),/private, no-store/)}
for(const k of ['sw.js','assets/offline-pack.json','panda-pilot/worker.mjs','course-security/schema.sql']){let n=readKeys.length;assert.equal((await req(k,true)).status,404);assert.equal(readKeys.length,n)}
const {ALLOWED_FILES}=await import(path.resolve(OUT+'/allowed-files.mjs'));
const oldOnly=[...ALLOWED_FILES].find(k=>!paths.includes(k)&&/\.mp3$/.test(k));
assert(oldOnly);assert.equal((await req(oldOnly,true,{method:'HEAD'})).status,200);assert.equal(readKeys.at(-1),oldOnly);
let ranged=await req('assets/hsk2-user-voice/20261114-words-b-v338.mp3',true,{headers:{Range:'bytes=2-11'}});assert.equal(ranged.status,206);assert.equal(readKeys.at(-1),PREFIX+'assets/hsk2-user-voice/20261114-words-b-v338.mp3');
console.log('PANDA_VERSIONED_PACKAGE '+JSON.stringify({files:files.length,totalBytes:total,prefix:PREFIX,overlayTests:'passed'}));
