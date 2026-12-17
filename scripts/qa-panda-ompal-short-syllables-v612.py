"""Development-only comparison of original and short-syllable features."""
import json, sys
from pathlib import Path
import numpy as np
from sklearn.metrics import average_precision_score, roc_auc_score
from importlib import import_module
from importlib.machinery import SourceFileLoader
from importlib.util import spec_from_loader,module_from_spec
loader=SourceFileLoader("calibration",str(Path(__file__).with_name("qa-panda-ompal-calibration-v612.py")))
spec=spec_from_loader(loader.name,loader)
cal=module_from_spec(spec);loader.exec_module(cal)
rows=json.loads(Path(sys.argv[1]).read_text())
assert rows and all(r['split']=='train' for r in rows)
assert len({r['speaker'] for r in rows})==8
assert all(r['features'] is None or r['features']==r['shortFeatures'] for r in rows)
base=[dict(r) for r in rows]
short=[dict(r,features=r['shortFeatures']) for r in rows]
p0,_=cal.fit_oof(base,'acoustic-context')
p1,_=cal.fit_oof(short,'acoustic-context')
def rank(scores,subset):
    idx=[i for i in subset if scores[i] is not None]
    y=[int(rows[i]['truth']=='incorrect') for i in idx]
    if len(set(y))<2:return {'n':len(idx),'errors':sum(y),'auc':None,'ap':None}
    s=[scores[i] for i in idx]
    return {'n':len(idx),'errors':sum(y),'auc':float(roc_auc_score(y,s)),'ap':float(average_precision_score(y,s))}
allidx=list(range(len(rows)))
shared=[i for i in allidx if p0[i] is not None and p1[i] is not None]
recovered=[i for i in allidx if base[i]['features'] is None and short[i]['features'] is not None]
def coverage(rs):
    err=sum(r['truth']=='incorrect' for r in rs)
    usable=sum(r['features'] is not None for r in rs)
    usable_err=sum(r['truth']=='incorrect' and r['features'] is not None for r in rs)
    return dict(labels=len(rs),errors=err,usable=usable,usableErrors=usable_err,recallCeiling=usable_err/err if err else None)
report={'baseline':coverage(base),'short':coverage(short),'recovered':{'labels':len(recovered),'errors':sum(rows[i]['truth']=='incorrect' for i in recovered)},'sharedOOF':{'baseline':rank(p0,shared),'short':rank(p1,shared)},'allUsableOOF':{'baseline':rank(p0,allidx),'short':rank(p1,allidx),'recoveredOnly':rank(p1,recovered)},'thresholds':{str(t):{'baseline':cal.metrics(base,p0,t),'short':cal.metrics(short,p1,t)} for t in (.5,.8,.9,.95)},'selectedThresholds':{'baseline':cal.choose(base,p0),'short':cal.choose(short,p1)},'canGrade':False,'note':'Development-only eight-speaker leave-one-speaker-out comparison. No external test speakers used. Short features interpolate only within observed voiced pitch, no extrapolation, gaps >15 ms or jumps >4 semitones refused. Existing accepted vectors unchanged. No grade or deployment.'}
assert report['short']['usable']-report['baseline']['usable']==len(recovered)
assert report['short']['usableErrors']-report['baseline']['usableErrors']==report['recovered']['errors']
print('SHORT_SYLLABLE_SUMMARY '+json.dumps(report))
Path('reports/panda-ompal-short-syllables-v612.json').write_text(json.dumps(report,indent=2))
