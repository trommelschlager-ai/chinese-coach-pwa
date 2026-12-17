"""Training-only, speaker-grouped threshold selection; research, not release."""
import json, math, sys
from pathlib import Path
import numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.model_selection import LeaveOneGroupOut

GRID=(.5,.6,.7,.8,.85,.9,.925,.95,.975,.99)
def metrics(rows, scores, threshold):
    assert len(rows)==len(scores)
    flags=[s is not None and threshold is not None and s>=threshold for s in scores]
    pos=sum(r['truth']=='incorrect' for r in rows); neg=len(rows)-pos
    tp=sum(f and r['truth']=='incorrect' for f,r in zip(flags,rows))
    fp=sum(f and r['truth']=='correct' for f,r in zip(flags,rows))
    n=tp+fp
    precision=tp/n if n else None
    if n:
        z=1.96;p=precision;d=1+z*z/n
        lower=(p+z*z/(2*n)-z*math.sqrt(p*(1-p)/n+z*z/(4*n*n)))/d
    else: lower=None
    return dict(total=len(rows),errors=pos,corrections=n,trueCorrections=tp,falseCorrections=fp,precision=precision,precisionWilsonLower=lower,recall=tp/pos if pos else None,falseRejection=fp/neg if neg else None)

def choose(rows,scores):
    options=[(t,metrics(rows,scores,t)) for t in GRID]
    eligible=[(t,m) for t,m in options if m['corrections']>=20 and m['precision']>=.90 and m['precisionWilsonLower']>=.80 and m['recall'] is not None and m['recall']>=.80 and m['falseRejection'] is not None and m['falseRejection']<=.05]
    return max(eligible,key=lambda x:(x[1]['recall'],x[1]['precision'],x[0]))[0] if eligible else None

def model():
    return make_pipeline(StandardScaler(),LogisticRegression(C=.1,class_weight='balanced',max_iter=2000,random_state=0))
def design(rows,idx,mode):
    x=np.asarray([rows[i]['features'] for i in idx],dtype=float)
    assert x.ndim==2 and x.shape[1]==74 and np.isfinite(x).all()
    return x[:,:4] if mode=='tone-only' else x

def fit_oof(train,mode):
    usable=[i for i,r in enumerate(train) if r['features'] is not None]
    x=design(train,usable,mode);y=np.array([int(train[i]['truth']=='incorrect') for i in usable]);groups=np.array([train[i]['speaker'] for i in usable]);scores=[None]*len(train)
    assert len(set(groups))>=2 and len(set(y))==2
    for a,b in LeaveOneGroupOut().split(x,y,groups):
        if len(set(y[a]))!=2: continue
        m=model().fit(x[a],y[a]);p=m.predict_proba(x[b])[:,1]
        for j,v in zip(b,p): scores[usable[j]]=float(v)
    return scores,model().fit(x,y)

def evaluate(rows):
    train=[r for r in rows if r['split']=='train'];test=[r for r in rows if r['split']=='test']
    assert len(train)+len(test)==len(rows)
    a={r['speaker'] for r in train};b={r['speaker'] for r in test}
    assert len(a)==8 and len(b)==4 and not a&b
    result={}
    for mode in ('tone-only','acoustic-context'):
        scores,m=fit_oof(train,mode);threshold=choose(train,scores)
        usable=[i for i,r in enumerate(test) if r['features'] is not None];pred=[None]*len(test)
        if threshold is not None and usable:
            for i,v in zip(usable,m.predict_proba(design(test,usable,mode))[:,1]): pred[i]=float(v)
        result[mode]={'selectedThreshold':threshold,'trainingOOF':metrics(train,scores,threshold),'test':metrics(test,pred,threshold),'policy':'abstain-all' if threshold is None else 'corrections-only'}
    return {'models':result,'canGrade':False,'note':'Threshold selection uses only training-speaker out-of-fold scores. Wilson bounds descriptive, not speaker-clustered; scores not calibrated probabilities. All test abstentions retained. No release approval.'}

def self_test():
    rows=[{'truth':'incorrect'}]*100+[{'truth':'correct'}]*100
    assert choose(rows,[.97]*100+[.1]*100)==.95
    assert choose(rows,[.9]*200) is None
    assert choose(rows,[.99]*10+[None]*90+[.1]*100) is None
    assert metrics(rows,[None]*200,None)['recall']==0
    assert metrics(rows,[.9]*100+[.9]*100,.8)['falseRejection']==1
    assert metrics(rows,[.9]*100+[None]*100,.8)['precision']==1
    data=[]
    for speaker in range(8):
        for y in range(2):
            for j in range(5):
                data.append({'speaker':str(speaker),'truth':'incorrect' if y else 'correct','features':[float(y)]*74})
    p,_=fit_oof(data,'acoustic-context')
    assert len(p)==80 and all(v is not None and 0<=v<=1 for v in p)
    print('CALIBRATION_SELF_TEST 7/7 synthetic checks')

if __name__=='__main__':
    self_test()
    if len(sys.argv)>1:
        report=evaluate(json.loads(Path(sys.argv[1]).read_text()))
        print('CALIBRATION_SUMMARY '+json.dumps(report))
        if len(sys.argv)>2: Path(sys.argv[2]).write_text(json.dumps(report,indent=2))
