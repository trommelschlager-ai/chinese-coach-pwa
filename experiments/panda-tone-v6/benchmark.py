"""Replay the frozen V6 comparison on independent recordings. No audio is exported."""
import argparse
import base64
import csv
from concurrent.futures import ProcessPoolExecutor
import hashlib
import json
from pathlib import Path
from contextlib import contextmanager
import re
import subprocess

import numpy as np
import parselmouth

OMPAL = "98df343ab6e0b1523c45720f8bcec512e689e35b"
TONE_PERFECT = "8477f953d4c2665d2e2d9db95f02da7d178da84a"
RATE = 24000
SAMPLE_COUNT = 600


def verify_revision(root, expected):
    actual = subprocess.check_output(["git", "-C", root, "rev-parse", "HEAD"], text=True).strip()
    if actual != expected:
        raise ValueError(f"Expected corpus revision {expected}; got {actual}")


def read_json(root, name):
    return json.loads((root / name).read_text())


def speaker(clip):
    return clip[:6]


def tokens_for(record):
    tokens = [word.get("text", []) for word in record["words"]]
    if not tokens or not all(len(token) == 1 and re.fullmatch(r"[\u3400-\u9fff]", token[0]) for token in tokens):
        return None
    flat = [token[0] for token in tokens]
    return flat if "".join(flat) == record["text"] else None


def decode(path, rate=RATE):
    raw = subprocess.check_output(["ffmpeg", "-v", "error", "-i", path,
                                   "-ac", "1", "-ar", str(rate), "-f", "f32le", "-"])
    samples = np.frombuffer(raw, dtype="<f4")
    if not len(samples) or not np.isfinite(samples).all():
        raise ValueError(f"Invalid recording {path}")
    return raw, samples


def measure(node, id_, tokens, raw=None, reference=None, retain=False, intervals=None, verification=None):
    payload = dict(id=id_, tokens=tokens, rate=RATE, reference=reference, retain=retain)
    if verification is not None:
        payload["verification"] = verification
    if intervals is not None:
        payload["intervals"] = intervals
    if raw is not None:
        payload["pcm"] = base64.b64encode(raw).decode("ascii")
    node.stdin.write(json.dumps(payload) + "\n")
    node.stdin.flush()
    return json.loads(node.stdout.readline())


def praat_reference(samples):
    sound = parselmouth.Sound(samples, sampling_frequency=RATE)
    ac = sound.to_pitch_ac(time_step=.01, pitch_floor=65, pitch_ceiling=550)
    cc = sound.to_pitch_cc(time_step=.01, pitch_floor=65, pitch_ceiling=550)
    ac_hz = ac.selected_array["frequency"]
    cc_hz = cc.selected_array["frequency"]
    times = ac.xs()[ac_hz > 0]
    hz = ac_hz[ac_hz > 0]
    other = cc.xs()[cc_hz > 0]
    if not len(other):
        return np.array([]), np.array([])
    nearest = nearest_indices(times, other)
    keep = (np.abs(times - other[nearest]) <= .0051) & (np.abs(12 * np.log2(hz / cc_hz[cc_hz > 0][nearest])) <= 1)
    return times[keep], hz[keep]


def nearest_indices(times, reference_times):
    insertion = np.searchsorted(reference_times, times)
    left = np.maximum(0, insertion - 1)
    right = np.minimum(insertion, len(reference_times) - 1)
    return np.where(abs(reference_times[left] - times) <= abs(reference_times[right] - times), left, right)


def pitch_metrics(times, hz, points):
    result = dict(eligible=len(times), matched=0, within1=0, gross=0)
    if not points or not len(times):
        return result
    measured_time = np.array([point["t"] for point in points])
    measured_hz = np.array([point["hz"] for point in points])
    nearest = nearest_indices(times, measured_time)
    matched = abs(measured_time[nearest] - times) <= .0051
    errors = abs(12 * np.log2(measured_hz[nearest[matched]] / hz[matched]))
    return dict(eligible=len(times), matched=len(errors),
                within1=int(np.count_nonzero(errors <= 1)), gross=int(np.count_nonzero(errors > 6)))


def recording_path(root, clip):
    return root / "wav" / f"SPEAKER{clip[1:6]}" / f"{clip}.wav"


def write_csv(path, rows):
    with path.open("w", newline="") as file:
        writer = csv.DictWriter(file, fieldnames=rows[0].keys())
        writer.writeheader()
        writer.writerows(rows)


def ompal_selection(root):
    excluded = {speaker(clip) for clip in read_json(root, "test/test_1_scores.json")}
    native = {record["text"]: (clip, tokens_for(record))
              for clip, record in read_json(root, "native_scores.json").items() if tokens_for(record)}
    learners = read_json(root, "non-native_scores.json")
    eligible = [clip for clip, row in learners.items()
                if speaker(clip) not in excluded and row["text"] in native and tokens_for(row)]
    eligible.sort(key=lambda clip: hashlib.sha256(f"panda-tone-v6-20261129:{clip}".encode()).hexdigest())
    chosen = eligible[:SAMPLE_COUNT]
    if len(chosen) != SAMPLE_COUNT:
        raise ValueError("Insufficient independent recordings")
    return native, learners, chosen


