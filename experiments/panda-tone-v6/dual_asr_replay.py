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


def token_anchors(raw_tokens, timestamps, chars, normalize):
    """Remove only the documented leading SentencePiece word marker.
    Multi-character pieces have no individual character anchor."""
    if len(raw_tokens) != len(timestamps) or not raw_tokens:
        return [], "token-timestamp-count"
    if not all(math.isfinite(t) for t in timestamps) or any(
            a >= b for a,b in zip(timestamps,timestamps[1:])):
        return [], "invalid-timestamps"
    pieces = [normalize(t.removeprefix("▁")) for t in raw_tokens]
    if "".join(pieces) != "".join(chars):
        return [], "piece-text-disagreement"
    anchors = []
    for piece,t in zip(pieces,timestamps):
        if len(piece) == 1:
            anchors.append(t)
        elif piece:
            anchors.extend([None] * len(piece))
    return anchors, "mapped"


def unique_exact_map(expected, observed):
    """Only exact matches present in EVERY minimum-edit alignment.
    No positional assumption after insertions or deletions."""
    n,m = len(expected),len(observed)
    if n > 128 or m > 128:
        return {}
    f = [[0]*(m+1) for _ in range(n+1)]
    b = [[0]*(m+1) for _ in range(n+1)]
    for i in range(n+1):
        f[i][0] = i
        b[i][m] = n-i
    for j in range(m+1):
        f[0][j] = j
        b[n][j] = m-j
    for i in range(1,n+1):
        for j in range(1,m+1):
            f[i][j] = min(f[i-1][j]+1,f[i][j-1]+1,
                          f[i-1][j-1]+(expected[i-1]!=observed[j-1]))
    for i in range(n-1,-1,-1):
        for j in range(m-1,-1,-1):
            b[i][j] = min(b[i+1][j]+1,b[i][j+1]+1,
                          b[i+1][j+1]+(expected[i]!=observed[j]))
    cost = f[n][m]
    out = {}
    for i in range(n):
        possibilities = set()
        for j in range(m+1):
            if f[i][j]+1+b[i+1][j] == cost:
                possibilities.add(None)
            if j < m and f[i][j]+(expected[i]!=observed[j])+b[i+1][j+1] == cost:
                possibilities.add(j if expected[i]==observed[j] else None)
        if len(possibilities)==1 and None not in possibilities:
            out[i] = next(iter(possibilities))
    return out


def partial_candidates(row):
    """Research only: locally corroborated exact syllable candidates, not grades."""
    expected = row["expected"]["text"]
    p,s = row["primary"]["text"],row["secondary"]["text"]
    bounds = row["mfa"]
    anchors = row["secondary"].get("pieceAnchors",[])
    n=len(expected)
    if not row["signal"] or not n or len(bounds)!=n or len(anchors)!=len(s):
        return []
    if not all(len(c)==1 and "\u3400" <= c <= "\u9fff" for c in expected):
        return []
    if not math.isfinite(row["duration"]) or row["duration"]<=0:
        return []
    for i,x in enumerate(bounds):
        if (x["token"]!=expected[i] or not math.isfinite(x["start"]) or
            not math.isfinite(x["end"]) or not 0<=x["start"]<x["end"]<=row["duration"]
            or (i and x["start"]<bounds[i-1]["end"])):
            return []
    pm,sm=unique_exact_map(expected,p),unique_exact_map(expected,s)
    # Require a matching local neighborhood in both transcripts. At a sentence
    # edge require the corresponding edge in both ASR outputs as well.
    def local(mapping, observed, i):
        if i not in mapping:
            return False
        j=mapping[i]
        if (i==0 and j!=0) or (i==n-1 and j!=len(observed)-1):
            return False
        return all(mapping.get(k)==j+k-i for k in range(max(0,i-1),min(n,i+2)))
    out=[]
    for i in range(n):
        if not local(pm,p,i) or not local(sm,s,i):
            continue
        t=anchors[sm[i]]
        if t is not None and math.isfinite(t) and bounds[i]["start"]<=t<bounds[i]["end"]:
            out.append(i)
    return out


def partial_selftest():
    checks=[
        (unique_exact_map(list("你好"),list("你好")),{0:0,1:1}),
        (unique_exact_map(list("你好"),list("你你 好".replace(" ",""))),{1:2}),
        (unique_exact_map(list("妈妈好"),list("妈好")),{2:1}),
        (unique_exact_map(list("我学中文"),list("我中文")),{0:0,2:1,3:2}),
        (unique_exact_map(list("你好"),list("你去")),{0:0}),
        (token_anchors(["▁你","好"],[.1,.2],list("你好"),lambda x:x),([.1,.2],"mapped")),
        (token_anchors(["▁你好"],[.1],list("你好"),lambda x:x),([None,None],"mapped")),
        (token_anchors(["▁你","去"],[.1,.2],list("你好"),lambda x:x),([],"piece-text-disagreement")),
        (token_anchors(["你","好"],[.2,.1],list("你好"),lambda x:x),([],"invalid-timestamps")),
        (token_anchors(["你","好"],[.1],list("你好"),lambda x:x),([],"token-timestamp-count")),
    ]
    text=list("我每天学中文")
    r=dict(signal=True,duration=6,expected=dict(text=text),primary=dict(text=text),
           secondary=dict(text=text,pieceAnchors=[i+.2 for i in range(6)]),
           mfa=[dict(token=c,start=i,end=i+1) for i,c in enumerate(text)])
    checks += [(partial_candidates(r),list(range(6))),
               (partial_candidates(dict(r,primary=dict(text=list("我每年学中文")))),[0,4,5]),
               (partial_candidates(dict(r,secondary=dict(text=text,pieceAnchors=[.2,1.2,None,3.2,4.2,5.2]))),[0,1,3,4,5]),
               (partial_candidates(dict(r,signal=False)),[])]
    for i,(actual,wanted) in enumerate(checks):
        if actual!=wanted:
            raise AssertionError((i,actual,wanted))
    return len(checks)


