# Full lesson visual review — 2026-12-02

## Решение владельца от 03.12.2026

Визуально отклонён весь первый урок Panda Street HSK2. Приёмка открыта для всех 13 экранов. Исходные макеты остаются эталоном. Совпадение присланных изображений с эталонами в репозитории проверено по содержимому.

| Присланный оригинал | Эталон в разделе `references/hsk2-v1-part-01` или `references/hsk2-v1-part-02` |
|---|---|
| 41344 | `00-cover.png` |
| 41345 | `01-words.png` |
| 41346 | `02a-phrases.png` |
| 41347 | `02c-builder.png` |
| 41348 | `02d-practice.png` |
| 41349 | `02b-secrets.png` |
| 41350 | `05-messages.png` |
| 41351 | `04-tones.png` |
| 41352 | `03-listening.png` |
| 41354 | `07-challenge.png` |

Для входящего звонка, разговора и итогов действуют сохранённые `06a-incoming.png`, `06b-active.png` и `08-recap.png`. После переработки требуется новая сверка всех экранов. Vercel для следующих проверок исключён по решению владельца.


Scope: cover plus stages 1–8, not call alone. Android rejection remains blocking. Evidence: approved design-lock documents; actual Android screenshots 41270/41271/41274 and video 41273; original 03-listening.png and 04-tones.png inspected directly; current flow, CSS and component code. Not a completed visual inspection of all rendered screens.

| Screen | Finding / required gate | Status |
|---|---|---|
| Cover | Match full-bleed gold street header, panda, 2×4 tiles and start button; capture comparison | open |
| 1 Words/writing | Restore approved two-column cards, readable Hanzi/pinyin, preserve stroke practice | open |
| 2 Phrases | Four subpages currently generic in flow after approved opening; compare each and unify typography, layout, navigation | open |
| 3 Listening | Wrong two-person picture vs original Panda reference; Russian answer cards, original artwork, gold header, large green play and navigation implemented in this change | code changed; visual/CI pending |
| 4 Tones | Wrong control hierarchy; restore original Panda/header, phrase translation, 2×2 controls, pinyin toggle, own-recording button; no fake acoustic graph | code changed; visual/CI and actual acoustic scoring pending |
| 5 Messages/call | Messages generic, call is dark exception with original portrait; visual comparison and authentic speech animation remain open | open |
| 6 Builder | Oversized empty region and narrow header on Android; proportional crop, full-width microphone and vertical distribution implemented | code changed; visual/CI pending; original stage-2 builder reference reused, not a separately approved stage-6 design |
| 7 Challenge | Compare original two-Panda scene, challenge controls and full viewport | open |
| 8 Recap | Compare original artwork, personal story, buttons and navigation | open |

Acceptance: same-reference/current captures side by side for each screen at 360/393/412/430 CSS px; verify readable controls and real functionality. No CI-only claim of visual approval. No new lessons; no merge or production promotion before review. Existing audio and logic preserved; only visual component code changed, no new audio. Do not copy fake statistics or render reference buttons as interactive images.

## Second pass — 2026-12-02
- Stage 1: actual component had five horizontal rows, conflicting with the two-column requirement. Changed to 2×2 cards on each of two pages (4+4; all eight words and writing preserved). This pagination is an implementation choice, not a new approved reference.
- Stage 2: added dedicated styling for all four exercise subpages, larger text, clearer builder tiles and differentiated hierarchy; no logic/audio changes. Existing overview retained. Exact reference image inspection was unavailable in this turn; these changes follow the written design lock, not a claim of pixel fidelity.
- Browser script exports visual-review.html with all mapped original images and current captures at four widths; also shows other captured states. The artifact is for comparison, not approval. CI and physical Android review pending. All screens remain subject to visual acceptance.

