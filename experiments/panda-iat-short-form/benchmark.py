import hashlib, json, os, re, statistics, sys, time, unicodedata, wave
from pathlib import Path
from zipfile import ZipFile
root=Path(__file__).resolve().parent
zpath=root/'fixtures.zip'
assert hashlib.sha256(zpath.read_bytes()).hexdigest()==(root/'fixtures.sha256').read_text().split()[0]
with ZipFile(zpath) as z:
 cases=json.loads(z.read('cases.json'))
 assert len(cases)==20 and len({c['file'] for c in cases})==20
 local={row['file']:row for row in map(json.loads,z.read('local.jsonl').splitlines())}
 assert set(local)=={c['file'] for c in cases}
 from io import BytesIO
 clips=[]
 for c in cases:
  n=c['file']
  raw=z.read('samples/'+n)
  assert hashlib.sha256(raw).hexdigest()==c['sha256']==local[n]['sha256']
  with wave.open(BytesIO(raw)) as w:
   assert (w.getframerate(),w.getsampwidth(),w.getnchannels())==(16000,2,1)
   assert 0<w.getnframes()<16000*8
   clips.append(w.readframes(w.getnframes()))
 if '--offline' in sys.argv:
  assert sum(c['kind']=='clipped' for c in cases)==4
  print('Verified 20 synthetic fixture checksums, WAV format and local baselines.')
  raise SystemExit(0)
 auth=[os.environ.get('PANDA_IAT_'+k,'') for k in ('APP_ID','API_KEY','API_SECRET')]
 if not all(re.fullmatch(r'[A-Za-z0-9_-]+',v) for v in auth):
  print('Set the three environment secrets before re-running the failed job.')
  raise SystemExit(2)
 # Only the SHA-256 checked, bundled implementation and synthetic samples are used.
 import tempfile
 with tempfile.TemporaryDirectory() as tmp:
  module_path=Path(tmp)/'client.py'
  module_path.write_bytes(z.read('run-iflytek.py'))
  from importlib.util import spec_from_file_location,module_from_spec
  spec=spec_from_file_location('iat_client',module_path)
  client=module_from_spec(spec); spec.loader.exec_module(client)
  cloud={}
  times=[]
  for c,clip in zip(cases,clips):
   start=time.monotonic()
   try:
    result=client.transcribe(clip,*auth)
   except ValueError as exc:
    match=re.fullmatch(r'iFLYTEK error code [0-9]+',str(exc))
    print(match[0] if match else 'Invalid API response.')
    raise SystemExit(3) from None
   except Exception:
    print('iFLYTEK connection failed or timed out.')
    raise SystemExit(4) from None
   times.append(time.monotonic()-start)
   cloud[c['file']]=result
def norm(s):
 return ''.join(ch for ch in unicodedata.normalize('NFKC',s) if not ch.isspace() and not unicodedata.category(ch).startswith('P'))
lines=['## Panda Short Form ASR: 20 synthetic clips','','| Model | Exact (16 intact) | Missed 吗 (8 requests with 吗) | Added 吗 (8 without 吗) | 吗 reported (4 fixed cuts) |','|---|---:|---:|---:|---:|']
for label,mapping in [('Vosk',{n:r['vosk'] for n,r in local.items()}),('Sherpa',{n:r['sherpa'] for n,r in local.items()}),('iFLYTEK',cloud)]:
 c=[(r,norm(mapping[r['file']])) for r in cases]
 intact=[(r,t) for r,t in c if r['kind']!='clipped']
 lines.append(f"| {label} | {sum(t==r['text'] for r,t in intact)}/16 | {sum(r['has_ma'] and not t.endswith('吗') for r,t in intact)}/8 | {sum(not r['has_ma'] and t.endswith('吗') for r,t in intact)}/8 | {sum(r['kind']=='clipped' and t.endswith('吗') for r,t in c)}/4 |")
lines+=['',f'iFLYTEK median request wall time (includes real-time streaming): {statistics.median(times):.2f} s.', 'Fixed cuts can retain part of the syllable. No user recordings, no tone scoring.']
summary='\n'.join(lines)+'\n'
print(summary)
if os.getenv('GITHUB_STEP_SUMMARY'):
 with open(os.environ['GITHUB_STEP_SUMMARY'],'a') as f:f.write(summary)
