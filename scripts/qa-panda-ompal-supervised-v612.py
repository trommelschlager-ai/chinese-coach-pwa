"""Frozen research models. No model, audio, per-speaker or individual feature export."""
import json
from pathlib import Path
import numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import make_pipeline
from sklearn.metrics import average_precision_score, roc_auc_score

rows=json.loads(Path("reports/panda-ompal-supervised-features-v612.json").read_text())
assert all(r["split"] in ("train","test") and r["truth"] in ("correct","incorrect") for r in rows)
train=[r for r in rows if r["split"]=="train"]
test=[r for r in rows if r["split"]=="test"]
assert len({r["speaker"] for r in train})==8 and len({r["speaker"] for r in test})==4
assert not ({r["speaker"] for r in train}&{r["speaker"] for r in test})
def available(r): return r["features"] is not None
tr=[r for r in train if available(r)]
te=[r for r in test if available(r)]
assert tr and te
y=lambda rs:np.array([int(r["truth"]=="incorrect") for r in rs])
assert len(set(y(tr)))==2
def features(rs,mode):
    x=np.array([r["features"] for r in rs],dtype=float)
    assert x.ndim==2 and x.shape[1]==74 and np.isfinite(x).all()
    return x[:,:4] if mode=="tone-only" else x

def evaluate(test_rows,scores,threshold):
    matrix={k:{v:0 for v in ("correct","incorrect","uncertain")} for k in ("correct","incorrect")}
    it=iter(scores)
    for r in test_rows:
        p=next(it) if available(r) else None
        pred="incorrect" if p is not None and p>=threshold else "uncertain"
        matrix[r["truth"]][pred]+=1
    assert next(it,None) is None
    tp=matrix["incorrect"]["incorrect"];fp=matrix["correct"]["incorrect"]
    npos=sum(matrix["incorrect"].values());nneg=sum(matrix["correct"].values())
    return {"matrix":matrix,"correctionPrecision":tp/(tp+fp) if tp+fp else None,"errorRecall":tp/npos if npos else None,"falseRejection":fp/nneg if nneg else None}
assert evaluate([{"features":[1],"truth":"incorrect"},{"features":None,"truth":"incorrect"},{"features":[2],"truth":"correct"}],[.9,.2],.8)["errorRecall"]==.5
summary={}
for mode in ("tone-only","acoustic-context"):
    # Frozen regularization and class weighting, no test-set tuning.
    model=make_pipeline(StandardScaler(),LogisticRegression(C=.1,class_weight="balanced",max_iter=2000,random_state=0))
    model.fit(features(tr,mode),y(tr))
    scores=model.predict_proba(features(te,mode))[:,1]
    truth=y(te)
    summary[mode]={"eligibleAP":float(average_precision_score(truth,scores)) if len(set(truth))==2 else None,"eligibleAUC":float(roc_auc_score(truth,scores)) if len(set(truth))==2 else None,"thresholds":{str(t):evaluate(test,scores,t) for t in (.5,.8,.9,.95)}}
def counts(rs): return {"labels":len(rs),"errors":sum(r["truth"]=="incorrect" for r in rs),"usable":sum(available(r) for r in rs),"usableErrors":sum(available(r) and r["truth"]=="incorrect" for r in rs)}
report={"train":counts(train),"test":counts(test),"models":summary,"canGrade":False,"note":"Scores from class-weighted logistic regression are not calibrated probabilities. No threshold tuned on test. Corrections-only policy: all other labels abstain, not pass. Provisional targets and automatic boundaries; test speakers disjoint from two recent experiments only. No model deployment."}
print("SUPERVISED_SUMMARY "+json.dumps(report))
Path("reports/panda-ompal-supervised-summary-v612.json").write_text(json.dumps(report,indent=2))
