"""Build isolated HSK1 call demo from resources actually requested by passing tests.
No repository-wide dump, secrets, recordings, SW, docs or private runtime data.
"""
import hashlib,json,re,shutil,sys,zipfile
from pathlib import Path
ROOT=Path.cwd()
TRACE=ROOT/'qa/panda-tone-package-source'
OUT=ROOT/'qa/panda-tone-phone-package'
SITE=OUT/'site'
ENTRY='panda-ai-tone-evidence-preview.html'
PARAMS='?call=1&lesson=1&from=hsk1-first&tone=1&toneEvidence=1'
CORE='assets/panda-hsk2-preview-core-v1.mjs'
ALLOWED={'.js','.mjs','.css','.json','.webp','.png','.jpg','.jpeg','.gif','.svg','.mp3','.wav','.ogg','.m4a','.woff','.woff2','.ttf','.ico','.wasm'}
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def build():
    assert not SITE.exists()
    SITE.mkdir(parents=True)
    wanted={ENTRY}
    for case in ('default-mic','approved-audio'):
        report=json.loads((TRACE/case/'result.json').read_text())
        assert report['result']['grade'] is None and report['result']['canAffectProgress'] is False
        for p in json.loads((TRACE/case/'resources.json').read_text())['loaded']:
            wanted.add(p.lstrip('/'))
    # The lazy Worker requests may be served from worker context, so include the exact
    # verified runtime module dependency closure, never entire directories.
    wanted.update({CORE,'assets/panda-ai-call-tone-capture-v1.mjs','assets/panda-ai-call-tone-worker-v1.mjs','assets/panda-tone-evidence-gate-v1.mjs','assets/panda-pitch-quality-v1.mjs','assets/panda-tone-validator-v6.mjs','assets/panda-ai-call-tone-targets-v1.mjs','assets/lesson1-xiaoxiao-v260/nihao.mp3'})
    copied=set()
    while wanted:
        name=wanted.pop()
        if name in copied:continue
        p=Path(name)
        assert not p.is_absolute() and '..' not in p.parts and not p.name.startswith('.'),name
        assert name==ENTRY or (p.parts[0]=='assets' and p.suffix.lower() in ALLOWED),('outside preview allowlist',name)
        source=ROOT/p
        assert source.is_file() and not source.is_symlink(),name
        target=SITE/p;target.parent.mkdir(parents=True,exist_ok=True)
        shutil.copyfile(source,target);copied.add(name)
        if p.suffix in ('.js','.mjs'):
            code=source.read_text()
            # Static relative imports only (including literal dynamic imports).
            for spec in re.findall(r"""(?:from\s*|import\s*\(\s*|import\s*)['"]((?:\./|\.\./)[^'"]+)['"]""",code):
                rel=spec.split('?')[0].split('#')[0]
                resolved=(source.parent/rel).resolve().relative_to(ROOT).as_posix()
                if (ROOT/resolved).is_file() and resolved.startswith('assets/') and resolved not in copied:wanted.add(resolved)
    # The production SW would claim the separate origin and refer to files not in this demo.
    # Disable only its single registration statement in the bundle, not the repo or course.
    path=SITE/CORE;code=path.read_text()
    old="if('serviceWorker' in navigator && !['localhost','127.0.0.1','terminal.local'].includes(location.hostname))"
    assert code.count(old)==1
    path.write_text(code.replace(old,"if(false && 'serviceWorker' in navigator && !['localhost','127.0.0.1','terminal.local'].includes(location.hostname))"))
    (SITE/'index.html').write_text('<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Panda Tone — тест</title><script>location.replace("./'+ENTRY+PARAMS+'")</script><a href="./'+ENTRY+PARAMS+'">Открыть тест звонка</a></html>')
    # Isolated preview: hanging up returns to the demo entry, not an absent production lesson.
    (SITE/'hsk1-first-v189.html').write_text('<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Panda Tone</title><p>Тестовый звонок завершён.</p><a href="./index.html">Повторить тест</a></html>')
    (SITE/'_headers').write_text('/*\n  X-Robots-Tag: noindex, nofollow\n  Referrer-Policy: no-referrer\n')
    files=sorted(p for p in SITE.rglob('*') if p.is_file())
    assert all(p.stat().st_size<25*1024*1024 for p in files)
    summary={'scope':'HSK1 diagnostic call 你好 only; no full course or automatic grading. Browser ASR may use an external browser service after consent. No production SW.','files':len(files),'bytes':sum(p.stat().st_size for p in files),'sha256':{p.relative_to(SITE).as_posix():sha(p) for p in files}}
    (OUT/'manifest.json').write_text(json.dumps(summary,ensure_ascii=False,indent=2))
    print('PANDA_PHONE_PACKAGE '+json.dumps({k:v for k,v in summary.items() if k!='sha256'}),flush=True)
def finalize():
    for case in ('default-mic','approved-audio'):
        p=ROOT/'qa/panda-tone-package-check'/case/'result.json'
        d=json.loads(p.read_text())
        assert not d['errors'] and d['result']['grade'] is None and d['result']['canAffectProgress'] is False
        if case=='approved-audio':assert d['result']['status']=='measured'
        # Do not claim full course availability. Compare missing requests with the full source run.
        before=set(json.loads((TRACE/case/'resources.json').read_text())['missing'])
        after=set(json.loads((p.parent/'resources.json').read_text())['missing'])
        assert not after-before,('new missing resources',sorted(after-before))
    z=OUT/'panda-tone-phone-preview.zip'
    with zipfile.ZipFile(z,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=6) as f:
        for p in sorted(SITE.rglob('*')):
            if p.is_file():f.write(p,p.relative_to(SITE))
    print('PANDA_PHONE_PACKAGE_VERIFIED '+json.dumps({'bytes':z.stat().st_size,'sha256':sha(z)}),flush=True)
if __name__=='__main__':
    {'build':build,'finalize':finalize}[sys.argv[1]]()
