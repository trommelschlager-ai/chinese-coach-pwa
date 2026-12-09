#!/usr/bin/env python3
"""Read archived numerical results only; never run a classifier or vendor API."""
import collections
import hashlib
import json
from pathlib import Path
import sys
import zipfile

EXPECTED = {
    'panda-mfa-47614219007.zip': '897b81f0f9b6c97d499f14f3be88f79f63694e7cbfdfe612aa782533fec8bfc1',
    'panda-native-replay-48246179750.zip': 'd5435eaccf4d5773ff4416326a840096dabd44d627f3b433d768e2be65d78eca',
}

def load(root, name):
    p = root / name
    if hashlib.sha256(p.read_bytes()).hexdigest() != EXPECTED[name]:
        raise ValueError(f'Archive checksum mismatch: {name}')
    with zipfile.ZipFile(p) as z:
        if sorted(z.namelist()) != ['segments.json', 'summary.json']:
            raise ValueError('Unexpected archive members')
        return json.loads(z.read('segments.json'))

def keyed(rows):
    result = {(r['id'], r['index'], r['char']): r for r in rows}
    if len(result) != len(rows) or len(rows) != 191:
        raise ValueError('Duplicate or missing segment')
    return result

def summarize(rows, prompts=False):
    matrix = {str(t): {str(p): 0 for p in (1, 2, 3, 4, 5, 'none')} for t in range(1, 6)}
    for r in rows:
        p = r['predicted']
        if bool(r['excluded']) != (p is None):
            raise ValueError('Unexpected exclusion contract')
        matrix[str(r['expected'])][str(p) if p is not None else 'none'] += 1
    matches = sum(r['predicted'] == r['expected'] for r in rows)
    absent = sum(r['predicted'] is None for r in rows)
    result = dict(segments=len(rows), matches=matches, disagreements=len(rows)-matches-absent,
                  excluded_no_grade=absent, matrix=matrix)
    if prompts:
        counts = collections.Counter()
        for r in rows:
            for target in range(1, 5):
                correct = target == r['expected']
                if r['predicted'] is None:
                    counts['positive_abstain' if correct else 'negative_abstain'] += 1
                else:
                    accept = target == r['predicted']
                    counts[{(True, True): 'true_accept', (True, False): 'false_reject',
                            (False, True): 'false_accept', (False, False): 'true_reject'}[correct, accept]] += 1
        result['dependent_prompt_simulation'] = dict(sorted(counts.items()))
    return result

def main(root):
    mfa, replay = (keyed(load(root, n)) for n in EXPECTED)
    if mfa.keys() != replay.keys():
        raise ValueError('Archives do not describe the same segments')
    fixture = [r for k, r in mfa.items() if replay[k]['kind'] == 'fixture']
    natural = [r for k, r in mfa.items() if replay[k]['kind'] == 'natural']
    if (len(fixture), len(natural)) != (24, 167):
        raise ValueError('Unexpected corpus split')
    return {'scope': 'Archived MFA-boundary predictions, not a fresh Panda classifier test; natural labels are dictionary labels, prompt comparisons are dependent simulations.',
            'fixture': summarize(fixture, True), 'natural': summarize(natural),
            'fixture_mismatches': [{k: r[k] for k in ('id', 'index', 'char', 'expected', 'predicted', 'coverage', 'startErrorMs', 'endErrorMs')} for r in fixture if r['predicted'] != r['expected']],
            'boundary_grade_comparison': 'Unavailable: replay contains contour availability, not predictions for alternative boundaries.',
            'vendor_requests': 0}

if __name__ == '__main__':
    root = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parents[1] / 'qa' / 'panda-tone-frozen-20261209'
    print(json.dumps(main(root), ensure_ascii=False, indent=2))
