# Panda Tone Validator V6 research

The module estimates candidate boundaries within a known text prompt and measures each segment with the existing V5 F0 tracker. It compares centered contours against a recording of the identical prompt. The result is an acoustic distance with missing values. Lessons, progress and the Premium popup do not load V6.

The initial benchmark compares 600 unique French-speaking learner recordings from OMPAL with Praat AC/CC and uses OMPAL's published tone correctness labels. It excludes all speakers in the split inspected for corpus feasibility. The Tone Perfect contrast is a secondary controlled test with a correct- and alternate-tone recording of the same syllable and the same attempt speaker. Those isolated clips overlap the source used in PR #299 and do not count toward the independent 600. The public LDC catalog example is a boundary spot check. It is too small to tune or validate boundary precision.

## Run

Requirements are Node.js 22 or newer, Python 3.11 or newer, ffmpeg, NumPy, Matplotlib and praat-parselmouth (initial run 0.4.7). Use original local checkouts at the pinned revisions.

```sh
git clone https://github.com/phantomhsieh/OMPAL-corpus ompal
git -C ompal checkout 98df343ab6e0b1523c45720f8bcec512e689e35b
git clone https://github.com/jacqueline-1929/mandarin_tone_trainer tone-perfect
git -C tone-perfect checkout 8477f953d4c2665d2e2d9db95f02da7d178da84a
```

Download the three public sample files linked at [LDC2015S05](https://catalog.ldc.upenn.edu/LDC2015S05) into a local directory named `ldc-sample`. Run from the Panda Go repo root, adjusting source paths as needed.

```sh
node --test tests/panda-tone-validator-v6.test.mjs
python experiments/panda-tone-v6/benchmark.py ompal tone-perfect tone-v6-results --ldc-sample ldc-sample
python experiments/panda-tone-v6/report.py tone-v6-results Panda_Tone_Validator_V6.html
```

Corpus attribution: Hsieh et al., *OMPAL: Bridging Speech and Learning with an Open-Source Mandarin Pronunciation Assessment Corpus for Global Learners*, Interspeech 2025. https://doi.org/10.21437/Interspeech.2025-983. OMPAL is CC BY 4.0. The public phonetic segmentation sample is from Yuan, Ryant and Liberman, *Mandarin Chinese Phonetic Segmentation and Tone*, LDC2015S05 (2015). No source audio is stored in Panda Go or the report.
