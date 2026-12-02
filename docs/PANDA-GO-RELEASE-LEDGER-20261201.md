# Panda Go — release integration ledger (2026-12-01)

Release branch: `integration/panda-go-release-20261201`. Production base: `0405a41fa130fd0e2ab7d3c51061327892a1cfc6`. No production promotion permitted until functional, audio, mobile and course gates pass. No changes to approved art, original recordings, or acoustic thresholds without explicit review. No TinyFish or HeyGen.

## Checkpoints verified
- Created isolated integration branch from main.
- #338 fast-forwarded into integration at `029a2f7710032e100c758859a29b54c44b8f99a3` (26 commits ahead, zero behind).
- #335 (62 commits ahead of same main; 52 changed files, disjoint from #338's 15) merged via #339 into integration at `fc413821dd4a76b38049cdfcb845e5265b3a43d7`. #335 and #338 remain open as source PRs, not release approvals.
- #336 diverges from current main (139 ahead/36 behind); do not bulk merge. #311 is its base chain; #309 overlaps shared-brain and preview page. Review hunks, preserve context, voice registries and approved call layout.
- #315/#319 overlap on 12 files; #319 adds two QA files. Compare actual content to current main before consolidating, do not resurrect obsolete styling.

## Release blockers observed in Actions logs
| Evidence (run/job) | Observed failure | Required action |
|---|---|---|
| 46561555584 / 142350018617; 46561555614 / 142350018550 | hsk1-map.html has inline JS/CSS; legacy offline test assumes versioned external assets; old map route and protection assertions | Validate actual seven routes, lock/progress semantics, inline code and full offline assets; preserve approved new design. |
| 46561555584; 46649916131 / 142651021451 | install shell exceeds 5 MB / bounded budget | Measure exact install payload, keep approved home art and current dependencies, move redundant legacy assets to optional download; do not raise budget. |
| 46561555518 / 142350017746 | six-screen HSK2 assertion | inspect actual vs expected; verify screen interactions and audio honesty |
| 46561555621 / 142350018427 | speech screen palette assertion | reconcile approved latest style with test; do not change design arbitrarily |
| 46561555565 / 142350017769, 142350018281 | welcome-poster assertion; JSDOM navigation error | distinguish real navigation bug from harness limitation; real-browser checks; audio coverage report shows 72 unique sentences and 191 words missing, verify scope |

