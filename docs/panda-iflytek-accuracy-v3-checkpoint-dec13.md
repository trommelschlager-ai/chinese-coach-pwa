# Panda Go HSK1 — iFLYTEK Accuracy V3 checkpoint

Date: 2026-12-13. User approved retaining V3 as the working test baseline after observing faster dialogue on Android.

- Application baseline: `19f06365f4f284f8191ace743aa95279af25ad82`.
- Published test entry: `panda-go-hsk1-iflytek-accuracy-dec13.html?v=3`.
- Cloud pilot cap: 100 cumulative requests, server commit `6cda490f5a3b5fc545e69e9b7417af9a28cd35da`. Do not include credentials in source or logs.
- Keep the existing iFLYTEK recognizer, approved Panda voice assets and screen layout unchanged.
- V3 preserves recorded PCM, skips digital-zero input and automatic local-model retry, avoids duplicate tone analysis, and clears previous diagnostics on successful recognition.
- User reported improved speed. The previous and V3 recordings were described as 87 and 54 seconds respectively; these are video durations, not controlled per-turn latency metrics.
- GitHub Pages deployment and Panda Voice Engine v1 tests passed. Android voice pilot QA and Chinese course QA remain failing; this checkpoint is not a production release.
- Before course-wide integration: validate several consecutive turns including first-turn latency, silence rejection, quiet speech, spontaneous Chinese, and tone contours against verified reference recordings. Contour display does not constitute verified tone grading.
- Future experiments should use a separate branch and preserve this checkpoint for rollback.
