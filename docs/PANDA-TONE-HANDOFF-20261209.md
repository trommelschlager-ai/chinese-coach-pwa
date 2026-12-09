# PANDA TONE — точка продолжения 09.12.2026
## Продолжить отсюда, не начинать заново
Репозиторий trommelschlager-ai/chinese-coach-pwa. Рабочая ветка experiment/iflytek-call-pilot-20261209. Последний проверенный результат перед этим handoff: b0008ce8d4afff106e611c0e8b16cf16d5da955d. Основной курс, main, утверждённые голоса и дизайн не изменены. Не использовать TinyFish, HeyGen, Vercel. Не запрашивать новые записи или расходовать iFLYTEK без обоснованной необходимости.
## Что подтверждено
- Локальный диагностический экран: https://panda-iflytek.anton-tuchinn.workers.dev/diagnostic/index.html. Шесть пользовательских записей получены, JSON panda-tone-diagnostic (2).json. Не путать с owner pilot. Локальная диагностика не требует пароля и не вызывает iFLYTEK. Аудио пользователя не помещено в GitHub; при необходимости взять исходный JSON из архивного чата или пользовательского файла.
- Исследование частоты и фильтр: docs/panda-local-diagnostic-quality-20261209.md; scripts/panda-pitch-quality.mjs и test-panda-pitch-quality.mjs. 580 кадров, 20 помечены как сомнительные, 560 оставлены. Это не 20 доказанных ошибок. Фильтр не внедрён в уроки.
- DTW: docs/panda-owner-boundary-sensitivity-20261209.md, scripts/audit-panda-owner-boundaries.mjs. 3 пары, 24 переноса внутренних границ, максимальное расхождение двух вариантов 20 мс; не доказательство точности границ. Первоначальный расчёт — локальная реплика NumPy, не точный запуск JS на личном JSON.
- Подтверждённый точный JS replay: docs/panda-native-boundary-replay-results-20261209.md. GitHub Actions run 48246179750, job 148105122691, success. 52 записи, 191 слог, 0 сбоев, 0 запросов iFLYTEK. 46 естественных фраз/167 слогов, 6 составных контрольных записей/24 слога. На искусственных стыках median Panda 52.5 мс, MFA 30 мс; P90 Panda 190 мс, MFA 360 мс. На естественных фразах расхождение Panda/MFA median 40 мс, P90 100 мс; 188/334 endpoints <=50 мс. Контуры естественных слогов 161/167 energy, 160/167 MFA, 159/167 MFA+guard. Независимой человеческой фонетической разметки нет. Не заявлять точность классификации тонов.
- Старый MFA run 47614219007, artifact 15972782450 (истекает 13 декабря); новый replay artifact 16257057404 (истекает 23 декабря). Сводные числа закреплены в отчёте; полный архив строк остаётся временным в Actions, его следует сохранить/восстановить отдельно. Рецепт восстановления и frozen commits: .github/workflows/panda-native-boundary-replay.yml, scripts/replay-panda-native-boundaries.mjs. Исходная запись носительницы: commit a4ba20409fb560e0403c58d251d1e9de7491254c, исходный MFA код d89a24678dc48abbaebafde83e72f5f7ed705357.
## iFLYTEK
- audit/iflytek-street-20261130: docs/iflytek-native36-results-20261209.md, run 48195742784. Четыре фиксированных клипа 妈麻马骂: 4/4 правильных prompt максимума, 12/12 неправильных prompt ноль. 10 ноябрьских фраз повторены; не независимая проверка ошибок учеников.
- Paired replay run 48197590955, scripts/audit-tone-paired-replay.py в ветке audit/iflytek-street-20261130. Сравнение V6/V7/V7.1 на тех же четырёх клипах, 16 зависимых сравнений. Не повторять платные запросы.
- В текущей ветке docs/iflytek-owner-paired-v3-20261209.md: три пары пользовательских фраз с результатами 100/100, 100/100, 80/60. Намеренные ошибки не подтверждены акустически; отдельные записи от локального JSON, не сравнивать как одинаковое аудио.
- Owner pilot: лимит 36 глобально, остаток не утверждать без проверки. Не раскрывать секрет/код доступа; не менять Cloudflare production; публичная оценка закрыта. iFLYTEK prompted assessment не заменяет свободное ASR.
## Следующий конкретный шаг
1. Сохранить числовые артефакты (не личное аудио) до истечения срока, если доступно. Не повторять уже успешный replay только для красивого отчёта.
2. Использовать frozen paired controls и имеющиеся эталонные записи для проверки распознавания 4 тонов при фиксированных границах и сравнения чувствительности к границам. Отдельно считать неверные принятия, неверные отклонения и abstention/нет оценки. Разделять реальные клипы, зависимые сравнения, словарные/контрольные метки и подтверждённые носителем ошибки. Не обучать и не подбирать пороги на тестовых данных.
3. Проверить контекстные тоны (不/一, третий тон, нейтральный тон), не считать словарный тон автоматически реальным.
4. Без надёжных меток ошибок ученика и проверки текста не включать красные отметки/автоматическую оценку. При недостаточной достоверности показывать только контур, не штрафовать прогресс. Утверждённые голоса Yunjian и остальные аудио, дизайн, уроки не менять.
## Что не закончено
Достоверное распознавание ошибок тонов в связной речи, независимая разметка слогов ученика и интеграция в Panda AI/Street. Нет фоновой работы ChatGPT; статус Actions проверять непосредственно. Изменения сделаны только в исследовательской ветке.