## Open PR inventory (query returned 64; not a proof of semantic duplicates)
| PR | Track | Title | Status |
|---|---|---|---|
| [#335](https://github.com/trommelschlager-ai/chinese-coach-pwa/pull/335) | Street HSK2 pilot | Panda Street HSK 2 — coffee pilot, lesson 1 | Integrated in isolated branch; release pending |
| [#338](https://github.com/trommelschlager-ai/chinese-coach-pwa/pull/338) | Brain / ordinary Panda AI | Panda AI: первые исправления по аудиту HSK1 и HSK2 | Integrated in isolated branch; release pending |
| [#336](https://github.com/trommelschlager-ai/chinese-coach-pwa/pull/336) | Street AI / voice call | Panda Street AI 2.0: contextual call replies, short answers and roadmap | Open; preserve until diff/coverage verification |
| [#260](https://github.com/trommelschlager-ai/chinese-coach-pwa/pull/260) | Street HSK1 / audio | Panda Street lesson 3 — conversational particles | Open; preserve until diff/coverage verification |
| [#309](https://github.com/trommelschlager-ai/chinese-coach-pwa/pull/309) | Street AI / voice call | Use Panda AI natural dialogue handlers in Panda Street | Open; preserve until diff/coverage verification |
| [#334](https://github.com/trommelschlager-ai/chinese-coach-pwa/pull/334) | Course UI / HSK1 and HSK2 | Panda Street: approved mountain home, edge-to-edge without stretching | Open; preserve until diff/coverage verification |
| [#325](https://github.com/trommelschlager-ai/chinese-coach-pwa/pull/325) | Course UI / HSK1 and HSK2 | HSK1: approved cover and course entry screen | Open; preserve until diff/coverage verification |
| [#319](https://github.com/trommelschlager-ai/chinese-coach-pwa/pull/319) | Course UI / HSK1 and HSK2 | Restore HSK2 jade fixes and repair mobile acceptance | Open; preserve until diff/coverage verification |
| [#315](https://github.com/trommelschlager-ai/chinese-coach-pwa/pull/315) | Course UI / HSK1 and HSK2 | HSK2: restore the approved jade theme on grammar and tests | Open; preserve until diff/coverage verification |
| [#302](https://github.com/trommelschlager-ai/chinese-coach-pwa/pull/302) | Tone / acoustic assessment | Research: Panda Tone Validator V6 syllable comparison | Open; preserve until diff/coverage verification |
| [#306](https://github.com/trommelschlager-ai/chinese-coach-pwa/pull/306) | Brain / ordinary Panda AI | Panda AI memory 2.0 — confirmed profile and focused review (stage 1) | Open; preserve until diff/coverage verification |
| [#311](https://github.com/trommelschlager-ai/chinese-coach-pwa/pull/311) | Street AI / voice call | Panda Street Call — lesson 1 incoming voice practice pilot | Open; preserve until diff/coverage verification |
| [#308](https://github.com/trommelschlager-ai/chinese-coach-pwa/pull/308) | Street HSK1 / audio | Panda Street HSK1: extend verified Sakura design to all seven lessons | Open; preserve until diff/coverage verification |
| [#305](https://github.com/trommelschlager-ai/chinese-coach-pwa/pull/305) | Street AI / voice call | Panda Street AI — integrate voice recovery and topic navigation on current main | Open; preserve until diff/coverage verification |
| [#304](https://github.com/trommelschlager-ai/chinese-coach-pwa/pull/304) | Brain / ordinary Panda AI | Panda AI Non-Stop — уточнение времени, голода и отказа | Open; preserve until diff/coverage verification |
| [#291](https://github.com/trommelschlager-ai/chinese-coach-pwa/pull/291) | Course UI / HSK1 and HSK2 | HSK2 №1 «О себе» — изолированная тестовая версия Panda Go Premium | Open; preserve until diff/coverage verification |
| [#299](https://github.com/trommelschlager-ai/chinese-coach-pwa/pull/299) | Tone / acoustic assessment | Research: independent 128-recording Panda Tone acoustic benchmark | Open; preserve until diff/coverage verification |
| [#254](https://github.com/trommelschlager-ai/chinese-coach-pwa/pull/254) | Tone / acoustic assessment | Panda Tone r566: quiet phrase capture and provisional syllable review | Open; preserve until diff/coverage verification |
| [#294](https://github.com/trommelschlager-ai/chinese-coach-pwa/pull/294) | Release / QA / offline | Panda Go — сохранить проверенные исправления Android поверх текущего релиза | Open; preserve until diff/coverage verification |
| [#290](https://github.com/trommelschlager-ai/chinese-coach-pwa/pull/290) | Street AI / voice call | Panda Street — чистые кнопки и восстановление голосового диалога | Open; preserve until diff/coverage verification |
| [#288](https://github.com/trommelschlager-ai/chinese-coach-pwa/pull/288) | Brain / ordinary Panda AI | Panda AI — basic sleep questions and contextual travel dates | Open; preserve until diff/coverage verification |
| [#287](https://github.com/trommelschlager-ai/chinese-coach-pwa/pull/287) | Street HSK1 / audio | Panda Street: adult HSK2-inspired lesson standard (1–3) | Open; preserve until diff/coverage verification |
| [#279](https://github.com/trommelschlager-ai/chinese-coach-pwa/pull/279) | Brain / ordinary Panda AI | Panda Go: personal Chinese story pilot for HSK2 My Day | Open; preserve until diff/coverage verification |
| [#276](https://github.com/trommelschlager-ai/chinese-coach-pwa/pull/276) | Street AI / voice call | Panda Street: fix local navigation and topic selection | Open; preserve until diff/coverage verification |
| [#277](https://github.com/trommelschlager-ai/chinese-coach-pwa/pull/277) | Brain / ordinary Panda AI | Panda AI — исправления по реальной проверке Android 27.11 | Open; preserve until diff/coverage verification |
| [#270](https://github.com/trommelschlager-ai/chinese-coach-pwa/pull/270) | Course UI / HSK1 and HSK2 | Panda Go v574 — цельное главное меню по фото 2 | Open; preserve until diff/coverage verification |
| [#263](https://github.com/trommelschlager-ai/chinese-coach-pwa/pull/263) | Street AI / voice call | Panda Street — approved Live Personality V1.2 | Open; preserve until diff/coverage verification |
| [#262](https://github.com/trommelschlager-ai/chinese-coach-pwa/pull/262) | Course UI / HSK1 and HSK2 | Panda Go — полноэкранное меню с четырьмя увеличенными кнопками | Open; preserve until diff/coverage verification |
| [#247](https://github.com/trommelschlager-ai/chinese-coach-pwa/pull/247) | Street HSK1 / audio | Panda Street v563: full lesson audio and compact Sakura screens | Open; preserve until diff/coverage verification |
| [#250](https://github.com/trommelschlager-ai/chinese-coach-pwa/pull/250) | Tone / acoustic assessment | Panda Tone: integrate acoustic training onto v563 | Open; preserve until diff/coverage verification |
| [#235](https://github.com/trommelschlager-ai/chinese-coach-pwa/pull/235) | Tone / acoustic assessment | Panda Tone: actionable feedback on four tone contours | Open; preserve until diff/coverage verification |
| [#237](https://github.com/trommelschlager-ai/chinese-coach-pwa/pull/237) | Release / QA / offline | Panda AI Android QA: align legacy tests with current Panda screen and install-time cache | Open; preserve until diff/coverage verification |
| [#245](https://github.com/trommelschlager-ai/chinese-coach-pwa/pull/245) | Street HSK1 / audio | Complete visible Panda Street lesson 2 audio controls | Open; preserve until diff/coverage verification |
| [#240](https://github.com/trommelschlager-ai/chinese-coach-pwa/pull/240) | Course UI / HSK1 and HSK2 | HSK2 lesson 1 — approved Speech layout reference 39193 | Open; preserve until diff/coverage verification |
| [#233](https://github.com/trommelschlager-ai/chinese-coach-pwa/pull/233) | Street HSK1 / audio | Panda Street: полноценная перестройка уроков по исходному HSK1 и ремонт управления AI | Open; preserve until diff/coverage verification |
| [#236](https://github.com/trommelschlager-ai/chinese-coach-pwa/pull/236) | Brain / ordinary Panda AI | Panda Go — продолжение семейных диалогов и финальный аудит | Open; preserve until diff/coverage verification |
| [#232](https://github.com/trommelschlager-ai/chinese-coach-pwa/pull/232) | Release / QA / offline | Совместная проверка релиза Panda Go v552 и дизайна Panda Street HSK1 | Open; preserve until diff/coverage verification |
| [#230](https://github.com/trommelschlager-ai/chinese-coach-pwa/pull/230) | Street HSK1 / audio | Panda Street HSK1: единый дизайн уроков по стандарту Panda Go | Open; preserve until diff/coverage verification |
| [#229](https://github.com/trommelschlager-ai/chinese-coach-pwa/pull/229) | Course UI / HSK1 and HSK2 | Course audit stage 1: HSK2 progress, HSK1 pronouns and pinyin | Open; preserve until diff/coverage verification |
| [#228](https://github.com/trommelschlager-ai/chinese-coach-pwa/pull/228) | Release / QA / offline | Panda Go 1.0: restore comprehensive course QA | Open; preserve until diff/coverage verification |
| [#211](https://github.com/trommelschlager-ai/chinese-coach-pwa/pull/211) | Brain / ordinary Panda AI | DRAFT v544 Panda AI: справа оставить «Все темы» и «Уроки», убрать «Тренажёр» и длинный fallback | Open; preserve until diff/coverage verification |
| [#206](https://github.com/trommelschlager-ai/chinese-coach-pwa/pull/206) | Brain / ordinary Panda AI | Panda AI v541: restore approved Panda screen + friendly Chinese name dialogue | Open; preserve until diff/coverage verification |
| [#201](https://github.com/trommelschlager-ai/chinese-coach-pwa/pull/201) | Street AI / voice call | [BLOCKED / DRAFT] Panda Street animation experiments — needs hand-built art layers | Open; preserve until diff/coverage verification |
| [#209](https://github.com/trommelschlager-ai/chinese-coach-pwa/pull/209) | Tone / acoustic assessment | HSK2 урок 3: не оценивать оба тона без достаточного голоса по каждому слогу | Open; preserve until diff/coverage verification |
| [#197](https://github.com/trommelschlager-ai/chinese-coach-pwa/pull/197) | Brain / ordinary Panda AI | Panda AI: HSK1/HSK2 разговорные ответы, отрицания и вопросы (Android) | Open; preserve until diff/coverage verification |
| [#189](https://github.com/trommelschlager-ai/chinese-coach-pwa/pull/189) | Release / QA / offline | Panda Go v527: lean install cache, complete offline download and refreshed QA | Open; preserve until diff/coverage verification |
| [#187](https://github.com/trommelschlager-ai/chinese-coach-pwa/pull/187) | Tone / acoustic assessment | HSK2 lesson 3: prevent false two-syllable F0 readiness | Open; preserve until diff/coverage verification |
| [#185](https://github.com/trommelschlager-ai/chinese-coach-pwa/pull/185) | Brain / ordinary Panda AI | Panda AI: официальный каталог тем HSK 2–3 и план разговорных сценариев | Open; preserve until diff/coverage verification |
| [#182](https://github.com/trommelschlager-ai/chinese-coach-pwa/pull/182) | Brain / ordinary Panda AI | Panda AI: надёжное аудио, безопасное ASR и согласованный офлайн-пакет | Open; preserve until diff/coverage verification |
| [#161](https://github.com/trommelschlager-ai/chinese-coach-pwa/pull/161) | Course UI / HSK1 and HSK2 | HSK 2: единые 9 обложек и стиль всех 10 уроков — тестовая версия | Open; preserve until diff/coverage verification |
| [#142](https://github.com/trommelschlager-ai/chinese-coach-pwa/pull/142) | Brain / ordinary Panda AI | Panda AI: бесплатный тест на Supabase (10 ответов → 3) | Open; preserve until diff/coverage verification |
| [#140](https://github.com/trommelschlager-ai/chinese-coach-pwa/pull/140) | Brain / ordinary Panda AI | Panda AI: model A quota pilot (10/day for 30 days → 3/day) | Open; preserve until diff/coverage verification |
| [#112](https://github.com/trommelschlager-ai/chinese-coach-pwa/pull/112) | Brain / ordinary Panda AI | DRAFT Panda AI v411: 10 MP3 uploaded + CI passed — Android listening sign-off pending | Open; preserve until diff/coverage verification |
| [#116](https://github.com/trommelschlager-ai/chinese-coach-pwa/pull/116) | Release / QA / offline | QA: допродажная проверка ссылок HSK1 и аудио Panda AI (без изменения дизайна) | Open; preserve until diff/coverage verification |
| [#81](https://github.com/trommelschlager-ai/chinese-coach-pwa/pull/81) | Brain / ordinary Panda AI | Panda AI v322 — гибридный локальный AI в существующей Панде (тест, без API) | Open; preserve until diff/coverage verification |
| [#78](https://github.com/trommelschlager-ai/chinese-coach-pwa/pull/78) | Brain / ordinary Panda AI | Panda AI v307 — 学习中文 → 我学习中文 с оригинальным голосом B01–B10 | Open; preserve until diff/coverage verification |
| [#74](https://github.com/trommelschlager-ai/chinese-coach-pwa/pull/74) | Course UI / HSK1 and HSK2 | HSK 2 · светлый дизайн, HSK 1-повторение, знакомство и разговорная практика | Open; preserve until diff/coverage verification |
| [#65](https://github.com/trommelschlager-ai/chinese-coach-pwa/pull/65) | Brain / ordinary Panda AI | Panda AI — разговорная практика без платного API по всем 7 урокам (бета) | Open; preserve until diff/coverage verification |
| [#54](https://github.com/trommelschlager-ai/chinese-coach-pwa/pull/54) | Archived-candidate voice evaluations; retain until coverage verified | Panda Go HSK1: настоящая женская озвучка Юэ Тань — аудит покрытия и MP3 | Open; preserve until diff/coverage verification |
| [#53](https://github.com/trommelschlager-ai/chinese-coach-pwa/pull/53) | Archived-candidate voice evaluations; retain until coverage verified | Panda Go: Delicate — 6 отдельных пробных китайских MP3 для проверки произношения | Open; preserve until diff/coverage verification |
| [#52](https://github.com/trommelschlager-ai/chinese-coach-pwa/pull/52) | Archived-candidate voice evaluations; retain until coverage verified | Аудиопрослушивание: четыре новых женских китайских голоса на медленном темпе | Open; preserve until diff/coverage verification |
| [#48](https://github.com/trommelschlager-ai/chinese-coach-pwa/pull/48) | Archived-candidate voice evaluations; retain until coverage verified | Аудиопроба Panda Go: новые женские голоса на китайском, без замены действующих | Open; preserve until diff/coverage verification |
| [#40](https://github.com/trommelschlager-ai/chinese-coach-pwa/pull/40) | Release / QA / offline | Audit candidate: fix dialogue loading and 39 vocabulary images; release blocked | Open; preserve until diff/coverage verification |
| [#19](https://github.com/trommelschlager-ai/chinese-coach-pwa/pull/19) | Archived-candidate voice evaluations; retain until coverage verified | v74: softer Xiaoxuan voice for all Pinyin A–Z samples | Open; preserve until diff/coverage verification |

## Acceptance order
1. Baseline CI: fix actual install budget and route checks; no weakening of assertions.
2. Brain: compare shared modules across #309/#311/#336 with #338, preserve separate voices and UI. Test both text and ASR with contextual time, negation, age, repair, memory and corrections.
3. Speech: keep V6/V7 research isolated until labeled acoustic comparison and iFLYTEK end-to-end pass; preserve original recordings; no false pass on missing evidence.
4. Courses: audit all reachable HSK1/HSK2/Street lessons, audio coverage, navigation, progress, and no-scroll mobile viewports 360/393/412/430. Complete approved Street HSK2 lesson 1 only; no new course scope.
5. Release: actual Android mic and playback, approved MP3 coverage, all required CI green, deployment smoke and rollback plan. No main merge or old PR closure before verification.

## Not yet verified
Full local clone/test execution unavailable in current environment (DNS to github.com unavailable); connector-based read/write works. Exact runtime checks on combined head, full branch inventory outside open PRs, artifacts for acoustic replay, hardware Android mic, and actual deployment remain pending.

## Second integration checkpoint
- CI 46651977560 confirmed HSK1 current inline map (7 routes, sequential locks, offline media) and 199 install URLs / 4,897,007 bytes under unchanged 5 MB cap; course still failed old-map assertions and missing exact HSK2 storyboard query. Added missing query and replaced historical static map assertions with actual route execution, retaining historical protected-file checks and latest main map bytes. New CI pending.
- CI 46651977234 (My Day ASR and audio reliability) and 46651977388 (42 exact MP3 QA) succeeded on first combined head; not evidence of live hardware or acoustic evaluation.
- Imported #336/#311 call module, approved preview changes, shared grammar assessment and source QA/docs by exact non-conflicting hunks. Preserved current course guided practice; two conflicting lesson-script hunks are intentionally NOT imported (need reconcile call entry with guided progression, not replace guided renderer). Exact versioned call and brain URLs included in explicit offline manifest. #309 broader natural-dialogue merge remains pending; no claim of completed Panda Brain 2.0. All new code remains in draft integration PR #340 and requires CI.

## Third integration checkpoint
- Fixed cache-list JSON compatibility (comment introduced in integration broke two legacy parsers). HSK1 current map protected by exact Git blob SHA instead of inaccessible historical commit. HSK2 legacy DOM harness now tests the actual production redirect in an isolated VM and runs the legacy engine separately. Six current main-menu links tested instead of retired two-link layout. CI pending.
- Selected #309 natural-language handlers wired directly into Street brain, preserving existing Street greeting/busy rules, assessment API and male exact playback. Ambiguous bare time now asks an activity question before semantic planning; unconfirmed ASR does not update memory in the new path. Added regression tests. Broader #309 lesson-call-introduction UI, remaining HSK2 design tests, archived-home checks and Street course cover QA still need reconciliation. No main changes.

## Fourth integration checkpoint
- On 193cffb, 18 workflows succeeded (including shared natural handlers, Street call pilot, mobile browser, HSK2 six-screen functional checks and Android voice pilot); five failed and five skipped. No real device evidence.
- Added 16 missing explicit offline cover dependencies (+2,262,787 bytes), including all seven Street illustrations; historical art unchanged. Corrected old home version parser, checked exact current six-link art/menu and old asset hashes; migrated remaining legacy speech harness and real course-menu link locator.
- Reconciled Street call entry with guided progression: after two correct guided replies unlock the next lesson and expose existing lesson-1 call or lesson-3 conversation, without replacing the approved cover or bypassing locks. Browser QA now exercises approved cover geometry/hash, wrong/correct replies, persistent completion and locked lessons. Full CI pending; remaining speech palette assertion and Tone/iFLYTEK remain blockers.

## Fifth integration checkpoint
- On 4a28ba0: 20 passed, 3 failed, 5 skipped (28 workflows). Both AI voice/dialogue/memory checks, unified free chat, HSK2 learner regression and six-screen functional checks passed. Offline check: 199 install URLs / 4,897,958 bytes, 4,175 optional resources. No real-device evidence.
- Remaining course failure: legacy v152 expected a static concatenated lesson title. Current rendered map contract now validates exact seven numbered titles and links; legacy lesson functional tests retained.
- HSK2 speech check found zero-sized art in About Me due to inline CSS hiding .pg-speech-art. Removed that item from the broad hide selector; no art replacement or palette change. Added explicit nonzero minimum size assertion, retain aspect/gap/scroll/voice checks.
- Street examples failed readability on tall mobile viewports. Restored reviewed font minima on tall displays only; compact short-screen rules unchanged. Retain all overflow assertions; log measured sizes for failures. Grammar tall-screen minimum also restored (existing test).
- Street HSK2 visual gate had been skipped by its branch condition; enable it on the designated integration branch only. No production routes added.
- Tone research: branch audit/iflytek-street-20261130 head 4a4fc1d17f8dec5f574c2aa4cd334ccc8b957fee documents successful authentication but failed 16-request controls (0/4 matched-highest); paired replay #9 run 46642535986 documents main Praat contour coverage 12/14, diagnostic alternate 14/14 with suspect contours, V6 proxy 12 false accepts / 66 rows, V7/V7.1 0 graded / 66. Keep research branches isolated; no batch requests, grading release, threshold changes or audio replacement. Independent native control audio and human review remain necessary. Source: docs/iflytek-contour-recovery-20261201.md and docs/iflytek-control-results-20261130.md in audit branch. Latest integration fixes pending CI.

## Brain memory reconciliation (PR #306)
- Imported only the four conflict-free bounded-memory hunks and three matching tests from #306: summaries of reviewed confirmed name/city/profession/family facts, explicit study-focus deletion/replacement, contextual short preferences, optional focused review. Added unknown-field/opt-out and unconfirmed-ASR no-write checks. Shared opt-in and exact-audio boundaries remain in place. Corrected bú zài sandhi in the new deletion phrase. Kept #338 short-answer behavior: do not activate the old mandatory full-answer coach in ordinary conversation, and do not wholesale replace newer preview/core or grammar modules. Other #306 hunks still require separate reconciliation. CI pending.

## Sixth integration checkpoint
- 672cac8 checks: HSK1 foundations now passed; next legacy failures v172/v175 use retired v373 DOM. Updated those checks to execute the real current seven-route map and six-link home, preserve exact archived artwork, and test actual lock labels, tap prevention and progress non-mutation. No historical gate code removed.
- HSK2 full-cover workflow failed only obsolete data-lesson overlay links. All ten original PNG checksum/dimension checks retained; new checks require all current jade catalog links, per-lesson cover renderer bindings, exact ten active cover Git blob hashes and their offline presence. No images changed.
- HSK2 About Me speech art had restored visibility but generic premium detail-hero display:block forced 336px image and stacked message; scoped speech grid restores side-by-side layout. No palette or audio change; CI pending.
- #260 verified all 27 split audio files and three original MP3s equal the import PR by Git blob and size, all 27 registered and in offline pack. Recorded in PR #340 comment 7312973819. Not a tone correctness guarantee.

## Seventh integration checkpoint
- ca291ba completed 23 successful workflows, 3 failed, 4 skipped. HSK2 exact historical/active cover hashes and route gate now passed; Street HSK1, Street HSK2 pilot, both AI and memory passed again. Installation shell remained 199 URLs / 4,897,958 bytes.
- Both check chains reached obsolete static route assertions in v189. Reconciled all three remaining static map assertions in the v189/v203/v213 scripts in one batch; retain functional screen/audio checks and shared exact route contract.
- HSK2 mobile acceptance now tests all 10 actual destinations and individually identified three preview lessons, exact six current main menu links and their viewport hit areas, not old four-link home or aggregate demo header. Existing vocabulary overlap and progression assertions retained.
- HSK2 speech grid advanced past About Me. Next assertion compared jade message border with retired pink-theme gold. Current jade stylesheet overrides --jade-border (#c6aa76); assert exact active color, retain illustration frame and geometry/audio tests. No production code, images or original audio changed in this checkpoint. CI pending.

## Street routine clarification reconciliation
- PR #305 exact patch review: recovery, visible reply replay, topic selection, same-origin navigation, selected prompt, playback-aware follow-up, initial greeting and history resume are already present in newer integrated UI; both test-file patches already present. Do not bulk-merge its older preview page. Keep source PR pending final unique-change inventory.
- Reused bounded clock/action vocabulary from #304 in existing basic-context module. Street now carries explicitly stated time into the immediate action reply (8点 → 睡觉), asks for day part if needed, accepts short contextual replies, and clears context on start/topic/mode change; no durable clock facts or acoustic scoring. Existing #338 ordinary Panda short-answer behavior retained, old mandatory repetition not re-enabled. Added tests for both semantic modes, low-confidence ASR, 24-hour/half-hour/minute inputs, invalid hour and stale context. CI pending.

## Eighth integration checkpoint
- 484ae03: completed Chinese course QA (46662182648) and HSK2 reported mobile regressions (46662182568). Completed speech QA run 46662182465 passed lessons 1–8 at 360 px, then stopped at old 320×320 intrinsic Health art requirement. The active current file assets/hsk2-premium/health.webp (Git blob e7efc4bed52b0a9a728e99763d2b0e59457b47c5; WebP VP8 header 512×341) is also used unchanged in #319. Retain the source and verify exact path, intrinsic dimensions, square frame and aspect-preserving object-fit:cover. Original art hash is still guarded by HSK2 cover QA. No image or CSS alteration in this change. Full 10 lessons × 3 widths still pending.
- 5105cae adds contextual clock carry-over; its own fresh CI must pass before release. Main unchanged. No older source PRs closed until unique changes verified.

## Ninth integration checkpoint — complete Street HSK2 audio staging
- d75d6e8: 25 successful, 1 failed, 4 skipped. Full Chinese course QA, all HSK2 speech/layout and reported mobile regression gates passed; Street HSK2 pilot captured 64 screens, no errors or vertical overflow across four widths. Only Non-Stop learner replay wait timed out (run 46663079658); requested rerun on identical SHA, do not disable assertions.
- Source #335 advanced 11 commits from c4ff1c6 to bcde627. Imported exact new blobs, after comparing modified-file baselines and checking for collisions. All 31 staged clips, manifest, original recording, zip and native-review page preserved; existing two exact owner-approved legacy male clips reused by source flow. Five lesson phrases already registered; remaining 31 pending native text/tone/voice review. No automatic approval or pending playback, no main merge. Source staging workflow is restricted to its original feature branch. All 36 base audio items now have a file; not proof of all dynamic call reply coverage.

## Street HSK2 offline and native-review boundary
- Added 17 missing exact pilot resource URLs to explicit full-download pack (7117867 bytes). No install shell additions; approved image blobs unchanged. The 24 required paths include existing shared Hanzi Writer, local stroke data, approved male clips and four art references. Runtime still isolated pending release.
- Added read-only CI validation of all 31 pending clips and unchanged original by SHA-256, exact archive bytes, ffmpeg decoding and all required offline paths. Pending recordings deliberately excluded from runtime and full learning pack. This verifies import integrity, not Mandarin correctness. CI pending.

## Remaining #319 visual acceptance reconciliation
- #319/#315 bulk copies conflict with current jade styles. Kept existing current palette and speech art fixes. Ported only exact outstanding lesson-7 audio positioning and horizontal card palette selectors; kept Examples locked but suppressed its redundant decorative marker. Matched the approved grammar-explanation color on dark workspace only. Existing artwork and audio unchanged.
- Expanded targeted HSK2 mobile acceptance from 3 to 6 viewports (320, 360, 375, 393, 412, 430 px), with exact grammar colors, disabled Examples state, workspace width, and audio hit-box containment. All current route and progression tests retained. New CI pending.
- On 9cdee2d the previously timed-out Non-Stop learner replay succeeded without changing its test; on 088a809 the new staged-clip decoding/manifest/offline closure step passed (run 46664817672, job 142703749615). Physical Android and tone calibration remain separate gates.

## Tenth integration checkpoint
- d28eac0: 24 pass, 2 fail, 4 skipped. One failure was infrastructure only (Ubuntu fonts-ipafont download timed out before browser install; run 46665405948, rerun requested). Other failure: #319 Day grammar text remained white because it is nested and has .hint; corrected narrowly scoped descendant selector and specificity. No artwork/voice edits, retain six-width mobile tests.

## Street HSK2 voice recovery closure
- Added single active recognition attempt, 12-second watchdog, error recovery, screen-change cancellation, stale-event protection and explicit learner confirmation. Browser gate exercises simulated error and retry at four widths. Real Android remains unverified. No recording or tone approval.

## Eleventh integration checkpoint
- 809a3b3: 25 successful, 1 failed, 4 skipped, all completed. Street HSK2 visual pilot (46669095854), Android voice simulation and unified chat passed. HSK2 reported mobile regressions 46669096917 still failed exact grammar hint color. Cascade analysis: general `.hint:not(.good):not(.bad)` has three class-level selectors, whereas `.grammar-explain.hint` had only two. Match the same exclusions in the more specific later selector (four class-level selectors). Retain exact expected color and six-width acceptance. CI pending. No audio or artwork modifications.

## Branch inventory and evidence archive
- Remote inventory: 463 branches, 65 open PRs, including #340; saved exact heads in docs/panda-go-branch-inventory-20261201.json. Categories {"other-not-yet-reviewed":296,"open-pr":64,"research/audit":13,"backup":88,"integration":1,"production":1}. Listing only, not semantic review; no branches deleted or PRs closed.
- Seven recent branches outside open PRs compared. Street HSK1 audit d0f31ca is an ancestor with no unique commits. Street call 01933d1 and wake-time d04b824 contain unique changes and require reconciliation; HSK2 audit/vocab and premium menu need content-level review. Research branches remain isolated. #334/#325 assets not present in integration.
- Archived 16 exact audit evidence files from 318335d, including 620-input stress corpus, metrics and counterexamples. These measure old 10c5845, not current integration. Preserve evidence and limitations. No runtime changes in this commit.

- Reconciled branch-only 01933d1 (19 commits after 10c5845) into the integration tree: both modified source/test baseline Git blobs matched exactly; copied its four changed files, added new self-correction and semantic-alias tests to CI, adjusted all explicit pack byte counts. Existing improvements cover invalid clock, contradictory answers, self-correction and conversational aliases. No new audio or UI replacement. Source branch had no PR-triggered workflow results; fresh integrated CI required.

- Reconciled branch-only d04b824: bounded wake-time statement handler and both tests, retained current imports and cache URLs with worker cache bump. The shared natural handler is already used by both Panda characters. No new audio, grading or mandatory repetition. Fresh integrated CI required; source had no PR-triggered workflow results.


## Street HSK2 conversation audio pack 01 — 2026-12-02
- Source [#342](https://github.com/trommelschlager-ai/chinese-coach-pwa/pull/342), tested HEAD 70d03e7bcabb4b334957f51e17f80ce213e1f8dd; [Actions 46787882564](https://github.com/trommelschlager-ai/chinese-coach-pwa/actions/runs/46787882564): all 15 MP3 decoded and hashed; 45 actual playback events across 360/393/412 px, call reactions passed in the separate existing course.
- Selectively ported original Git blobs and exact male registry, preserving prior nine batches, all previous offline references and reconfirmed pilot artwork. Added pilot exact greeting and first-question spoken hint, plus regression and decoding assertions. Settings Yunjian male, -15%, +10%, pitch 0. Owner approved implementation without repeat native review; previous voice reviewed, no claim of separate native assessment of every new clip. The separate 31-clip staged lesson audio remains pending and excluded from runtime.
- Current ten-topic course / personal-question changes in #342 not bulk-merged into this older integration snapshot; reconcile current main and pilot separately. Integrated pilot browser and overall release checks pending; real Android device test and publication not confirmed. No merge to main.


## Reconcile current production and isolated course audio — 2026-12-02
- Main 66bb1e87e5fcbb94c132aa28128fd95699bfd087 had nine changed files since the integration fork. Five existing modified files were verified byte-identical to the fork in integration; their current-main blobs were preserved, along with the cafe scene. The tested #342 course module and entry HTML were retained, with a separate copy of the current production course CSS to avoid overwriting the approved pilot CSS. Both course variants remain available; current navigation keeps its existing ten-topic course, including lesson 2 personal questions. No arbitrary curriculum replacement.
- Added optional offline references and the proven 15-clip browser gate to integration; the old pilot is unchanged by the course transplant. Source branch 70d03e7bcabb4b334957f51e17f80ce213e1f8dd; integrated tests pending, no production release yet. Real device microphone and remaining release gates still require verification.
