"""Offline paired Paraformer/Zipformer replay; no lessons, deployment or scoring."""
import argparse
from collections import Counter
import hashlib
import json
import math
from pathlib import Path
import subprocess

from benchmark import OMPAL, decode, ompal_selection, recording_path, verify_revision
from phonetic_alignment import clip_intervals
from prompt_verification import normalize_transcript, recognize_audio
from opencc import OpenCC
from pypinyin import pinyin, Style
import numpy as np
import sherpa_onnx

RATE = 16000
PRIMARY_SHA = "3ef6c19369b912f7caf3cef8e545c5ccd1a33d9d7ec792a46668dc41c4b229ec"
PRIMARY_TOKENS_SHA = "4b2d964e18b9cf139b473003b6698fb2ed9a2a5ec55b93daa677b28f578897aa"


def sha(path):
    with path.open("rb") as f:
        return hashlib.file_digest(f, "sha256").hexdigest()


def phones(chars):
    # No prompt-conditioned disambiguation of a recognition hypothesis.
    # Multiple readings are unavailable, even when one matches the prompt.
    out = []
    for c in chars:
        options = pinyin(c, style=Style.NORMAL, heteronym=True, strict=True,
                         v_to_u=True, errors=lambda _: [""])[0]
        unique = set(options)
        out.append(next(iter(unique)) if len(unique) == 1 and
                   all(x and all(ch in "abcdefghijklmnopqrstuvwxyzü" for ch in x)
                       for x in unique) else None)
    return out


def secondary_audio(audio, recognizer, converter, model):
    if not audio.size or not np.any(audio):
        return dict(text=[], model=model, unprompted=True, timedTokens=[], anchors=[],
                    diagnostics={"timing_reason": "digital-silence"})
    stream = recognizer.create_stream()
    stream.accept_waveform(RATE, audio)
    recognizer.decode_stream(stream)
    result = stream.result
    chars = list(normalize_transcript(result.text, converter))
    raw_tokens = list(result.tokens)
    timestamps = [float(t) for t in result.timestamps]
    # Do not silently drop punctuation tokens or split multi-character tokens.
    # Do not infer end times from the next emission.
    mapped = [normalize_transcript(t, converter) for t in raw_tokens]
    # Diagnose the raw API contract without changing the existing gate.
    if not raw_tokens:
        reason = "no-raw-tokens"
    elif not timestamps:
        reason = "no-timestamps"
    elif len(raw_tokens) != len(timestamps):
        reason = "token-timestamp-count-mismatch"
    elif any(not math.isfinite(t) for t in timestamps):
        reason = "nonfinite-timestamp"
    elif any(not t for t in mapped):
        reason = "empty-normalized-token"
    elif any(len(t) != 1 for t in mapped):
        reason = "multi-character-normalized-token"
    elif mapped != chars:
        reason = "token-text-mismatch"
    else:
        reason = "one-to-one"
    valid = reason == "one-to-one"
    diagnostics = dict(timing_reason=reason, raw_token_count=len(raw_tokens),
        timestamp_count=len(timestamps), normalized_text_count=len(chars),
        sentencepiece_prefix=any(t.startswith("▁") for t in raw_tokens),
        wordpiece_prefix=any(t.startswith("##") for t in raw_tokens),
        empty_normalized=sum(not t for t in mapped),
        multichar_normalized=sum(len(t) > 1 for t in mapped),
        joined_matches="".join(mapped) == "".join(chars),
        strictly_increasing=all(a < b for a,b in zip(timestamps,timestamps[1:])),
        finite=all(math.isfinite(t) for t in timestamps))
    return dict(text=chars, model=model, unprompted=True,
                timingKind="token-emission" if valid else "unavailable",
                timedTokens=mapped if valid else [], anchors=timestamps if valid else [],
                diagnostics=diagnostics)


