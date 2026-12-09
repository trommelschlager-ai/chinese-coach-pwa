"""Research-only comparison: 12 dependent /ma/ fixture slots, 4 prompts, 3 boundaries.
Hold neural evidence from the known-join slice constant to isolate boundary effects.
Never interpret a forced token or a V6 distance proxy as a production grade.
"""
import base64
from collections import Counter
import hashlib
import json
import os
from pathlib import Path
import runpy
import subprocess
import numpy as np
import parselmouth
import pronunciada
from scipy.io import wavfile

ROOT = Path.cwd()
WORK = Path(os.environ['NATIVE_MFA_WORK'])
V7, V71 = Path('/tmp/panda-v7'), Path('/tmp/panda-v71')
REF = Path('/tmp/panda-reference/audio')
OUT = ROOT/'qa/panda-tone-fixed-boundary-pairs'
OUT.mkdir(parents=True, exist_ok=True)
CHARS = '妈麻马骂'
RATE = 24000

def pcm(x):
    return base64.b64encode(np.asarray(x, dtype='<f4').tobytes()).decode()

def praat(x):
    p = parselmouth.Sound(x.astype(float), sampling_frequency=RATE).to_pitch_ac(
        time_step=.01, pitch_floor=60, pitch_ceiling=650)
    return [dict(time=float(t), semitone=float(12*np.log2(f)))
            for t,f in zip(p.xs(),p.selected_array['frequency']) if f>0]

def score_one(scorer,x,char):
    try:
        s = [s for w in scorer.score((x,RATE),char).to_dict()['words'] for s in w['syllables']]
        if len(s)==1 and s[0]['text']==char and 0<=s[0]['start']<s[0]['end']<=len(x)/RATE:
            return s[0]
    except Exception:
        pass
    return None

def decode(path):
    raw = subprocess.check_output(['ffmpeg','-nostdin','-v','error','-i',str(path),
        '-ac','1','-ar',str(RATE),'-f','f32le','-'],timeout=30)
    return np.frombuffer(raw,dtype='<f4').copy()

def wav(path):
    rate,x=wavfile.read(path)
    assert rate==RATE and x.dtype==np.int16 and x.ndim==1
    return x.astype(np.float32)/32768

def sha(x):
    return hashlib.sha256(np.asarray(x,dtype='<f4').tobytes()).hexdigest()

class Node:
    def __init__(self,root,script):
        self.p=subprocess.Popen(['node','--experimental-strip-types',script],cwd=root,
            stdin=subprocess.PIPE,stdout=subprocess.PIPE,text=True)
    def send(self,q):
        self.p.stdin.write(json.dumps(q,allow_nan=False)+'\n')
        self.p.stdin.flush()
        line=self.p.stdout.readline()
        if not line: raise RuntimeError('Node subprocess terminated')
        result=json.loads(line)
        if result.get('error'): raise RuntimeError('Node measurement error: '+str(result['error']))
        return result
    def close(self):
        self.p.stdin.close()
        assert self.p.wait(timeout=30)==0

def summarize(rows,field):
    counts=Counter({'true_accept':0,'false_accept':0,'true_reject':0,'false_reject':0,
                    'positive_abstain':0,'negative_abstain':0})
    for r in rows:
        decision=r[field]; positive=r['positive']
        key={('accept',True):'true_accept',('accept',False):'false_accept',
             ('reject',True):'false_reject',('reject',False):'true_reject',
             ('uncertain',True):'positive_abstain',('uncertain',False):'negative_abstain'}[decision,positive]
        counts[key]+=1
    assert sum(counts.values())==len(rows)
    return dict(counts)

