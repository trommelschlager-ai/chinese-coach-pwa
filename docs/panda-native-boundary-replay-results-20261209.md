# Native boundary replay results — 2026-12-09
Run 48246179750, job 148105122691, commit 237969a2c58aab52c7d84c9679d30ee9b3354d8d. Completed successfully. Artifact 16257057404 expires 2026-12-23. Frozen prior MFA reference run 47614219007. Logs confirm MFA_PREPARED 52 52, QUALITY_GUARD_OK, PANDA_MFA_REPLAY. All 191 rows produced, zero execution failures, zero iFLYTEK requests.

| Group | Segments | Endpoint comparison | Median absolute difference ms | P90 ms | Within 20 ms | Within 50 ms |
|---|---:|---|---:|---:|---:|---:|
| Artificial clip joins | 24 | Panda vs MFA | 45 | 380 | 9/48 | 27/48 |
| Artificial clip joins | 24 | Panda vs known joins | 52.5 | 190 | 20/48 | 24/48 |
| Artificial clip joins | 24 | MFA vs known joins | 30 | 360 | 8/48 | 39/48 |
| Natural phrases | 167 | Panda vs MFA | 40 | 100 | 39/334 | 188/334 |

Both algorithms returned boundaries for all segments. Natural contours available: energy 161/167, MFA 160/167, MFA with research pitch guard 159/167. Artificial contours: 23/24, 24/24, 24/24 respectively. Guard does not demonstrate increased accuracy; it removes questionable data rather than manufacturing tone values.

## Decision
Do not advertise the lower median error of MFA as an unconditional win: its artificial-control P90 is worse (360 vs 190 ms). 146/334 natural endpoint comparisons exceed 50 ms, so simple energy segmentation cannot be considered sufficiently verified for grading. Natural phrase MFA intervals are not independently human-reviewed. Clip joins are not exact phonetic boundaries. No tone accuracy, false accept/reject, or learner-tone claims supported by this run.

Use MFA as an offline comparison, not a new required runtime dependency. Keep local contours research/display-only, no red error flags or progress penalty derived from unverified syllable intervals. Retain approved speech voices and lesson UI. Next acceptance test must isolate boundary sensitivity, tone classification, and prompt recognition; reuse existing frozen paired tone controls before requesting more learner audio. Independent real learner error labels remain a blocker to production grading. No deployment or lesson changes.
