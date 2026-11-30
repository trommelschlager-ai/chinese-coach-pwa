"""Offline acoustic comparison; no network calls or reference audio redistribution."""
import csv, hashlib, json, os, subprocess
from pathlib import Path
import numpy as np
import parselmouth
from imageio_ffmpeg import get_ffmpeg_exe

ROOT=Path.cwd()
NATIVE=Path(os.environ['NATIVE_CORPUS'])/'audio'
OUT=ROOT/'qa/iflytek-native-acoustic'
OUT.mkdir(parents=True,exist_ok=True)
cases=[]
for i,char in enumerate('诗十始是',1):
    cases.append((ROOT/'assets/panda-street-voice-v20261125'/f'{i+14}.mp3','street','shi',i,'street',char))
for i,char in enumerate('妈麻马骂',1):
    cases.append((NATIVE/f'ma{i}_FV1.mp3','Tone Perfect','ma',i,'FV1',char))
for speaker in ('FV1','MV1'):
    for i,char in enumerate('十始是',2):
        cases.append((NATIVE/f'shi{i}_{speaker}.mp3','Tone Perfect','shi',i,speaker,char))
rows=[]
def pitch_features(x,method):
    snd=parselmouth.Sound(x,sampling_frequency=16000)
    p=getattr(snd,'to_pitch_'+method)(time_step=.01,pitch_floor=60,pitch_ceiling=650)
    f=p.selected_array['frequency']; t=p.xs()
    keep=np.isfinite(f)&(f>0)
    if sum(keep)<8: return None
    t=t[keep]; f=f[keep]; st=12*np.log2(f)
    # Normalize only pitch level, retaining excursion; no time-gap interpolation.
    edges=np.linspace(t[0]-.000001,t[-1]+.000001,9)
    bins=[st[(t>=a)&(t<b)] for a,b in zip(edges[:-1],edges[1:])]
    median=float(np.median(st))
    shape=[round(float(np.median(v)-median),3) if len(v) else None for v in bins]
    return dict(voiced_frames=int(len(f)),median_hz=round(float(np.median(f)),2),
                span_seconds=round(float(t[-1]-t[0]),3),shape=shape,
                coverage=round(float(sum(keep)/len(keep)),3),
                frames=[dict(t=round(float(a),4),hz=round(float(b),2)) for a,b in zip(t,f)])
def distance(a,b):
    if not a or not b:return None
    pairs=[(x-y)**2 for x,y in zip(a['shape'],b['shape']) if x is not None and y is not None]
    return round(float(np.sqrt(np.mean(pairs))),3) if len(pairs)>=6 else None
for path,source,syllable,tone,speaker,char in cases:
    raw=path.read_bytes()
    pcm=subprocess.check_output([get_ffmpeg_exe(),'-nostdin','-v','error','-i',str(path),'-ac','1','-ar','16000','-f','f32le','-'],timeout=30)
    x=np.frombuffer(pcm,dtype='<f4').astype(float)
    ac=pitch_features(x,'ac'); cc=pitch_features(x,'cc')
    rows.append(dict(file=path.name,source=source,syllable=syllable,tone=tone,speaker=speaker,char=char,
                    sha256=hashlib.sha256(raw).hexdigest(),duration=round(len(x)/16000,3),ac=ac,cc=cc,
                    ac_cc_shape_distance=distance(ac,cc)))
comparisons=[]
for a in rows:
    if a['source']!='street':continue
    for b in rows:
        if b['source']=='street' or b['syllable']!='shi':continue
        comparisons.append(dict(file=a['file'],intended=a['tone'],reference=b['file'],reference_tone=b['tone'],
            ac_distance=distance(a['ac'],b['ac']),cc_distance=distance(a['cc'],b['cc'])))
(OUT/'features.json').write_text(json.dumps(rows,ensure_ascii=False,indent=2))
(OUT/'comparisons.json').write_text(json.dumps(comparisons,ensure_ascii=False,indent=2))
with (OUT/'comparisons.csv').open('w',newline='',encoding='utf-8-sig') as f:
    w=csv.DictWriter(f,fieldnames=list(comparisons[0]));w.writeheader();w.writerows(comparisons)
print('ACOUSTIC_SUMMARY',json.dumps([dict(file=r['file'],tone=r['tone'],ac=r['ac']['shape'] if r['ac'] else None,cc=r['cc']['shape'] if r['cc'] else None,agreement=r['ac_cc_shape_distance']) for r in rows],ensure_ascii=False))
print('ACOUSTIC_COMPARISONS',json.dumps(comparisons,ensure_ascii=False))
print('LIMITATION: no native shi1 in pinned subset; ma quartet is a separate syllable; distances are not tone grades.')
