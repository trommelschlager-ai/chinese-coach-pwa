"""Frozen pretrained ResNet smoke audit. Research only; never grades lessons.
Tone Perfect overlaps the model's training source. Results are not independent.
No learner audio is sent to any service. No third-party Python is executed.
"""
import hashlib,json,os,re,subprocess
from pathlib import Path
import numpy as np
import librosa
import torch
from torch import nn
from torchvision.models import resnet50

ROOT=Path(os.environ["NATIVE_CORPUS"])
WEIGHTS=Path(os.environ["TONE_WEIGHTS"])
assert subprocess.check_output(["git","-C",str(ROOT),"rev-parse","HEAD"],text=True).strip()=="8477f953d4c2665d2e2d9db95f02da7d178da84a"
assert hashlib.file_digest(WEIGHTS.open("rb"),"sha256").hexdigest()=="2bf95a8d248ca69fd4676727d114ba20b65c662100d461eb12fc4f85e3f22705"
torch.set_num_threads(2)
class ToneNet(nn.Module):
    def __init__(self):
        super().__init__()
        self.resnet=resnet50(weights=None)
        self.resnet.conv1=nn.Conv2d(1,64,kernel_size=7,stride=2,padding=3,bias=False)
        self.resnet.fc=nn.Linear(self.resnet.fc.in_features,4)
    def forward(self,x):
        return self.resnet(x)
model=ToneNet()
checkpoint=torch.load(WEIGHTS,map_location="cpu",weights_only=True)
model.load_state_dict(checkpoint.get("model_state_dict",checkpoint),strict=True)
model.eval()
RATE=22050
def predict(y):
    if not len(y) or not np.isfinite(y).all() or np.max(np.abs(y))<.001:
        return None
    if len(y)<int(RATE*.5):
        y=np.pad(y,(0,int(RATE*.5)-len(y)))
    mel=librosa.feature.melspectrogram(y=y,sr=RATE,n_fft=2048,hop_length=512,win_length=2048,n_mels=128)
    x=torch.from_numpy(librosa.power_to_db(mel)).float()[None,None,:,:]
    x=(x-x.mean())/(x.std()+1e-8)
    with torch.inference_mode():
        probs=model(x).softmax(1)[0].numpy()
    if not np.isfinite(probs).all():
        return None
    return {"tone":int(np.argmax(probs))+1,"confidence":float(np.max(probs)),"probabilities":probs.tolist()}
def metrics(rows,threshold):
    matrix=[[0]*5 for _ in range(4)]
    for r in rows:
        p=r["prediction"]
        tone=p["tone"] if p and p["confidence"]>=threshold else 0
        matrix[r["label"]-1][tone-1 if tone else 4]+=1
    n=len(rows)
    correct=sum(matrix[i][i] for i in range(4))
    accepted=n-sum(row[4] for row in matrix)
    return dict(n=n,correct=correct,accepted=accepted,accuracy=correct/accepted if accepted else None,
        coverage=accepted/n,wrongPromptAcceptRate=(accepted-correct)/(3*n),confusion=matrix)
def native_smoke():
    rows=[]
    files=sorted((ROOT/"audio").glob("*.mp3"))
    for f in files:
        m=re.fullmatch(r"([a-z]+)([1-4])_([FM]V\d+)\.mp3",f.name)
        if not m:continue
        y,_=librosa.load(f,sr=RATE,mono=True,res_type="kaiser_fast")
        for mode,samples in [("original",y),("quiet",y*.1)]:
            rows.append(dict(file=f.name,label=int(m[2]),voice=m[3],variant=mode,prediction=predict(samples)))
    assert len(rows)>=400
    assert predict(np.zeros(RATE,dtype=np.float32)) is None
    report={"scope":"Training-source overlap smoke only; not validation of learner accuracy or continuous speech.",
            "model":"nikaim/mandarin-tone-detector-2 ResNet50",
            "weightSHA256":"2bf95a8d248ca69fd4676727d114ba20b65c662100d461eb12fc4f85e3f22705",
            "silenceRejected":True,"results":{}}
    for mode in ("original","quiet"):
        subset=[r for r in rows if r["variant"]==mode]
        report["results"][mode]={str(t):metrics(subset,t) for t in (0,.8,.9,.95)}
    out=Path("qa/street-tone-neural")
    out.mkdir(parents=True,exist_ok=True)
    (out/"summary.json").write_text(json.dumps(report,indent=2))
    (out/"predictions.json").write_text(json.dumps(rows,indent=2))
    print("NEURAL_SMOKE",json.dumps(report))
    

if __name__ == '__main__':
    native_smoke()
