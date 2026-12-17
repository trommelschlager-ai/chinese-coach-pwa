# Real-speech ISE paired pilot: permission and validation checkpoint
Date: 2026-12-17. Research branch only; v612 remains unchanged.

## Source assessment
- OMPAL: https://github.com/phantomhsieh/OMPAL-corpus (CC BY 4.0; Hsieh et al., Interspeech 2025, https://doi.org/10.21437/Interspeech.2025-983). The repository grants sharing and adaptation including commercial copyright use; the paper also describes commercial/noncommercial availability. Neither source confirms the scope of participant consent for iFLYTEK processing of identifiable voice, provider retention/use, or cross-border data transfer. First author permission clarification requested by email, 2026-12-17. No corpus WAV transferred to ISE.
- iCALL: https://doi.org/10.1016/j.specom.2016.07.005 describes 90,841 utterances, 305 speakers; article open access is not an audio-data license. Audio access/processing authorization not confirmed.
- EdUHK: https://lml-elearning.eduhk.hk/about_g.aspx invites attributed research use; no specific commercial or third-party ISE processing authorization verified.
- Global ISE privacy: https://global.xfyun.cn/doc/policy/privacy.html includes processing statements for website product experiences; does not establish ISE-specific retention or training commitments for this pilot. Confirm applicable terms before transfer.
- Public availability, pseudonymized IDs and copyright licenses alone are not a substitute for a review of personal-data permissions.

## Observed results before this checkpoint
- Prior real-audio OMPAL run 50013289925: on 573 usable test labels, 15 errors, acoustic-context AUC 0.7606; threshold 0.8 detected 6 true errors and flagged 29 correct syllables. No safe release threshold (run 50017991967). These are not fresh results and the targets/boundaries were provisional.
- ISE Global live smoke 50042998904: 5 of 5 syllables had tone/error/confidence fields, 3658 ms. Synthetic contrast 50043715080: 3739 and 3549 ms; responses were nearly identical for intended changed tones. Strict adapter abstained on all ten syllables because of extra-speech indicators. Neither result validates teaching accuracy.

## Added
- scripts/qa-panda-ise-preflight-v612.py requires 1–24 records; explicit reviewed evidence document, ISE scope, commercial evaluation, voice transfer and retention/cross-border review, actual 16k PCM hash matching Panda evidence, independent reviewed targets and labels. Evidence hashes help ensure consistency; they do not prove a permission document is genuine or sufficient. No API calls.
- scripts/qa-panda-ise-live-paired-v612.py runs at most one streaming ISE call per eligible recording; no retries, stops remaining calls on error and counts missing results, waits for complete audio upload, reports aggregate comparison and latency only. Credentials from server env; no raw audio/XML or per-person results in logs. No auto downloading, no automatic provider calls in CI.
- Live runner only after operator has verified source permission and data processing terms, and same-file Panda predictions were genuinely recorded. Run from a trusted private machine with websockets 16.0 and Python 3.11+, with approved local manifest outside repository. Do not put manifests, voice recordings, permission documents or secrets in GitHub.
- Proposed first feasibility set: up to 24 authorized recordings from independent speakers, correct and incorrect labels across four tones; additional adjudicated test set required for release. Do not automatically treat OMPAL word annotations or dictionary readings as independently reviewed surface tones.
- No new real-audio ISE evaluation performed; no authorization to grade or publish. No production changes.
