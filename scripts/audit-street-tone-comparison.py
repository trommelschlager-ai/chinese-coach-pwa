"""Read-only comparison: ToneMirror/Praat and experimental V6 cross-speaker shape matching."""
import ast,base64,csv,json,os,subprocess
from pathlib import Path
import numpy as np
import parselmouth,imageio_ffmpeg
root=Path(os.environ['NATIVE_CORPUS'])
out=Path('qa/street-tone-comparison');out.mkdir(parents=True,exist_ok=True)
tree=ast.parse((root/'build.py').read_text())
pairs=next(ast.literal_eval(n.value) for n in tree.body if isinstance(n,ast.Assign) and any(isinstance(t,ast.Name) and t.id=='PAIRS' for t in n.targets))
cases={}
for _,a,ap,asyl,at,am,b,bp,bsyl,bt,bm in pairs:
 if asyl!=bsyl or at==bt:continue
 for speaker in ('FV1','MV1'):
  for char,syl,tone,wrong,wt in ((a,asyl,at,b,bt),(b,bsyl,bt,a,at)):
   p=root/'audio'/f'{syl}{tone}_{speaker}.mp3'
   if p.is_file():cases.setdefault(p.name,dict(id=p.name,path=str(p),speaker=speaker,syllable=syl,char=char,tone=tone,wrong_tone=wt))
queries=[]
for c in cases.values():
 pcm=subprocess.check_output([imageio_ffmpeg.get_ffmpeg_exe(),'-v','error','-i',c['path'],'-f','f32le','-ac','1','-ar','16000','-'])
 sound=parselmouth.Sound(np.frombuffer(pcm,dtype='<f4').astype(float),sampling_frequency=16000)
 pitch=sound.to_pitch_ac(time_step=.01,pitch_floor=60 if c['speaker']=='MV1' else 75,pitch_ceiling=500 if c['speaker']=='MV1' else 650)
 f=pitch.selected_array['frequency'];t=pitch.xs()
 points=[dict(time=float(a),semitone=float(12*np.log2(b))) for a,b in zip(t,f) if b>0]
 queries.append(json.dumps(dict(id=c['id'],char=c['char'],pcm=base64.b64encode(pcm).decode(),praat=points)))
proc=subprocess.run(['node','--experimental-strip-types','scripts/measure-street-tone-comparison.mjs'],input='\n'.join(queries)+'\n',text=True,capture_output=True,check=True)
results={q['id']:q for q in map(json.loads,proc.stdout.splitlines())}
def dist(a,b):
 if a is None or b is None:return None
 pairs=[(x-y)**2 for x,y in zip(a,b) if x is not None and y is not None]
 return float(np.sqrt(np.mean(pairs))) if len(pairs)>=4 else None
rows=[]
for c in cases.values():
 a=results[c['id']]
 other='MV1' if c['speaker']=='FV1' else 'FV1'
 same=results.get(f"{c['syllable']}{c['tone']}_{other}.mp3",{})
 wrong=results.get(f"{c['syllable']}{c['wrong_tone']}_{other}.mp3",{})
 correct_distance=dist(a.get('shape'),same.get('shape'))
 wrong_distance=dist(a.get('shape'),wrong.get('shape'))
 candidates={tone:dist(a.get('shape'),results.get(f"{c['syllable']}{tone}_{other}.mp3",{}).get('shape')) for tone in range(1,5)}
 candidates={t:d for t,d in candidates.items() if d is not None}
 predicted=min(candidates,key=candidates.get) if len(candidates)>=2 and c['tone'] in candidates else None
 rows.append(dict(**{k:v for k,v in c.items() if k!='path'},heuristic=a.get('heuristic',{}).get('tone'),heuristic_confidence=a.get('heuristic',{}).get('confidence'),v6_shape=a.get('shape'),v6_correct_distance=correct_distance,v6_wrong_distance=wrong_distance,v6_ranked_tone=predicted,v6_candidate_count=len(candidates)))
def stats(group):
 h=[r for r in group if r['heuristic'] is not None]
 v=[r for r in group if r['v6_ranked_tone'] is not None]
 p=[r for r in group if r['v6_correct_distance'] is not None and r['v6_wrong_distance'] is not None]
 return dict(n=len(group),heuristic_available=len(h),heuristic_correct=sum(r['heuristic']==r['tone'] for r in h),v6_rank_available=len(v),v6_rank_correct=sum(r['v6_ranked_tone']==r['tone'] for r in v),v6_pair_available=len(p),v6_pair_correct=sum(r['v6_correct_distance']<r['v6_wrong_distance'] for r in p),v6_pair_ties=sum(r['v6_correct_distance']==r['v6_wrong_distance'] for r in p))
summary=dict(overall=stats(rows),by_tone={str(t):stats([r for r in rows if r['tone']==t]) for t in range(1,5)},by_speaker={s:stats([r for r in rows if r['speaker']==s]) for s in ('FV1','MV1')},shi=[r for r in rows if r['syllable']=='shi'],warning='V6 ranks only available opposite-speaker same-syllable references. Not a general four-class classifier or a correctness gate. ToneMirror shape heuristic uses Praat F0 input, not its own F0 frontend. Two speakers, isolated tones, exploratory only.')
(out/'summary.json').write_text(json.dumps(summary,ensure_ascii=False,indent=2))
(out/'report.json').write_text(json.dumps(rows,ensure_ascii=False,indent=2))
with (out/'report.csv').open('w',encoding='utf-8-sig',newline='') as f:
 w=csv.DictWriter(f,fieldnames=list(rows[0]));w.writeheader();w.writerows(rows)
print('COMPARISON_SUMMARY '+json.dumps(summary,ensure_ascii=False),flush=True)
if not rows or not summary['overall']['v6_pair_available']:raise SystemExit('No V6 comparisons')
