// Separate deployment: never serve the repository root.
const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process');
const branch='diagnostics/panda-qr-tester';
if(process.env.WORKERS_CI_BRANCH&&process.env.WORKERS_CI_BRANCH!==branch)throw Error('Wrong branch');
const out='.panda-tester-deploy',pub=path.join(out,'public');
const tracked=new Set(execFileSync('git',['ls-files','-z'],{maxBuffer:32*1024*1024}).toString().split('\0'));
const allow=require('../panda-tester/call-files.json');
const runtime=/\.(?:mjs|js|css|json|webp|png|jpe?g|svg|gif|avif|ico|mp3|ogg|wav|m4a|aac|mp4|webm|woff2?|ttf|wasm|data|onnx|bin|txt)$/i;
const blocked=/(?:^|\/)\.|user-voice|learner-record|credentials|secrets?|private[-_]?key|api[-_]?key|password|backup/i;
fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(pub,{recursive:true});
let count=0,missing=0;
for(const file of new Set(allow)){
 if(file!=='panda-voice-pilot.html'&&(!/^(?:assets|panda-tone-lab-v35\/assets)\//.test(file)||!runtime.test(file)||blocked.test(file)||file.includes('..')))throw Error('Forbidden asset: '+file);
 if(!tracked.has(file)||!fs.existsSync(file)){missing++;continue}
 const stat=fs.lstatSync(file);
 if(!stat.isFile()||stat.size>25*1024*1024)throw Error('Unsupported asset: '+file);
 if(++count>19998)throw Error('Asset limit');
 const dest=path.join(pub,file);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.copyFileSync(file,dest);
}
for(const name of ['panda-voice-pilot.html','assets/panda-hsk2-preview-core-v1.mjs','assets/panda-ai-call-pilot-v1.mjs','assets/panda-ai-call-tone-targets-v1.mjs','assets/panda-ai-call-tone-capture-v1.mjs','assets/panda-ai-call-tone-worker-v1.mjs','assets/panda-posthog-diagnostics-v1.mjs','assets/panda-context-asr-v1.mjs','assets/panda-natural-statements-v552.mjs','assets/panda-tone-validator-v6.mjs','assets/panda-tone-research-dec11-consensus.mjs','panda-tone-lab-v35/assets/panda-phrase-sherpa-v1.mjs','panda-tone-lab-v35/assets/panda-phrase-sherpa-worker-v1.js'])if(!fs.existsSync(path.join(pub,name)))throw Error('Missing required asset: '+name);
// The diagnostic page references an old personal voice index. Exclude both
// that index and its audio from the external tester version.
const entry=path.join(pub,'panda-voice-pilot.html');
const html=fs.readFileSync(entry,'utf8').replace(/<script\s+src=["']\.\/assets\/hsk2-user-voice\/phrase-index-v332\.js[^"']*["']\s*><\/script>/gi,'');
fs.writeFileSync(entry,html);
for(const match of html.matchAll(/(?:src|href)=["']\.\/(assets\/[^"'?#]+)(?:[?#][^"']*)?["']/g)){
 if(!fs.existsSync(path.join(pub,match[1])))throw Error('Missing HTML dependency: '+match[1]);
}
fs.copyFileSync('panda-tester/worker.mjs',path.join(out,'worker.mjs'));
fs.copyFileSync('panda-tester/vendor/jsQR-1.4.0.js',path.join(pub,'invite-qr.js'));
const revision=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
fs.writeFileSync(path.join(pub,'diagnostics-build.json'),JSON.stringify({revision,branch,entry:'/panda-voice-pilot.html'}));
fs.writeFileSync(path.join(out,'wrangler.json'),JSON.stringify({name:'panda-ai-tester',main:'worker.mjs',compatibility_date:'2026-12-14',workers_dev:true,preview_urls:false,assets:{directory:'./public',binding:'ASSETS',run_worker_first:true,html_handling:'none',not_found_handling:'none'}},null,2));
console.log('Staged QR tester only: '+count+' assets; '+missing+' old optional assets absent. No grant in repository.');

