"""Separate source recordings: 2x2 query/reference interval diagnostic. No grading."""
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
REF=Path('/tmp/panda-reference/audio')
OUT=ROOT/'qa/panda-tone-cross-source'
RATE=24000
CHARS='妈麻马骂'
HASHES={"妈":"f6c30362d375f2e9bb618c48558640a6b85c351fd0377c652a63cf397f0b8194","麻":"da630041135bafa520c9968c3ebb3e4eef6beab8e36d89c5132ef03e61c22d3f","马":"6b019f4f80b9c6c2b2752a738b5d68af11b244ad5e579b04f2bcb5cea255a952","骂":"926f4e6758bb67d147f894c87025faa8d3d2cae23b3102080c00b8084d35a225"}
MODES=('forced','full')
QUERY_HASHES={'妈':'6a3194446f891fceb224d2a2497c284203566a2859cc7e0ac2fe4060be69ec3f','麻':'6d4b7c152e7ec45401671720b5a5c3108d86bd236ba6b2620f9030844837ad6a','马':'4cdae1bfc1b997396fd0d4944a1298268c95bb10f5bc9519b93e343e9d0d3961','骂':'24d86eca4f0d42b776c3b786dbb2ce65ef3f0238018099deb895197afc86f892'}
QUERY_COMMIT='16c07c92b494117fbc533df9cebb8b3f5ba64831'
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
    probe=V7/'scripts/cross-source-probe.mjs'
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
    refs={}; queries={}; rows=[]
    try:
        for t,char in enumerate(CHARS,1):
            p=REF/f'ma{t}_FV1.mp3'
            assert hashlib.sha256(p.read_bytes()).hexdigest()==HASHES[char]
            x=decode(p); raw=pcm(x); dur=len(x)/RATE
            bounds={'forced':forced(scorer,x,char),'full':[0,dur]}
            refs[char]=dict(sha256=HASHES[char],duration=dur,methods={m:dict(interval=bounds[m],measurement=measure(raw,char,bounds[m])) for m in MODES})
            src=subprocess.check_output(['git','show',QUERY_COMMIT+':assets/course-human/cmn-'+char+'.mp3'],cwd=ROOT)
            assert hashlib.sha256(src).hexdigest()==QUERY_HASHES[char]
            qraw=subprocess.check_output(['ffmpeg','-nostdin','-v','error','-i','pipe:0','-ac','1','-ar',str(RATE),'-f','f32le','pipe:1'],input=src,timeout=30)
            y=np.frombuffer(qraw,dtype='<f4').copy()
            assert len(y)>0 and np.isfinite(y).all()
            queries[char]=dict(sha256=QUERY_HASHES[char],duration=len(y)/RATE,pcm=pcm(y),samples=y)
        for actual,query in queries.items():
            for target,ref in refs.items():
                # Forced alignment receives the requested prompt, never the hidden true label.
                y=query['samples']
                bounds={'forced':forced(scorer,y,target),'full':[0,len(y)/RATE]}
                for qm in MODES:
                    q=measure(query['pcm'],target,bounds[qm])
                    for rm in MODES:
                        r=ref['methods'][rm]['measurement']
                        a=q.get('shape') if q else None
                        b=r.get('shape') if r else None
                        pairs=[(v-w)**2 for v,w in zip(a,b) if v is not None and w is not None] if a and b else []
                        d=float(np.sqrt(np.mean(pairs))) if len(pairs)>=4 else None
                        decision='uncertain' if d is None else 'accept' if d<=1.5 else 'reject' if d>=3.5 else 'uncertain'
                        rows.append(dict(actual=actual,target=target,positive=actual==target,query_mode=qm,ref_mode=rm,
                            query_interval=bounds[qm],query_points=q['points'] if q else None,
                            ref_points=r['points'] if r else None,distance=d,decision=decision))
    finally:
        node.stdin.close();assert node.wait(timeout=30)==0;probe.unlink()
    assert len(rows)==64 and len({(r['actual'],r['target'],r['query_mode'],r['ref_mode']) for r in rows})==64
    metrics={}; by_target={}
    for qm in MODES:
        for rm in MODES:
            key=qm+'_'+rm
            g=[r for r in rows if r['query_mode']==qm and r['ref_mode']==rm]
            assert len(g)==16 and sum(r['positive'] for r in g)==4
            metrics[key]=summarize(g)
            by_target[key]={t:summarize([r for r in g if r['target']==t]) for t in CHARS}
    result=dict(scope='Four previously tested course-human clips, separate from November fixture audio; same four external reference clips; dependent pairs; not independent learner validation.',
        distinct_queries=4,rows=64,vendor_requests=0,reference=refs,
        query={k:{'sha256':v['sha256'],'duration':v['duration']} for k,v in queries.items()},
        metrics=metrics,by_target=by_target)
    (OUT/'summary.json').write_text(json.dumps(result,ensure_ascii=False,allow_nan=False,indent=2))
    (OUT/'rows.json').write_text(json.dumps(rows,ensure_ascii=False,allow_nan=False,indent=2))
    print('CROSS_SOURCE_SUMMARY '+json.dumps(result,ensure_ascii=False),flush=True)
if __name__=='__main__':main()
