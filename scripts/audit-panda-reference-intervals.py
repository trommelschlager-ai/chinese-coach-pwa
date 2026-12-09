"""Reference-side interval experiment. No vendor calls, fitting or grading."""
import base64
from collections import Counter
import hashlib
import json
from pathlib import Path
import os
import subprocess
import numpy as np
import parselmouth
import pronunciada
from scipy.io import wavfile

ROOT=Path.cwd()
V7=Path('/tmp/panda-v7')
WORK=Path(os.environ['NATIVE_MFA_WORK'])
REF=Path('/tmp/panda-reference/audio')
OUT=ROOT/'qa/panda-tone-reference-intervals'
RATE=24000
CHARS='妈麻马骂'
HASHES={"妈":"f6c30362d375f2e9bb618c48558640a6b85c351fd0377c652a63cf397f0b8194","麻":"da630041135bafa520c9968c3ebb3e4eef6beab8e36d89c5132ef03e61c22d3f","马":"6b019f4f80b9c6c2b2752a738b5d68af11b244ad5e579b04f2bcb5cea255a952","骂":"926f4e6758bb67d147f894c87025faa8d3d2cae23b3102080c00b8084d35a225"}
MODES=('forced','full','voiced')
def pcm(x):
    return base64.b64encode(np.asarray(x,dtype='<f4').tobytes()).decode()
def decode(path):
    return np.frombuffer(subprocess.check_output(['ffmpeg','-nostdin','-v','error','-i',str(path),'-ac','1','-ar',str(RATE),'-f','f32le','-'],timeout=30),dtype='<f4').copy()
def pitch(x):
    p=parselmouth.Sound(x.astype(float),sampling_frequency=RATE).to_pitch_ac(time_step=.01,pitch_floor=60,pitch_ceiling=650)
    return [float(t) for t,f in zip(p.xs(),p.selected_array['frequency']) if f>0]
def forced(scorer,x,char):
    try:
        s=[s for w in scorer.score((x,RATE),char).to_dict()['words'] for s in w['syllables']]
        if len(s)==1 and s[0]['text']==char and 0<=s[0]['start']<s[0]['end']<=len(x)/RATE:
            return [s[0]['start'],s[0]['end']]
    except Exception:
        pass
    return None
def summarize(rows):
    c=Counter({k:0 for k in ('true_accept','false_accept','true_reject','false_reject','positive_abstain','negative_abstain')})
    for r in rows:
        c[{('accept',True):'true_accept',('accept',False):'false_accept',
           ('reject',True):'false_reject',('reject',False):'true_reject',
           ('uncertain',True):'positive_abstain',('uncertain',False):'negative_abstain'}[r['decision'],r['positive']]]+=1
    return dict(c)
