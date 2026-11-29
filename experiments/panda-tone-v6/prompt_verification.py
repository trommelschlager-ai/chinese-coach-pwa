"""Offline prompt agreement using an unprompted Mandarin recognizer."""
import argparse
from collections import Counter
import json
from pathlib import Path
import unicodedata

import numpy as np
from opencc import OpenCC
import sherpa_onnx

from benchmark import OMPAL, RATE, decode, measure, measurement_worker, ompal_selection, recording_path, verify_revision, write_csv
from phonetic_alignment import clip_intervals

ASR_RATE = 16000


def normalize_transcript(text, converter):
    # Preserve lexical content, including digits and Latin text. Only remove
    # formatting and normalize equivalent Chinese scripts.
    width_normalized = unicodedata.normalize("NFKC", text)
    compact = "".join(char for char in width_normalized
                      if not char.isspace() and not unicodedata.category(char).startswith("P"))
    return converter.convert(compact)


def verify_prompt(tokens, hypothesis, converter):
    expected = normalize_transcript("".join(tokens), converter)
    observed = normalize_transcript(hypothesis, converter)
    if not observed or not expected:
        return {"status": "no-transcript"}
    if observed != expected:
        return {"status": "mismatch"}
    return {"status": "match", "tokens": tokens}


def recognize(path, recognizer):
    _, samples = decode(path, rate=ASR_RATE)
    return recognize_audio(samples, recognizer)


def recognize_audio(samples, recognizer):
    # The model can hallucinate text on digital silence.
    if not samples.size or not np.any(samples):
        return ""
    stream = recognizer.create_stream()
    stream.accept_waveform(ASR_RATE, samples)
    recognizer.decode_stream(stream)
    return stream.result.text


def span(interval):
    return (round(interval["start"] * ASR_RATE), round(interval["end"] * ASR_RATE))


def splice_controls(samples, bounds, tokens, donor_offset=3):
    eligible = [i for i in range(1, len(bounds) - 1)
                if tokens[i - 1] != tokens[i] != tokens[i + 1] and bounds[i]["end"] - bounds[i]["start"] >= .09]
    if not eligible:
        return None
    index = min(eligible, key=lambda i: abs(i - len(bounds) / 2))
    before, after = span(bounds[index])
    if not 0 < before < after < len(samples):
        return None
    donors = [i for i, token in enumerate(tokens) if token != tokens[index]
              and i not in (index - 1, index + 1) and bounds[i]["end"] - bounds[i]["start"] >= .09]
    if not donors:
        return None
    donor = min(donors, key=lambda i: abs(i - index - donor_offset))
    donor_start, donor_end = span(bounds[donor])
    if not 0 <= donor_start < donor_end <= len(samples):
        return None
    prefix, part, suffix = samples[:before], samples[before:after], samples[after:]
    return {
        "unedited": samples,
        "omitted": np.concatenate((prefix, suffix)),
        "repeated": np.concatenate((prefix, part, part, suffix)),
        "substituted": np.concatenate((prefix, samples[donor_start:donor_end], suffix))
    }


def control_rows(ompal, mfa_run, reference_ids, manifest, recognizer, converter):
    for ref_id in sorted(reference_ids):
        entry = manifest[ref_id]
        boundaries = clip_intervals(mfa_run / "grids", manifest, ref_id)
        if not boundaries:
            continue
        _, samples = decode(recording_path(ompal, ref_id), rate=ASR_RATE)
        normalized = list(normalize_transcript("".join(entry["tokens"]), converter))
        if len(normalized) != len(boundaries):
            continue
        clips = splice_controls(samples, boundaries, normalized)
        for kind, audio in (clips or {}).items():
            result = verify_prompt(entry["tokens"], recognize_audio(audio, recognizer), converter)
            yield dict(clip=ref_id, kind=kind, status=result["status"])


def ldc_check(ldc, mfa_run, manifest, recognizer, converter):
    clip = "LDC2015S05"
    tokens = manifest[clip]["tokens"]
    source = ldc / f"{clip}.wav"
    _, samples = decode(source, rate=ASR_RATE)
    start, end = (round(t * ASR_RATE) for t in (.7725, .9225))
    donor_start, donor_end = (round(t * ASR_RATE) for t in (1.2025, 1.3925))
    head, middle, tail = samples[:start], samples[start:end], samples[end:]
    controls = {
        "unedited": samples,
        "omitted": np.concatenate((head, tail)),
        "repeated": np.concatenate((head, middle, middle, tail)),
        "substituted": np.concatenate((head, samples[donor_start:donor_end], tail)),
        "silence": np.zeros_like(samples)
    }
    raw, _ = decode(source, rate=RATE)
    intervals = clip_intervals(mfa_run / "grids", manifest, clip)
    if not intervals:
        raise ValueError("Missing LDC alignment for the interface check")
    rows = []
    with measurement_worker() as node:
        measure(node, clip, tokens, raw, retain=True, intervals=intervals)
        for kind, audio in controls.items():
            hypothesis = recognize_audio(audio, recognizer)
            verification = verify_prompt(tokens, hypothesis, converter)
            # Reuse the fixed aligned candidate intentionally to verify that
            # the JS gate withholds a comparison even when boundaries exist.
            result = measure(node, clip, tokens, reference=clip, verification=verification)
            rows.append(dict(kind=kind, hypothesis=hypothesis, asr_status=verification["status"],
                             comparison_status=result["comparison"]["status"],
                             distances=sum(x["distanceSemitones"] is not None for x in result["comparison"]["syllables"])))
    return rows


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("ompal", type=Path)
    parser.add_argument("mfa_run", type=Path)
    parser.add_argument("model", type=Path)
    parser.add_argument("tokens", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--ldc-sample", type=Path, required=True)
    parser.add_argument("--threads", type=int, default=2)
    args = parser.parse_args()
    verify_revision(args.ompal, OMPAL)
    args.output.mkdir(parents=True, exist_ok=True)
    recognizer = sherpa_onnx.OfflineRecognizer.from_paraformer(
        paraformer=str(args.model), tokens=str(args.tokens), num_threads=args.threads)
    converter = OpenCC("t2s")
    native, learners, chosen = ompal_selection(args.ompal)
    manifest = json.loads((args.mfa_run / "corpus" / "manifest.json").read_text())
    ldc_rows = ldc_check(args.ldc_sample, args.mfa_run, manifest, recognizer, converter)
    write_csv(args.output / "ldc-verification.csv", ldc_rows)
    print(json.dumps(ldc_rows, ensure_ascii=False), flush=True)
    rows = []
    for i, clip in enumerate(chosen, 1):
        expected = manifest[clip]["tokens"]
        if "".join(expected) != learners[clip]["text"]:
            raise ValueError(f"Frozen prompt mismatch: {clip}")
        result = verify_prompt(expected, recognize(recording_path(args.ompal, clip), recognizer), converter)
        rows.append(dict(clip=clip, status=result["status"]))
        if i % 100 == 0:
            print(f"Decoded {i}/{len(chosen)} learner recordings", flush=True)
    write_csv(args.output / "learner-verification.csv", rows)
    refs = {native[learners[clip]["text"]][0] for clip in chosen}
    controls = list(control_rows(args.ompal, args.mfa_run, refs, manifest, recognizer, converter))
    write_csv(args.output / "native-controls.csv", controls)
    print(Counter(row["status"] for row in rows))
    print(Counter((row["kind"], row["status"]) for row in controls))


if __name__ == "__main__":
    main()
