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
