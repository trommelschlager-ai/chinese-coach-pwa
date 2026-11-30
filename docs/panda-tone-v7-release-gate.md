# Panda Tone V7 — research release gate (2026-11-30)

V7 is research only. Never use an automated decision to replace an audio asset or block a student's progress until independent human-reviewed validation passes.

## Frozen pilot
- V6 acoustic distance: <=1.5 semitones supports accept; >=3.5 supports reject; otherwise abstain.
- For expected tones 1, 2, 4 use Pronunciada 1.1.3 as corroboration; for tone 3 use ToneMirror shape with Praat F0. Disagreement or missing support abstains. Neutral tones abstain.
- Do not adjust thresholds after looking at the pilot and then describe the same test as independent.
- Source: OMPAL test fold 1, 120 recordings targeted, speakers excluded from the previous 600 V6 sample. Earlier feasibility work inspected this fold. This is a pilot, not a fully untouched held-out test.
- The model supplies forced alignment, not independently verified transcript or human syllable boundaries. Treat all output as research candidates.

## Report requirements
For each method and each tone report total human labels, graded, accepted/rejected/abstained, accuracy among graded, false accepts / all human-labeled incorrect, false rejects / all human-labeled correct. Also report false accepts among graded incorrect and false rejects among graded correct, and counts of each. Report class imbalance and speaker-wise variation. Never equate abstention with correctness.
Report confidence intervals and speaker-level dependence before any release decision. Do not compare conditional accuracy without coverage.

## Go/no-go
Target >=90% accuracy among graded, >=80% coverage and <=5% false acceptance of incorrect tones, with adequate counts of actual errors and separately reported false rejection. Passing a small pilot does not establish a release. Require fresh external speakers, native and learner examples, connected speech, sandhi, neutral tone, short/quiet syllables, prompt omissions and substitutions, independently verified transcripts and manual boundary spot-checks, plus Android recording tests. Compare against human judgments with a declared annotation policy.

## Street recordings
Keep all 104 original files. The 88 clips flagged by Pronunciada remain candidates, not proven errors. First independently review the four isolated controls (诗、十、始、是), including a native review of the exact source files. No replacement without a reviewed replacement matching the approved voice and reference text. No external API charges or deployment in this branch.
