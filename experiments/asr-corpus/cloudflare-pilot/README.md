# Panda private ASR pilot — release handoff

Status: local real Zipformer full-call QA passed (run 48800733362); Cloudflare Whisper gateway has mocked unit tests only (10/10 transport + gateway). No live provider is deployed by this branch.

## Activate only on the existing Cloudflare Free plan
1. Use the account owner's authenticated Cloudflare session. Confirm Workers Free, Workers AI quota and available workers.dev subdomain. Do not upgrade, purchase credits, or change the Russian course worker.
2. Deploy only the new worker in this directory with Wrangler, first using `wrangler deploy --dry-run` and then `wrangler deploy` (configuration defaults to disabled).
3. Generate a random 32-byte-or-longer private pilot token. Set `PANDA_ASR_PILOT_TOKEN` with Wrangler secret put or the dashboard secret UI. Keep it in the owner-only secret manager; never commit or place it in URLs.
4. Only after verifying the secret and bindings, enable the pilot variable `PANDA_ASR_PILOT_ENABLED=true` on this worker. Limit remains 100 recordings/day, 12 seconds maximum each. Cloudflare free allocation is shared with other AI usage. Do not use the test token in the public course.
5. Verify requests with missing/incorrect auth return 401 without AI invocation. Use the actual public HTTPS worker URL and the owner token via local environment variables for the live benchmark script.
6. Measure accuracy and end-to-end time; test incorrect and out-of-scope speech without substituting expected replies. Compare against Zipformer baseline 103/114 exact on existing course recordings (native CPU). If Whisper fails accuracy or latency goals, disable it and deploy the already tested private Zipformer on a separately approved CPU host.
7. Before public student release: replace owner token with server-validated student authentication/entitlements and per-student quota; explicitly consent to network audio processing; connect approved endpoint to isolated Go and Street call flows; verify real Android microphone, local contours, cancellation and next turns. Keep both voices and existing course unchanged until these gates pass.

## Official references
- https://developers.cloudflare.com/workers-ai/models/whisper-large-v3-turbo/
- https://developers.cloudflare.com/workers-ai/platform/pricing/
- https://developers.cloudflare.com/workers/wrangler/commands/

No neural model download is required by the server transport. Audio is sent over HTTPS; the configured provider must be disclosed. The local pitch comparison is approximate, not acoustic grading. This pilot is not production authentication.
