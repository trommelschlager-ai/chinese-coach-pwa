# Independent F0 track, teaching corpus only. No audio export.
import json, math, time
from pathlib import Path
import parselmouth
manifest=json.loads(Path("reports/panda-alignment-corpus-v612.json").read_text())
tracks=[]
for clip in manifest["clips"]:
    sound=parselmouth.Sound(str(Path("reports/panda-alignment-corpus-v612")/(clip["id"]+".wav")))
    t=time.perf_counter()
    pitch=sound.to_pitch_ac(time_step=.005,pitch_floor=65,pitch_ceiling=600)
    points=[{"t":float(x),"hz":float(y)} for x,y in zip(pitch.xs(),pitch.selected_array["frequency"]) if math.isfinite(y) and y>0]
    tracks.append({"id":clip["id"],"ms":round((time.perf_counter()-t)*1000),"points":points})
Path("reports/panda-praat-tracks-v612.json").write_text(json.dumps(tracks))
