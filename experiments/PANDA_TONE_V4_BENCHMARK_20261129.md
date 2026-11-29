# Panda Tone V4 — harmonic tracking experiment, 2026-11-29

Status: experimental only. Do not connect this module to the published lesson.
Baseline: Premium integration commit 7d35b9a3f2754fb52f5a2d44d525acb146dfe3cd.
Candidate: experiments/panda-pitch-v4-harmonic.mjs.

Local evaluation: three excerpts of one screen recording and four separate word MP3s (我、叫、名字、住). Private source audio is not included in this branch. These are seven excerpts, not seven independent speakers or a held-out corpus. The screen recording cannot establish who spoke or the exact lexical tones. No pronunciation score is authorized by these results.

Reference: Praat AC and CC, 65–550 Hz, 10 ms hop. A frame was eligible when both reference methods reported voiced F0, agreed within one semitone and were time-matched within 5.1 ms. Candidate frames are nearest time match within 5.1 ms. Match within one semitone is an acoustic metric only. Gross discrepancy >6 semitones.

| Metric | V3 | V4 multiband + continuity |
| --- | ---: | ---: |
| Eligible reference frames | 192 | 192 |
| Matched frames | 165 | 190 |
| Within one semitone | 149 | 167 |
| Gross discrepancies | 15 | 18 |
| Problem excerpt: matched frames | 16 | 17 |
| Problem excerpt: within one semitone | 5 | 15 |
| Problem excerpt: gross discrepancies | 11 | 2 |

The candidate substantially improves one harmonic-error excerpt (around 7.43 s in the screen recording, V3 ~483 Hz vs Praat ~162 Hz, V4 near 160 Hz). However overall gross errors increased, notably for the word 我. Do not promote the experiment. No syllable segmentation or tone-grade classifier has been validated.

Next acceptance gate: use independently labeled Mandarin audio with varied speakers and intentionally wrong tones; evaluate harmonic ambiguity, voiced coverage, syllable alignment, and actual tone correctness separately. Keep unreliable regions ungraded. Target at least 100 utterances, with a separate held-out set. Compare against Praat and human labels, not idealized textbook pitch curves alone. No automatic scoring until the gate passes.
