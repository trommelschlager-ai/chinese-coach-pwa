# Panda Street iFLYTEK research audit

Not a production scorer. Base main snapshot: 2a481cf7f95ca31847a5adb5d1229bb1b3a98696.
No changes to course, audio, cache, or learner progress.

## Credentials and run
Create three GitHub Actions repository secrets: IFLYTEK_APP_ID, IFLYTEK_API_KEY, IFLYTEK_API_SECRET. Never paste values into an issue, commit, chat, shell log, or client code. Confirm the activated product is streaming ISE for Mandarin (cn_vip) at wss://ise-api-sg.xf-yun.com/v2/ise. The pilot assumes this product, not Suntone or offline ISE.
The branch-scoped workflow defaults to offline inventory. To explicitly trigger controls, commit qa/iflytek-run-request.json with {"mode":"controls"} on this branch only. Do not retry failed live runs blindly. Inspect the artifact. Only after a successful control review, update the request file to {"mode":"batch"}; the batch repeats the gate before sending any of the registry clips. Manual dispatch may not be available until a workflow is present on the default branch; no merge is required for the branch push trigger.
Public repository: only already-public project reference clips are sent to the fixed API host; no learner recordings or private recordings. Verify audio licensing and vendor terms before live use. Artifact retention 7 days; credentials, signed URL and raw server responses are not logged. Max 250 sessions per run; no automatic retry. This is not a cumulative quota guarantee.
After 2027-02-28 UTC the script refuses live requests.

## Inventory and controls
Registry snapshot has 203 distinct clip paths and 11 source archive entries; the runner verifies declared SHA-256 and records hashes for legacy entries. Full source files are preserved and checked, not submitted as unsegmented prompts. Inventory may not include unused audio outside the registry.
Controls: 诗 shi1, 十 shi2, 始 shi3, 是 shi4 (15–18.mp3). Assess each recording against all four prompts (16 requests). Require a finite matched tone score strictly higher than each alternative, no rejection of matched prompts; ties and missing evidence fail closed. These labels describe intended readings, not independent human-verified acoustic truth.
Batch repeats 16 control requests + 203 clip requests = 219 sessions. Vendor charging unit must be verified in the console.
Inspect per-phone flags, insertion/deletion/repetition, context sandhi and neutral tone. Do not confuse prompt pinyin symbol with independently recognized tone, and do not infer correct tone from total score.
A strict gate may fail even when the audio is acceptable; investigate score fields and native controls rather than relaxing it after seeing results.

## Subsequent paired evaluation (not implemented in this branch)
Freeze V6, V7 and V7.1 HEADs from experiment/panda-tone-validator-v6, experiment/panda-tone-v7-hybrid-20261130 and experiment/panda-tone-v71-adaptive-20261130. Existing workflows use different corpora, subsets and metrics; their headline scores are not directly comparable. Reuse identical SHA-256 audio, exact transcript, context tone alternatives, and independent human syllable labels. Align by syllable index with boundary review. Export one row per clip and syllable: intended/acceptable surface tones, human label, ISE tone score/phone flags, V6 distance and availability, V7 decision, V7.1 decision, rejection/missing status. Record coverage, false accepts, false rejects and abstention per method and per tone on common labeled items and overall. Do not claim iFLYTEK is ground truth or assign fabricated 0–100 scores to local methods. Isolated native positives, wrong-tone controls and held-out learner examples are needed before production grading. No audio replacements without explicit quality approval.