def main():
    manifest=json.loads((WORK/'manifest.json').read_text())
    archived=json.loads(Path('/tmp/panda-mfa-artifact/segments.json').read_text())
    assert len(archived)==191
    bykey={(r['id'],r['index']):r for r in archived}
    assert len(bykey)==191
    # Fit the original model on frozen development speakers only; no new rows enter fitting.
    os.chdir(V71)
    try: ctx=runpy.run_path(str(V71/'scripts/fit-street-v71.py'))
    finally: os.chdir(ROOT)
    model,rules,vector,eligible=(ctx[k] for k in ('m','rules','vector','eligible'))
    scorer=pronunciada.Scorer('zh')
    probe=V7/'scripts/fixed-boundary-energy-probe.mjs'
    assert not probe.exists()
    probe.write_text("""
import {createInterface} from 'node:readline';
import {analyzePrompt} from '../assets/panda-tone-validator-v6.mjs';
for await(const line of createInterface({input:process.stdin,crlfDelay:Infinity})){
 const q=JSON.parse(line),raw=Buffer.from(q.pcm,'base64');
 const x=Float32Array.from({length:raw.length/4},(_,i)=>raw.readFloatLE(i*4));
 const a=analyzePrompt({sampleRate:24000,getChannelData:()=>x},q.tokens);
 console.log(JSON.stringify({status:a.status,intervals:a.syllables.map(s=>[s.start,s.end])}));
}
""")
    nodes=[Node(V7,'scripts/measure-street-v7.mjs'),Node(V71,'scripts/measure-street-v7.mjs')]
    energy=Node(V7,'scripts/fixed-boundary-energy-probe.mjs')
    rows=[]; ref_hashes={}
    try:
        # Independent external /ma/ reference clips, not the November query source.
        for t,char in enumerate(CHARS,1):
            path=REF/f'ma{t}_FV1.mp3'
            x=decode(path); p=score_one(scorer,x,char)
            ref_hashes[char]=hashlib.sha256(path.read_bytes()).hexdigest()
            # Missing reference alignment is not silently replaced by a full interval.
            if p is None: continue
            q=dict(id=f'ref-{t}',retain=True,pcm=pcm(x),tokens=[char],praat=praat(x),
                intervals=[dict(token=char,start=p['start'],end=p['end'])],prosody=[p])
            for n in nodes: n.send(q)
        for id in ('fixture-0','fixture-1','fixture-2'):
            m=manifest[id]; x=wav(WORK/'corpus'/'native'/(id+'.wav'))
            assert len(m['tokens'])==4 and set(m['tokens'])==set(CHARS)
            assert len(m['truth'])==4
            raw,pitch=pcm(x),praat(x)
            e=energy.send(dict(pcm=raw,tokens=m['tokens']))['intervals']
            if len(e)!=4: e=[None]*4
            for i,char in enumerate(m['tokens']):
                a=bykey[id,i]; assert a['char']==char and a['expected']==CHARS.index(char)+1
                lo,hi=m['truth'][i]
                clip=x[round(lo*RATE):round(hi*RATE)]
                assert len(clip)>0
                bounds={'join':[lo,hi],'mfa':[a['start'],a['end']],'energy':e[i]}
                for target,prompt in enumerate(CHARS,1):
                    p=score_one(scorer,clip,prompt)
                    # Neural features identical across boundary variants, from known-join audio.
                    # Mismatch/missing expected label is recorded, not relabeled as neural evidence.
                    valid=p is not None and p.get('tone_expected')==target
                    for method,bound in bounds.items():
                        r=dict(id=id,index=i,char=char,control_tone=a['expected'],
                               target=target,positive=target==a['expected'],boundary=method,
                               interval=bound,clip_pcm_sha256=sha(clip),neural_expected_match=valid,
                               v6_proxy='uncertain',v7='uncertain',v71_counterfactual='uncertain',
                               v71_original_gate='uncertain',v71_score=None,distance=None,mirror=None)
                        if bound and 0<=bound[0]<bound[1]<=len(x)/RATE+1e-9:
                            q=dict(id=f'{id}:{i}:{target}:{method}',ref=f'ref-{target}',pcm=raw,
                                tokens=[prompt],praat=pitch,intervals=[dict(token=prompt,start=bound[0],end=min(bound[1],len(x)/RATE))],
                                prosody=[p] if valid else [])
                            result=[n.send(q) for n in nodes]
                            v,b=[z['rows'][0] if len(z['rows'])==1 else {} for z in result]
                            d=v.get('distance'); r.update(distance=d,mirror=v.get('mirror'),features=b)
                            if d is not None: r['v6_proxy']='accept' if d<=1.5 else 'reject' if d>=3.5 else 'uncertain'
                            if valid: r['v7']=v.get('decision','uncertain')
                            if valid and d is not None and eligible(b) and rules.get(target):
                                score=float(model.predict_proba(np.array([vector(b)]))[0,1])
                                rule=rules[target]
                                decision='reject' if score<=rule['lo'] else 'accept' if score>=rule['hi'] else 'uncertain'
                                r.update(v71_counterfactual=decision,v71_score=score)
                                # Only MFA is a forced acoustic alignment; join and energy are not.
                                if method=='mfa': r['v71_original_gate']=decision
                        rows.append(r)
    finally:
        for n in nodes+[energy]: n.close()
        probe.unlink()
    assert len(rows)==144 and len({(r['id'],r['index'],r['target'],r['boundary']) for r in rows})==144
    fields=('v6_proxy','v7','v71_counterfactual','v71_original_gate')
    summary=dict(scope='Diagnostic hybrid of full-fixture boundary features and fixed known-join neural evidence; not independent learner validation or the original end-to-end pipeline.',
        fixture_slots=12,distinct_source_characters=4,pairs_per_boundary=48,rows=144,vendor_requests=0,
        reference_hashes=ref_hashes,metrics={},changes_vs_join={})
    for method in ('join','mfa','energy'):
        group=[r for r in rows if r['boundary']==method]
        assert len(group)==48 and sum(r['positive'] for r in group)==12
        summary['metrics'][method]={f:summarize(group,f) for f in fields}
    join={(r['id'],r['index'],r['target']):r for r in rows if r['boundary']=='join'}
    for method in ('mfa','energy'):
        group=[r for r in rows if r['boundary']==method]
        summary['changes_vs_join'][method]={f:sum(r[f]!=join[r['id'],r['index'],r['target']][f] for r in group) for f in fields}
    (OUT/'rows.json').write_text(json.dumps(rows,ensure_ascii=False,allow_nan=False,indent=2))
    (OUT/'summary.json').write_text(json.dumps(summary,ensure_ascii=False,allow_nan=False,indent=2))
    print('FIXED_BOUNDARY_SUMMARY '+json.dumps(summary,ensure_ascii=False),flush=True)

if __name__=='__main__': main()