def run_ompal(root, output, workers):
    native, learners, chosen = ompal_selection(root)
    with ProcessPoolExecutor(max_workers=workers) as pool:
        stride = (len(chosen) + workers - 1) // workers
        batches = [chosen[i:i + stride] for i in range(0, len(chosen), stride)]
        parts = [pool.submit(measure_batch, root, batch, native, learners, idx == 0)
                 for idx, batch in enumerate(batches)]
        results = [part.result() for part in parts]
    recordings = [row for part in results for row in part[0]]
    if len({row["pcm_sha256"] for row in recordings}) != len(recordings):
        raise ValueError("Duplicate decoded audio across batches")
    write_csv(output / "recordings.csv", recordings)
    write_csv(output / "syllables.csv", [row for part in results for row in part[1]])
    (output / "examples.json").write_text(json.dumps(results[0][2]))


@contextmanager
def measurement_worker():
    with subprocess.Popen(["node", Path(__file__).with_name("measure.mjs")], stdin=subprocess.PIPE,
                          stdout=subprocess.PIPE, text=True) as node:
        try:
            yield node
        finally:
            node.stdin.close()
        if node.wait():
            raise RuntimeError("V6 measurement process failed")


def measure_batch(root, chosen, native, learners, collect_examples):
    with measurement_worker() as node:
        return measure_recordings(root, chosen, native, learners, collect_examples, node)


def measure_recordings(root, chosen, native, learners, collect_examples, node):
    recording_rows, syllable_rows, retained = [], [], set()
    examples = []
    for clip in chosen:
        record = learners[clip]
        tokens = tokens_for(record)
        ref_id, ref_tokens = native[record["text"]]
        if ref_id not in retained:
            raw, _ = decode(recording_path(root, ref_id))
            measure(node, ref_id, ref_tokens, raw, retain=True)
            retained.add(ref_id)
        path = recording_path(root, clip)
        raw, samples = decode(path)
        digest = hashlib.sha256(raw).hexdigest()
        result = measure(node, clip, tokens, raw, reference=ref_id)
        times, hz = praat_reference(samples)
        metrics = pitch_metrics(times, hz, result["points"])
        recording_rows.append(dict(clip=clip, speaker=speaker(clip), reference=ref_id, pcm_sha256=digest,
                                   status=result["status"], **metrics))
        compared = result["comparison"]["syllables"]
        for i, word in enumerate(record["words"]):
            found = compared[i] if compared else {}
            syllable_rows.append(dict(clip=clip, speaker=speaker(clip), index=i,
                                      tone=word.get("tone"), consonant=word.get("phoneme_consonant"),
                                      vowel=word.get("phoneme_vowel"), start=found.get("start"),
                                      end=found.get("end"), distance=found.get("distanceSemitones")))
        if collect_examples and len(examples) < 3:
            examples.append(dict(clip=clip, praat=list(zip(times.tolist(), hz.tolist())),
                                 points=result["points"], syllables=result["syllables"]))
    print(f"OMPAL batch complete ({len(recording_rows)} recordings)", flush=True)
    return recording_rows, syllable_rows, examples


def run_contrasts(root, node, output):
    paths = {}
    for path in sorted((root / "audio").glob("*.mp3")):
        m = re.fullmatch(r"([a-z]+)([1-4])_(FV1|MV1)", path.stem)
        if m:
            syllable, tone, voice = m.groups()
            paths[syllable, tone, voice] = path
    rows = []
    for (syllable, tone, _), reference in paths.items():
        if reference.stem[-3:] != "FV1":
            continue
        correct = paths.get((syllable, tone, "MV1"))
        wrong = [path for (text, other, voice), path in paths.items()
                 if text == syllable and other != tone and voice == "MV1"]
        if not correct or not wrong:
            continue
        raw, _ = decode(reference)
        measure(node, reference.stem, [syllable], raw, retain=True)
        for attempt in [correct, *wrong]:
            raw, _ = decode(attempt)
            result = measure(node, attempt.stem, [syllable], raw, reference=reference.stem)
            compared = result["comparison"]["syllables"]
            rows.append(dict(reference=reference.stem, attempt=attempt.stem,
                             expected_match=int(attempt == correct),
                             distance=compared[0]["distanceSemitones"] if compared else None))
    write_csv(output / "controlled-contrasts.csv", rows)


def run_ldc_sample(root, node, output):
    prefix = root / "LDC2015S05"
    tokens = list("".join(prefix.with_suffix(".txt").read_text().split()))
    raw, _ = decode(prefix.with_suffix(".wav"))
    phones = [line.split() for line in prefix.with_suffix(".phons.txt").read_text().splitlines()]
    final_ends = [float(end) for _, end, label in phones if re.search(r"[0-4]$", label)]
    if len(final_ends) != len(tokens):
        raise ValueError("LDC final count does not match sample text")
    result = measure(node, "LDC2015S05", tokens, raw)
    bounds = result["syllables"]
    rows = [dict(after_index=i + 1, labeled=end, candidate=bounds[i]["end"],
                 equal_time=bounds[0]["start"] + (bounds[-1]["end"] - bounds[0]["start"]) * (i + 1) / len(tokens))
            for i, end in enumerate(final_ends[:-1])]
    write_csv(output / "ldc-boundaries.csv", rows)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("ompal", type=Path)
    parser.add_argument("tone_perfect", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--workers", type=int, default=4)
    parser.add_argument("--ldc-sample", type=Path)
    args = parser.parse_args()
    verify_revision(args.ompal, OMPAL)
    verify_revision(args.tone_perfect, TONE_PERFECT)
    args.output.mkdir(parents=True, exist_ok=True)
    run_ompal(args.ompal, args.output, args.workers)
    with measurement_worker() as node:
        run_contrasts(args.tone_perfect, node, args.output)
        if args.ldc_sample:
            run_ldc_sample(args.ldc_sample, node, args.output)


if __name__ == "__main__":
    main()
