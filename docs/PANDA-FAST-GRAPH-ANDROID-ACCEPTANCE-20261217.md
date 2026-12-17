# Fast graph pilot: Android acceptance

CI run 50047004786, commit 34c59854e26fbdc80c3a2ff1abfbc576ecd2d9ef: passed seven safety checks, 11 reference clips / 33 iterations, three simulated mobile viewports and microphone fixture. Median 142.95 → 11.61 ms; p95 283.90 → 27.08 ms. CPU calculation only, not end-to-end latency. All 11 clips yielded a measured trace, with fewer voiced frames than baseline. No grading accuracy claim.

## Proposed next gate
Deploy only the standalone pilot behind a separate authenticated test route; do not modify v612, existing Workers, main or approved audio. On physical Android, test built-in microphone and Bluetooth headset separately: 起床, 洗脸, 刷牙, 吃早饭, 去上班, 睡觉; repeat three times each. Measure stop-to-visible-trace latency; proposed target p95 below 500 ms. Verify no scroll, no stale trace after a new recording, no connecting across silence, no mic loss, no red grading, no external audio transmission for preview. Record device/browser, failures and timing. Do not promote until physical test passes. This is a proposed gate, not completed testing.
