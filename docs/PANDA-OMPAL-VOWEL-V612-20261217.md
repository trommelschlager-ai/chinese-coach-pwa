# OMPAL vowel pilot — 2026-12-17

Research only; do not merge, deploy or grade. [Run 50008498064](https://github.com/trommelschlager-ai/chinese-coach-pwa/actions/runs/50008498064) completed; 47 recordings, 404 labels, 160 eligible provisional targets, 160 automatic nuclei, 159 register estimates.

| Method | Detected errors /65 | False rejection /339 | False acceptance /65 | Decisions /404 | Correct decisions |
|---|---:|---:|---:|---:|---:|
| Panda | 9 | 29 | 2 | 60 | 29 |
| Praat | 10 | 38 | 2 | 70 | 30 |
| Consensus | 8 | 28 | 2 | 53 | 23 |
| Panda vowel | 10 | 27 | 1 | 62 | 34 |
| Praat vowel | 13 | 36 | 3 | 85 | 46 |
| Praat vowel + register | 14 | 38 | 2 | 86 | 46 |

Panda vowel is exploratory and improves both error detection and false rejection on this reused pilot; still 27 false corrections versus 10 true corrections. Third tone: one of six eligible errors detected by Panda vowel; Praat register detected zero, with one false acceptance. No release candidate. Nucleus intervals and surface targets remain unreviewed.

Context recovery experiment (ee228d0b and 937e20d1): only restore previously excluded polyphonic tones 1, 2 or 4 when exact phrase dictionary evidence agrees with full sentence pinyin. Conflicting overlapping phrases, variable/neutral tones and third-tone sandhi remain excluded. No audio or expert votes used to choose contextual target. Aggregate separately recovered labels and outcomes, and assert original eligible predictions unchanged. Dictionary agreement is not independent expert verification, and the same pilot is development data. Python and JS cloud validation pending at commit time. Next evaluate on independent speaker fold, with independently reviewed contextual targets and boundaries. Production unchanged.
