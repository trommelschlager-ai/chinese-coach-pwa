import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const script = fileURLToPath(new URL('../scripts/build-grammar-preview.mjs',import.meta.url));
test('build copies grammar entry points and runtime files but never root documents or archives',()=>{
  const root=mkdtempSync(join(tmpdir(),'grammar-preview-test-'));
  try {
    for(const name of ['panda-grammar-lessons.html','panda-grammar-travel.html','panda-grammar-family.html','panda-grammar-market.html','panda-grammar-family-writing.html','panda-travel-tone.html','panda-voice-pilot.html','index.html','.env']) writeFileSync(join(root,name),'fixture');
    mkdirSync(join(root,'assets','voice'),{recursive:true});
    for(const name of ['example.mp3','helper.mjs','archive.zip','secret.json','.env']) writeFileSync(join(root,'assets','voice',name),'fixture');
    mkdirSync(join(root,'grammar-preview-dist'));
    writeFileSync(join(root,'grammar-preview-dist','stale.html'),'stale');
    execFileSync(process.execPath,[script],{cwd:root});
    const out=join(root,'grammar-preview-dist');
    for(const path of ['panda-grammar-travel.html','assets/voice/example.mp3','assets/voice/helper.mjs']) assert.equal(readFileSync(join(out,path),'utf8'),'fixture');
    for(const path of ['index.html','.env','assets/voice/archive.zip','assets/voice/secret.json','assets/voice/.env','stale.html']) assert.equal(existsSync(join(out,path)),false);
  } finally {rmSync(root,{recursive:true,force:true});}
});
