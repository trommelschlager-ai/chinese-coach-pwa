"""Diagnostic only: pitch trajectories of exact Street tone reference MP3s.
Do not declare phonetic correctness from a pitch tracker alone."""
import json, subprocess, tempfile
from pathlib import Path
import numpy as np
import parselmouth

base=Path("assets/panda-street-voice-v20261125")
references=[("15.mp3","诗","shī",1),("16.mp3","十","shí",2),("17.mp3","始","shǐ",3),("18.mp3","是","shì",4)]
results=[]
for name,hanzi,pinyin,tone in references:
    with tempfile.TemporaryDirectory() as td:
        wav=Path(td)/"audio.wav"
        subprocess.run(["ffmpeg","-v","error","-y","-i",str(base/name),"-ac","1","-ar","16000",str(wav)],check=True)
        sound=parselmouth.Sound(str(wav))
        estimates=[]
        for ceiling in (300,500):
            pitch=sound.to_pitch(time_step=.01,pitch_floor=60,pitch_ceiling=ceiling)
            f=pitch.selected_array["frequency"]; t=pitch.xs()
            indices=np.flatnonzero(f>0)
            groups=np.split(indices,np.flatnonzero(np.diff(indices)>12)+1)
            g=max(groups,key=len)
            if len(g)<10:
                estimates.append({"ceiling":ceiling,"voiced_frames":int(len(g)),"status":"insufficient"})
                continue
            bins=[float(np.median(f[b])) for b in np.array_split(g,5)]
            st=[float(12*np.log2(x/bins[0])) for x in bins]
            jumps=int(np.sum(np.abs(12*np.log2(f[g][1:]/f[g][:-1]))>7))
            estimates.append({"ceiling":ceiling,"voiced_frames":int(len(g)),"start_s":round(float(t[g[0]]),3),"end_s":round(float(t[g[-1]]),3),"median_hz":[round(x,1) for x in bins],"relative_semitones":[round(x,2) for x in st],"abrupt_octave_like_jumps":jumps})
        results.append({"file":name,"hanzi":hanzi,"pinyin":pinyin,"expected_tone":tone,"estimates":estimates})
report={"method":"Praat autocorrelation at two pitch ceilings; diagnostic only. Native-speaker review required before pedagogical approval.","clips":results}
Path("qa/street-tone-source").mkdir(parents=True,exist_ok=True)
Path("qa/street-tone-source/diagnostic.json").write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding="utf-8")
print(json.dumps(report,ensure_ascii=False,indent=2))