## Continuation after the original handoff (2026-12-09)
- Frozen baseline archived in qa/panda-tone-frozen-20261209 and docs/panda-tone-frozen-baseline-20261209.md.
- Fixed-boundary diagnostic run 48253249115 success: V6 proxy 18/36 false accepts for each boundary, V7/V7.1 abstained. See docs/panda-tone-fixed-boundary-results-20261209.md.
- Reference interval audit run 48254448688 success: full isolated references reduced false accepts 18/36 to 3/36 on dependent fixture slots, with 36/48 abstentions. No production readiness. See docs/panda-tone-reference-interval-results-20261209.md.
- Cross-source run 48255004605 failed due to missing ffmpeg; workflow fixed at 9af7834dc8d5d950d1ab370d696baf6906836ebb; retry 48256625836 in progress when recorded. Verify actual result before conclusions.
- Added separate research context contract test and docs/panda-tone-context-contract-20261209.md. Tests are not acoustic validation. Next: read cross-source and context run results, then validate contextual acoustic evidence and independent learner errors before any grading. No production changes or new iFLYTEK calls.

- Cross-source retry 48256625836 succeeded: full/full 0/12 false accepts, 1/4 false reject (third tone), 9/16 abstentions. Context contract 48256780819 succeeded (39 guard cases). Both summaries preserved. See docs/panda-tone-cross-source-context-results-20261209.md.
- Next: contextual acoustic audit (Panda/Praat) on 191 frozen segments plus eight isolated recordings; results pending. No grade, no production changes.

- Context acoustic run 48257569929 successful, 160/167 shared contours, third-tone P90 disagreement 4.977 semitones; see docs/panda-tone-evidence-gate-20261209.md. New research evidence gate saved; tests pending. No grades or production changes.

- Evidence gate replay 48258165404: 155 contour-only, 5 review, 7 insufficient of 167 natural syllables; all 24 fixture contours. Summary preserved. Next learner boundary replay on 1335 existing OMPAL labels; see docs/panda-tone-learner-boundaries-20261209.md. No production changes.

- Final learner replay 48258786809 completed successfully; diagnostic-only call integration in separate preview, toneEvidence=1. See docs/panda-tone-call-integration-20261209.md. No threshold fitting; tests and physical smartphone validation pending.

- Call smoke 48264028271: worker unit passed; browser stopped at app consent guard. Retry test now follows actual consent dialog. Separate pre-existing offline cache mismatch v285/v587 blocks release. Keep main untouched.

- Browser 48264964824 captured 3.5 s, decoded, auto-opened tone dialog and returned no grade; failure was missing explicit no-grade wording for insufficient signal. UI wording fixed for evidence pilot; retry includes approved Xiaoxiao clip via virtual mic. No main/production changes.

- Diagnostic browser milestone 48266024299 SUCCESS, both scenarios. 4 voiced frames insufficient, 149 voiced frames measured with approved Xiaoxiao virtual mic, both no grade. See docs/panda-tone-call-integration-20261209.md and qa/panda-tone-frozen-20261209/call-browser-summary.json. Preview-only close-button fit follow-up pending. No automatic grading or main deployment. Next practical milestone: verify follow-up browser run, then authorized isolated HTTPS preview + physical phone check. Existing cache mismatch is a separate release blocker. No need for new research versions.

- Final browser regression 48266850417 SUCCESS incl. close button. Both virtual microphone scenarios pass (4 insufficient / 149 measured frames), grade null. Packaging isolated HSK1 diagnostic phone preview with allowlisted assets and separate origin replay; no existing hosting changes. New package verification pending. Do not claim live URL before actual deployment or tone accuracy before independent validation.

- Standalone package 48372874000 SUCCESS. 154 files, 4,032,756-byte ZIP; all hashes verified after download. Artifact 16318388677 (expires 2027-01-08), see phone-package-summary.json. Browser tests on package pass. Remaining blocker is independent HTTPS hosting access and real phone test; no automatic grades, no main changes.