def token_format_probe(raw, chars, normalize):
    # Diagnostic variants only: never assign timestamps to decoded bytes.
    import re
    from collections import Counter
    joined = "".join(raw)
    variants = {"literal": joined, "spm_space": joined.replace("▁"," ")}
    # Standard GPT-2 byte-to-Unicode reverse mapping; only consider a full,
    # strict UTF-8 decode, never guess or replace undecodable bytes.
    visible = list(range(33,127))+list(range(161,173))+list(range(174,256))
    encoded = visible[:]
    extra=0
    for b in range(256):
        if b not in visible:
            visible.append(b)
            encoded.append(256+extra)
            extra+=1
    rev = dict(zip(map(chr,encoded),visible))
    try:
        variants["byte_unicode_utf8"]=bytes(rev[x] for x in joined).decode("utf-8")
    except (KeyError,UnicodeError):
        pass
    if re.search(r"<0x[0-9A-Fa-f]{2}>",joined):
        try:
            pieces=re.split(r"(<0x[0-9A-Fa-f]{2}>)",joined)
            data=b"".join(bytes([int(x[3:5],16)]) if re.fullmatch(r"<0x[0-9A-Fa-f]{2}>",x)
                          else x.encode("utf-8") for x in pieces)
            variants["hex_fallback_utf8"]=data.decode("utf-8").replace("▁"," ")
        except UnicodeError:
            pass
    target="".join(chars)
    return dict(matches=[k for k,v in variants.items() if normalize(v)==target],
                shape=dict(Counter("han" if len(t)==1 and "\u3400"<=t<="\u9fff"
                         else "spm_prefixed" if t.startswith("▁")
                         else "hex_byte" if re.fullmatch(r"<0x[0-9A-Fa-f]{2}>",t)
                         else "ascii" if t.isascii() else "other" for t in raw)),
                replacement_character=sum("\ufffd" in t for t in raw),
                total_tokens=len(raw))


def crop_candidates(row, audio, primary, secondary, converter):
    """Text-local candidates corroborated by isolated, unprompted audio.
    MFA provides proposed intervals, not actual boundary truth.
    Cropped ASR can hallucinate; this is not an approved acceptance gate."""
    expected=row["expected"]["text"]
    p,s=row["primary"]["text"],row["secondary"]["text"]
    bounds=row["mfa"]
    n=len(expected)
    if not row["signal"] or not n or len(bounds)!=n or n>128:
        return dict(text_local=[],crop_both=[],crop_counts={"invalid_alignment":1})
    if not all(len(x)==1 and "\u3400"<=x<="\u9fff" for x in expected):
        return dict(text_local=[],crop_both=[],crop_counts={"unsupported":1})
    for i,x in enumerate(bounds):
        if (x["token"]!=expected[i] or not math.isfinite(x["start"]) or
            not math.isfinite(x["end"]) or not 0<=x["start"]<x["end"]<=row["duration"]
            or (i and x["start"]<bounds[i-1]["end"])):
            return dict(text_local=[],crop_both=[],crop_counts={"invalid_alignment":1})
    pm,sm=unique_exact_map(expected,p),unique_exact_map(expected,s)
    def local(mapping, observed, i):
        if i not in mapping:
            return False
        j=mapping[i]
        if (i==0 and j!=0) or (i==n-1 and j!=len(observed)-1):
            return False
        return all(mapping.get(k)==j+k-i for k in range(max(0,i-1),min(n,i+2)))
    local_positions=[i for i in range(n) if local(pm,p,i) and local(sm,s,i)]
    accepted=[]
    counts=Counter()
    for i in local_positions:
        x=bounds[i]
        a,b=round(x["start"]*RATE),round(x["end"]*RATE)
        segment=audio[a:b]
        # Fixed exploratory limits, no adaptive padding or target supplied.
        if len(segment)<round(.09*RATE) or len(segment)>round(1.5*RATE) or not np.any(segment):
            counts["duration_or_silence"]+=1
            continue
        pa=normalize_transcript(recognize_audio(segment,primary),converter)
        sa=normalize_transcript(recognize_audio(segment,secondary),converter)
        match_p=pa==expected[i]
        match_s=sa==expected[i]
        counts["both" if match_p and match_s else "primary_only" if match_p else
               "secondary_only" if match_s else "neither"]+=1
        if match_p and match_s:
            accepted.append(i)
    return dict(text_local=local_positions,crop_both=accepted,crop_counts=dict(counts))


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
    piece_anchors, piece_reason = token_anchors(raw_tokens, timestamps, chars, lambda t: normalize_transcript(t, converter))
    diagnostics = dict(format_probe=token_format_probe(raw_tokens, chars, lambda t: normalize_transcript(t, converter)),
        piece_reason=piece_reason, singleton_anchors=sum(t is not None for t in piece_anchors),
        timing_reason=reason, raw_token_count=len(raw_tokens),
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
                diagnostics=diagnostics, pieceAnchors=piece_anchors)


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


