# Panda Brain v3 — private teacher pilot

Status: isolated prototype, not enabled in Panda Go, not deployed to Cloudflare. No changes to lesson files, approved MP3, animations, local learning progress or acoustic tone scoring.

## Design

1. Preserve existing reviewed offline handlers and lesson scoring.
2. After explicit online consent, route unsupported free-chat utterances to a private language-model backend (not yet wired to the PWA).
3. Pass only current text, source, confidence, HSK level, and up to six short dialogue turns. No microphone audio or account details.
4. Ask Qwen for Mandarin, marked pinyin, Russian, grammar relation, and a concise explanation only when useful.
5. Reject malformed or unsafe-shaped output, do not treat output validation as proof of linguistic accuracy. No text-based acoustic scoring.
6. On timeout, quota exhaustion or invalid output, retain the original local response path. No invented audio.
7. For production, add authenticated server-side proxy, bounded per-user requests and daily quota monitoring; never place pilot tokens in a PWA or public GitHub Pages JavaScript. No public API access for this experiment.

## Private deployment (not performed)

Use a Cloudflare Workers Free account. Confirm the model and free allocation in the dashboard before deploying. Do not enable a paid plan. Model is configured as @cf/qwen/qwen3.8-27b; actual availability and latency in this account must be tested. The AI binding is server-side; the pilot bearer token is a separate secret.

From this directory, authenticate Wrangler, create the secret PANDA_PILOT_TOKEN using a randomly generated value of at least 32 characters, and deploy using wrangler.toml. Do not commit the token, store it in browser code, or publish a public test page with it. Send private POST /tutor requests with Authorization: Bearer <secret> and Content-Type: application/json. Example request body:

    {"text":"她又漂亮又聪明。","source":"typed","level":2,"history":[]}

## Release criteria

- Run node --test teacher.test.mjs (mock model and HTTP boundary only).
- Run benchmark.json against the live model; human review all 29 outputs for meaning, correction precision, pinyin, Russian and reply relevance. Repeat with unseen combinations and low-confidence speech.
- Test outages, quota exhaustion, delayed responses and cancellation on a private integration preview.
- Preserve exact approved voice matching (otherwise text); no voice stitching or fabricated scores.
- Publish to the main PWA only after real model quality and Android tests pass.

Documentation: https://developers.cloudflare.com/workers-ai/models/qwen3.8-27b/ and https://developers.cloudflare.com/workers-ai/platform/pricing/ .

## Unknown-phrase bridge (2026-12-10)

`unknown-phrase-bridge.mjs` implements the isolated orchestration contract, not yet a live PWA hookup. Host integration must explicitly distinguish unsupported free-chat utterances from handled replies, low-confidence recognition and scored exercises. The bridge prefers an editor-reviewed, context-compatible catalog hit even offline, then uses the external tutor only with online consent. It returns model output marked unreviewed, times out after 5 seconds by default, cancels a stale turn, and preserves the local result on failure. The host must discard cancelled results and check the active turn before rendering. No new audio assets, lesson grades or automatic shared publication.

The optional candidate callback receives a pending learner phrase only with separate saving consent. Do not persist raw learner text in a common catalog: first remove personal information, independently review the Mandarin/pinyin/Russian and publish a curated example separately. No storage implementation is included in this bridge. Never reuse context-dependent replies based solely on an exact phrase.

The same-origin transport expects an authenticated `/api/panda/tutor` proxy; the existing private Worker cannot safely be called directly from static GitHub Pages. Implement and test the proxy and its rate limits, consent UI, catalog lookup, and render adapter before production. No secret in frontend. Keep the production engine untouched until the live benchmark and Android checks pass.

New focused tests are included in the existing teacher.test.mjs CI command: local bypass, consent, low confidence, offline reviewed reuse, pending-review staging, timeout, stale cancellation, and same-origin transport.

## Live model benchmark runner

`live-benchmark.mjs` uses the official Cloudflare Workers AI REST endpoint for the already selected Qwen model. It uses only synthetic benchmark.json inputs; no private chat transcripts. Set CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN in a private shell or secret manager (never GitHub source or chat). Verify the account is on Workers Free and has sufficient quota before launching.

Run `node live-benchmark.mjs 3` from this directory for a three-case smoke check. After reviewing it, `node live-benchmark.mjs 29 panda-live-full.private.json` runs the entire existing corpus. Output is created locally without overwriting another report; do not commit it. HTTP errors, timeouts and quota rejection stop the batch without retry. Default is three cases. No provider charges or live calls have been performed in this connector session. The reported contract count measures structure only, not language quality; review every returned answer manually. References: https://developers.cloudflare.com/workers-ai/models/qwen3.8-27b/ and https://developers.cloudflare.com/workers-ai/platform/pricing/.

## Phrase memory adapter (2026-12-10)

`phrase-memory.mjs` adds a separate browser-local pending queue (up to 200 entries per local owner, explicit saving consent, list and clear). It stores learner text, pinyin, Russian and construction only, deduplicates repeated statements, preserves question punctuation, and cannot mark any item as reviewed. No network write or shared catalog publication. Local storage is not account authentication; other people using the same browser may see the data. Cross-tab atomicity is not guaranteed; this pilot is intended for a single active chat tab. Host integration must expose separate deletion and consent controls, or migrate to the existing IndexedDB memory with appropriate semantics. Do not silently combine this queue with the older reply-and-MP3 memory.

`createReviewedLookup` adapts the three existing owner-reviewed course samples to the bridge. The host supplies the trusted bundled catalog, never model-provided entries. Only exact text, HSK2, a matching topic and empty history are accepted; the reply remains text unless the existing exact approved audio handler supplies a matching recording. This is deliberately narrow, not a general knowledge base. Tests use the real bundled catalog and an in-memory storage fixture. The main chat, UI, actual browser persistence and external model are not yet integrated or validated.
