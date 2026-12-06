# Lesson 2 audio intake — 2026-12-06

Status: technical validation passed; text, tone, voice identity and exact synthesis settings pending listening review. No new audio activated.

Five supplied original MP3s were split into 92 clips (11 + 24 + 15 + 30 + 12). The original hashes and all 92 clip SHA-256 values match the local review archive. All decode as MP3, mono, 24 kHz. Zero samples at digital full scale (threshold abs >= 0.999).

Target profile from Lesson 1 manifest: Yunjian (Male), Mandarin Simplified, speed -15%, volume +10%, pitch 0. These are not established by the MP3 metadata. No gain, speed or pitch adjustment was applied.

| Batch | Clips | Median active RMS dBFS | Median F0 Hz |
|---|---:|---:|---:|
| Call | 11 | -21.30 | 119.0 |
| Vocabulary | 24 | -21.63 | 110.0 |
| Key phrases | 15 | -21.21 | 118.6 |
| Street speech | 30 | -21.71 | 114.0 |
| Additional vocabulary | 12 | -22.33 | 106.8 |

Timing estimate for phrases of at least four Chinese characters: median 3.39 characters/sec in Lesson 1 reference manifest (19 phrases), 3.61 characters/sec in Lesson 2 (48 phrases). Different phrases and clip margins prevent interpreting this as exact synthesis speed. Reference audio bytes were not accessible to the local analysis runtime, so acoustic comparison of the actual old and new voice and loudness is not established.

Listen especially to L02-074 有啊！ (-25.40 dBFS), L02-081 那 (-25.47), L02-090 还 (-25.04). Lower volume does not by itself mean erroneous pronunciation.

The local archive and standalone HTML review contain audio; they have not been uploaded to this repository. Do not mark the clips approved or enable them until exact wording, pronunciation, intonation and voice have been confirmed. Keep Lesson 1 and ordinary Panda AI unchanged.