def partial_summary(rows):
    by_clip = []
    causes = Counter()
    total = baseline = candidate = recovered = removed = 0
    for row in rows:
        n = len(row["expected"]["text"])
        selected = partial_candidates(row)
        exact = bool(row["signal"] and n and row["primary"]["text"]==row["expected"]["text"])
        total += n
        baseline += n if exact else 0
        candidate += len(selected)
        recovered += len(selected) if not exact else 0
        removed += n-len(selected) if exact else 0
        d = row["secondary"].get("diagnostics",{})
        causes[d.get("piece_reason","unavailable")] += 1
        by_clip.append(dict(id=row["id"], total=n, baseline_exact=exact,
                            candidate_indices=selected, singleton_anchors=d.get("singleton_anchors",0)))
    return dict(self_tests=partial_selftest(), recordings=len(rows),
                recordings_with_candidates=sum(bool(x["candidate_indices"]) for x in by_clip),
                expected_positions=total, baseline_text_gate_positions=baseline,
                locally_corroborated_positions=candidate, recovered_positions=recovered,
                removed_positions=removed, piece_mapping=dict(causes),
                singleton_anchors=sum(x["singleton_anchors"] for x in by_clip),
                warning="Candidate positions, not scored tones; no ground truth of lexical adherence or manual timing.",
                by_clip=by_clip)


def crop_summary(rows):
    by_clip=[]
    counts=Counter()
    formats=Counter()
    shapes=Counter()
    for row in rows:
        d=row["secondary"].get("diagnostics",{}).get("format_probe",{})
        formats.update(d.get("matches",[]) or ["none"])
        shapes.update(d.get("shape",{}))
        crop=row["crop"]
        counts.update(crop["crop_counts"])
        exact=bool(row["signal"] and row["expected"]["text"] and
                   row["primary"]["text"]==row["expected"]["text"])
        by_clip.append(dict(id=row["id"],total=len(row["expected"]["text"]),baseline_exact=exact,
                            text_local=crop["text_local"],crop_both=crop["crop_both"]))
    def stats(key):
        return dict(positions=sum(len(x[key]) for x in by_clip),
                    recordings=sum(bool(x[key]) for x in by_clip),
                    recovered=sum(len(x[key]) for x in by_clip if not x["baseline_exact"]),
                    lost=sum(x["total"]-len(x[key]) for x in by_clip if x["baseline_exact"]))
    return dict(recordings=len(rows),token_format_matches=dict(formats),raw_token_shapes=dict(shapes),
                text_local=stats("text_local"),crop_both=stats("crop_both"),
                crop_reasons=dict(counts),
                warning="Unreviewed research candidates only. Cropped recognizers share failure modes. No tone grade or true boundary accuracy.",
                by_clip=by_clip)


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
    observed_previous = {"decoder":"110dc19143f0731ce0f64513e524d7d8f729e37107e1392da790f66d6c936a0b", "encoder":"144f2b5514820caaf1effd6596a579dbb12a03fdf9a7c40026b4301b210eb0e7", "joiner":"7079ff210a5060a427f912d27efc2b0ad778ccce640ba4c5656e40668f6aa0b6", "secondary_tokens":"2d5d6245197582cea396b23fa29d592705be31bac9a97bb74a8d1bca3ca6a0e0"}
    if hashes != observed_previous:
        raise ValueError("Zipformer differs from previous observed model fingerprints")
    print("PARTIAL_SELF_TESTS", partial_selftest(), flush=True)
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
        evidence[-1]["crop"] = crop_candidates(evidence[-1], audio, primary, secondary, converter)
        if i % 25 == 0:
            print(f"Decoded {i}/{len(source_rows)}", flush=True)
    result = run_gate(evidence)
    result["diagnostics"] = diagnostic_summary(evidence, result["decisions"])
    result["partial"] = partial_summary(evidence)
    result["crop_experiment"] = crop_summary(evidence)
    print("CROP_EXPERIMENT " + json.dumps({k:v for k,v in result["crop_experiment"].items() if k!="by_clip"}, ensure_ascii=False), flush=True)
    print("PARTIAL " + json.dumps({k:v for k,v in result["partial"].items() if k!="by_clip"}, ensure_ascii=False), flush=True)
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
