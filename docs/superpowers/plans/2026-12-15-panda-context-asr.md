# Panda context ASR phase 1 implementation plan

**Goal:** preserve learner meaning and recover reviewed homophone errors only with relevant context.

**Architecture:** shared speech-only resolver; preserve raw ASR; no tone grade from text. Integrate local and browser paths in root call and phrase-chat preview. No new API calls. Keep automatic call flow, existing chat confirmation for uncertain text. Do not change voice, design, QR access, main course or deployment.

- [x] Create isolated feature branch.
- [x] Add resolver unit cases for corrections, negation, other valid answers, ambiguity, high-confidence contradiction and typed text.
- [x] Add conservative resolver and hook into both entry points; retain existing unknown-phrase behavior except reviewed ambiguous aliases.
- [ ] Run full existing screen suite and actual Android browser integration tests.
- [ ] Expand reviewed cases using course registry and actual audio; verify context confidence and false correction rate.
- [ ] Independent acoustic grading: align verified intended phrase and original audio; distinguish uncertain measurements; calibrate using recordings.
- [ ] Verify protected tester build before any deployment.

No claims of general ASR accuracy or acoustic tone grading are made by phase 1.