def main():
    OUT.mkdir(parents=True,exist_ok=True)
    probe=V7/'scripts/reference-interval-probe.mjs'
    assert not probe.exists()
    probe.write_text("""
import {createInterface} from 'node:readline';
import {analyzeAlignedPrompt} from '../assets/panda-tone-validator-v6.mjs';
for await(const line of createInterface({input:process.stdin,crlfDelay:Infinity})){
 const q=JSON.parse(line),raw=Buffer.from(q.pcm,'base64');
 const x=Float32Array.from({length:raw.length/4},(_,i)=>raw.readFloatLE(i*4));
 const a=analyzeAlignedPrompt({sampleRate:24000,getChannelData:()=>x},[q.char],[{token:q.char,start:q.bound[0],end:q.bound[1]}]);
 const s=a.syllables[0];const points=a.points.filter(p=>p.t>=q.bound[0]&&p.t<q.bound[1]);
 console.log(JSON.stringify({status:a.status,shape:s?.contour?.shape??null,points:points.length,span:points.length>1?points.at(-1).t-points[0].t:0,totalPoints:a.points.length,grade:a.grade}));
}
""")
    node=subprocess.Popen(['node',str(probe)],cwd=V7,stdin=subprocess.PIPE,stdout=subprocess.PIPE,text=True)
    def measure(raw,char,bound):
        if bound is None: return None
        node.stdin.write(json.dumps(dict(pcm=raw,char=char,bound=bound),allow_nan=False)+'\n');node.stdin.flush()
        line=node.stdout.readline()
        if not line: raise RuntimeError('Node measurement exited')
        r=json.loads(line);assert r['grade'] is None
        return r
    scorer=pronunciada.Scorer('zh')
    refs={};rows=[]
    try:
        for t,char in enumerate(CHARS,1):
            p=REF/f'ma{t}_FV1.mp3'
            assert hashlib.sha256(p.read_bytes()).hexdigest()==HASHES[char]
            x=decode(p);raw=pcm(x);v=pitch(x);duration=len(x)/RATE
            bounds={'forced':forced(scorer,x,char),'full':[0,duration],
                'voiced':[max(0,v[0]-.015),min(duration,v[-1]+.015)] if len(v)>=2 else None}
            refs[char]=dict(duration=duration,sha256=HASHES[char],methods={m:dict(interval=bounds[m],measurement=measure(raw,char,bounds[m])) for m in MODES})
        manifest=json.loads((WORK/'manifest.json').read_text())
        for id in ('fixture-0','fixture-1','fixture-2'):
            m=manifest[id];sr,x=wavfile.read(WORK/'corpus'/'native'/(id+'.wav'))
            assert sr==RATE and x.dtype==np.int16 and x.ndim==1
            x=x.astype(np.float32)/32768;raw=pcm(x)
            for i,char in enumerate(m['tokens']):
                assert char in CHARS
                # The exact same full-fixture audio and known join as the prior test.
                for t,target in enumerate(CHARS,1):
                    query=measure(raw,target,m['truth'][i])
                    for method in MODES:
                        ref=refs[target]['methods'][method]['measurement']
                        a=query.get('shape') if query else None
                        b=ref.get('shape') if ref else None
                        pairs=[(v-w)**2 for v,w in zip(a,b) if v is not None and w is not None] if a and b else []
                        d=float(np.sqrt(np.mean(pairs))) if len(pairs)>=4 else None
                        decision='uncertain' if d is None else 'accept' if d<=1.5 else 'reject' if d>=3.5 else 'uncertain'
                        rows.append(dict(id=id,index=i,char=char,target=target,positive=char==target,method=method,distance=d,decision=decision))
    finally:
        node.stdin.close();assert node.wait(timeout=30)==0;probe.unlink()
    assert len(rows)==144
    assert len({(r['id'],r['index'],r['target'],r['method']) for r in rows})==144
    metrics={}
    for method in MODES:
        group=[r for r in rows if r['method']==method]
        assert len(group)==48 and sum(r['positive'] for r in group)==12
        metrics[method]=summarize(group)
    # Prior forced baseline must reproduce exactly at decision level.
    expected={'true_accept':6,'false_accept':18,'true_reject':0,'false_reject':0,'positive_abstain':6,'negative_abstain':18}
    baseline_matches=metrics['forced']==expected
    result=dict(scope='Dependent /ma/ fixture slots. Reference-side only; V6 distance proxy, no production grade.',
        rows=len(rows),vendor_requests=0,forced_baseline_matches=baseline_matches,reference=refs,metrics=metrics)
    (OUT/'summary.json').write_text(json.dumps(result,ensure_ascii=False,allow_nan=False,indent=2))
    (OUT/'rows.json').write_text(json.dumps(rows,ensure_ascii=False,allow_nan=False,indent=2))
    print('REFERENCE_INTERVAL_SUMMARY '+json.dumps(result,ensure_ascii=False),flush=True)
    assert baseline_matches,'Forced baseline did not reproduce; do not compare methods as validated'
if __name__=='__main__':main()