def diagnostic_summary(rows, decisions):
    """Report hypotheses and available evidence separately from lexical truth."""
    decision_by_id = {r["id"]: r for r in decisions}
    if len(decision_by_id) != len(rows):
        raise ValueError("Incomplete paired decisions")
    timing, blocked_timing, overlap, lengths, raw_shapes = (Counter() for _ in range(5))
    candidates = Counter()
    for row in rows:
        expected = row["expected"]["text"]
        p, s = row["primary"], row["secondary"]
        d = s["diagnostics"]
        decision = decision_by_id[row["id"]]["reason"]
        timing[d["timing_reason"]] += 1
        if decision == "missing-timing":
            blocked_timing[d["timing_reason"]] += 1
        raw_shapes["sentencepiece_prefix"] += int(d.get("sentencepiece_prefix", False))
        raw_shapes["wordpiece_prefix"] += int(d.get("wordpiece_prefix", False))
        raw_shapes["joined_tokens_match_text"] += int(d.get("joined_matches", False))
        raw_shapes["strictly_increasing_timestamps"] += int(d.get("strictly_increasing", False) and d.get("timestamp_count", 0) > 0)
        lengths["secondary_shorter" if len(s["text"]) < len(expected) else
                "secondary_longer" if len(s["text"]) > len(expected) else "secondary_same_length"] += 1
        a = bool(row["signal"] and expected and p["text"] == expected)
        b = bool(row["signal"] and expected and s["text"] == expected)
        overlap["both_exact" if a and b else "primary_only" if a else "secondary_only" if b else "neither"] += 1
        # Text-only alternatives are coverage ceilings, not approved gates.
        candidates["either_text_exact"] += int(a or b)
        candidates["both_text_exact"] += int(a and b)
        # Exact agreement with a single character per position is not evidence
        # of actual pronunciation or interval precision. Do not output scores.
        if (row["signal"] and expected and len(p["text"]) == len(s["text"]) == len(expected)):
            candidates["same_length_attempts"] += 1
            candidates["positions_exact_in_both"] += sum(x == y == z for x,y,z in zip(expected,p["text"],s["text"]))
            candidates["positions_same_length_total"] += len(expected)
    if sum(timing.values()) != len(rows) or sum(overlap.values()) != len(rows):
        raise ValueError("Diagnostics lost rows")
    return dict(total=len(rows), timing_all=dict(timing), timing_among_missing_timing=dict(blocked_timing),
                text_overlap=dict(overlap), secondary_length=dict(lengths), raw_token_shapes=dict(raw_shapes),
                diagnostic_only_coverage=dict(candidates),
                warning="Recognition agreement is not human transcription, timing truth, or safe syllable feedback.")


def run_gate(rows):
    module = Path(__file__).with_name("anchor_gate.mjs").resolve().as_uri()
    script = ("import {paired,selfTest,anchorGate} from " + json.dumps(module) +
              "; let input=''; for await(const chunk of process.stdin)input+=chunk;"
              "const rows=JSON.parse(input);"
              "console.log(JSON.stringify({selfTest:selfTest(),summary:paired(rows),"
              "decisions:rows.map(r=>({id:r.id,...anchorGate(r)}))}));")
    return json.loads(subprocess.check_output(
        ["node", "--input-type=module", "-e", script],
        input=json.dumps(rows, ensure_ascii=False), text=True))


def load_ompal(root, mfa):
    verify_revision(root, OMPAL)
    _, learners, chosen = ompal_selection(root)
    manifest = json.loads((mfa / "corpus" / "manifest.json").read_text())
    if {k for k, v in manifest.items() if "reference" in v} != set(chosen):
        raise ValueError("MFA manifest does not match frozen 600 recordings")
    return [dict(id=clip, audio=str(recording_path(root, clip).resolve()),
                 expected=list(learners[clip]["text"]),
                 mfa=clip_intervals(mfa / "grids", manifest, clip),
                 reviewed=False, truth="unknown") for clip in chosen]


