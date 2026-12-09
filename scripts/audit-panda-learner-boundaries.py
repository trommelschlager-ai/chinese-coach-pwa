"""Teacher-labeled OMPAL replay: 2x2 boundary sensitivity, no threshold fitting.
All replay clips are previously seen; results are research only.
"""
import base64, hashlib, json, subprocess
from collections import Counter
from pathlib import Path
import numpy as np
import pronunciada
from opencc import OpenCC
from imageio_ffmpeg import get_ffmpeg_exe

ROOT=Path.cwd()
V7=Path('/tmp/panda-v7')
CORPUS=Path('/tmp/panda-ompal')
OLD=Path('/tmp/panda-v71-rows/rows.json')
OUT=ROOT/'qa/panda-tone-learner-boundaries'
RATE=24000
MODES=('forced','energy')

def sha(b): return hashlib.sha256(b).hexdigest()
def decode(id):
    p=CORPUS/'wav'/('SPEAKER'+id[1:6])/(id+'.wav')
    raw=subprocess.check_output([get_ffmpeg_exe(),'-nostdin','-v','error','-i',str(p),'-ac','1','-ar',str(RATE),'-f','f32le','-'],timeout=60)
    x=np.frombuffer(raw,dtype='<f4').copy()
    assert x.size and np.isfinite(x).all()
    return raw,x
def forced(scorer,x,tokens):
    try:
        s=[s for w in scorer.score((x,RATE),''.join(tokens)).to_dict()['words'] for s in w['syllables']]
        if len(s)!=len(tokens) or any(t!=v['text'] for t,v in zip(tokens,s)):return None
        iv=[dict(token=t,start=p['start'],end=p['end']) for t,p in zip(tokens,s)]
        if any(v['start']<0 or v['end']<=v['start'] or v['end']>len(x)/RATE or (i and v['start']<iv[i-1]['end']) for i,v in enumerate(iv)):return None
        return iv
    except Exception:
        return None
def dist(a,b):
    if a is None or b is None:return None
    v=[(x-y)**2 for x,y in zip(a,b) if x is not None and y is not None]
    return float(np.sqrt(np.mean(v))) if len(v)>=4 else None
def decision(d):return 'uncertain' if d is None else 'accept' if d<=1.5 else 'reject' if d>=3.5 else 'uncertain'
def metrics(rows,key):
    c=Counter({k:0 for k in ('true_accept','false_accept','true_reject','false_reject','positive_abstain','negative_abstain')})
    for r in rows:
        v=r['methods'][key]['decision'];y=r['label']
        c[{('accept',1):'true_accept',('accept',0):'false_accept',('reject',1):'false_reject',('reject',0):'true_reject',('uncertain',1):'positive_abstain',('uncertain',0):'negative_abstain'}[v,y]]+=1
    assert sum(c.values())==len(rows)
    return dict(rows=len(rows),distanceAvailable=sum(r['methods'][key]['distance'] is not None for r in rows),**c)
