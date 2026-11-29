# Independent 128-utterance acoustic results (2026-11-29)

Source: GitHub Actions run 46264184468, evaluated commit a40099a953154ae7621f1c2f2315b8af2e9eeeba.
Artifact: 15311442071. Source corpus mirror pinned to 8477f953d4c2665d2e2d9db95f02da7d178da84a.
128 isolated syllable recordings, 32 per lexical tone, two speakers. Praat AC and CC agreement reference.

| Metric | V3 | V4 | V5 |
|---|---:|---:|---:|
| Eligible frames | 6642 | 6642 | 6642 |
| Matched | 5740 | 6205 | 6114 |
| Within 1 semitone | 5694 | 6169 | 6112 |
| Gross errors >6 semitones | 16 | 17 | 0 |
| No matching frames in recording | 5 | 0 | 0 |

V5 per-tone eligible/matched/within1/gross:
1: 1812/1693/1692/0
2: 1935/1863/1863/0
3: 1831/1634/1633/0
4: 1064/924/924/0

Preliminary acoustic gate: true. 92.05% coverage, 92.02% of eligible frames within 1 semitone. 99.967% of matched frames within 1 semitone.
Limitations: two speakers, correlated frames, clean isolated syllables; not an evaluation of lexical tone classification, incorrect learner speech, syllable alignment, or Android microphones. Previous difficult development clips still matter. Do not promote scoring. Next test: separate natural multi-syllable audio plus controlled noise/resampling stress test, no retuning.
