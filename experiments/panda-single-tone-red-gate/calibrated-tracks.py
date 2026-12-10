"""Paired pitch-range calibration experiment. Separate eight level-tone recordings
per voice, excluded from scoring. No calibration or test audio is published."""
import json
import subprocess
import sys
from pathlib import Path
import numpy as np
import parselmouth

root, previous, output = map(Path, sys.argv[1:4])
rows = json.loads(previous.read_text(encoding="utf-8"))
assert len(rows) == 262
calibration = {}
excluded = set()
for voice in ("FV1", "MV1"):
    pool = sorted((r for r in rows if r["voice"] == voice and r["tone"] == 1),
                  key=lambda r: r["syllable"])[:8]
    assert len(pool) == 8
    medians = []
    for row in pool:
        track = row["tracks"]["ac"]
        assert len(track) >= 8, "Calibration clip lacks sufficient voicing"
        medians.append(float(np.median([p["hz"] for p in track])))
        excluded.add((voice, row["syllable"], row["tone"]))
    center = float(np.median(medians))
    # Preregistered, broad range relative to the separate level-tone
    # recordings. Do not adapt to the expected tone of the test item.
    calibration[voice] = dict(centerHz=center, floorHz=max(55, .50*center),
                              ceilingHz=min(750, 1.85*center), clips=8)
    assert calibration[voice]["floorHz"] < calibration[voice]["ceilingHz"]

tested = []
for row in rows:
    key = (row["voice"], row["syllable"], row["tone"])
    if key in excluded:
        continue
    name = f'{row["syllable"]}{row["tone"]}_{row["voice"]}.mp3'
    samples = np.frombuffer(subprocess.check_output([
        "ffmpeg", "-nostdin", "-v", "error", "-i", str(root/"audio"/name),
        "-ac", "1", "-ar", "16000", "-f", "f32le", "-"
    ]), dtype="<f4")
    sound = parselmouth.Sound(samples, sampling_frequency=16000)
    params = calibration[row["voice"]]
    calibrated = {}
    for method, fn in [("ac", sound.to_pitch_ac), ("cc", sound.to_pitch_cc)]:
        pitch = fn(time_step=.01, pitch_floor=params["floorHz"],
                   pitch_ceiling=params["ceilingHz"])
        hz = pitch.selected_array["frequency"]
        calibrated[method] = [{"t": float(t), "hz": float(f), "confidence": 1}
                              for t, f in zip(pitch.xs(), hz) if f > 0]
    tested.append({**row, "calibrated": calibrated})
assert len(tested) == 246
output.write_text(json.dumps({"calibration": calibration, "rows": tested}), encoding="utf-8")
