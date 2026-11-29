# Dual-Praat regression, 2026-11-28

Local reproduction from original Panda_Tone_Validator_v02_report.html embedded audio, decoded with ffmpeg. Five recordings: first source speaker provenance unverified, four LuvVoice synthetic speed variants. No source audio, individual pitch values or personal data committed. Executed existing tools/panda_validator/praat_export.py with Praat AC and CC at 10 ms step, 70–550 Hz. Synthetic 180 Hz self-test passed (96 paired frames), silence and overlapping interval rejection passed. Reused report's expected-order intervals as candidates, not verified syllable boundaries.

| Group | Segments | Old usable/uncertain/insufficient | New usable/uncertain/insufficient | Same status | Frames | Paired voiced frames |
|---|---:|---|---|---:|---:|---:|
| Original | 8 | 6/1/1 | 6/2/0 | 5 | 903 | 139 |
| LuvVoice 0% | 4 | 3/1/0 | 3/1/0 | 4 | 498 | 90 |
| LuvVoice -10% | 4 | 3/1/0 | 3/1/0 | 4 | 551 | 110 |
| LuvVoice -20% | 4 | 4/0/0 | 4/0/0 | 4 | 618 | 128 |
| LuvVoice -30% | 4 | 4/0/0 | 4/0/0 | 4 | 697 | 146 |
| Total | 24 | 20/3/1 | 20/4/0 | 21 | 3267 | 613 |

Three changed statuses are all in original recording. Investigate time grid, pitch estimator settings and decoding before treating the exporter as numerically interchangeable with v0.2. These are signal quality statuses, not tone correctness, and 16 candidate intervals are phrase-level rather than syllable-level. No grade or learner progress allowed. OMPAL direct binary download into local environment failed; MFA not installed; no externally aligned Chinese learner validation yet. Production and approved design untouched.
