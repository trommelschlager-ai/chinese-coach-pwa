# Native reference acoustic cross-check — 2026-11-30

Successful workflow: https://github.com/trommelschlager-ai/chinese-coach-pwa/actions/runs/46503376617
Code snapshot: 19e6aeb23f65eedf35ae2ab445ff39dc5ca9dbc0.
Four Street files and ten Tone Perfect references (pinned Tonely mirror 8477f953d4c2665d2e2d9db95f02da7d178da84a). No external API requests or audio changes.

| Street file | Intended | AC/CC shape distance (semitones) | Observation |
|---|---|---:|---|
| 15.mp3 | shi1 | unavailable | AC insufficient voiced frames; CC irregular contour |
| 16.mp3 | shi2 | 1.649 | End falls in both tracks; missing AC bins; closest available male reference is shi3 |
| 17.mp3 | shi3 | 0.384 | Both contours fall, no terminal recovery; nearest available reference is male shi3 (AC 2.202, CC 2.386) |
| 18.mp3 | shi4 | unavailable | Both show fall but sparse bins; CC nearest male shi3 (4.001), next female shi4 (4.997) |

AC/CC agree closely on native ma1/2/3 (0.065/0.108/0.191), but female shi4 is unreliable too (6.664). Native shi1 absent in pinned subset. Distance is shape similarity only, not a grade. Half-third and creaky phonation require care. Native reference labels are corpus labels, not new independent human annotation. Neither the iFLYTEK prompted scores nor these distances independently establish all four wrong tones.

Next: freeze exact same 14 files for V6/V7/V7.1 research replay, include coverage and abstention, do not refit on controls. Independent native ISE controls require permission for vendor processing or owner-created/consented reference recordings. Batch gate remains closed; no production changes and no audio replacement.
