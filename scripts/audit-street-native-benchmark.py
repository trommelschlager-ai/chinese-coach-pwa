"""External native isolated-tone benchmark; wrong prompts are matched minimal pairs."""
import ast,csv,json,os,subprocess,tempfile,hashlib
from pathlib import Path
import pronunciada
from pronunciada import Scorer
import imageio_ffmpeg
root=Path(os.environ['NATIVE_CORPUS'])
out=Path('qa/street-native-benchmark');out.mkdir(parents=True,exist_ok=True)
tree=ast.parse((root/'build.py').read_text())
pairs=next(ast.literal_eval(n.value) for n in tree.body if isinstance(n,ast.Assign) and any(isinstance(t,ast.Name) and t.id=='PAIRS' for t in n.targets))
cases={}
for _,a,ap,asyl,at,am,b,bp,bsyl,bt,bm in pairs:
 if asyl!=bsyl or at==bt: continue
 for speaker in ('FV1','MV1'):
  for char,syl,tone,wrong,wt in ((a,asyl,at,b,bt),(b,bsyl,bt,a,at)):
   p=root/'audio'/f'{syl}{tone}_{speaker}.mp3'
   if p.is_file():cases.setdefault(str(p),(p,speaker,syl,char,tone,wrong,wt))
print('BENCHMARK_INPUT',len(cases),flush=True)
scorer=Scorer('zh')
rows=[]
with tempfile.TemporaryDirectory() as tmp:
 for p,speaker,syl,char,tone,wrong,wt in cases.values():
  wav=str(Path(tmp)/'clip.wav')
  subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(),'-y','-v','error','-i',str(p),'-ar','16000','-ac','1',wav],check=True,capture_output=True)
  for kind,ref,expect in [('correct',char,tone),('wrong-reference',wrong,wt)]:
   row=dict(file=p.name,speaker=speaker,syllable=syl,true_tone=tone,reference=ref,reference_tone=expect,kind=kind)
   try:
    result=scorer.score(wav,ref).to_dict()
    ss=[s for w in result['words'] for s in w['syllables']]
    if len(ss)!=1: raise ValueError('not exactly one scored syllable')
    s=ss[0];row.update(model_expected=s['tone_expected'],heard=s['tone_heard'],score=s['tone_prob'],overall=result['prob'])
    if row['model_expected']!=expect:row['excluded']='reference-reading-mismatch'
    elif row['score'] is None or row['heard'] is None:row['excluded']='no-tone-score'
   except Exception as e:row['excluded']=repr(e)
   rows.append(row)
  if len(rows)%80==0:print('BENCHMARK_PROGRESS',len(rows)//2,len(cases),flush=True)
def metrics(group):
 valid=[r for r in group if not r.get('excluded')]
 return dict(n=len(group),valid=len(valid),heard_correct=sum(r['heard']==r['true_tone'] for r in valid),accepted=sum(r['score']>=.6 for r in valid),rejected=sum(r['score']<.6 for r in valid))
summary=dict(model=pronunciada.__version__,source_commit=os.environ['NATIVE_COMMIT'],threshold=.6,correct=metrics([r for r in rows if r['kind']=='correct']),wrong_reference=metrics([r for r in rows if r['kind']=='wrong-reference']),by_tone={str(t):metrics([r for r in rows if r['kind']=='correct' and r['true_tone']==t]) for t in range(1,5)},by_speaker={s:metrics([r for r in rows if r['kind']=='correct' and r['speaker']==s]) for s in ['FV1','MV1']},confusion={str(t):{str(h):sum(r['kind']=='correct' and not r.get('excluded') and r['true_tone']==t and r['heard']==h for r in rows) for h in range(1,6)} for t in range(1,5)},shi=[r for r in rows if r['syllable']=='shi'])
(out/'report.json').write_text(json.dumps(rows,ensure_ascii=False,indent=2))
(out/'summary.json').write_text(json.dumps(summary,ensure_ascii=False,indent=2))
with (out/'benchmark.csv').open('w',encoding='utf-8-sig',newline='') as f:
 w=csv.DictWriter(f,fieldnames=list(dict.fromkeys(k for r in rows for k in r)));w.writeheader();w.writerows(rows)
print('NATIVE_BENCHMARK '+json.dumps(summary,ensure_ascii=False),flush=True)
if not summary['correct']['valid']:raise SystemExit('No valid benchmark data')
