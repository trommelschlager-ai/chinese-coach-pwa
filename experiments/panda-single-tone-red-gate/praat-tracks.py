"""Research-only independent pitch tracker comparison on the pinned two-voice corpus.
No audio or individual speaker data is published. Outputs local temporary tracks."""
import json
import re
import subprocess
import sys
from pathlib import Path
import numpy as np
import parselmouth

root = Path(sys.argv[1])
output = Path(sys.argv[2])
rows = []
for path in sorted((root / "audio").glob("*.mp3")):
    m = re.fullmatch(r"([a-z]+)([1-4])_(FV1|MV1)", path.stem)
    if not m:
        continue
    samples = np.frombuffer(subprocess.check_output([
        "ffmpeg", "-nostdin", "-v", "error", "-i", str(path),
        "-ac", "1", "-ar", "16000", "-f", "f32le", "-"
    ]), dtype="<f4")
    sound = parselmouth.Sound(samples, sampling_frequency=16000)
    tracks = {}
    for method, fn in [("ac", sound.to_pitch_ac), ("cc", sound.to_pitch_cc)]:
        pitch = fn(time_step=.01, pitch_floor=65, pitch_ceiling=550)
        hz = pitch.selected_array["frequency"]
        tracks[method] = [{"t": float(t), "hz": float(f), "confidence": 1}
                          for t, f in zip(pitch.xs(), hz) if f > 0]
    rows.append({"syllable": m[1], "tone": int(m[2]), "voice": m[3], "tracks": tracks})
assert len(rows) == 262
output.write_text(json.dumps(rows), encoding="utf-8")
