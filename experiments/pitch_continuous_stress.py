"""Frozen pitch trackers on independent continuous Mandarin recordings.
Noise is simulated, not a physical Android test. No lexical scores.
"""
import argparse, csv, hashlib, json, pathlib, subprocess, tempfile
import numpy as np
from pitch_holdout_128 import ref_points, metric, SOURCE_SHA
def aggregate(rows):
    a={k:sum(r[k] for r in rows) for k in ("eligible","matched","within1","gross")}
    e,m=a["eligible"],a["matched"]
    return dict(**a,coverage=m/e if e else None,within1_all=a["within1"]/e if e else None,gross_matched=a["gross"]/m if m else None,recordings=len(rows),no_match=sum(r["matched"]==0 for r in rows))
def main():
    p=argparse.ArgumentParser()
    p.add_argument("audio",type=pathlib.Path);p.add_argument("output",type=pathlib.Path)
    args=p.parse_args();args.output.mkdir(parents=True,exist_ok=True)
    paths=sorted(args.audio.glob("*.mp3"),key=lambda p:hashlib.sha256(("panda-continuous-20261129:"+p.name).encode()).hexdigest())
    # Fixed selection of 24 recordings, no selection based on tracker results.
    if len(paths)<24:raise ValueError("Need at least 24 continuous recordings")
    paths=paths[:24];rows=[]
    with tempfile.TemporaryDirectory() as d:
        input=pathlib.Path(d)/"input.json";output=pathlib.Path(d)/"output.json"
        for path in paths:
            raw=subprocess.check_output(["ffmpeg","-v","error","-i",str(path),"-ac","1","-ar","48000","-f","f32le","-"])
            x=np.frombuffer(raw,dtype="<f4")
            if not len(x) or len(x)>12*48000 or not np.isfinite(x).all():raise ValueError(f"Unexpected audio duration or contents: {path}")
            ref=ref_points(x,48000)
            # Simulated white noise at 15 dB SNR relative to active speech RMS.
            seed=int(hashlib.sha256(path.name.encode()).hexdigest()[:8],16)
            rng=np.random.default_rng(seed)
            active=x[np.abs(x)>max(.001,float(np.max(np.abs(x)))*.05)]
            if not len(active):raise ValueError(f"Silent audio: {path}")
            sigma=float(np.sqrt(np.mean(active.astype(np.float64)**2)))*10**(-15/20)
            noisy=(x+rng.normal(0,sigma,len(x))).astype(np.float32)
            # Convert to 44.1 kHz without changing time scale; ffmpeg resampler.
            raw44=subprocess.check_output(["ffmpeg","-v","error","-f","f32le","-ar","48000","-ac","1","-i","pipe:0","-ar","44100","-f","f32le","pipe:1"],input=noisy.astype("<f4").tobytes())
            z=np.frombuffer(raw44,dtype="<f4")
            inputs=[dict(id="clean48",rate=48000,samples=x.tolist()),dict(id="noise15_44",rate=44100,samples=z.tolist())]
            input.write_text(json.dumps(inputs))
            subprocess.run(["node",str(pathlib.Path(__file__).with_name("run-pitch-holdout.mjs")),str(input),str(output)],check=True)
            for obj in json.loads(output.read_text()):
                for v in ("v3","v4","v5"):
                    rows.append(dict(file=path.name,sha256=hashlib.sha256(path.read_bytes()).hexdigest(),condition=obj["id"],version=v,**metric(ref,obj[v])))
    with (args.output/"per-recording.csv").open("w") as f:
        writer=csv.DictWriter(f,fieldnames=list(rows[0]));writer.writeheader();writer.writerows(rows)
    summary={"source_commit":SOURCE_SHA,"natural_recordings":len(paths),"conditions":["clean48","noise15_44"],"versions":{}}
    for v in ("v3","v4","v5"):
        summary["versions"][v]={c:aggregate([r for r in rows if r["condition"]==c and r["version"]==v]) for c in summary["conditions"]}
    # Research gate only; no automatic lexical tone or pronunciation grading.
    summary["v5_continuous_acoustic_gate"]=all(g["eligible"] and g["coverage"]>=.8 and g["within1_all"]>=.75 and g["gross_matched"] is not None and g["gross_matched"]<=.01 for g in summary["versions"]["v5"].values())
    (args.output/"summary.json").write_text(json.dumps(summary,indent=2))
    print(json.dumps(summary,indent=2))
if __name__=="__main__":main()
