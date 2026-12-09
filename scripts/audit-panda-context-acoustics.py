"""Compare exact frozen V6 and independent Praat pitch shapes; never grade.
Context groups are dictionary-derived flags, not verified surface-tone labels.
"""
import base64, json, os, hashlib, subprocess, math
from pathlib import Path
from collections import Counter
import numpy as np
import parselmouth
from scipy.io import wavfile

ROOT=Path.cwd()
V7=Path('/tmp/panda-v7')
WORK=Path(os.environ['NATIVE_MFA_WORK'])
OUT=ROOT/'qa/panda-tone-context-acoustics'
RATE=24000
CHARS='妈麻马骂'
REF_HASHES={"妈":"f6c30362d375f2e9bb618c48558640a6b85c351fd0377c652a63cf397f0b8194","麻":"da630041135bafa520c9968c3ebb3e4eef6beab8e36d89c5132ef03e61c22d3f","马":"6b019f4f80b9c6c2b2752a738b5d68af11b244ad5e579b04f2bcb5cea255a952","骂":"926f4e6758bb67d147f894c87025faa8d3d2cae23b3102080c00b8084d35a225"}
QUERY_HASHES={"妈":"6a3194446f891fceb224d2a2497c284203566a2859cc7e0ac2fe4060be69ec3f","麻":"6d4b7c152e7ec45401671720b5a5c3108d86bd236ba6b2620f9030844837ad6a","马":"4cdae1bfc1b997396fd0d4944a1298268c95bb10f5bc9519b93e343e9d0d3961","骂":"24d86eca4f0d42b776c3b786dbb2ce65ef3f0238018099deb895197afc86f892"}
QUERY_COMMIT='16c07c92b494117fbc533df9cebb8b3f5ba64831'

def pcm(x): return base64.b64encode(np.asarray(x,dtype='<f4').tobytes()).decode()
def decode(data):
    r=subprocess.check_output(['ffmpeg','-nostdin','-v','error','-i','pipe:0','-ac','1','-ar',str(RATE),'-f','f32le','-'],input=data,timeout=30)
    x=np.frombuffer(r,dtype='<f4').copy()
    assert x.size and np.isfinite(x).all()
    return x
def praat(x):
    p=parselmouth.Sound(x.astype(float),sampling_frequency=RATE).to_pitch_ac(time_step=.01,pitch_floor=60,pitch_ceiling=650)
    return [(float(t),float(f)) for t,f in zip(p.xs(),p.selected_array['frequency']) if f>0]
def shape(points,lo,hi):
    # Replicate V6 binning and missing-evidence conditions, not a new classifier.
    v=[(t,hz) for t,hz in points if lo<=t<hi]
    span=v[-1][0]-v[0][0] if len(v)>1 else 0
    result=dict(frames=len(v),span=span,shape=None)
    if len(v)<8 or span<.05 or span<(hi-lo)*.35: return result
    bins=[[] for _ in range(5)]
    for t,f in v: bins[min(4,math.floor(5*(t-v[0][0])/span))].append(12*math.log2(f))
    levels=[float(np.median(b)) if b else None for b in bins]
    avail=[x for x in levels if x is not None]
    if levels[0] is None or levels[-1] is None or len(avail)<4:return result
    center=float(np.median(avail))
    result['shape']=[x-center if x is not None else None for x in levels]
    return result
def distance(a,b):
    if a is None or b is None:return None
    v=[(x-y)**2 for x,y in zip(a,b) if x is not None and y is not None]
    return float(np.sqrt(np.mean(v))) if len(v)>=4 else None
def groups(row,next_row):
    tone=row['expected']; out=[]
    if row['char'] in ('一','不'): out.append('yi_bu')
    if tone in (0,5):out.append('dictionary_neutral')
    if tone==3:
        out.append('dictionary_third')
        out.append('third_phrase_final' if next_row is None else 'third_before_third' if next_row['expected']==3 else 'third_before_other')
    if row.get('excluded'):out.append('baseline_excluded')
    return out
