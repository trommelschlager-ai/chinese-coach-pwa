# Panda live conversation — isolated LLM backend (2026-12-25)
**Status: source and contract tests only. Not deployed and not linked to V3.** No existing Worker, protected course, voice files, or main branch changed. No API key or access code is stored here.

## Why
Android V3 actually showed the learner transcript 跟你聊天. The recognition worked. The old finite response rules did not understand the meaning. A free conversation requires a language model with recent dialogue, not another list of keywords. In the public Cloudflare Qwen 3.8 27B Playground, four examples yielded relevant answers; for 跟你聊天 the answer was 好呀！你喜欢聊什么？. That is a quality check on an external playground, not a live integration or latency guarantee.

## Architecture
Current user-approved Chrome speech recognizer (iFLYTEK optionally later) → exact text + last 8 turns → separately protected Worker /api/turn → Workers AI Qwen → structured Chinese/pinyin/Russian + deferred grammar feedback → **approved Xiaoxiao** dynamic TTS if explicitly enabled, otherwise exact existing matching MP3 if available; clearly text-only if not. No acoustic tone grade from text. No forced fallback to the old rules claiming it is AI.

- Worker requires exact origin, long owner token server secret, explicit enable, and separate D1 atomic daily quota (30 owner turns per UTC day). Only count/day retained, no chat or audio in D1. Requests to AI carry bounded text only, not learner audio. No request logging enabled in config.
- Qwen model availability on the account and actual latency (including TTS) must be confirmed. Workers AI pricing includes a daily free allocation for eligible models and account plans; do not upgrade or activate paid models without approval.
- Luvvoice API is available on paid Plus+ plans according to its official pricing on 2026-12-24. The voice is *only* voice-093 Xiaoxiao, and paid TTS is off unless explicitly enabled and actual existing voice speed approved. Do not assume a free web export permits API access. No substitutes.
- Browser adapter receives a configured exact HTTPS endpoint and owner access key (session memory only) and accepts only actual model replies. It supports cancellation and prevents stale duplicate turns.

## Deployment prerequisites
1. Owner signs in to Cloudflare. Create a completely new Worker named panda-live-llm-pilot and new D1 panda-live-llm-pilot-quota. Apply schema.sql. Do not alter other Workers or databases.
2. Set real DB ID and exact private preview origin in local (uncommitted) Wrangler config copied from example. Deploy with disabled flag first. Add an at-least-32 character random owner grant as a server-only secret PANDA_CALL_TOKEN; do not commit, expose, or send provider keys. Enable only when ready and verify exact origin and bad key→403/401, disabled→503, cap→429.
3. Bind Workers AI and run one short Chinese test under owner's authorized free allocation. Test 问答, 会, negation, incomplete phrases, changes of subject, clarification and delay. Turn on TTS only with owner's explicit plan/API authorization, token and approved rate; verify matching timbre, latency and pronunciation. No purchase made.
4. Only then connect client.mjs to the existing isolated V3 mobile pilot. Use immediate text and approved generated audio; when audio unavailable, disclose text-only rather than generating a different voice. Verify actual Android multi-turn call before course rollout.
5. Run `node --test worker.test.mjs client.test.mjs` locally; these are contract tests with test doubles, not live AI calls.

References: https://blog.duolingo.com/ai-and-video-call/ , https://developers.cloudflare.com/workers-ai/models/qwen3.8-27b/ , https://developers.cloudflare.com/workers-ai/platform/pricing/ , https://luvvoice.com/text-to-speech-api
