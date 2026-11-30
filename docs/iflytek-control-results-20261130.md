# iFLYTEK control matrix, 2026-11-30

Run: https://github.com/trommelschlager-ai/chinese-coach-pwa/actions/runs/46431176798
Commit: 6f15357f389c9875a13b66a3976bf84461fa99f3
Artifact: 15385058726 (expires 2026-12-07).
Inventory verified: 203 clips, 11 original sources. Authentication succeeded after owner updated APISecret. All 16 assessment responses received. Gate failed; batch not run.

Rows are audio filename / intended tone; columns are prompted tone. Values are iFLYTEK read_syllable tone_score, not probabilities.
| File / intended | 1 | 2 | 3 | 4 |
|---|---:|---:|---:|---:|
| 15.mp3 诗 1 | 0 | 0 | 100 | 0 |
| 16.mp3 十 2 | 0 | 0 | 100 | 0 |
| 17.mp3 始 3 | 0 | 0 | 0 | 100 |
| 18.mp3 是 4 | 0 | 0 | 100 | 0 |

0/4 matched prompts highest. All four have a unique highest alternative. No rejected flags in normalized results. Vowel phone flags perr_msg=2 for score zero and 0 for score 100. Do not interpret mono_tone/symbol as an independently predicted tone: they follow the prompt. These are four project reference clips with intended labels, not independently verified human gold labels. Cannot distinguish poor TTS/reference mapping from evaluator behavior on this sample alone.

Next: independent human/native reference control matrix, acoustic F0 with Praat, compare exact hashes and alignment across local V6/V7/V7.1, review original source and segment mapping. Do not replace audio or enable learner grading. Do not run full batch before control gate is resolved.