- Found repository's existing Cloudflare deployment mechanism; added separate assets-only Worker deployment for pinned verified package. Name panda-tone-phone-ef930f5b, no overwrite of existing services, no iFLYTEK calls or production change. Check actual deployment workflow result before sharing HTTPS URL; phone test remains pending.

- Separate static Worker deployed successfully in 48382471228; 153 assets uploaded. Bulk HTTPS check returned unidentified 404; new read-only HTTPS verification workflow logs exact failing paths and tests actual call origin. No redeploy or production change. Phone test not complete.

- Owner phone screenshots confirm measured contours but Android ordinary speech currently disables parallel capture. Added opt-in toneAuto=1 single recording with pinned local ASR and silence stop, same clip for F0, automatic inline display, unverified text confirmation retained. Separate new Worker only after real local-ASR virtual-mic test. No production changes or vendor calls. Test and deployment pending. Prior HTTPS 153/153 assets passed; three absent routes returned 403 (not 404); both live browser scenarios passed.

- Automatic preview run 48396417200 failed only at the visibility assertion: actual local ASR returned 你好 and F0 measured both syllables in one 1.9 s recording, 42 voiced frames, grade null, manual false; draft opened composer over graph. Artifact 16330716480. Added inline transcript confirmation/edit actions for automatic mode, no composer auto-open; regression checks visible graph + confirmation preserves capture. Retry pending; not deployed yet.

- Automatic Android preview run 48397248361 / job 148636913569 SUCCESS. Real local ASR and virtual microphone: 你好, 42 voiced frames, manual false, grade null. Inline graph visibility and transcript confirmation/recording retention assertions passed. Separate static Worker deployment succeeded, 159 assets uploaded, URL https://panda-tone-phone-auto-20261209.anton-tuchinn.workers.dev/panda-ai-tone-evidence-preview.html?call=1&lesson=1&from=hsk1-first&tone=1&toneEvidence=1&toneAuto=1 . Physical Android test and post-deployment browser verification still pending. First load ~38 MB. No production changes or automatic grading. Next: owner phone test before additional modifications.


## Automatic chart finalization (2026-12-10)
- The existing automatic, one-recording ASR + tone path is retained. Mobile tone cards now use 34–36 px charts, full row width, subtle horizontal guides, and distinct dashed gold pedagogical curves plus solid turquoise measured curves. Neutral tone is a short context-dependent pedagogical guide, not a native-speaker recording. No score is added.
- Added a contextual reference for 谢谢 (xiè xie: lexical 4–4, neutral second syllable) and contract checks for the seven requested phrases, including third-tone sandhi.
- Updated the isolated Worker workflow to use a new service name, leaving the current preview untouched. Browser checks for 你好, repeated responses/model reuse, and an approved Xiaoxiao source clip for 早上好 are queued. Test and HTTPS deployment results are pending; open the URL and verify Actions before claiming completion.

### Mobile browser verification, 2026-12-10 (Moscow)

- Chromium 393 × 873 with a virtual microphone confirmed 你好 twice in one call. The chart used 36 px SVGs (previously 11 px), both colors, no page scroll or control overlap, and the same capture survived text confirmation. The local model was reused. Evidence: [run 48412517553](https://github.com/trommelschlager-ai/chinese-coach-pwa/actions/runs/48412517553).
- The same run recognized 早上好 and displayed three syllable cards, but the cropped approved fixture left the contour for 好 unmeasurable. The next run uses a slightly longer audio excerpt. Cloudflare deployment remains gated on browser tests. All seven phrase targets passed unit checks. Live microphone testing on a physical phone remains pending.

### Published preview

[Open the isolated HTTPS preview](https://panda-tone-phone-auto-final-20261210.anton-tuchinn.workers.dev/panda-ai-tone-evidence-preview.html?call=1&lesson=1&from=hsk1-first&tone=1&toneEvidence=1&toneAuto=1). Cloudflare deployment and both Chromium cases passed in [run 48412950973](https://github.com/trommelschlager-ai/chinese-coach-pwa/actions/runs/48412950973). The live HTTPS page was opened in Chrome and accepted the incoming call. Browser screenshots and measurements are in [the run artifact](https://github.com/trommelschlager-ai/chinese-coach-pwa/actions/runs/48412950973/artifacts/16339046443). Each of the five syllable charts measured 36 px. The chart bottom was at 749 px and the controls started at 760 px on the 393 × 873 viewport. Both cases used approved audio via a virtual microphone. The remaining five phrases were verified through unit tests only. Physical phone microphone and latency remain unverified.
