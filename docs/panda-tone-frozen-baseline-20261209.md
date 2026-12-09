# Panda Tone — frozen evidence and baseline audit (2026-12-09)
Continuation of [handoff](PANDA-TONE-HANDOFF-20261209.md), not a new experiment or release.

## Permanent numerical archives
Both original Actions ZIPs were downloaded, inspected and archived byte-for-byte; each contains only segments.json and summary.json, no audio. 191 unique (id, index, char) keys in each, exact join.
- qa/panda-tone-frozen-20261209/panda-mfa-47614219007.zip (artifact 15972782450; SHA-256 897b81f0f9b6c97d499f14f3be88f79f63694e7cbfdfe612aa782533fec8bfc1)
- qa/panda-tone-frozen-20261209/panda-native-replay-48246179750.zip (artifact 16257057404; SHA-256 d5435eaccf4d5773ff4416326a840096dabd44d627f3b433d768e2be65d78eca)
Reproduce with Python 3 standard library: `python3 scripts/audit-panda-frozen-tones.py`. The optional argument is an archive directory, not a dataset to tune against.

## Old MFA-boundary classification baseline
This is a fresh tabulation of existing predictions, not a fresh acoustic classification or a V6/V7 comparison. Six synthetic joins, 24 control syllables; repeated clips are dependent.
| Expected control tone | Predicted 1 | 2 | 3 | 4 | No grade |
|---|---:|---:|---:|---:|---:|
| 1 | 6 | 0 | 0 | 0 | 0 |
| 2 | 0 | 5 | 0 | 0 | 0 |
| 3 | 0 | 4 | 3 | 0 | 0 |
| 4 | 0 | 0 | 0 | 6 | 0 |
20/24 match the control labels. Four third-to-second errors: 有, 冷, 很, 几. Two of these have >90% fixture coverage, so a boundary-only explanation is not established. Four dependent wrong-prompt accepts among 72 negative comparisons, four false rejects among 24 positive comparisons, zero abstentions; simulated from the categorical prediction, not the actual app's acceptance gate.

Natural phrases: 52 dictionary agreements, 37 disagreements, 78 excluded/no grade among 167 syllables. Among 89 classified, 52/89 agree with dictionary labels. No independent surface-tone annotations, therefore not an estimate of learner accuracy, false acceptance or false rejection. All eight dictionary neutral-tone labels were excluded. Do not treat dictionary labels for 一/不, third-tone sandhi or neutral tone as acoustic truth.

## Next gate
Use frozen native sources and paired controls to run the actual frozen candidate classifiers on identical audio with fixed known joins, MFA boundaries and energy boundaries; report changes and abstentions separately. Do not tune thresholds on these controls. For natural speech require contextual surface labels and independently annotated learner errors before any red error mark or automatic grade. Existing replay stored availability of contours, not predictions for each boundary variant; cannot infer classification sensitivity from it. No vendor requests, no new recording, no production changes. The original handoff remains the source of constraints.
