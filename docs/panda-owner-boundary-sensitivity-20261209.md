# Boundary sensitivity audit — 2026-12-09
Private six-record diagnostic JSON inspected in full locally. No audio uploaded or vendor requests. Implemented a local NumPy reproduction of repository spectral DTW v4 and centered v2, 12kHz, 512-point FFT, 18 mel bands, 20ms hop, matching the documented cost and path constraints. This is not a bitwise execution of the browser JavaScript. A separate JS replay entrypoint is provided for exact repo implementation; it has not yet been run on the private corpus.

## Results
All 6 directional alignments yielded candidate paths. 24 interior boundary transfers (12 in each direction). Median-relative energy intervals from the existing JSON supplied the unverified anchors. No independent phonetic truth supplied.
| Pair | Direction | Max variant difference ms | Max DTW v4 vs energy ms | Avg path cost | Warp fraction |
|---|---|---:|---:|---:|---:|
| 1–2 | forward | 0 | 11.3 | 0.967 | 0.203 |
| 1–2 | reverse | 0 | 18.7 | 0.967 | 0.203 |
| 3–4 | forward | 10 | 28.7 | 0.443 | 0.146 |
| 3–4 | reverse | 20 | 41.3 | 0.443 | 0.146 |
| 5–6 | forward | 0 | 41.3 | 0.643 | 0.180 |
| 5–6 | reverse | 0 | 58.7 | 0.643 | 0.180 |

Agreement is a sensitivity check only; both algorithms may propagate identical wrong anchors. No demonstrated gain in boundary accuracy. The native36 report lists ten November sentence controls, none identical to the three current pilot prompts. Its report also explicitly lacks independent syllable-level human labels. Do not substitute a different sentence or claim these native controls establish the owner boundaries. Next use the existing labeled/forced-alignment corpus and reviewed same-text references; compare against independently reviewed learner syllable/phone intervals, not energy pseudo-labels. Distinguish full syllable boundaries from voiced nuclei. No production changes; no grade or progress impact.
