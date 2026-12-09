"""Read-only public HTTPS checks; no credentials, POST, or deployments."""
import concurrent.futures, hashlib, json, pathlib, time, urllib.request, urllib.error, urllib.parse
BASE='https://panda-tone-phone-ef930f5b.anton-tuchinn.workers.dev'
ROOT=pathlib.Path('cloudflare/panda-tone-phone/site')
OUT=pathlib.Path('qa/panda-tone-https');OUT.mkdir(parents=True,exist_ok=True)
paths=sorted(p.relative_to(ROOT).as_posix() for p in ROOT.rglob('*') if p.is_file() and p.name!='_headers')
def check(path):
    last=None
    for attempt in range(3):
        try:
            url=BASE+'/'+urllib.parse.quote(path)+'?verify=ef930f5b'
            req=urllib.request.Request(url,headers={'User-Agent':'Panda-Tone-Preview-Verification','Cache-Control':'no-cache'})
            with urllib.request.urlopen(req,timeout=15) as r:
                assert r.status==200 and r.geturl().startswith(BASE+'/'),('status/redirect',r.status,r.geturl())
                content=r.read()
                if path.endswith(('.js','.mjs')):
                    assert any(s in r.headers.get('Content-Type','') for s in ('javascript','ecmascript')),('mime',r.headers.get('Content-Type'))
                assert hashlib.sha256(content).digest()==hashlib.sha256((ROOT/path).read_bytes()).digest(),'hash mismatch'
            return {'path':path,'ok':True}
        except Exception as e:
            last=str(e)
            time.sleep(2*(attempt+1))
    return {'path':path,'ok':False,'error':last}
with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:
    results=list(pool.map(check,paths))
failures=[r for r in results if not r['ok']]
for path in ('/assess','/pilot/status','/sw.js'):
    try:
        with urllib.request.urlopen(BASE+path,timeout=15) as r:
            failures.append({'path':path,'error':'unexpected endpoint '+str(r.status)})
    except urllib.error.HTTPError as e:
        if e.code!=404:failures.append({'path':path,'error':str(e)})
    except Exception as e:failures.append({'path':path,'error':str(e)})
summary={'total':len(paths),'passed':sum(r['ok'] for r in results),'failures':failures}
(OUT/'assets.json').write_text(json.dumps(summary,indent=2))
print('PANDA_PHONE_HTTPS_ASSETS '+json.dumps(summary),flush=True)
