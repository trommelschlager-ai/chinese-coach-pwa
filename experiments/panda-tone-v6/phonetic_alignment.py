"""Run Mandarin MFA boundaries through the frozen, ungraded V6 comparison."""
import argparse
from concurrent.futures import ProcessPoolExecutor
import json
import os
from pathlib import Path
import re
import shutil
import subprocess

from opencc import OpenCC
from praatio import textgrid

from benchmark import (OMPAL, decode, measure, measurement_worker, ompal_selection,
                       recording_path, speaker, tokens_for, verify_revision, write_csv)


def stage_clip(audio, folder, clip, prompt):
    folder.mkdir(parents=True, exist_ok=True)
    (folder / f"{clip}.lab").write_text(" ".join(prompt) + "\n", encoding="utf-8")
    shutil.copyfile(audio, folder / f"{clip}.wav")


def normalize(tokens, converter):
    # Preserve the one-character-to-one-syllable mapping through normalization.
    converted = list(converter.convert("".join(tokens)))
    if len(converted) != len(tokens):
        raise ValueError("Normalization changed the expected syllable count")
    return converted


def prepare(ompal, ldc, corpus, model_dictionary):
    if corpus.exists():
        raise ValueError("Use a fresh corpus directory to avoid stale alignments")
    verify_revision(ompal, OMPAL)
    native, learners, chosen = ompal_selection(ompal)
    converter = OpenCC("t2s")
    vocabulary = {line.split(maxsplit=1)[0] for line in model_dictionary.read_text(encoding="utf-8-sig").splitlines()
                  if line.strip()}
    manifest = {}
    for clip in chosen:
        reference, ref_tokens = native[learners[clip]["text"]]
        tokens = tokens_for(learners[clip])
        manifest[clip] = {"speaker": speaker(clip), "tokens": tokens, "reference": reference}
        manifest[reference] = {"speaker": speaker(reference), "tokens": ref_tokens}
    if ldc:
        tokens = list("".join((ldc / "LDC2015S05.txt").read_text().split()))
        manifest["LDC2015S05"] = {"speaker": "ldc", "tokens": tokens}
    for clip, entry in manifest.items():
        prompt = normalize(entry["tokens"], converter)
        entry["prompt"] = prompt
        missing = sorted(set(prompt) - vocabulary)
        if missing:
            entry["oov"] = missing
            continue
        audio = (ldc / "LDC2015S05.wav") if clip == "LDC2015S05" else recording_path(ompal, clip)
        stage_clip(audio, corpus / entry["speaker"], clip, prompt)
    (corpus / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False), encoding="utf-8")


def load_intervals(path, entry):
    if entry.get("oov") or not path.is_file():
        return []
    grid = textgrid.openTextgrid(str(path), includeEmptyIntervals=False)
    tier = grid.getTier("words")
    output = [segment for segment in tier.entries if segment.label not in ("", "sil", "sp")]
    if [segment.label for segment in output] != entry["prompt"]:
        return []
    return [dict(token=token, start=part.start, end=part.end)
            for token, part in zip(entry["tokens"], output)]


def clip_intervals(alignment, manifest, clip):
    entry = manifest[clip]
    return load_intervals(alignment / entry["speaker"] / f"{clip}.TextGrid", entry)


def measure_batch(ompal, alignment, manifest, learners, clips):
    recording_rows, syllable_rows = [], []
    references = set()
    with measurement_worker() as node:
        for clip in clips:
            entry = manifest[clip]
            ref = entry["reference"]
            if ref not in references:
                raw, _ = decode(recording_path(ompal, ref))
                measure(node, ref, manifest[ref]["tokens"], raw, retain=True,
                        intervals=clip_intervals(alignment, manifest, ref))
                references.add(ref)
            raw, _ = decode(recording_path(ompal, clip))
            result = measure(node, clip, entry["tokens"], raw, reference=ref,
                             intervals=clip_intervals(alignment, manifest, clip))
            recording_rows.append(dict(clip=clip, speaker=entry["speaker"], status=result["status"],
                                       comparison=result["comparison"]["status"]))
            compared = result["comparison"]["syllables"]
            for index, word in enumerate(learners[clip]["words"]):
                segment = compared[index] if compared else {}
                syllable_rows.append(dict(clip=clip, index=index, tone=word["tone"],
                                          distance=segment.get("distanceSemitones")))
    print(f"OMPAL phonetic batch complete ({len(clips)} recordings)", flush=True)
    return recording_rows, syllable_rows


def evaluate(ompal, ldc, corpus, alignment, output, workers):
    verify_revision(ompal, OMPAL)
    manifest = json.loads((corpus / "manifest.json").read_text())
    _, learners, chosen = ompal_selection(ompal)
    if {clip for clip, row in manifest.items() if "reference" in row} != set(chosen):
        raise ValueError("Corpus manifest does not match the frozen OMPAL selection")
    stride = (len(chosen) + workers - 1) // workers
    with ProcessPoolExecutor(max_workers=workers) as pool:
        tasks = [pool.submit(measure_batch, ompal, alignment, manifest, learners, chosen[i:i + stride])
                 for i in range(0, len(chosen), stride)]
        batches = [task.result() for task in tasks]
    write_csv(output / "phonetic-recordings.csv", [row for batch in batches for row in batch[0]])
    write_csv(output / "phonetic-syllables.csv", [row for batch in batches for row in batch[1]])

    if ldc:
        clip = "LDC2015S05"
        intervals = clip_intervals(alignment, manifest, clip)
        labels = [line.split() for line in (ldc / f"{clip}.phons.txt").read_text().splitlines()]
        expected_ends = [float(end) for _, end, label in labels if re.search(r"[0-4]$", label)]
        if len(intervals) != len(expected_ends):
            raise ValueError("LDC alignment does not match manual syllable count")
        write_csv(output / "phonetic-ldc.csv", [
            dict(after_index=i + 1, labeled=end, candidate=intervals[i]["end"])
            for i, end in enumerate(expected_ends[:-1])
        ])


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("ompal", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("dictionary", type=Path)
    parser.add_argument("acoustic_model", type=Path)
    parser.add_argument("--ldc-sample", type=Path)
    parser.add_argument("--mfa", default="mfa")
    parser.add_argument("--workers", type=int, default=4)
    args = parser.parse_args()
    if args.workers < 1:
        parser.error("--workers must be positive")
    args.output.mkdir(parents=True, exist_ok=True)
    corpus = args.output / "corpus"
    alignments = args.output / "grids"
    prepare(args.ompal, args.ldc_sample, corpus, args.dictionary)
    mfa_env = {key: value for key, value in os.environ.items() if key not in ("PYTHONPATH", "PYTHONHOME")}
    subprocess.run([args.mfa, "align", str(corpus), str(args.dictionary), str(args.acoustic_model),
                    str(alignments), "--no_tokenization", "--clean", "--num_jobs", str(args.workers)], check=True, env=mfa_env)
    evaluate(args.ompal, args.ldc_sample, corpus, alignments, args.output, args.workers)


if __name__ == "__main__":
    main()
