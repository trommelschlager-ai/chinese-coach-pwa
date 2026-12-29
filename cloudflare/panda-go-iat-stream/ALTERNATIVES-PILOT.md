# Owner-only word-candidate pilot

This patch is an offline protocol test, not proof that live Mandarin recognition improved. The ordinary stream and quotas are unchanged.

- Send `alternatives:true` in the existing authenticated, consented owner WebSocket start to opt in to `wbest:3`; ordinary clients do not request candidates.
- The international iFLYTEK [Short Form ASR documentation](https://global.xfyun.cn/doc/asr/voicedictation/API.html) describes free console activation for wbest. An unactivated feature silently has no effect. Even when activated, a result may contain only one candidate. The reserved `sc` value is not a confidence estimate. This account's activation and combination with dynamic correction have not been verified with a real request.
- The top result remains the original transcript. The optional `alternatives` array has at most four distinct full-text hypotheses constructed by replacing one vendor word slot at a time. Dynamic correction removes superseded candidates. These are not independent sentence-level vendor predictions, and they are never stored as user-confirmed facts.
- The existing text-only context endpoint accepts optional `alternatives` alongside `heard`. Its model sees the raw text and unconfirmed alternatives separately and is instructed to confirm unclear meaning, not silently correct.
- Offline tests simulate multiple candidates, correction ranges, single candidates, invalid input, and latest-user-turn handling. Model outputs in these tests are mocked. Existing voice capture remains unchanged and there has been no new ASR or model request as part of this patch.

Before live testing, confirm activation in iFLYTEK console and agree a bounded request using an approved nonpersonal recording. Do not change quota without approval. Verify real candidate payload and latency; a better model or more candidates cannot guarantee accurate transcription of learner speech.