def main():
    OUT.mkdir(parents=True,exist_ok=True)
    probe=V7/'scripts/context-acoustic-probe.mjs'
    assert not probe.exists()
    probe.write_text("""
import {createInterface} from 'node:readline';
import {analyzeAlignedPrompt} from '../assets/panda-tone-validator-v6.mjs';
for await(const line of createInterface({input:process.stdin,crlfDelay:Infinity})){
 const q=JSON.parse(line),raw=Buffer.from(q.pcm,'base64');
 const x=Float32Array.from({length:raw.length/4},(_,i)=>raw.readFloatLE(i*4));
 const a=analyzeAlignedPrompt({sampleRate:24000,getChannelData:()=>x},q.tokens,q.intervals);
 console.log(JSON.stringify({status:a.status,syllables:a.syllables,grade:a.grade}));
}
""")
    p=subprocess.Popen(['node',str(probe)],cwd=V7,stdin=subprocess.PIPE,stdout=subprocess.PIPE,text=True)
    def measure(x,tokens,bounds):
        q=dict(pcm=pcm(x),tokens=tokens,intervals=[dict(token=t,start=b[0],end=b[1]) for t,b in zip(tokens,bounds)])
        p.stdin.write(json.dumps(q,allow_nan=False)+'\n');p.stdin.flush()
        line=p.stdout.readline()
        if not line:raise RuntimeError('V6 probe exited')
        r=json.loads(line);assert r['grade'] is None
        assert len(r['syllables'])==len(tokens),r['status']
        return r['syllables']
    rows=[];isolated={}
    try:
        for source in ('reference','query'):
            for t,char in enumerate(CHARS,1):
                data=(Path('/tmp/panda-reference/audio')/f'ma{t}_FV1.mp3').read_bytes() if source=='reference' else subprocess.check_output(['git','show',QUERY_COMMIT+':assets/course-human/cmn-'+char+'.mp3'],cwd=ROOT)
                assert hashlib.sha256(data).hexdigest()==(REF_HASHES if source=='reference' else QUERY_HASHES)[char]
                x=decode(data);dur=len(x)/RATE
                a=measure(x,[char],[(0,dur)])[0]['contour']
                b=shape(praat(x),0,dur)
                isolated[source+':'+char]=dict(source=source,char=char,duration=dur,panda_shape=a['shape'] if a else None,praat=b)
        manifest=json.loads((WORK/'manifest.json').read_text())
        archive=json.loads(Path('/tmp/panda-mfa-artifact/segments.json').read_text())
        assert len(archive)==191
        for id,m in manifest.items():
            seg=sorted([r for r in archive if r['id']==id],key=lambda r:r['index'])
            assert [r['char'] for r in seg]==m['tokens']
            sr,x=wavfile.read(WORK/'corpus'/'native'/(id+'.wav'))
            assert sr==RATE and x.dtype==np.int16 and x.ndim==1
            x=x.astype(np.float32)/32768;dur=len(x)/RATE
            bounds=[(r['start'],min(r['end'],dur)) for r in seg]
            a=measure(x,m['tokens'],bounds); f=praat(x)
            for i,(r,s,(lo,hi)) in enumerate(zip(seg,a,bounds)):
                assert s['token']==r['char']
                ps=s['contour']['shape'] if s.get('contour') else None
                pp=shape(f,lo,hi)
                rows.append(dict(id=id,index=i,char=r['char'],dictionary_tone=r['expected'],kind='fixture' if m['truth'] else 'natural',
                    groups=groups(r,seg[i+1] if i+1<len(seg) else None),panda_shape=ps,praat=pp,tracker_distance=distance(ps,pp['shape']),grade=None))
    finally:
        p.stdin.close();assert p.wait(timeout=30)==0;probe.unlink()
    assert len(rows)==191 and len({(r['id'],r['index']) for r in rows})==191
    natural=[r for r in rows if r['kind']=='natural'];assert len(natural)==167
    def stats(g):
        d=[r['tracker_distance'] for r in g if r['tracker_distance'] is not None]
        return dict(segments=len(g),panda_contours=sum(r['panda_shape'] is not None for r in g),
            praat_contours=sum(r['praat']['shape'] is not None for r in g),both=len(d),
            median_tracker_distance=float(np.median(d)) if d else None,
            p90_tracker_distance=float(np.percentile(d,90)) if d else None)
    keys=('dictionary_third','third_phrase_final','third_before_third','third_before_other','yi_bu','dictionary_neutral','baseline_excluded')
    summary=dict(scope='Pitch disagreement only. Dictionary context flags are not manual surface-tone annotations. No grades.',
        rows=len(rows),vendorRequests=0,natural=stats(natural),fixture=stats([r for r in rows if r['kind']=='fixture']),
        groups={k:stats([r for r in natural if k in r['groups']]) for k in keys},
        isolated=isolated,isolated_same_tone_distance={c:{'panda':distance(isolated['query:'+c]['panda_shape'],isolated['reference:'+c]['panda_shape']),
            'praat':distance(isolated['query:'+c]['praat']['shape'],isolated['reference:'+c]['praat']['shape'])} for c in CHARS})
    (OUT/'summary.json').write_text(json.dumps(summary,ensure_ascii=False,allow_nan=False,indent=2))
    (OUT/'rows.json').write_text(json.dumps(rows,ensure_ascii=False,allow_nan=False,indent=2))
    print('CONTEXT_ACOUSTIC_SUMMARY '+json.dumps(summary,ensure_ascii=False),flush=True)
if __name__=='__main__':main()