def load_reviewed(path):
    rows = json.loads(path.read_text())
    if not isinstance(rows, list) or not rows:
        raise ValueError("Expected nonempty list of reviewed recording entries")
    for row in rows:
        # Labels must come from an independent review of the actual recording.
        # This contract cannot verify that a person performed the review.
        if (row.get("reviewed") is not True or not row.get("review_source") or
                row.get("truth") not in {"correct", "omitted", "repeated", "substituted", "mixed", "unknown"} or
                not isinstance(row.get("actual_spoken"), str) or not row.get("pcm_sha256")):
            raise ValueError("Missing human review provenance or actual transcript")
        row["audio"] = str((path.parent / row["audio"]).resolve())
    return rows


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    source = parser.add_mutually_exclusive_group(required=True)
    source.add_argument("--ompal", type=Path)
    source.add_argument("--reviewed", type=Path)
    parser.add_argument("--mfa-run", type=Path)
    parser.add_argument("--primary-model", type=Path, required=True)
    parser.add_argument("--primary-tokens", type=Path, required=True)
    for name in ("encoder", "decoder", "joiner", "secondary-tokens"):
        parser.add_argument("--" + name, type=Path, required=True)
    parser.add_argument("--secondary-checksums", type=Path, required=True,
                        help="JSON with independently pinned sha256 for encoder, decoder, joiner, secondary_tokens")
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--threads", type=int, default=2)
    args = parser.parse_args()
    if args.ompal and not args.mfa_run:
        parser.error("--ompal requires --mfa-run")
    if args.threads < 1:
        parser.error("--threads must be positive")
    if sha(args.primary_model) != PRIMARY_SHA or sha(args.primary_tokens) != PRIMARY_TOKENS_SHA:
        raise ValueError("Primary model differs from frozen benchmark")
    hashes = json.loads(args.secondary_checksums.read_text())
    for key in ("encoder", "decoder", "joiner", "secondary_tokens"):
        if sha(getattr(args, key)) != hashes[key]:
            raise ValueError("Second model checksum mismatch: " + key)
    secondary_id = "zipformer-zh-en:" + ":".join(hashes[k] for k in ("encoder", "decoder", "joiner", "secondary_tokens"))
    primary = sherpa_onnx.OfflineRecognizer.from_paraformer(
        paraformer=str(args.primary_model), tokens=str(args.primary_tokens), num_threads=args.threads)
    secondary = sherpa_onnx.OfflineRecognizer.from_transducer(
        encoder=str(args.encoder), decoder=str(args.decoder), joiner=str(args.joiner),
        tokens=str(args.secondary_tokens), num_threads=args.threads, decoding_method="greedy_search")
    converter = OpenCC("t2s")
    source_rows = load_ompal(args.ompal, args.mfa_run) if args.ompal else load_reviewed(args.reviewed)
    evidence, digests = [], set()
    for i, item in enumerate(source_rows, 1):
        raw, audio = decode(Path(item["audio"]), rate=RATE)
        digest = hashlib.sha256(raw).hexdigest()
        if digest in digests or (item.get("pcm_sha256") and item["pcm_sha256"] != digest):
            raise ValueError("Duplicate or mismatched reviewed PCM: " + item["id"])
        digests.add(digest)
        expected = list(normalize_transcript("".join(item["expected"]), converter))
        original = item["mfa"]
        # MFA intervals must come from this clip, not from a clean version of
        # an edited recording. Do not repair bad labels or count mismatches.
        bounds = [dict(x, token=normalize_transcript(x["token"], converter)) for x in original]
        primary_chars = list(normalize_transcript(recognize_audio(audio, primary), converter))
        evidence.append(dict(id=item["id"], pcm_sha256=digest, signal=bool(np.any(audio)),
            duration=len(audio) / RATE, expected=dict(text=expected, phones=phones(expected)),
            primary=dict(text=primary_chars, phones=phones(primary_chars), model="paraformer:" + PRIMARY_SHA,
                         unprompted=True),
            secondary=secondary_audio(audio, secondary, converter, secondary_id), mfa=bounds,
            reviewed=item.get("reviewed", False), truth=item.get("truth", "unknown")))
        if i % 25 == 0:
            print(f"Decoded {i}/{len(source_rows)}", flush=True)
    result = run_gate(evidence)
    result["diagnostics"] = diagnostic_summary(evidence, result["decisions"])
    result["model_hashes"] = dict(paraformer=PRIMARY_SHA, paraformer_tokens=PRIMARY_TOKENS_SHA, **hashes)
    result["dataset"] = "OMPAL-frozen-600" if args.ompal else "independently-reviewed-manifest"
    result["limits"] = ["Token emissions are not syllable boundaries.",
        "Unreviewed OMPAL coverage is not lexical correctness.",
        "No tone grade; no production integration.",
        "No edited controls unless separate reviewed recordings and fresh alignments are supplied."]
    args.output.mkdir(parents=True, exist_ok=False)
    (args.output / "paired-summary.json").write_text(json.dumps(result, indent=2, ensure_ascii=False))
    # No audio or transcript is exported; retain identifiers and decisions only.
    print(json.dumps(result["summary"], indent=2))
    print("DIAGNOSTICS " + json.dumps(result["diagnostics"], ensure_ascii=False))
    print("MODEL_FINGERPRINTS " + json.dumps(result["model_hashes"], sort_keys=True))


if __name__ == "__main__":
    main()
