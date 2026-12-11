# Panda AI — контрольная точка 11 декабря 2026

## Цель выпуска
Открыл урок, разрешил микрофон, разговариваешь. Без обязательной загрузки нейросети на телефон. Зелёный — эталон, синий — реальный измеренный голос, красный — только при обоснованной оценке ошибки. Тоны не подменять распознанным текстом. Подходящие по смыслу реплики принимаются автоматически; сомнительные требуют уточнения. Non-Stop ждёт окончания реплики панды и обработки предыдущего ответа. Утверждённые голоса, дизайн и содержание Panda Go / Panda Street не менять.

## Сохранённые версии
- Серверная экспериментальная ветка: `experiment/panda-fast-asr-corpus-20261211`, контрольный commit `439c924012fc4ce9536bbf5c78f8666259c8d670` (до создания этого отчёта).
- V10 / Paraformer: `experiment/paraformer-call-v6-20261211`, commit `9c68c9969efe1ad6cefd8292e0a97675a953e193`. 23/23 unit tests: https://github.com/trommelschlager-ai/chinese-coach-pwa/actions/runs/48774103376
- Test Pages publication commit `b60e85a42dac2c283f67c2f85c7e0e8eaa97e283`: https://github.com/trommelschlager-ai/panda-street-hsk2-test/actions/runs/48778576353
- Published V10: https://trommelschlager-ai.github.io/panda-street-hsk2-test/call-test-v591/day-para-v10.html . Only a fallback/test; the owner observed slow Paraformer and incorrect recognition of 我早上刷牙. Do not treat V10 as the release candidate.
- Main branch HEAD observed when saving: `e8d3b1061690aeb5c2675faff8284e48e5b6cb7a`. The server experiment is not merged. Other work may independently update main.

## Real test evidence
- Small Chinese Zipformer model 26,342,340 bytes. 114 actual indexed course audio fixtures; 103/114 exact, CER 2.4074% (97.5926% character accuracy), median native CPU inference 27 ms on first successful benchmark. Same exact count at 0.1 gain. No claim of real learner or internet performance. Run https://github.com/trommelschlager-ai/chinese-coach-pwa/actions/runs/48778465806
- Browser microphone fixture -> localhost Zipformer: zero ONNX/WASM downloads, actual transcript 三口人, 80.4 ms local HTTP request. Run https://github.com/trommelschlager-ai/chinese-coach-pwa/actions/runs/48779331408
- Full Panda call UI -> real local Zipformer with measured green/blue graphs and automatic next recording: passed. Separate local HTTP measurement 101.3 ms. Run https://github.com/trommelschlager-ai/chinese-coach-pwa/actions/runs/48800733362
- Server client and Cloudflare gateway: 10/10 tests passed, gateway provider calls mocked, NOT live Whisper proof. Run https://github.com/trommelschlager-ai/chinese-coach-pwa/actions/runs/48786346184

## Vocabulary and audio
- `experiments/asr-corpus/reviewed-go-call-candidates.json`: 257 unique written replies from 311 source rows; preserve original readings and contexts.
- `experiments/asr-corpus/course-audio-fixtures.json`: 114 indexed existing MP3 files, all found by benchmark.
- Combined extraction from main snapshot `6e359791a7af1cca048e63ac0a568d08ce2b3393`: 983 unique written targets (words and phrases), including 405 unique word-card keys; 0 extraction errors, 2 semantic groups pending, 11 duplicate-new declarations, 6 unresolved review declarations in underlying vocabulary audit. This is NOT 983 verified tone references or 983 new words. Generated artifact `panda-full-context-candidates` and source audit: https://github.com/trommelschlager-ai/chinese-coach-pwa/actions/runs/48778766579 . Regenerate via `.github/workflows/panda-full-asr-corpus.yml` if Actions artifacts expire. Do not pretend the full artifact is committed or integrated into ASR. Preserve source context and unlocked lesson scope; never force ASR to match expected answer.

## Server code saved
- `experiments/asr-corpus/private-zipformer-server.py`: localhost only, bounded PCM, private internal token, one concurrent inference, no audio/transcript files.
- `assets/panda-call-server-asr-preview-v1.mjs`: consent-gated authenticated HTTP adapter; no browser neural ASR download.
- `assets/panda-hsk2-preview-core-v1.mjs` and `assets/panda-ai-call-pilot-v1.mjs`: isolated server mode with direct call flow. Production routes unchanged by experiment.
- `experiments/asr-corpus/cloudflare-pilot/worker.mjs`, `wrangler.toml`, `README.md`, `verify-live.py`: separate Cloudflare Whisper Large V3 Turbo pilot. Disabled by default. Owner-only secret, atomic 100-call/day cap, maximum 12 seconds each. No secrets in GitHub/browser URLs. Not yet deployed, not production student auth.
- Tests `tests/panda-server-asr-preview.test.mjs`, `tests/panda-cloudflare-asr-pilot.test.mjs`, workflows `panda-server-asr-transport.yml` and `panda-small-asr-benchmark.yml`.

## Next steps in Work
1. Open https://dash.cloudflare.com/ using the owner's existing authorized account. Confirm current free plan and shared quota. Do not upgrade, purchase credits, or modify Russian-language course worker. No access token in chat, public code, or URL.
2. Deploy only the new private disabled-by-default Cloudflare pilot according to its README. Configure owner-only secret using secret UI, then explicitly enable. Run live HTTPS benchmark on existing public course audio. Verify unauthorized requests rejected. Compare real Mandarin performance and latency against Zipformer. If Whisper fails, disable and choose a separately approved CPU host for proven Zipformer.
3. Student release requires real authentication/entitlement checks and per-student/global quotas, explicit consent for server audio, real Android tests, local tone graphs, automatic next turns, no model download, proper timeout/error recovery. Integrate both Go and Street only after QA. Street full server integration is NOT complete yet.
4. Expand vocabulary/phrase coverage with existing registry and reviewed examples; handle homographs and tone sandhi. Do not represent inferred tones as verified measurements.

Constraints: no Vercel, TinyFish, HeyGen or unapproved paid services. Keep approved voices, main course design, and content. No more Paraformer phone tests requested from owner. No promise of future background work. Do not claim public server deployment or live Cloudflare accuracy until verified.
