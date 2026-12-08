# Persistent Panda voice archive (experimental)

- Browser cache: no expiration by default. Local copies remain bounded by 2048 entries and 64 MiB, and browser deletion is still possible.
- Optional server archive: SQLite on a persistent backed-up volume; exact public teaching catalog only. Cache key includes provider, character, voice, settings and text. No expiration, no overwrite of an existing recording, no automatic eviction. The initial storage ceiling is 512 MiB of MP3 payload; once full, audio still plays but new archive writes stop until storage is expanded.
- No automatic publication of generated recordings to GitHub. No private learner utterances enter the archive unless they are identical to static public teaching material (the audio is identical public text). No raw microphone audio is archived.
- The current Edge TTS adapter remains localhost-only. Archive is OFF by default. Enable `PANDA_TTS_ARCHIVE_ENABLED=1` and configure `PANDA_TTS_ARCHIVE_DIR` only after verifying provider output retention and reuse rights. Persistent deployment and backups are not provisioned by this change. Do not promise permanent availability on an ephemeral disk.
