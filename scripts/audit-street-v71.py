"""Frozen V7 exploratory replay; no release or student grade."""
import base64,csv,hashlib,json,os,subprocess,sys
from pathlib import Path
import numpy as np
import parselmouth,pronunciada,imageio_ffmpeg
from opencc import OpenCC
sys.path.insert(0,str(Path('experiments/panda-tone-v6').resolve()))
import benchmark as v6
root=Path(os.environ['OMPAL_ROOT'])
out=Path('qa/street-v71-adaptive');out.mkdir(parents=True,exist_ok=True)
native,learners,prior=v6.ompal_selection(root)
prior_speakers={v6.speaker(c) for c in prior}
test=v6.read_json(root,'test/test_1_scores.json')
eligible=[c for c,r in test.items() if c in learners and r['text'] in native and v6.tokens_for(r) and v6.speaker(c) not in prior_speakers]
eligible.sort(key=lambda c:hashlib.sha256(('v7-frozen-20261130:'+c).encode()).hexdigest())
heldout=eligible[:120]
# Select development clips from the older V6 sample, balanced across available speakers.
groups={}
for c in prior:groups.setdefault(v6.speaker(c),[]).append(c)
for g in groups.values():g.sort(key=lambda c:hashlib.sha256(('v71-dev:'+c).encode()).hexdigest())
dev=[]
while len(dev)<180 and any(groups.values()):
 for sp in sorted(groups):
  if groups[sp] and len(dev)<180:dev.append(groups[sp].pop(0))
assert not set(map(v6.speaker,dev))&set(map(v6.speaker,heldout))
chosen=dev+heldout
split={c:'dev' for c in dev}|{c:'replay' for c in heldout}
print('V71_SPLIT',len(dev),len(heldout),len(set(map(v6.speaker,dev))),len(set(map(v6.speaker,heldout))),flush=True)
if not chosen:raise SystemExit('No speaker-disjoint validation clips')
print('V7_INPUT',len(chosen),len(set(map(v6.speaker,chosen))),flush=True)
cc=OpenCC('t2s');scorer=pronunciada.Scorer('zh')
node=subprocess.Popen(['node','--experimental-strip-types','scripts/measure-street-v7.mjs'],stdin=subprocess.PIPE,stdout=subprocess.PIPE,text=True)
retained=set();rows=[];failed=[]
def decoded(c):
 raw=subprocess.check_output([imageio_ffmpeg.get_ffmpeg_exe(),'-v','error','-i',str(v6.recording_path(root,c)),'-ac','1','-ar','24000','-f','f32le','-'])
 return raw,np.frombuffer(raw,dtype='<f4').copy()
def send(q):
 node.stdin.write(json.dumps(q)+'\n');node.stdin.flush();return json.loads(node.stdout.readline())
def prepare(c,tokens):
 raw,x=decoded(c)
 q=dict(id=c,pcm=base64.b64encode(raw).decode(),tokens=tokens)
 d=scorer.score((x,24000),''.join(tokens)).to_dict()
 s=[s for w in d['words'] for s in w['syllables']]
 if len(s)!=len(tokens) or any(t!=p['text'] for t,p in zip(tokens,s)):
  return q
 iv=[dict(token=t,start=p['start'],end=p['end']) for t,p in zip(tokens,s)]
 if any(i['start']<0 or i['end']<=i['start'] or i['end']>len(x)/24000 or (k and i['start']<iv[k-1]['end']) for k,i in enumerate(iv)):return q
 q.update(intervals=iv,prosody=s)
 sound=parselmouth.Sound(x.astype(float),sampling_frequency=24000)
 p=sound.to_pitch_ac(time_step=.01,pitch_floor=60,pitch_ceiling=650)
 q['praat']=[dict(time=float(t),semitone=float(12*np.log2(f))) for t,f in zip(p.xs(),p.selected_array['frequency']) if f>0]
 return q
for c in chosen:
 r=learners[c];tokens=list(cc.convert(r['text']));ref_id,_=native[r['text']]
 try:
  if ref_id not in retained:
   q=prepare(ref_id,tokens);q['retain']=True;send(q);retained.add(ref_id)
  q=prepare(c,tokens);q['ref']=ref_id;a=send(q)
  if a.get('error'):raise ValueError(a['error'])
  found=a['rows']
 except Exception as e:
  failed.append(dict(clip=c,error=repr(e)));found=[]
 for i,w in enumerate(r['words']):
  y=w.get('tone')
  if y not in [0,1]:continue
  s=found[i] if len(found)==len(tokens) else {}
  rows.append(dict(split=split[c],clip=c,speaker=v6.speaker(c),index=i,char=tokens[i],label=y,**s))
 if len(rows) and len({r['clip'] for r in rows})%20==0:print('V7_PROGRESS',len({r['clip'] for r in rows}),flush=True)
node.stdin.close();node.wait()
def classify(r,name):
 if name=='hybrid':return r.get('decision','uncertain')
 if name=='v6':
  d=r.get('distance')
  return 'uncertain' if d is None else 'accept' if d<=1.5 else 'reject' if d>=3.5 else 'uncertain'
 if name=='pronunciada':
  p=r.get('pronProb');return 'uncertain' if p is None else 'accept' if p>=.6 else 'reject'
 if name=='mirror':
  t=r.get('mirror');e=r.get('expected')
  return 'uncertain' if t not in [1,2,3,4] or e not in [1,2,3,4] else 'accept' if t==e else 'reject'
def metrics(group,name):
 valid=[(r['label'],classify(r,name)) for r in group];graded=[(y,p) for y,p in valid if p!='uncertain']
 return dict(total=len(valid),graded=len(graded),correct=sum((y==1)==(p=='accept') for y,p in graded),correct_label=sum(y==1 for y,p in valid),incorrect_label=sum(y==0 for y,p in valid),false_accept=sum(y==0 and p=='accept' for y,p in graded),false_reject=sum(y==1 and p=='reject' for y,p in graded),correct_graded=sum(y==1 for y,p in graded),incorrect_graded=sum(y==0 for y,p in graded))
summary=dict(clips=len(chosen),speakers=len(set(map(v6.speaker,chosen))),failed=failed,methods={n:metrics(rows,n) for n in ('hybrid','v6','pronunciada','mirror')},by_tone={str(t):metrics([r for r in rows if r.get('expected')==t],'hybrid') for t in range(1,6)},warning='OMPAL test_1 speakers excluded from frozen 600 V6 benchmark; earlier V6 feasibility work inspected test_1. Not fully untouched external validation. Binary teacher tone labels, French L1, no independent transcript or manual boundaries; cannot enable automatic grading.')
(out/'summary.json').write_text(json.dumps(summary,ensure_ascii=False,indent=2))
(out/'rows.json').write_text(json.dumps(rows,ensure_ascii=False))
with (out/'report.csv').open('w',encoding='utf-8-sig',newline='') as f:
 w=csv.DictWriter(f,fieldnames=list(dict.fromkeys(k for r in rows for k in r)));w.writeheader();w.writerows(rows)
print('V7_SUMMARY '+json.dumps(summary,ensure_ascii=False),flush=True)

