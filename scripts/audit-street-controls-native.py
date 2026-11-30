"""Focused original Street tone audit against multiple MSU citation-tone references.
Research evidence, never automatic replacement or native certification.
"""
import json,sys,subprocess
from pathlib import Path
import numpy as np
import parselmouth,imageio_ffmpeg
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
sys.path.insert(0,'/tmp/street-native-corpus')
import build as source
out=Path('qa/street-control-reference');out.mkdir(parents=True,exist_ok=True)
root=Path('/tmp/street-native-corpus/audio')
files=[];errors=[]
for tone in range(1,5):
 ids=None
 for speaker in ('FV1','FV2','FV3','MV1','MV2','MV3'):
  p=root/f'shi{tone}_{speaker}.mp3'
  if not p.exists():
   try:
    if ids is None: ids=source.resolve_ids('shi',tone)
    if speaker not in ids: raise ValueError('missing speaker')
    source.download_mp3(ids[speaker],p)
   except Exception as e:
    errors.append(dict(tone=tone,speaker=speaker,error=str(e)));continue
  files.append((p,tone,speaker,'native'))
for tone in range(1,5):
 files.append((Path(f'assets/panda-street-voice-v20261125/{14+tone}.mp3'),tone,'Street','street'))
def contour(p,floor,method):
 x=np.frombuffer(subprocess.check_output([imageio_ffmpeg.get_ffmpeg_exe(),'-v','error','-i',str(p),'-f','f32le','-ac','1','-ar','16000','-']),dtype='<f4').astype(float)
 sound=parselmouth.Sound(x,sampling_frequency=16000)
 fn=sound.to_pitch_ac if method=='ac' else sound.to_pitch_cc
 pitch=fn(time_step=.005,pitch_floor=floor,pitch_ceiling=650)
 hz=pitch.selected_array['frequency'];t=pitch.xs()
 good=hz>0;t=t[good];hz=hz[good]
 if len(t)<10 or t[-1]-t[0]<.05:return None
 st=12*np.log2(hz)
 if np.any(np.abs(np.diff(st))>9):return None
 bins=np.array_split(st,5)
 shape=np.array([np.median(b) for b in bins]);shape-=np.median(shape)
 return dict(shape=shape.tolist(),hz=np.round(hz,2).tolist(),time=np.round(t,4).tolist(),duration=round(float(t[-1]-t[0]),4))
rows=[]
for p,tone,speaker,kind in files:
 for method in ('ac','cc'):
  for floor in (45,60,75):
   try:
    c=contour(p,floor,method)
    rows.append(dict(file=p.name,tone=tone,speaker=speaker,kind=kind,method=method,floor=floor,contour=c))
   except Exception as e:errors.append(dict(file=p.name,method=method,floor=floor,error=str(e)))
def rank(r):
 if not r['contour']:return None
 a=np.array(r['contour']['shape'])
 candidates={}
 for tone in range(1,5):
  others=[q for q in rows if q['kind']=='native' and q['tone']==tone and q['method']==r['method'] and q['floor']==r['floor'] and q['speaker']!=r['speaker'] and q['contour']]
  if others:candidates[tone]=float(np.median([np.sqrt(np.mean((a-np.array(q['contour']['shape']))**2)) for q in others]))
 if len(candidates)!=4:return None
 ranking=sorted(candidates,key=candidates.get)
 return dict(predicted=ranking[0],margin=candidates[ranking[1]]-candidates[ranking[0]],distances=candidates)
for r in rows:r['rank']=rank(r)
summary=[]
for t in range(1,5):
 group=[r for r in rows if r['kind']=='street' and r['tone']==t]
 summary.append(dict(expected=t,usable=sum(r['contour'] is not None for r in group),ranked=sum(r['rank'] is not None for r in group),predictions=[r['rank']['predicted'] for r in group if r['rank']],settings=[dict(method=r['method'],floor=r['floor'],rank=r['rank']) for r in group]))
native=[]
for m in ('ac','cc'):
 for f in (45,60,75):
  g=[r for r in rows if r['kind']=='native' and r['method']==m and r['floor']==f]
  native.append(dict(method=m,floor=f,total=len(g),ranked=sum(r['rank'] is not None for r in g),correct=sum(r['rank'] is not None and r['rank']['predicted']==r['tone'] for r in g)))
fig,axes=plt.subplots(2,2,figsize=(10,6))
for t,ax in enumerate(axes.flat,1):
 for r in rows:
  if r['tone']==t and r['method']=='ac' and r['floor']==60 and r['contour']:
   c=r['contour'];s=np.array(c['hz']);s=12*np.log2(s)-np.median(12*np.log2(s))
   ax.plot(np.linspace(0,1,len(s)),s,alpha=1 if r['kind']=='street' else .45,lw=2.5 if r['kind']=='street' else 1,label=r['speaker'])
 ax.set_title(f'SHI tone {t}');ax.set_ylabel('Centered semitones');ax.grid(alpha=.2);ax.legend(fontsize=7)
fig.tight_layout();fig.savefig(out/'contours.png',dpi=150)
report=dict(native_files=sum(k=='native' for _,_,_,k in files),street_files=4,reference_counts={str(t):sum(k=='native' and tt==t for _,tt,_,k in files) for t in range(1,5)},native_validation=native,street=summary,errors=errors,warning='Shape ranking is exploratory, sensitive to voicing and pitch floor, not proof of correct tone. Same recordings repeated across settings are not independent. No audio changed.')
(out/'summary.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
(out/'measurements.json').write_text(json.dumps(rows,ensure_ascii=False))
print('CONTROL_REFERENCE_SUMMARY '+json.dumps(report,ensure_ascii=False),flush=True)
