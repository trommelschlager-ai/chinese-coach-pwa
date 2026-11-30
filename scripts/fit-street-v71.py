"""Exploratory adaptive classifier. Fit on dev only; frozen replay is NOT fresh external validation."""
import json,math
from pathlib import Path
import numpy as np
from sklearn.compose import ColumnTransformer
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import GroupKFold
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
out=Path('qa/street-v71-adaptive')
rows=json.loads((out/'rows.json').read_text())
def vector(r):
 def value(k):
  v=r.get(k);return float(v) if isinstance(v,(int,float)) and math.isfinite(v) else np.nan
 e=r.get('expected')
 a=[value(k) for k in ('distance','pronProb','duration','referenceDuration','register','excursion','change','voiced')]
 a += [float(r.get('mirror')==e) if r.get('mirror') is not None and e else np.nan,float(r.get('pronounced')==e) if r.get('pronounced') is not None and e else np.nan]
 a += [float(e==t) for t in range(1,6)]
 return a
def eligible(r):
 return r.get('alignmentSource')=='forced' and r.get('expected') in range(1,6) and r.get('pronProb') is not None
dev=[r for r in rows if r['split']=='dev' and eligible(r)]
test=[r for r in rows if r['split']=='replay']
assert not {r['speaker'] for r in dev}&{r['speaker'] for r in test}
X=np.array([vector(r) for r in dev]);y=np.array([r['label'] for r in dev]);g=np.array([r['speaker'] for r in dev])
def model():
 return make_pipeline(SimpleImputer(strategy='median',add_indicator=True,keep_empty_features=True),StandardScaler(),LogisticRegression(max_iter=1000,class_weight='balanced',C=.3))
oof=np.full(len(dev),np.nan)
for train,val in GroupKFold(n_splits=min(5,len(set(g)))).split(X,y,g):
 m=model().fit(X[train],y[train]);oof[val]=m.predict_proba(X[val])[:,1]
assert np.isfinite(oof).all()
def metrics(labels,decisions):
 y=np.array(labels);d=np.array(decisions)
 graded=d!=-1;wrong=y==0;right=y==1
 fa=int(((d==1)&wrong).sum());fr=int(((d==0)&right).sum())
 ng=int(graded.sum());wg=int((graded&wrong).sum());rg=int((graded&right).sum())
 def ratio(a,b):return round(a/b,5) if b else None
 return dict(total=len(y),graded=ng,coverage=ratio(ng,len(y)),accuracy=ratio(int(((y==d)&graded).sum()),ng),wrong_total=int(wrong.sum()),right_total=int(right.sum()),wrong_graded=wg,right_graded=rg,false_accept=fa,false_reject=fr,wrong_coverage=ratio(wg,int(wrong.sum())),right_coverage=ratio(rg,int(right.sum())),false_accept_all_wrong=ratio(fa,int(wrong.sum())),false_accept_graded_wrong=ratio(fa,wg),false_reject_graded_right=ratio(fr,rg))
def thresholds(prob,labels):
 # Optimize coverage only if both classes have support and errors meet predeclared bounds.
 best=None
 for lo in np.arange(.05,.51,.05):
  for hi in np.arange(.5,1.0,.05):
   if lo>=hi:continue
   d=np.where(prob<=lo,0,np.where(prob>=hi,1,-1))
   m=metrics(labels,d)
   if m['wrong_graded']<10 or m['right_graded']<20:continue
   if m['false_accept_graded_wrong']>.05 or m['false_reject_graded_right']>.10 or m['accuracy']<.90:continue
   score=(m['coverage'],min(m['wrong_coverage'],m['right_coverage']),m['accuracy'])
   if best is None or score>best[0]:best=(score,float(lo),float(hi),m)
 return None if best is None else dict(lo=best[1],hi=best[2],development=best[3])
rules={}
for t in range(1,6):
 idx=np.array([r['expected']==t for r in dev])
 rules[t]=thresholds(oof[idx],y[idx]) if idx.sum() else None
m=model().fit(X,y)
good=[r for r in test if eligible(r)]
p=m.predict_proba(np.array([vector(r) for r in good]))[:,1] if good else []
for r,prob in zip(good,p):
 rule=rules[r['expected']];r['adaptive_score']=float(prob)
 r['adaptive_decision']=-1 if rule is None else 0 if prob<=rule['lo'] else 1 if prob>=rule['hi'] else -1
for r in test:r.setdefault('adaptive_decision',-1)
def evaluate(group):
 return dict(adaptive=metrics([r['label'] for r in group],[r['adaptive_decision'] for r in group]),v7=metrics([r['label'] for r in group],[{'accept':1,'reject':0}.get(r.get('decision'),-1) for r in group]))
summary=dict(dev_clips=len({r['clip'] for r in rows if r['split']=='dev'}),dev_speakers=len(set(g)),dev_eligible=len(dev),replay_clips=len({r['clip'] for r in test}),replay_speakers=len({r['speaker'] for r in test}),rules=rules,overall=evaluate(test),by_tone={str(t):evaluate([r for r in test if r.get('expected')==t]) for t in range(1,6)},warning='Adaptive thresholds from speaker-grouped dev out-of-fold predictions. Replay group was used for V7 pilot; not untouched validation. Forced alignments and within-utterance register are experimental; no actual student grade or model export.')
(out/'adaptive-summary.json').write_text(json.dumps(summary,ensure_ascii=False,indent=2))
(out/'adaptive-replay.json').write_text(json.dumps(test,ensure_ascii=False))
print('V71_SUMMARY '+json.dumps(summary,ensure_ascii=False),flush=True)
