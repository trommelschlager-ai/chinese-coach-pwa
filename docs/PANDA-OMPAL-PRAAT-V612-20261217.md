# OMPAL v612: independent Praat comparison — 2026-12-17

Research only. No merge, deployment, or automatic grading. Runs [50006922830](https://github.com/trommelschlager-ai/chinese-coach-pwa/actions/runs/50006922830) and [50007307260](https://github.com/trommelschlager-ai/chinese-coach-pwa/actions/runs/50007307260) succeeded; the original Panda matrix reproduced exactly.

404 expert labels: 339 correct and 65 incorrect. 47/48 recordings processed and automatically aligned. Exclusion categories: 140 polyphonic (114 correct / 26 incorrect), 80 variable or neutral (77/3), 12 third-tone sandhi (8/4), 12 transcript mismatch (11/1). 160 provisional eligible targets (129/31). Among eligible targets Panda/MFA abstained on 76 incomplete contours and 24 classifier decisions. These counts sum to 404 with 60 decisions.

| Method | True errors detected | False rejection | False acceptance | Decisions | Accuracy among decisions |
|---|---:|---:|---:|---:|---:|
| Panda / MFA | 9/65 | 29/339 | 2/65 | 60 | 29/60 |
| Praat / MFA | 10/65 | 38/339 | 2/65 | 70 | 30/70 |
| Exact tone consensus | 8/65 | 28/339 | 2/65 | 53 | 23/53 |

Pitch comparison: 2654/2656 local frames matched a Praat frame within 8 ms; median absolute difference 0.03723 semitones, two octave disagreements. Praat generated 6193 frames in eligible intervals at a different hop, so this is not a coverage comparison at identical sampling. Agreement only on matched voiced frames and automatically aligned syllables does not prove F0 accuracy against manual ground truth. Replacing the pitch engine alone did not improve the correction policy. 28 expert-correct positions were called incorrect by both systems. No candidate qualifies for release.

Next: isolate vowel-nucleus measurement and utterance-relative pitch register (centered contours discard relative pitch height). Same pilot may be used for exploratory development only; no generalization or improvements asserted until tested on a separate speaker fold with independently reviewed targets and boundaries. Preserve frozen comparator. Do not use MFA phone tone labels as acoustic ground truth, and do not convert abstentions to correct/incorrect.