## Third pass — actual image comparison, CI #198
Source: [run 46823313789](https://github.com/trommelschlager-ai/chinese-coach-pwa/actions/runs/46823313789), [artifact 15576397706](https://github.com/trommelschlager-ai/chinese-coach-pwa/actions/runs/46823313789/artifacts/15576397706), SHA d98cacff9b7767b16f90b6a83cc696de7a0f4100. Downloaded archive: 72 real captures, all 13 original PNG references, comparison HTML. Compared 14 paired views at 393 CSS px; stage 6 uses the stage-2 builder artwork as a provisional reference. CI log: 27/27 tests, zero reported failures or vertical overflow; call lifecycle simulated, not a physical Android test. No visual acceptance.
- Cover: entire 2×4 map missing. Prior browser assertion explicitly expected the old grid to be absent. Replaced with genuine eight-item list, corrected stage labels to current flow (5 dialog/call, 6 builder), original decorative icon crops, existing panda artwork and actual start control. Added regression checks for all eight visible list items and two columns. New screenshot and CI required; no visual acceptance yet.
- Stage 1: four tall cards vs compact illustrated two-column layout, missing street header and clearly visible writing controls in initial state. Preserve all eight words and real writing route; verify original art separately.
- Stage 2: all four subpages diverge materially; generic brown header, missing original Panda/ornament, excessive empty space and weaker typography/control hierarchy. Restore shared scene/header and each subpage layout, preserve exercise actions and content.
- Stage 3: artwork and overall structure closer; playback/slow and answer hierarchy differ; do not copy reference answer text if inconsistent with actual audio.
- Stage 4: actual generic tone legend, not the per-syllable reference panel; no fabricated acoustic score or curve. Require validated tone assessment and consistent real phrase/recording.
- Stage 5: generic messages page lacks original illustrated conversation composition. Incoming/active call portrait is smaller and rectangular, original is immersive; current call is intentionally static after rejected mouth deformation. Genuine speech articulation remains open. Do not remove functional manual call option without approval.
- Stage 6: blank lower area, narrow header, altered composition. Existing blank answer slots are a legitimate exercise state, not an error by themselves. Need reference-consistent responsive distribution and no removal of controls.
- Stage 7: two-panda artwork present, but generic header, cropped narrow scene and separated question/buttons differ substantially.
- Stage 8: original recap artwork compressed, three action rows changed to two-column layout, excessive blank space. Preserve actual personalized history and absence of unsupported audio; do not copy fictional sample as actual user data.
No screen is visually accepted. Do not merge or publish. New cover changes are code-only until new artifact inspection; no new audio, no change to main, no new lesson. 


## Direct image audit — CI 198 (2026-12-02)
Downloaded artifact 15576397706 from run 46823313789 (HEAD d98cacff9b7767b16f90b6a83cc696de7a0f4100). Directly compared 13 original PNG references to actual 393 px captures (14 pairs, including reuse of stage-2 builder for stage 6). Visual gate **NOT PASSED** even though 27/27 logic tests, 72 captures, zero reported failures and vertical overflow.
- Cover: missing 2×4 overview and compact full-bleed composition; large portrait and facts replaced the lesson map.
- Words: two columns present, but original branded header, compact card proportions and visible writing entry are missing from the first captured page.
- Phrases: all four subpages diverge materially in composition, artwork, instructional examples, and control hierarchy; generic brown header and large empty spaces.
- Listening: improved header and Panda artwork; still differs in player controls, framing and visual hierarchy. Current question content need not duplicate the illustrative reference.
- Tones: generic four-tone cards and smaller portrait differ from approved phrase-specific presentation. Do not depict an unmeasured learner contour or fabricated assessment.
- Messages: original illustrated messaging layout replaced by generic form. Incoming/active call portrait is smaller and has baked-in app watermark; button shapes and composition differ. Static screenshots cannot establish speech animation or microphone quality.
- Builder: substantial empty lower area, narrow header, missing illustrative hint composition; compare to the stage-2 builder reference as an explicit proxy, not a separately approved stage-6 image.
- Challenge and recap: original illustrations retained in part, but branded header, proportions, progress and recap action stacking differ.
- Cover map restored in code (02610a188d89868effca17c876ea0df672e3453e), selectors aligned with existing acceptance checks (d3b9a29580a5e9af16c2ae2cbd617dc4584f376d). Current live lesson sequence used for labels; existing portrait and start callback retained. New cover not yet visually verified. Emoji tile icons are provisional implementation choices, not original artwork.
- No production promotion, no new lesson. Four other workflows failed on the audited SHA; isolated success is not a release gate. All remaining screens require direct reference comparison after fixes; real Android microphone and articulation remain open.

## Визуальный аудит архива №235 и общий фирменный блок — 02.12.2026

- Архив [CI №235](https://github.com/trommelschlager-ai/chinese-coach-pwa/actions/runs/46926645272), SHA bcbcd3f9b3a94695575f72f61e0f02c08bde7639, скачан и открыт. Сопоставлены 14 пар реальных снимков 393 CSS px и 13 оригиналов. Это исторический срез, не текущий HEAD. Различия особенно заметны на шапках, экранах фраз, контролах звонка, итогах. Отдельная визуальная приёмка текущего HEAD отсутствует.
- В общей шапке этапов 2, 5 (сообщения), 7 и 8 используется растровый логотип из левого верхнего фрагмента оригинального 02a-phrases.png (941×1672; видимый участок примерно 445×100). Остальная часть макета не используется как кнопки; реальный счётчик и кнопка назад сохранены. Навигация получила золотые контуры и форму оригинала. На четырёх подэкранах этапа 2 добавлен реальный индикатор 01/04–04/04. Учебная логика, аудио и основные экраны без изменений.
- Добавлены проверки оригинальной графики и индикатора. Синтаксис тела flow проверен без импортов. Свежий браузерный снимок и CI не подтверждены. Визуальный gate: blocked. Main не изменён.


## Current visual inspection — CI #271, 2026-12-02
Evidence: [run 46960690082](https://github.com/trommelschlager-ai/chinese-coach-pwa/actions/runs/46960690082), [artifact 15647278045](https://github.com/trommelschlager-ai/chinese-coach-pwa/actions/runs/46960690082/artifacts/15647278045), SHA f0b0cd89144ffe791c921094fa4deb83eed6d723. Archive actually downloaded; all 14 mapped reference/current pairs at 393 CSS px inspected (stage 6 reuses the stage-2 builder reference). 34/34 logic tests, 90 captures, zero reported failures or vertical overflow. Not physical Android acceptance or visual sign-off.
- Cover: complete eight-stage map now present; artwork/title composition differs from reference and the fake streak/profile controls are intentionally absent.
- Words: six first-page cards, two second-page cards, three-character writing entry; original header and neon frame restored subsequently in f67206d4890d8c8aa3c74785f365ea74120844b0. Fresh screenshot/CI required. The extra blank brown hero background was observed at 393px.
- Phrases: all four subpages usable with larger Chinese text; still simplified ornamentation, header, and control hierarchy. CI #271 fixes small-phone overflow by mapping one-based capture labels to zero-based substeps. No unapproved audio added.
- Listening: real audio dialogue and choices use the actual taught content, not the unrelated choice text in reference. Layout remains visually simpler.
- Tones: four schematic tone shapes, not validated per-syllable pitch contours; no fake score. Acoustic verification remains a separate release blocker.
- Messages: original portrait and real play control; user reply is blank before submission rather than a prefilled fictional reply.
- Incoming/active call: larger static original portrait and circular incoming buttons are closer. Manual self-call, real elapsed timer, and navigation intentionally retained. Articulation still blocked: existing face-rig and live-v12 sprites use amplitude-driven approximations calibrated for a different scene, not approved phoneme-aligned frames for the HSK2 portrait. Do not reintroduce the rejected deformation or call these approximations natural lip sync.
- Builder: original stage-2 banner/illustration and genuine blank slots, randomized token buttons, microphone and check/reset retained. Reference is a proxy; no distinct stage-6 reference approval.
- Challenge: original scene, title, mic and navigation closer; smaller than reference.
- Recap: stacked original-icon action rows, personal history and true progress retained; some excess space above nav; do not insert invented story/audio.
Remaining acceptance: inspect screenshots after the latest words commit, improve visual deviations without changing lesson mechanics, obtain/validate actual mouth animation against the original portrait and exact approved MP3, and physical Android review. Keep PR draft; no main changes or release claim.
