# iFLYTEK native36 — 2026-12-09

Research only. Run [48195742784](https://github.com/trommelschlager-ai/chinese-coach-pwa/actions/runs/48195742784), artifact [16233358013](https://github.com/trommelschlager-ai/chinese-coach-pwa/actions/runs/48195742784/artifacts/16233358013). Source: native36.json and native36-summary.json, inspected in full. All 36 sessions completed. No additional live requests in this analysis.

## Isolated tone controls

Rows are recorded characters, columns are prompted tones 1–4. Scores are prompted tone scores, not independently predicted labels.

| Recording | T1 | T2 | T3 | T4 |
|---|---:|---:|---:|---:|
| 妈 | 100 | 0 | 0 | 0 |
| 麻 | 0 | 100 | 0 | 0 |
| 马 | 0 | 0 | 100 | 0 |
| 骂 | 0 | 0 | 0 | 100 |

4/4 unique correct-prompt maxima; 12/12 wrong-prompt combinations scored zero. These are four fixed clips, not 16 independent recordings. T1 speaker differs from other controls. Old Street shi matrix had 0/4 unique matches; these are different recordings and syllables, so not a controlled accuracy improvement.

## Owner-authorized November 7 sentence clips

| Text | Tone score | Total score (first run) | Nonzero phone flags (first run) |
|---|---:|---:|---|
| 我是学生 | 100 | 94.88 | none |
| 今天下雨 | 100 | 93.43 | none |
| 今天几月几号 | 100 | 91.56 | none |
| 今天天气怎么样 | 100 | 74.80 | 今 j: 1 |
| 今天很冷 | 100 | 88.14 | none |
| 今天星期五 | 80 | 51.45 | 星 x: 1; 期 i: 2; 五 u: 1 |
| 今天是星期五 | 100 | 74.90 | 五 u: 1 |
| 他是老师 | 100 | 94.83 | none |
| 你是老师吗 | 100 | 78.94 | 吗 a: 1 |
| 冬天很冷 | 100 | 90.20 | none |

Mean sentence tone score 98/100, no rejected sentences in 20 submissions. Full normalized node arrays identical for all 10 repeat pairs. The 期 phone flag needs human listening; do not automatically correct the source recording. No independent syllable-level human labels exist for these test sentences. Flags and total scores are vendor evidence, not ground truth.

## Elapsed seconds

- 16 isolated comparisons: mean 2.223, median 2.237, range 2.009–2.510.
- 10 initial sentences: mean 3.706, median 3.725, range 2.950–4.611.
- 10 repeats: mean 3.585, median 3.380, range 2.998–4.374.

Timing includes paced audio transmission from the runner, not actual post-speech mobile latency.

## Release decision

Research gate passed on this four-clip matrix only. No production grading or audio replacement authorized by this result. Next compare ISE and local V6/V7/V7.1 using the identical audio hashes and reviewed syllable labels, including independently recorded learner errors, tone sandhi and neutral tone. Measure false accepts/rejects and abstention. Wrong-prompt controls are not a substitute for held-out learner errors. Keep batch of 203 clips gated until reviewed, and do not spend additional requests to repeat identical evidence. ISE is prompted assessment, not free-form ASR. No OpenAI API or production changes.
