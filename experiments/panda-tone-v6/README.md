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

## Mandarin phonetic alignment comparison

Use Montreal Forced Aligner 3.3.9 and the pinned [Mandarin MFA acoustic model v3.0.0](https://mfa-models.readthedocs.io/en/latest/acoustic/Mandarin/Mandarin%20MFA%20acoustic%20model%20v3_0_0.html) and [Mandarin China MFA dictionary v3.0.0](https://mfa-models.readthedocs.io/en/latest/dictionary/Mandarin/Mandarin%20%28China%29%20MFA%20dictionary%20v3_0_0.html). Model SHA-256 is `c4c91c499ada0de35346481d4af69c7328075ddb0ce16a8cfb19fc74d0401199`. Dictionary SHA-256 is `0881d4e338e26509d022992cb5b897ead24a176448f534481238cb3a7fe949f0`.

In the benchmark Python environment, add `praatio==6.2.2` and `opencc-python-reimplemented==0.1.7`. Activate the MFA environment for its executables, or put its bin directory on PATH and pass the full path to `--mfa`.

```sh
python experiments/panda-tone-v6/phonetic_alignment.py ompal phonetic-results \
    mandarin_china_mfa.dict mandarin_mfa.zip --ldc-sample ldc-sample
python experiments/panda-tone-v6/phonetic_summary.py tone-v6-results phonetic-results
```

The run uses Chinese phone acoustics to obtain time intervals for a fixed, character-tokenized prompt with a native rendition of the same prompt. Traditional-to-simplified conversion is restricted to the dictionary lookup. Original labels remain in the measurement API. Failed alignments are counted as unavailable. The measurement API ignores invalid or overlapping intervals and never issues a grade.

Forced alignment assumes the prompt was spoken in order. It can still map expected characters onto an omitted, repeated or substituted syllable. A native reference and an aligned word tier do not establish prompt adherence. Use the published OMPAL correctness labels for a paired comparison on the previous 600 clips, and use separately sourced manual timestamps for boundary accuracy. In particular, THCHS-30 is listed in the training data of this model, so it is unsuitable as its independent boundary test. No lesson calls this research adapter.

A manual negative control used the public LDC clip and retained its original transcript while deleting or duplicating the audio span 0.7725–0.9225 s (就). MFA returned all 11 expected character intervals for both edited WAVs. These controls were not counted as independent learner recordings. Use an independent prompt check before treating any forced alignment as evidence of the student's spoken tokens.

## Independent transcript agreement

Use `sherpa-onnx==2.0.3` with its matching `sherpa-onnx-core` package and the
[small Chinese Paraformer int8 model, 2024-03-09](https://k2-fsa.github.io/sherpa/onnx/pretrained_models/offline-paraformer/index.html).
Model SHA-256 is `3ef6c19369b912f7caf3cef8e545c5ccd1a33d9d7ec792a46668dc41c4b229ec`.
Tokens SHA-256 is `4b2d964e18b9cf139b473003b6698fb2ed9a2a5ec55b93daa677b28f578897aa`.

```sh
python experiments/panda-tone-v6/prompt_verification.py ompal phonetic-results \
    asr-model/model.int8.onnx asr-model/tokens.txt prompt-results --ldc-sample ldc-sample
python experiments/panda-tone-v6/prompt_summary.py phonetic-results prompt-results
```

The recognizer receives audio without the expected phrase, hotwords, or lessons' context.
The verifier checks exact character agreement after punctuation/whitespace removal and traditional-to-simplified conversion.
A differing or missing transcript withholds the comparison entirely. Digital silence goes straight to the missing-transcript state.
A matching transcript gives no evidence of tone correctness. Homophones, numbers, accent, and recognition errors can affect agreement.
The existing benchmark continues to expose ungated distances so changes in coverage are measurable.

The LDC control edits the manually timed span just as in the previous phonetic comparison, with a third variant
replacing it with recorded 要 from 1.2025–1.3925 seconds. The OMPAL controls independently edit a single
interior audio segment in each native reference with usable MFA intervals. Those edit bounds are model estimates.
They are synthetic controls, separate from the 600 unedited learner recordings. OMPAL correctness labels assess
tones and the unedited learner clips have no independent prompt-adherence adjudication. Treat the learner
pass rate as coverage and the control pass rate as diagnostic. Neither promotes this offline evaluator to lesson scoring.
