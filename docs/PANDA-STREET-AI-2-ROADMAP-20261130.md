# Panda Street AI 2.0 — approved direction (2026-11-30)
Scope: Panda Street only; ordinary Panda AI is a reference, not a modification target.

## Acceptance criteria
- Incoming/outgoing ringing screen uses owner-approved gold-glasses portrait from the supplied screenshot, not a generated substitute. Existing animated Street character stays on the active call screen. Preserve design; ringtone and vibration where supported.
- Choose HSK1/HSK2, theme from completed lessons, then personality independently. Panda starts on the chosen theme; topic switch is available during a call. Separate hints remain available.
- Accept natural short answers in context without requiring a full sentence. Clarify ambiguity, offer optional expansion and correct genuine errors. Ask meaningful follow-ups, avoid repeated questions, allow free conversation and user questions.
- Six opt-in personalities: friendly, formal, street (default), assertive (no insults or humiliation), humorous, random. Adapt vocabulary/register, intonation and expressions without changing lexical tones or objective grading.
- Reuse the reviewed shared conversation engine, maintain separate call state, apply adaptive difficulty and emotional responses, consent-based personal memory, real-life Street Missions, end-of-call feedback. No claim of acoustic tone scoring from speech-to-text.
- Use approved male recordings; identify missing lines rather than silently switching voice. Validate microphone on real Android, browser errors and permissions; support text fallback.

## Delivery order
1. Contextual acceptance and follow-ups, regression tests.
2. Reliable speech input and broader curriculum-aware call scripts, semantic fallback.
3. Theme picker and all HSK1/HSK2 scenarios; six personality profiles and appropriate voice coverage.
4. Memory, missions, feedback, animations; end-to-end testing and publication.

## Initial patch
The existing lesson-one three-turn pilot now accepts additional short responses and branches on tired/negative mood. This is a limited rule-based first increment, not a general conversational AI. New regression tests are included; device testing and approved audio coverage remain pending.
