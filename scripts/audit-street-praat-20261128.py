"""Read-only technical audit; no automatic pronunciation certification."""
from pathlib import Path
import json,re,subprocess,hashlib,csv
import numpy as np
import parselmouth

out=Path('qa/street-praat');out.mkdir(parents=True,exist_ok=True)
registry=Path('assets/panda-street-voice-v20261125.js').read_text()
clips=json.loads(re.search(r'const clips=(\[\[.*?\]\]);',registry,re.S).group(1))
meta={f'assets/panda-street-voice-v20261125/{file}':(zh,role,'registry') for zh,role,file in clips}
batches=json.loads(re.search(r'/\* street-audio-batches \*/(\{.*?\})/\* end street-audio-batches \*/',registry,re.S).group(1))
for batch in batches.values():
 for clip in batch['clips']:
  meta[clip['src'].removeprefix('./')]=(clip['hanzi'],clip['role'],clip.get('sourceReview','registry'))
for i,zh in enumerate(['我有点忙。','你晚上有什么计划？','我们聊聊吧！'],1):
 meta[f'assets/panda-street-male-voice-v1/{i:02d}.mp3']=(zh,'male','previously reviewed')
paths=sorted(p for root in [Path('assets'),Path('audio-source/panda-street')] if root.exists() for p in root.rglob('*') if p.is_file() and 'panda-street' in str(p) and p.suffix.lower() in {'.mp3','.m4a','.wav'})
rows=[];controls=[];curves={};seen={}
for p in paths:
 key=str(p);zh,role,review=meta.get(key,('','','source/reference: no mapped transcript'))
 row=dict(path=key,expected=zh,role=role,prior_review=review)
 try:
  h=hashlib.sha256(p.read_bytes()).hexdigest();row['sha256']=h;row['duplicate_of']=seen.get(h,'');seen.setdefault(h,key)
  pcm=subprocess.check_output(['ffmpeg','-v','error','-i',key,'-f','f32le','-ac','1','-ar','16000','-'])
  x=np.frombuffer(pcm,dtype='<f4').astype(float)
  if not len(x):raise ValueError('empty decoded audio')
  sr=16000;duration=len(x)/sr
  sound=parselmouth.Sound(x,sampling_frequency=sr)
  pitch=sound.to_pitch_ac(time_step=.01,pitch_floor=60 if role!='female' else 75,pitch_ceiling=500 if role!='female' else 650)
  times=pitch.xs();hz=pitch.selected_array['frequency'];valid=hz>0
  ts=times[valid];f=hz[valid]
  row.update(duration_s=round(duration,3),peak_dbfs=round(20*np.log10(max(1e-10,np.max(np.abs(x)))),2),rms_dbfs=round(20*np.log10(max(1e-10,np.sqrt(np.mean(x*x)))),2),voiced_frames=int(len(f)),pitch_median_hz=round(float(np.median(f)),1) if len(f) else None)
  frames=np.array([np.sqrt(np.mean(x[i:i+320]**2)) for i in range(0,len(x),320)])
  threshold=max(.001,frames.max()*.035);active=np.flatnonzero(frames>=threshold)
  row['leading_quiet_s']=round(float(active[0]*.02),3) if len(active) else None
  row['trailing_quiet_s']=round(max(0,duration-(active[-1]+1)*.02),3) if len(active) else None
  flags=[]
  if not len(active):flags.append('no-audible-signal')
  if len(f)<8:flags.append('insufficient-F0')
  if np.mean(np.abs(x)>=.999)>.001:flags.append('possible-clipping')
  if (row['leading_quiet_s'] or 0)>.6:flags.append('leading-silence')
  if (row['trailing_quiet_s'] or 0)>.6:flags.append('trailing-silence')
  row['technical_flags']=';'.join(flags)
  row['pronunciation']='unverified; syllable alignment and independent review required'
  curves[key]=[[round(float(t),3),round(float(v),1)] for t,v in zip(ts,f)]
  if key in [f'assets/panda-street-voice-v20261125/{n}.mp3' for n in range(15,19)]:
   if len(f)>=10:
    bins=np.array_split(f,5);med=[round(float(np.median(a)),1) for a in bins]
    st=[round(12*np.log2(v/med[0]),2) for v in med]
    row['contour_hz']=med;row['contour_semitones_from_start']=st
   controls.append(row.copy())
 except Exception as e:
  row['error']=str(e);row['technical_flags']='decode-or-analysis-error'
  if len(rows)<2 or key.endswith('/15.mp3'): print('AUDIT_ERROR',key,repr(e),flush=True)
 rows.append(row)
(out/'report.json').write_text(json.dumps(rows,ensure_ascii=False,indent=2))
(out/'pitch-curves.json').write_text(json.dumps(curves,ensure_ascii=False))
fields=list(dict.fromkeys(k for row in rows for k in row))
with (out/'report.csv').open('w',encoding='utf-8-sig',newline='') as f:
 writer=csv.DictWriter(f,fieldnames=fields);writer.writeheader();writer.writerows(rows)
print('STREET_PRAAT_CONTROLS '+json.dumps(controls,ensure_ascii=False))
print('STREET_PRAAT_SUMMARY '+json.dumps(dict(files=len(rows),mapped=sum(bool(r['expected']) for r in rows),decoded=sum('error' not in r for r in rows),duplicate=sum(bool(r.get('duplicate_of')) for r in rows),flags=[{k:r.get(k) for k in ['path','expected','technical_flags']} for r in rows if r.get('technical_flags')],pronunciation_certified=0),ensure_ascii=False))

if not any('error' not in row for row in rows): raise SystemExit('No audio analyzed; audit failed')
