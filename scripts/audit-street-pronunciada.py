"""Read-only independent Mandarin audit of existing Street assets."""
from pathlib import Path
import json,re,csv,subprocess,tempfile,os
import pronunciada
from pronunciada import Scorer
import imageio_ffmpeg
reg=Path('assets/panda-street-voice-v20261125.js').read_text()
clips=json.loads(re.search(r'const clips=(\[\[.*?\]\]);',reg,re.S).group(1))
meta={f'assets/panda-street-voice-v20261125/{file}':(zh,role) for zh,role,file in clips}
batches=json.loads(re.search(r'/\* street-audio-batches \*/(\{.*?\})/\* end street-audio-batches \*/',reg,re.S).group(1))
for batch in batches.values():
 for clip in batch['clips']: meta[clip['src'].removeprefix('./')]=(clip['hanzi'],clip['role'])
for i,zh in enumerate(['我有点忙。','你晚上有什么计划？','我们聊聊吧！'],1):
 meta[f'assets/panda-street-male-voice-v1/{i:02d}.mp3']=(zh,'male')
control=[f'assets/panda-street-voice-v20261125/{n:02d}.mp3' for n in range(15,19)]
order=list(dict.fromkeys(control+sorted(meta)))
out=Path('qa/street-pronunciada');out.mkdir(parents=True,exist_ok=True)
print('MODEL_VERSION',pronunciada.__version__,flush=True)
scorer=Scorer('zh')
reports=[]; syllables=[]
with tempfile.TemporaryDirectory() as tmp:
 for path in order:
  expected,role=meta[path]
  row=dict(path=path,expected=expected,role=role)
  try:
   wav=str(Path(tmp)/'clip.wav')
   subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(),'-y','-v','error','-i',path,'-ar','16000','-ac','1',wav],check=True,capture_output=True)
   result=scorer.score(wav,expected)
   d=result.to_dict()
   tones=[dict(path=path,reference=expected,word=w['text'],**s) for w in d['words'] for s in w['syllables']]
   row.update(prob=d['prob'],warnings=d.get('warnings'),audio=d.get('audio'),syllables=len(tones),missing_tones=sum(s.get('tone_heard') is None or s.get('tone_expected') is None for s in tones),different_tones=sum(s.get('tone_heard') is not None and s.get('tone_expected') is not None and s['tone_heard']!=s['tone_expected'] for s in tones),low_tone_prob=sum(s.get('tone_prob') is not None and s['tone_prob']<.6 for s in tones),result=d)
   syllables.extend(tones)
   if path in control: print('CONTROL '+json.dumps(dict(path=path,expected=expected,prob=d['prob'],tones=tones,warnings=d.get('warnings')),ensure_ascii=False),flush=True)
  except Exception as e:
   row['error']=repr(e);print('ERROR',path,repr(e),flush=True)
  reports.append(row)
  if len(reports)%20==0: print('PROGRESS',len(reports),len(order),flush=True)
  (out/'report.json').write_text(json.dumps(reports,ensure_ascii=False,indent=2,default=str))
fields=list(dict.fromkeys(k for s in syllables for k in s))
with (out/'syllables.csv').open('w',encoding='utf-8-sig',newline='') as f:
 w=csv.DictWriter(f,fieldnames=fields);w.writeheader();w.writerows(syllables)
ok=[r for r in reports if 'error' not in r]
suspect=[{k:r.get(k) for k in ('path','expected','different_tones','low_tone_prob','missing_tones','prob')} for r in ok if r['different_tones'] or r['low_tone_prob'] or r['missing_tones']]
print('AUDIT_SUMMARY '+json.dumps(dict(total=len(order),scored=len(ok),syllables=len(syllables),different_tones=sum(r['different_tones'] for r in ok),low_tone_prob=sum(r['low_tone_prob'] for r in ok),missing_tones=sum(r['missing_tones'] for r in ok),suspect_count=len(suspect),suspect=suspect,errors=[r['path'] for r in reports if 'error' in r]),ensure_ascii=False),flush=True)
if not ok: raise SystemExit('No recordings scored')
