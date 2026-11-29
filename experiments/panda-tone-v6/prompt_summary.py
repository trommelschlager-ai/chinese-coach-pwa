"""Measure how prompt verification changes coverage without changing F0."""
import argparse
from collections import Counter
import json
from pathlib import Path

from phonetic_summary import statistics, syllable_metrics
from report import read_rows


def summarize(phonetic, verification):
    learner_rows = read_rows(verification, "learner-verification.csv")
    labels = {row["clip"]: row["status"] for row in learner_rows}
    baseline = syllable_metrics(phonetic, "phonetic-syllables.csv")
    if len(labels) != len(learner_rows) or {clip for clip, _ in baseline} != labels.keys():
        raise ValueError("Verification must cover the same unique learner recordings")
    verified = [dict(row, distance="") if labels[clip] != "match" else row
                for (clip, _), row in baseline.items()]

    controls = read_rows(verification, "native-controls.csv")
    source_matches = {row["clip"] for row in controls if row["kind"] == "unedited" and row["status"] == "match"}
    all_sources = {}
    matched_sources = {}
    for kind in ("unedited", "omitted", "repeated", "substituted"):
        row_set = [row for row in controls if row["kind"] == kind]
        all_sources[kind] = dict(Counter(row["status"] for row in row_set))
        matched_sources[kind] = dict(Counter(row["status"] for row in row_set if row["clip"] in source_matches))

    return {
        "learner_recordings": dict(Counter(labels.values())),
        "tone_coverage": {"before": statistics(baseline.values()), "after": statistics(verified)},
        "controls": {"all_sources": all_sources, "sources_with_matching_unedited_audio": matched_sources},
        "ldc": read_rows(verification, "ldc-verification.csv")
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("phonetic", type=Path)
    parser.add_argument("verification", type=Path)
    args = parser.parse_args()
    print(json.dumps(summarize(args.phonetic, args.verification), ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
