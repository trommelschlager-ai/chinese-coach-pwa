# Panda Tone paired contour recovery — 2026-12-01

## Scope and safeguards

Offline replay only. The 14 frozen recordings and their SHA-256 manifest were reused from the paired replay. No original audio, production grading code, accuracy threshold, or iFLYTEK endpoint was changed or called. The new Praat path emits research diagnostics only and does not produce learner grades.

## Run comparison

| Run | Commit | Contour evidence | Paired-grading outcome |
|---|---|---|---|
| #6, baseline | `7c876688354ad59491eb580708b7a91819597390` | V6 aligned-window probe returned `ok` for 4/14 clips; 10/14 had too few voiced points in the short aligned span. Full-recording Praat tracks existed for 10/14 controls, but the replay did not emit full/voiced candidate contours. | 12/66 V6-proxy rows graded; all 12 were false accepts among labeled native comparisons. V7 and V7.1 graded 0/66. |
| #7, paired replay with full/voiced probes | `4faaa436cbef2a6729285677b7709328d671975d` | Expanded full/voiced V6 candidate contours were available on 11/14 clips (10 native references and Street `17.mp3`). | Same paired outcome as #6: V6 proxy 12/66 graded, 12 false accepts; V7/V7.1 0/66 graded. |
| #8, Praat recovery rerun | `8b3d27010d7fc2a543929d020c37eede445fd0ee` | Praat autocorrelation recovered a diagnostic 5-bin contour on 12/14 clips. This includes Street `16.mp3` and `17.mp3`; native controls were recovered. | Paired outcome remained unchanged: V6 proxy 12/66 graded, all false accepts; V7/V7.1 0/66 graded. No scoring thresholds were relaxed. |
| #9, alternate-track sensitivity probe | `8324d95c73aa74a54fe723bfcb7b30d004360081` | Main 10 ms/60 Hz track remained 12/14; exploratory 5 ms/80 Hz track produced candidate bins on 14/14. | Paired outcome remained unchanged. The alternate track was retained as diagnostic-only because it produced suspicious trajectories on Street clips. |

The #8 report used 10 ms frames, 60–650 Hz, a longest voiced run with at most 30 ms gaps, at least 8 frames, at least 50 ms span, and at least 4/5 populated bins. These are probe eligibility rules, not grading thresholds.

## Remaining failures

- Street `15.mp3`: only 3 voiced Praat frames; the longest run spans 20 ms. No contour is emitted.
- Street `18.mp3`: 10 voiced frames overall, but the longest run has only 6 frames and spans 50 ms. No contour is emitted.
- Street `16.mp3` contour is eligible but begins with a large low-bin deviation (−8.638 semitones relative to the median). Street `17.mp3` is eligible but its sampled curve falls throughout. Eligibility does not establish that either curve matches its intended tone.
- Pair grading remains unusable for release: V6 proxy false-accepted all 12 graded native rows; V7 and V7.1 abstained on all 66. Across V7/V7.1, 54 rows lacked a distance, 6 lacked a Praat class, and all 66 stayed uncertain. This replay has no independent ASR or human-reviewed syllable boundaries.
- Controls are incomplete: there is no native `shi1` reference and no independent same-tone `ma` reference. Repeated pairs are dependent. Do not treat these counts as general accuracy.

## Change and validation

Added `scripts/recover-tone-contours-praat.py` and a workflow step that appends `praat-contour-recovery.json` to the existing `panda-tone-paired-replay` artifact. The original paired replay remains in the same workflow so that the grading outcome is rechecked alongside the contour probe.

Workflow #8 completed successfully. Python compilation, the original 14-clip paired replay, the new Praat probe, and artifact upload all completed successfully. No iFLYTEK requests were made.

## Follow-up sensitivity probe

An offline local replay of the same frozen files also tried an exploratory Praat autocorrelation profile at 5 ms, 80–650 Hz, with very-accurate mode. It produced eligible 5-bin candidate arrays for 14/14 clips, but that is only frame coverage: the output is not promoted to a recovered or graded contour. The Street candidates show why: `16.mp3` contains a final-bin jump of +22.6576 semitones, `17.mp3` falls across all five bins despite intended tone 3, and `15.mp3` has a steep falling profile for intended tone 1. `18.mp3` has a non-monotonic profile with an unsupported mid-track rise. These values make the alternate settings unsuitable as a grading fix without reviewed syllable boundaries and a speaker-reviewed reference.

Run #9 completed successfully on GitHub Actions (run `46642535986`); Python compilation, the original paired replay, the expanded Praat report, and artifact upload all passed. Artifact `panda-tone-paired-replay` (ID `15486530550`) contains six files, including `praat-contour-recovery.json` with the added alternate tracks. Both profiles used the same frozen recordings; SHA-256 values are retained. This is diagnostic instrumentation only: it does not change classifier thresholds, grades, production code, or audio. No iFLYTEK requests were made.

Next action: keep learner grading abstaining; review or replace the two unusable Street reference recordings only after separate approval and human/native-speaker review. Do not infer labels from the recovered curves.
