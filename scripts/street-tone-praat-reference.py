"""Independent Praat AC/CC agreement on a fixed time grid. Not tone labels."""
import sys,json
import numpy as np
import parselmouth
from parselmouth import praat
x=np.frombuffer(sys.stdin.buffer.read(),dtype='<f4').astype(float)
s=parselmouth.Sound(x,sampling_frequency=16000)
ac=praat.call(s,"To Pitch (ac)",0.01,65,15,False,0.03,0.45,0.01,0.35,0.14,550)
cc=praat.call(s,"To Pitch (cc)",0.01,65,15,False,0.03,0.45,0.01,0.35,0.14,550)
def lookup(p,t):
    times=p.xs()
    i=int(np.argmin(np.abs(times-t)))
    if abs(times[i]-t)>0.006: return None
    return float(p.selected_array['frequency'][i])
agreed=[]; unvoiced=[]; ambiguous=0
for t in np.arange(.04,len(x)/16000-.04,.01):
    a=lookup(ac,t); b=lookup(cc,t)
    if a is None or b is None: continue
    if a==0 and b==0: unvoiced.append(float(t))
    elif a>0 and b>0 and abs(12*np.log2(a/b))<=1:
        agreed.append({'t':float(t),'hz':float(np.sqrt(a*b))})
    else: ambiguous+=1
print(json.dumps({'agreed':agreed,'unvoiced':unvoiced,'ambiguous':ambiguous}))
