// Staging only: never deploy the repository root as static assets.
const fs = require('node:fs');
const path = require('node:path');
const {execFileSync} = require('node:child_process');
const expected = 'diagnostics/panda-posthog-pilot';
if (process.env.WORKERS_CI_BRANCH !== expected) throw Error('Refusing deployment outside '+expected);
const out = '.panda-diagnostics-deploy';
const publicDir = path.join(out,'public');
fs.rmSync(out,{recursive:true,force:true});
fs.mkdirSync(publicDir,{recursive:true});
const tracked = execFileSync('git',['ls-files','-z','--','panda-voice-pilot.html','assets','panda-tone-lab-v35/assets'],{maxBuffer:32*1024*1024}).toString().split('\0').filter(Boolean);
const runtime = /\.(?:mjs|js|css|json|webp|png|jpe?g|svg|gif|avif|ico|mp3|ogg|wav|m4a|aac|mp4|webm|woff2?|ttf|wasm|data|onnx|bin|txt)$/i;
const blocked = /(?:^|\/)(?:\.[^/]+|[^/]*(?:credentials|secrets?|private[-_]?key|api[-_]?key|password|backup|\.env)[^/]*)(?:\/|$)/i;
let count=0,total=0;
for(const file of tracked){
 if(file!=='panda-voice-pilot.html'&&(!runtime.test(file)||blocked.test(file))) continue;
 const stat=fs.lstatSync(file);
 if(!stat.isFile())throw Error('Non-regular asset refused: '+file);
 if(stat.size>25*1024*1024)throw Error('Cloudflare 25 MiB asset limit: '+file);
 if(++count>19998)throw Error('Cloudflare free static asset count limit');
 total+=stat.size;
 const dest=path.join(publicDir,file);
 fs.mkdirSync(path.dirname(dest),{recursive:true});
 fs.copyFileSync(file,dest);
}
for(const required of ['panda-voice-pilot.html','assets/panda-hsk2-preview-core-v1.mjs','assets/panda-posthog-diagnostics-v1.mjs','assets/panda-ai-call-pilot-v1.mjs','assets/panda-ai-call-tone-worker-v1.mjs']){
 if(!fs.existsSync(path.join(publicDir,required)))throw Error('Required asset missing: '+required);
}
fs.writeFileSync(path.join(publicDir,'index.html'),'<!doctype html><html lang="ru"><meta charset="utf-8"><title>Panda AI diagnostics</title><a href="./panda-voice-pilot.html">Panda AI</a></html>');
const revision=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
fs.writeFileSync(path.join(publicDir,'diagnostics-build.json'),JSON.stringify({revision,branch:expected,entry:'/panda-voice-pilot.html'}));
console.log('Panda diagnostics revision '+revision+'; entry /panda-voice-pilot.html present');
fs.writeFileSync(path.join(out,'wrangler.json'),JSON.stringify({name:'panda-ai-diagnostics',compatibility_date:'2026-12-14',assets:{directory:'./public',html_handling:'none',not_found_handling:'none'},workers_dev:true,preview_urls:false},null,2));
console.log('Staged '+count+' runtime assets, '+total+' bytes. Access protection must be enabled on this Worker.');
