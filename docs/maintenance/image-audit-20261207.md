# Image audit — 2026-12-07

Snapshot: 4b10dba45e16d17a7dff2fac39701f4fb19350e0. Read-only Git tree audit, not a browser performance measurement.

- 642 raster image files, 155154684 bytes.
- 35 files at least 1,000,000 bytes, 73584405 bytes.
- 303 unique image paths in offline manifest, 43302435 bytes.
- 17 exact-blob duplicate groups; 2471284 extra logical bytes. Git already deduplicates identical blobs internally.

## Heavy files

| Path | Bytes | In offline manifest |
| --- | ---: | --- |
| `assets/hsk2-about-me/words-3d-atlas-v1.png` | 2627607 | no |
| `assets/panda-go-hsk1-approved-v371.png` | 2625070 | no |
| `assets/panda-home-approved-six-20261127.png` | 2609229 | no |
| `assets/hsk2-approved-covers/lesson-01.png` | 2581819 | no |
| `assets/panda-home-approved-four-levels.png` | 2569579 | yes |
| `assets/hsk2-life-approved-fullscreen-v412.png` | 2568781 | yes |
| `assets/hsk2-approved-covers/lesson-05-full-softshadow-v7.png` | 2550630 | no |
| `assets/hsk2-approved-covers/lesson-02.png` | 2446387 | no |
| `assets/approved-course-v390/course-welcome.png` | 2419277 | no |
| `assets/hsk2-lesson5-approved-cover-20261121.png` | 2413621 | no |
| `assets/approved-course-v390/course-map.png` | 2383988 | yes |
| `assets/hsk2-approved-covers/lesson-06.png` | 2355663 | no |
| `assets/hsk2-approved-covers/lesson-10.png` | 2345245 | no |
| `assets/hsk2-approved-covers/lesson-05.png` | 2340958 | no |
| `assets/hsk2-approved-covers/lesson-07.png` | 2335069 | no |
| `assets/hsk2-approved-covers/lesson-04.png` | 2320658 | no |
| `assets/approved-course-v390/day-lesson.png` | 2310568 | no |
| `assets/hsk2-approved-covers/lesson-03.png` | 2289892 | no |
| `assets/hsk2-approved-covers/lesson-09.png` | 2262266 | no |
| `assets/hsk2-approved-covers/lesson-08.png` | 2259856 | no |
| `assets/panda-go-home-v136-clean.png` | 2132401 | no |
| `assets/hsk2-about-me/cover-approved-premium-v2.png` | 2092804 | no |
| `assets/approved-welcome.png` | 2042826 | no |
| `assets/hanzi-approved-exact-20261105.png` | 2023218 | yes |
| `assets/hsk1-approved-v373.png` | 1945507 | yes |
| `assets/hsk2-lesson7-future-cover-v2.webp` | 1761812 | no |
| `assets/panda-street-live-v12/night.webp` | 1760038 | no |
| `assets/approved-lessons.png` | 1721315 | no |
| `assets/panda-street-live-v12/day.webp` | 1695348 | no |
| `assets/hanzi-dynamic-v141.png` | 1462817 | yes |
| `assets/panda-home-approved-39982.webp` | 1366878 | yes |
| `assets/panda-street-day-night/day.webp` | 1344150 | no |
| `assets/panda-live-original.webp` | 1245600 | yes |
| `assets/panda-street-ai-approved-original.webp` | 1186764 | no |
| `assets/panda-street-day-night/night.webp` | 1186764 | no |

## Exact duplicate images

- 104578 bytes each; `assets/family-cover-v235.webp` (offline); `street-hsk2-lesson1-preview/assets/family-cover-v235.webp` (not in manifest)
- 75176 bytes each; `assets/family-people-v235.webp` (offline); `street-hsk2-lesson1-preview/assets/family-people-v235.webp` (not in manifest)
- 110976 bytes each; `assets/hsk2-about-me/cover-about-me-approved-layout-v5.avif` (not in manifest); `assets/hsk2-about-me/cover-about-me-approved-v5.avif` (not in manifest)
- 6204 bytes each; `assets/lesson-brand-v233.webp` (offline); `street-hsk2-lesson1-preview/assets/lesson-brand-v233.webp` (not in manifest)
- 31150 bytes each; `assets/lesson-coaches-v233.webp` (offline); `street-hsk2-lesson1-preview/assets/lesson-coaches-v233.webp` (not in manifest)
- 75828 bytes each; `assets/lesson-sakura-v233.webp` (offline); `street-hsk2-lesson1-preview/assets/lesson-sakura-v233.webp` (not in manifest)
- 130978 bytes each; `assets/lesson-success-v233.webp` (offline); `street-hsk2-lesson1-preview/assets/lesson-success-v233.webp` (not in manifest)
- 107586 bytes each; `assets/lesson4-v268/celebrate.webp` (offline); `assets/lesson4-v269/celebrate.webp` (offline)
- 109796 bytes each; `assets/lesson4-v268/cover.webp` (offline); `assets/lesson4-v269/cover.webp` (offline)
- 12514 bytes each; `assets/lesson4-v268/man.webp` (offline); `assets/lesson4-v269/man.webp` (offline)
- 16970 bytes each; `assets/lesson4-v268/woman.webp` (offline); `assets/lesson4-v269/woman.webp` (offline)
- 96502 bytes each; `assets/lesson5-scene-v233.webp` (offline); `street-hsk2-lesson1-preview/assets/lesson5-scene-v233.webp` (not in manifest)
- 73196 bytes each; `assets/lesson6-relatives-v233.webp` (offline); `street-hsk2-lesson1-preview/assets/lesson6-relatives-v233.webp` (not in manifest)
- 138130 bytes each; `assets/lesson6-scene-v233.webp` (offline); `street-hsk2-lesson1-preview/assets/lesson6-scene-v233.webp` (not in manifest)
- 141972 bytes each; `assets/lesson7-scene-v233.webp` (offline); `street-hsk2-lesson1-preview/assets/lesson7-scene-v233.webp` (not in manifest)
- 52964 bytes each; `assets/lesson7-weather-v233.webp` (offline); `street-hsk2-lesson1-preview/assets/lesson7-weather-v233.webp` (not in manifest)
- 1186764 bytes each; `assets/panda-street-ai-approved-original.webp` (not in manifest); `assets/panda-street-day-night/night.webp` (not in manifest)

## Acceptance criteria

1. Prioritize heavy PNG files included in the offline manifest. Keep approved original assets and paths intact until candidate validation.
2. Compare decoded pixels, dimensions, transparency, color profile and animation (if applicable). Lossless candidates only; never upscale or crop.
3. Check all references including JS-generated paths, styles, HTML, offline manifest and service worker before moving or replacing any file. Identical blob hashes alone do not prove a path is unused.
4. Check actual Android loading, offline mode, visual fidelity and cache size. No deletion, recompression or performance claim has been made by this audit.
