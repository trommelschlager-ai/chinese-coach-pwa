"""Read-only acoustic comparison on independent Tone Perfect recordings.
No audio copied into Panda repo or reports. Tone labels stratify F0 metrics;
they do not imply any automatic tone classification or pronunciation score.
"""
import argparse, csv, hashlib, json, pathlib, re, subprocess, tempfile
import numpy as np
import parselmouth
from collections import defaultdict
SOURCE_SHA="8477f953d4c2665d2e2d9db95f02da7d178da84a"
def select(root):
    pairs=defaultdict(dict)
    for p in sorted(root.glob("*.mp3")):
        m=re.fullmatch(r"([a-z]+)([1-4])_(FV1|MV1)\.mp3",p.name)
        if m:
            syllable,tone,sp=m.groups();pairs[(int(tone),syllable)][sp]=p
    chosen=[]
    for tone in range(1,5):
        keys=[key for key,paths in pairs.items() if key[0]==tone and set(paths)=={"FV1","MV1"}]
        # Fixed ordering independent of measured pitch or errors.
        keys.sort(key=lambda key:hashlib.sha256(("panda-holdout-20261129:"+str(key)).encode()).hexdigest())
        if len(keys)<16:raise ValueError(f"Tone {tone}: need 16 paired syllables; found {len(keys)}")
        for key in keys[:16]:
            for sp in ("FV1","MV1"):chosen.append((tone,key[1],sp,pairs[key][sp]))
    return chosen
def nearest(t,f,q,tol=.0051):
    if not len(t):return None
    i=int(np.searchsorted(t,q))
    j=min(range(max(0,i-1),min(len(t),i+1)),key=lambda k:abs(t[k]-q))
    return float(f[j]) if abs(t[j]-q)<=tol else None
def semitone(a,b):return abs(12*np.log2(a/b))
def ref_points(x,rate):
    sound=parselmouth.Sound(x,sampling_frequency=rate)
    a=sound.to_pitch_ac(time_step=.01,pitch_floor=65,pitch_ceiling=550)
    c=sound.to_pitch_cc(time_step=.01,pitch_floor=65,pitch_ceiling=550)
    af=a.selected_array["frequency"];cf=c.selected_array["frequency"]
    ct=c.xs()[cf>0];cf=cf[cf>0]
    out=[]
    for t,h in zip(a.xs(),af):
        if h<=0:continue
        k=nearest(ct,cf,t)
        if k and semitone(h,k)<=1:out.append((float(t),float(h)))
    return out
def metric(ref,points):
    p=sorted((float(a["t"]),float(a["hz"])) for a in points if np.isfinite(a["hz"]) and a["hz"]>0)
    ts=[a[0] for a in p];fs=[a[1] for a in p]
    errors=[]
    for t,h in ref:
        a=nearest(ts,fs,t)
        if a:errors.append(semitone(a,h))
    return dict(eligible=len(ref),matched=len(errors),within1=sum(int(e<=1) for e in errors),gross=sum(int(e>6) for e in errors))
def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("audio",type=pathlib.Path);parser.add_argument("output",type=pathlib.Path)
    args=parser.parse_args();args.output.mkdir(parents=True,exist_ok=True)
    chosen=select(args.audio);assert len(chosen)==128
    rows=[];items=[];refs={};meta={}
    for tone,syllable,sp,path in chosen:
        data=subprocess.check_output(["ffmpeg","-v","error","-i",str(path),"-ac","1","-ar","48000","-f","f32le","-"])
        x=np.frombuffer(data,dtype="<f4")
        if not len(x) or len(x)>48000*12 or not np.isfinite(x).all():raise ValueError(path)
        key=path.stem
        items.append(dict(id=key,rate=48000,samples=x.tolist()))
        refs[key]=ref_points(x,48000)
        meta[key]=dict(tone=tone,syllable=syllable,speaker=sp,source_file=path.name,sha256=hashlib.sha256(path.read_bytes()).hexdigest())
    with tempfile.TemporaryDirectory() as d:
        input=pathlib.Path(d)/"input.json";output=pathlib.Path(d)/"output.json"
        input.write_text(json.dumps(items))
        subprocess.run(["node",str(pathlib.Path(__file__).with_name("run-pitch-holdout.mjs")),str(input),str(output)],check=True)
        for obj in json.loads(output.read_text()):
            key=obj["id"]
            for version in ("v3","v4","v5"):
                rows.append(dict(id=key,**meta[key],version=version,**metric(refs[key],obj[version])))
    with (args.output/"per-recording.csv").open("w") as f:
        writer=csv.DictWriter(f,fieldnames=list(rows[0]));writer.writeheader();writer.writerows(rows)
    def aggregate(group):
        counts={k:sum(r[k] for r in group) for k in ("eligible","matched","within1","gross")}
        e,m=counts["eligible"],counts["matched"]
        return dict(**counts,coverage=m/e if e else None,within1_all=counts["within1"]/e if e else None,gross_matched=counts["gross"]/m if m else None,recordings=len(group),no_reference=sum(r["eligible"]==0 for r in group),no_match=sum(r["matched"]==0 for r in group))
    summary={"source_commit":SOURCE_SHA,"recordings":len(chosen),"versions":{}}
    for v in ("v3","v4","v5"):
        group=[r for r in rows if r["version"]==v]
        summary["versions"][v]={"overall":aggregate(group),"by_tone":{t:aggregate([r for r in group if r["tone"]==t]) for t in range(1,5)},"by_speaker":{s:aggregate([r for r in group if r["speaker"]==s]) for s in ("FV1","MV1")}}
    v5=summary["versions"]["v5"];g=v5["overall"]
    # Preliminary acoustic acceptance only. Never grants automatic tone scoring.
    summary["v5_preliminary_acoustic_gate"]=bool(g["eligible"] and g["coverage"]>=.8 and g["within1_all"]>=.75 and g["gross_matched"]<=.01 and all(t["matched"] and t["coverage"]>=.7 and t["gross_matched"]<=.02 for t in v5["by_tone"].values()))
    (args.output/"summary.json").write_text(json.dumps(summary,indent=2))
    print(json.dumps(summary,indent=2))
if __name__=="__main__":main()
