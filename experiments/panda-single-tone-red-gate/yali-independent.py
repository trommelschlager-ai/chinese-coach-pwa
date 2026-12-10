"""Independent diagnostic on Yali-Voice (GPL-3.0-or-later), revision
faf0bd8a1e121243d3ad3a5b380136787c018233. Audio stays in CI temp storage.
Tone 1 is pitch-edited and omitted. Tone 3 is contextual half-third, not
canonical isolated third. Results are diagnostics, not learner error labels.
"""
import json
import re
import sys
from pathlib import Path
import parselmouth
from huggingface_hub import HfApi, hf_hub_download

repo = "real-ssb22/yali-voice"
rev = "faf0bd8a1e121243d3ad3a5b380136787c018233"
out = Path(sys.argv[1])
files = HfApi().list_repo_files(repo, repo_type="dataset", revision=rev)
groups = {}
for name in files:
    m = re.fullmatch(r"wav-syllables/([a-z]+)([234])\.wav", name)
    if m:
        groups.setdefault(m[1], {})[int(m[2])] = name
complete = sorted(k for k, v in groups.items() if set(v) == {2,3,4})
assert len(complete) >= 40
# Deterministically spread across alphabet; do not choose by predicted tone.
selected = [complete[i*len(complete)//40] for i in range(40)]
rows = []
for syllable in selected:
    for tone, filename in sorted(groups[syllable].items()):
        path = hf_hub_download(repo, filename, repo_type="dataset",
                               revision=rev, cache_dir=sys.argv[2])
        sound = parselmouth.Sound(path)
        tracks = {}
        for method, fn in [("ac",sound.to_pitch_ac),("cc",sound.to_pitch_cc)]:
            pitch = fn(time_step=.01,pitch_floor=65,pitch_ceiling=550)
            tracks[method] = [{"t":float(t),"hz":float(f),"confidence":1}
                              for t,f in zip(pitch.xs(),pitch.selected_array["frequency"]) if f>0]
        rows.append({"syllable":syllable,"tone":tone,"voice":"Yali","tracks":tracks})
assert len(rows) == 120
out.write_text(json.dumps(rows),encoding="utf-8")
