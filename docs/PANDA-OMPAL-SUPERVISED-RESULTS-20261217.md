# Supervised Panda Tone results — 17 December 2026

Research only. [Run 50013289925](https://github.com/trommelschlager-ai/chinese-coach-pwa/actions/runs/50013289925) succeeded. Selected 450 recordings, prepared 446; 3,836 unanimous labels (3,687 correct, 149 incorrect). Train: 8 speakers, 286 selected recordings, 2,432 labels, 113 errors; 851 feature vectors, 44 usable errors. Test: 4 disjoint speakers, 164 selected recordings, 1,404 labels, 36 errors; 573 vectors, 15 usable errors. Historical overlap not audited. Contextual target and MFA boundaries provisional.

On the same eligible test subset (573 labels, 15 errors): tone-only AUC .5302, AP .0286; acoustic/context AUC .7606, AP .1277; positive prevalence 15/573=.02618. Better discrimination, not grading accuracy. Fixed thresholds:
| score | true corrections | false corrections | precision | full-label recall |
|---|---:|---:|---:|---:|
| .5 | 10 | 96 | 9.43% | 27.78% |
| .8 | 6 | 29 | 17.14% | 16.67% |
| .9 | 3 | 9 | 25.00% | 8.33% |
| .95 | 0 | 7 | 0% | 0% |

Scores are not calibrated probabilities. Test outcomes are now observed and must not be treated as fresh validation for subsequent changes. Hard recall ceiling before classification: train 44/113=38.94%; test 15/36=41.67%. No threshold can satisfy the proposed 80% full-label recall target with current feature eligibility, even with perfect predictions. Correction policy remains disabled.

New commits add aggregate exclusion audit (target, alignment, nucleus, pitch frames/span/bins/jumps), and wire existing training-only leave-one-speaker-out threshold selection into CI. These do not change features, classifier or production. 7 synthetic calibration assertions are in script; actual CI execution not confirmed as of this report. If training coverage remains identical, selector must return no threshold; abstention is not correct pronunciation. Next priority: independently reviewed expected tone and boundary data, improve coverage only on development speakers, then evaluate on newly reserved speakers. No deployment, production v612 unchanged.
