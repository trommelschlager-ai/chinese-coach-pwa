"""Local dual-Praat exporter for Panda Tone Validator. Never assigns tone grades."""
import argparse
import json
import math
from pathlib import Path
import numpy as np
import parselmouth


PROFILES = {
    "wide-ac-cc-v1": (70, 550, 70, 550),
    "report-ranges-ac-cc-v1": (60, 350, 69, 402.5),
}


def export(sound, text, intervals, profile="wide-ac-cc-v1"):
    if profile not in PROFILES:
        raise ValueError("Unknown pitch profile")
    lo, hi, lo2, hi2 = PROFILES[profile]
    if not isinstance(text, str) or not text.strip():
        raise ValueError('Expected exercise text')
    duration = float(sound.duration)
    if not 0 < duration <= 30:
        raise ValueError('Audio must be at most 30 seconds')
    end = 0.0
    for a, b in intervals:
        if not (math.isfinite(a) and math.isfinite(b) and end <= a < b <= duration):
            raise ValueError('Invalid manual interval')
        end = b
    sound = sound.convert_to_mono()
    ac = sound.to_pitch_ac(time_step=0.01, pitch_floor=lo, pitch_ceiling=hi)
    cc = sound.to_pitch_cc(time_step=0.01, pitch_floor=lo2, pitch_ceiling=hi2)
    ta, tb = ac.xs(), cc.xs()
    fa, fb = ac.selected_array['frequency'], cc.selected_array['frequency']
    def valid(f):
        return round(float(f), 4) if math.isfinite(f) and f > 0 else None
    points = []
    for t, f in zip(ta, fa):
        j = int(np.argmin(abs(tb-t))) if len(tb) else None
        second = valid(fb[j]) if j is not None and abs(tb[j]-t) <= .005001 else None
        if 0 <= t <= duration:
            points.append([float(t), valid(f), second])
    return dict(format='panda-dual-praat-v1', text=text, duration=duration,
                points=points, intervals=intervals, boundarySource='manual',
                textVerified=False, grade=None, pitchProfile=profile,
                pitchRangesHz=[[lo,hi],[lo2,hi2]], pitchMethods=["AC","CC"],
                timeStepSec=0.01, praatVersion=parselmouth.PRAAT_VERSION)


def self_test():
    rate = 16000
    t = np.arange(rate)/rate
    d = export(parselmouth.Sound(.3*np.sin(2*np.pi*180*t), rate), '学习', [[0,.5],[.5,1]])
    both = [p for p in d['points'] if p[1] and p[2]]
    assert len(both) > 80
    assert abs(np.median([p[1] for p in both])-180) < 3
    assert abs(np.median([p[2] for p in both])-180) < 3
    quiet = export(parselmouth.Sound(np.zeros(rate),rate), '学习', [])
    assert all(p[1] is None and p[2] is None for p in quiet['points'])
    try:
        export(parselmouth.Sound(np.zeros(rate),rate), '学习', [[0,.7],[.5,1]])
    except ValueError:
        pass
    else:
        raise AssertionError('Overlap accepted')
    assert d['grade'] is None and not d['textVerified']
    legacy = export(parselmouth.Sound(.3*np.sin(2*np.pi*180*t), rate), '学习', [], 'report-ranges-ac-cc-v1')
    assert legacy['pitchRangesHz'] == [[60,350],[69,402.5]]
    assert legacy['pitchProfile'] != d['pitchProfile']
    assert sum(p[1] is not None and p[2] is not None for p in legacy['points']) > 80
    try:
        export(parselmouth.Sound(np.zeros(rate),rate), '学习', [], 'unknown')
    except ValueError:
        pass
    else:
        raise AssertionError('Unknown profile accepted')
    print('PASS: 180 Hz, silence, overlapping intervals rejected, no grade; paired frames:',len(both))


if __name__ == '__main__':
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('--self-test', action='store_true')
    p.add_argument('--profile', choices=PROFILES, default='wide-ac-cc-v1')
    p.add_argument('--audio'); p.add_argument('--text'); p.add_argument('--intervals'); p.add_argument('--out')
    a = p.parse_args()
    if a.self_test:
        self_test()
    else:
        if not all([a.audio,a.text,a.intervals,a.out]): p.error('Provide audio, text, intervals JSON, output')
        intervals = json.loads(Path(a.intervals).read_text(encoding='utf-8'))
        if not isinstance(intervals,list): p.error('Intervals must be a JSON list')
        result = export(parselmouth.Sound(a.audio),a.text,intervals,a.profile)
        Path(a.out).write_text(json.dumps(result,ensure_ascii=False,allow_nan=False),encoding='utf-8')
