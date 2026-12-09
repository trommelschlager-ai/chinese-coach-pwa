# Owner pilot v3 — paired sentence test, 2026-12-09

Source: six owner-provided smartphone screenshots of the completed individual assessments. Audio recordings and raw vendor evidence were not provided; intended tone changes are not independently acoustically verified.

| Prompt | No intentional error | Intentional error | Intended change | Difference |
|---|---:|---:|---|---:|
| 刚看到 | 100 | 100 | 看 4 → 1 | 0 |
| 我现在不太方便 | 100 | 100 | 方 1 → 4 | 0 |
| 好，我这就发 | 80 | 60 | 发 1 → 4 | -20 |

All six assessments returned scores. Only one of three pairs had a lower score in the intended-error condition. This is not an estimate of population accuracy, nor evidence of the actual erroneous syllable. The earlier isolated four-tone native control remains valid for that specific corpus only.

Decision: do not promote sentence tone feedback into production as a reliable per-syllable error detector. Keep current score experimental and non-blocking. Next diagnostic: retain paired audio locally with explicit user download, preserve numerical scores and vendor syllable/phone evidence (no raw secrets, no automatic upload); inspect acoustic F0 and alignment locally before spending new vendor requests. Check actual realized tones, neutral-tone and sandhi handling, and interpretation of vendor symbol and error fields. Compare a known native control plus a deliberately modified same-syllable contour, without assuming synthetic results generalize. Keep existing voices, design and production lessons unchanged. No new vendor requests used to write this report.