def main():
    OUT.mkdir(parents=True,exist_ok=True)
    old=json.loads(OLD.read_text());assert len(old)==3148
    dev=[r for r in old if r['split']=='dev']; replay=[r for r in old if r['split']=='replay']
    assert len(dev)==1813 and len(replay)==1335
    assert not {r['speaker'] for r in dev}&{r['speaker'] for r in replay}
    clips=sorted({r['clip'] for r in replay});assert len(clips)==120
    assert len({r['speaker'] for r in replay})==4
    learners=json.loads((CORPUS/'non-native_scores.json').read_text())
    def valid(r):
        tokens=[w.get('text',[]) for w in r['words']]
        return bool(tokens) and all(len(t)==1 and '\u3400'<=t[0]<='\u9fff' for t in tokens) and ''.join(t[0] for t in tokens)==r['text']
    native={r['text']:id for id,r in json.loads((CORPUS/'native_scores.json').read_text()).items() if valid(r)}
    scorer=pronunciada.Scorer('zh');cc=OpenCC('t2s')
    probe=V7/'scripts/learner-boundary-probe.mjs';assert not probe.exists()
    probe.write_text("""
import {createInterface} from 'node:readline';
import {analyzePrompt,analyzeAlignedPrompt} from '../assets/panda-tone-validator-v6.mjs';
for await(const line of createInterface({input:process.stdin,crlfDelay:Infinity})){
 const q=JSON.parse(line),raw=Buffer.from(q.pcm,'base64');
 const x=Float32Array.from({length:raw.length/4},(_,i)=>raw.readFloatLE(i*4));
 const b={sampleRate:24000,getChannelData:()=>x};
 const a={energy:analyzePrompt(b,q.tokens),forced:q.intervals?analyzeAlignedPrompt(b,q.tokens,q.intervals):null};
 const out={};
 for(const [k,v] of Object.entries(a)){
  if(v&&v.grade!==null)throw Error('unexpected grade');
  out[k]=v?.status==='candidate'&&v.syllables.length===q.tokens.length?v.syllables.map(s=>({shape:s.contour?.shape??null,duration:s.end-s.start})):null;
 }
 console.log(JSON.stringify(out));
}
""")
    node=subprocess.Popen(['node',str(probe)],cwd=V7,stdin=subprocess.PIPE,stdout=subprocess.PIPE,text=True)
    retained={};rows=[];hashes={}
    def measure(id,tokens):
        raw,x=decode(id)
        q=dict(pcm=base64.b64encode(raw).decode(),tokens=tokens,intervals=forced(scorer,x,tokens))
        node.stdin.write(json.dumps(q,allow_nan=False)+'\n');node.stdin.flush()
        line=node.stdout.readline()
        if not line:raise RuntimeError('measurement exited')
        hashes[id]=sha(raw)
        return json.loads(line)
    try:
        for clip in clips:
            r=learners[clip]; tokens=list(cc.convert(r['text'])); ref=native[r['text']]
            assert len(tokens)==len(r['words'])
            if ref not in retained:retained[ref]=measure(ref,tokens)
            a=measure(clip,tokens);b=retained[ref]
            for o in [x for x in replay if x['clip']==clip]:
                i=o['index'];assert tokens[i]==o['char'] and r['words'][i]['tone']==o['label']
                v=dict(clip=clip,index=i,char=o['char'],label=o['label'],expected_previous=o.get('expected'),old_distance=o.get('distance'),methods={})
                for qm in MODES:
                    for rm in MODES:
                        q=a[qm][i] if a[qm] else None; p=b[rm][i] if b[rm] else None
                        d=dist(q['shape'] if q else None,p['shape'] if p else None)
                        v['methods'][qm+'_'+rm]=dict(distance=d,decision=decision(d),queryDuration=q['duration'] if q else None,referenceDuration=p['duration'] if p else None)
                rows.append(v)
            if len(rows)%100<12: print('REPLAY_PROGRESS',len(rows),flush=True)
    finally:
        node.stdin.close();assert node.wait(timeout=60)==0;probe.unlink()
    assert len(rows)==1335 and len({(r['clip'],r['index']) for r in rows})==1335
    keys=[a+'_'+b for a in MODES for b in MODES]
    old_eligible=[r for r in rows if r['old_distance'] is not None]
    paired=[r for r in old_eligible if r['methods']['forced_forced']['distance'] is not None]
    mismatch=sum(abs(r['old_distance']-r['methods']['forced_forced']['distance'])>1e-6 for r in paired)
    summary=dict(scope='Previously used OMPAL teacher binary tone labels, four speakers. Expected tone from prior prompt-conditioned model, not manually verified surface labels. No grading or tuning.',vendorRequests=0,
        clips=len(clips),rows=len(rows),referenceClips=len(retained),priorArchiveSHA256=sha(OLD.read_bytes()),
        oldDistanceAvailable=len(old_eligible),reproducedPairedDistances=len(paired),pairedDistanceMismatches=mismatch,
        methods={k:metrics(rows,k) for k in keys},
        third={k:metrics([r for r in rows if r['expected_previous']==3],k) for k in keys})
    (OUT/'summary.json').write_text(json.dumps(summary,ensure_ascii=False,allow_nan=False,indent=2))
    (OUT/'rows.json').write_text(json.dumps(rows,ensure_ascii=False,allow_nan=False))
    print('LEARNER_BOUNDARY_SUMMARY '+json.dumps(summary,ensure_ascii=False),flush=True)
if __name__=='__main__':main()
