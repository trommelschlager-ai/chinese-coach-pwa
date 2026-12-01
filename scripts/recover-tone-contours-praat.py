"""Research-only Praat fallback for short/unvoiced-onset tone contours.

Reads the same frozen 14 clips as audit-tone-paired-replay.py. It does not grade,
alter source audio, change thresholds, or call iFLYTEK.
"""
import hashlib
import json
import os
import subprocess
from collections import Counter
from pathlib import Path

import numpy as np
import parselmouth
from imageio_ffmpeg import get_ffmpeg_exe

audit = Path(os.environ["AUDIT_ROOT"]).resolve()
native = Path(os.environ["NATIVE_CORPUS"]).resolve() / "audio"
out = audit / "qa/iflytek-paired-replay"
out.mkdir(parents=True, exist_ok=True)

cases = []
for i, char in enumerate("诗十始是", 1):
    cases.append((audit / "assets/panda-street-voice-v20261125" / f"{i+14}.mp3",
                  "shi", i, char, "street"))
for i, char in enumerate("妈麻马骂", 1):
    cases.append((native / f"ma{i}_FV1.mp3", "ma", i, char, "native"))
for speaker in ("FV1", "MV1"):
    for i, char in enumerate("十始是", 2):
        cases.append((native / f"shi{i}_{speaker}.mp3",
                      "shi", i, char, "native"))
assert len(cases) == 14

def decode(path):
    raw = subprocess.check_output(
        [get_ffmpeg_exe(), "-nostdin", "-v", "error", "-i", str(path),
         "-ac", "1", "-ar", "24000", "-f", "f32le", "-"],
        timeout=30)
    samples = np.frombuffer(raw, dtype="<f4").astype(float)
    return raw, samples

def longest_run(points):
    runs = []
    current = []
    for point in points:
        if current and point[0] - current[-1][0] > 0.030001:
            runs.append(current)
            current = []
        current.append(point)
    if current:
        runs.append(current)
    return max(runs, key=lambda run: (len(run), run[-1][0] - run[0][0]), default=[])

def recover(points):
    run = longest_run(points)
    span = run[-1][0] - run[0][0] if len(run) > 1 else 0.0
    bins = [[] for _ in range(5)]
    if span > 0:
        for t, st in run:
            idx = min(4, int(5 * (t - run[0][0]) / span))
            bins[idx].append(st)
    populated = sum(bool(x) for x in bins)
    eligible = len(run) >= 8 and span >= 0.05 and populated >= 4
    levels = [float(np.median(x)) if x else None for x in bins]
    center = float(np.median([x for x in levels if x is not None])) if eligible else None
    shape = [round(x - center, 4) if x is not None and eligible else None for x in levels]
    return {
        "status": "contour_recovered" if eligible else "insufficient_voiced_track",
        "voiced_points": len(run),
        "voiced_span_seconds": round(span, 4),
        "voiced_start_seconds": round(run[0][0], 4) if run else None,
        "voiced_end_seconds": round(run[-1][0], 4) if run else None,
        "populated_bins": populated,
        "levels_semitones": [round(x, 4) if x is not None else None for x in levels],
        "normalized_shape_semitones": shape,
    }

def alternate_track(samples):
    """Higher-resolution candidate track; diagnostic only, never used to grade."""
    sound = parselmouth.Sound(samples, sampling_frequency=24000)
    pitch = sound.to_pitch_ac(
        time_step=0.005, pitch_floor=80, pitch_ceiling=650,
        very_accurate=True)
    points = [(float(t), float(12 * np.log2(f)))
              for t, f in zip(pitch.xs(), pitch.selected_array["frequency"])
              if f > 0]
    return points

rows = []
for path, syllable, tone, char, source in cases:
    raw, samples = decode(path)
    sound = parselmouth.Sound(samples, sampling_frequency=24000)
    pitch = sound.to_pitch_ac(time_step=0.01, pitch_floor=60, pitch_ceiling=650)
    frequencies = pitch.selected_array["frequency"]
    points = [(float(t), float(12 * np.log2(f)))
              for t, f in zip(pitch.xs(), frequencies) if f > 0]
    primary = recover(points)
    alternate_points = alternate_track(samples)
    row = {
        "file": path.name,
        "source": source,
        "syllable": syllable,
        "intended_tone": tone,
        "character": char,
        "sha256": hashlib.sha256(path.read_bytes()).hexdigest(),
        "praat_voiced_frame_count": len(points),
        **primary,
        "alternate_track": {
            "parameters": {"engine": "Praat autocorrelation", "pitch_floor_hz": 80,
                           "pitch_ceiling_hz": 650, "frame_step_seconds": 0.005,
                           "very_accurate": True},
            "praat_voiced_frame_count": len(alternate_points),
            **recover(alternate_points),
        },
    }
    rows.append(row)

counts = Counter(row["status"] for row in rows)
report = {
    "purpose": "offline diagnostic only; not a learner grade",
    "clips": len(rows),
    "recovered_contours": counts["contour_recovered"],
    "insufficient_tracks": counts["insufficient_voiced_track"],
    "method": {
        "engine": "Praat autocorrelation via praat-parselmouth",
        "pitch_floor_hz": 60,
        "pitch_ceiling_hz": 650,
        "frame_step_seconds": 0.01,
        "max_voicing_gap_seconds": 0.03,
        "minimum_run_frames": 8,
        "minimum_run_span_seconds": 0.05,
        "minimum_populated_bins": 4,
        "thresholds_affect_only_diagnostic_eligibility": True,
        "alternate_track_is_diagnostic_only": True,
    },
    "limits": [
        "No independent ASR or human-reviewed syllable boundaries.",
        "Native labels are corpus labels; Street labels are intended labels.",
        "Single-syllable clips use the longest continuous voiced run.",
        "Alternate high-resolution tracks are exploratory only and do not replace primary tracks.",
        "Contours are acoustic evidence, not validated grades or general accuracy."
    ],
    "rows": rows,
}
(out / "praat-contour-recovery.json").write_text(
    json.dumps(report, ensure_ascii=False, indent=2, allow_nan=False))
print("PRAAT_CONTOUR_RECOVERY " + json.dumps(
    {k: v for k, v in report.items() if k != "rows"}, ensure_ascii=False))
print("PRAAT_CONTOUR_ROWS " + json.dumps(rows, ensure_ascii=False, allow_nan=False))
