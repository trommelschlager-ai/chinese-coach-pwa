# Panda Street HSK 2 — визуальная проверка Design Lock 2.0

final result: blocked

Открыт вопрос точного визуального соответствия. Проверка учебных действий и полная матрица снимков дают воспроизводимые результаты для приёмки.

## Материалы проверки

- Базовый коммит ветки и PR №335 — `0bc1dfc085889a9df0c73c17e49a814a2adc7ce0`.
- Источники — утверждённый стандарт и 13 детальных PNG из `docs/design-lock/references/`. У всех 13 оригиналов размер 941×1672. Обзорный стандарт задаёт общие требования, а детальные PNG задают целевые композиции.
- Playwright использует Chromium и плотность 1. Снято по 13 исходных экранов в размерах 360×640, 393×740, 412×800, 430×932 и 1366×768. Отдельно снимались второй экран слов, письмо, обзор фраз, дополнительный конструктор, реплика в активном звонке и итог после ответа.
- Сравнительная галерея из отчёта содержит исходные PNG и снимки реального интерфейса. На контактных листах сохраняются пропорции, столбец урока на компьютере показан отдельно. В оригиналах звонка присутствует системная строка состояния телефона. Веб-страница показывает собственную шапку.
- На экране сообщений сверялось состояние до ответа. Для итога сверялся явно подписанный пример. Состояние после ответа дополнительно проверялось по данным, введённым в ходе теста.

## История визуальной проверки

1. На 360×640 кнопка основного аудио перекрывала иероглифы на экране фраз. Значок помещён в собственную область 46×46. При повторном сравнении читаются фраза, пиньинь и перевод.
2. На экране секретов обнаружен выход фрагмента оригинального значка за габариты кнопки. Поправлены координаты фрагмента и размеры кнопки. В регрессию добавлена отдельная проверка габаритов.
3. В аудировании исправлены формулировка задания и варианты ответа. Основная запись соответствует фразе из оригинала. Прежний диалог сохранён как самостоятельный вариант с исходными MP3. Сравнение подтверждает композицию плеера, двух скоростей и списка ответов.
4. В активном звонке использованы фрагменты оригинальных кнопок и пиктограмм, а портрет и таймер сохраняют свои DOM-элементы при смене реплики. Контрольные снимки показывают те же положения портрета в начале звонка и после ответа.
5. На итогах восстановлены рамка и подписанный пример из макета. Пример проигрывается из двух соответствующих утверждённых записей. Снимки после ответа показывают историю, составленную из ответов ученика.
6. GitHub Actions №393 показал выход экрана ключевых фраз за окно 1366×768 на 16 px. На низких настольных экранах скорректированы отступы, кегль основной фразы и минимальная высота иллюстрации.

## Мобильная проверка закрытой версии

На пользовательских снимках входящий звонок открывался без портрета и пиктограмм, дополнительные слова обрамлялись коричневыми полосами, а бамбук пересекал пиньинь в карточке секрета. Входящий и активный звонок теперь используют отдельные растровые фрагменты тех же оригиналов. Карточки двух дополнительных слов используют собственные пропорции иллюстраций. С обложки убраны повтор номера урока и стыки в кнопке запуска. Браузерная проверка читает размеры декодированного портрета и проверяет загрузку пиктограмм.

## Единое оформление по архиву из 13 экранов

Архив `Panda-Street-13-reference-screens.zip` содержит 13 эскизов 176×313. Для переноса использованы одноимённые растровые оригиналы высокого разрешения. В общей теме используются ночная шапка с фрагментом утверждённой сцены, тёплые панели, янтарная навигация, зелёные действия и единая типографическая иерархия. В диалоге до ответа показывается подписанный пример. После отправки отображается введённый учеником текст. В обоих состояниях звонка сохранено исходное тёмное оформление с оригинальными растровыми портретами и рабочими кнопками.

Снимки при ширине 393 px сопоставлены с каждым эскизом из вложения. Варианты упражнений, таймер, подсказки, запись и переключение между примерами добавляют элементы, которые влияют на компоновку. Визуальная приёмка остаётся открытой.

## Перекомпоновка «Секретов» и «Произношения»

После сравнения с фотографиями на телефоне пересобраны два экрана. В «Секретах» добавлена навигация по четырём подразделам, номер экрана вынесен над заголовком, а иллюстрация и иероглиф объединены в одну сцену. Справка открывает пиньинь и дополнительные примеры. В «Произношении» оригинальная панда занимает всю левую часть сцены, график и состояние записи объединены в одну панель, а четыре учебных действия образуют сетку 2×2. Выбор другой фразы доступен в подробном разборе.

## Что видно в сравнении

| Экран | Оставшиеся расхождения |
|---|---|
| Обложка | Сохранены названия фактических этапов и число упражнений. Домашняя шапка содержит номер урока. В макете также показаны счётчик звёзд и серия дней. |
| Новые слова | Шесть исходных иллюстраций в сетке. Кнопки озвучки и переключение на вторую страницу меняют компоновку нижней части. У второй страницы два словарных элемента и отдельного детального эталона для неё нет. |
| Ключевые фразы | Диалог, подсказка и навигация компактнее. Кнопки смены фразы остаются видимыми для доступа ко всем выражениям. |
| Секреты | Вкладки отражают действительные подразделы. Два пояснения в блоке значений и кнопка справки отличаются от макета. Озвучка привязана к записанному примеру 忙死了！. |
| Конструктор | Есть интерактивная строка сборки, сброс и отдельный большой конструктор. Пропорции учебных карточек и расположение подсказки отличаются. |
| Практика | Вариант письменного ответа виден рядом с голосовым. На 360×640 оба действия расположены в компактной строке. |
| Аудирование | В плеере есть время фактического воспроизведения. Переключатель на исходный диалог расположен перед навигацией. |
| Произношение и тоны | График показывает схемы словарных тонов. Для записи доступно прослушивание. Отличаются окончания кривых, декоративная форма бейджа и текст состояния записи. |
| Сообщения | До ответа показан подписанный пример. После отправки в зелёной реплике отображается текст ученика. Подсказка содержит пиньинь, перевод и учебное пояснение. |
| Входящий звонок | Сохранены обратная навигация, самостоятельный звонок и пояснение «喂». Они занимают дополнительное место под основными действиями. |
| Активный звонок | Присутствуют живой таймер, повтор реплики и фактический текстовый ответ. Перевод вопроса и пропорции нижней части отличаются от эталона. |
| Street Challenge | На настольном размере используется центральная колонка. Пропорции иллюстрации и подписи перехода к итогам отличаются. |
| Моя история и итоги | На 360×640 тематическая сцена компактнее и используется укороченная шапка. Фактическая история и блок прогресса меняются в зависимости от ответов. |

## Проверка функций

Проверяются переходы по кнопкам и с клавиатуры, сборка предложений, проверка ответа, восстановление прогресса и сохранённого сообщения после перезагрузки. Chromium декодирует и проигрывает утверждённые MP3, включая последовательность «喂？» и стартового вопроса. Проверка MediaRecorder использует имитацию входного устройства ОС. Проверка обработчиков ASR использует симулированные результаты распознавания. Физический микрофон телефона, точность онлайн-распознавания и акустическая оценка тонов остаются непроверенными.

---

# Panda AI scenic layout QA

final result: passed

Scope: restore the supplied continuous landscape and the approved mobile composition while retaining the real conversation engine.

## Evidence

- Source visual truth: `/workspace/scratch/a35ed0633324/upload/02-35749.png` (864 × 1536).
- Supplied clean background: `Cherry Blossom Lake Garden.png`; optimized delivery asset `assets/panda-landscape-v350.webp`.
- Browser-rendered implementation: `/workspace/shared/panda-ai-scenic.jpg` (540 × 936, app-only crop from a 1363 × 936 browser viewport).
- Combined comparison: `/workspace/scratch/a35ed0633324/panda-design-comparison.jpg`.
- Density normalization: source status bar excluded, remaining content resized to 540 × 936; implementation captured at 1 CSS pixel per image pixel.
- State: topic panel open; three real conversation messages. The reference contains an illustrative conversation plus introductory speech simultaneously. The implementation displays the actual current utterance, so wording and speech-card height differ intentionally.

## Comparison history

1. P1: detached scenery over blue fill. Replaced with the supplied full landscape under header, history, character, input and navigation.
2. P2: opening speech overflowed. Reduced introductory copy typography, removed duplicate introductory pinyin from the speech card and enlarged available speech space. Final browser measurement: speech overflow 0 px.
3. P2: microphone exceeded the 412 × 320 viewport by 2.6 px. Capped its keyboard-state size at 54 px. Mobile Chromium regression subsequently passed.
4. P2: percentage outer padding compressed the app on desktop. Bounded padding to the app width and matched the character footprint to the reference.
5. P2: seven real topic buttons introduced a scrollbar. Increased the topic panel allowance and fitted the rows. Final browser measurement: topic overflow 0 px.

## Required fidelity surfaces

- Typography: bold purple hierarchy, readable Chinese, separate toned pinyin and Russian translation; no clipped opening copy.
- Spacing: three compact history rows, character left, speech right, topics lower left, input and rounded navigation at the bottom. Entire portrait screen fits without page scrolling.
- Colors: vivid supplied landscape; pale lilac controls, purple text and magenta active controls with bright borders.
- Image quality: original clean character and supplied landscape, preserved proportions and transparent mascot edges. No scenery fragments remain.
- Content: real transcript, verified audio and actual curriculum topics. Locked topics remain locked; the mock's illustrative Plan button is not mapped to an unrelated lesson. Generic learner avatar retained because the learner's gender/portrait is not known.

## Verification

- 58 existing conversation, audio, microphone and cache tests passed.
- Mobile Chromium QA: 4 widths × 7 heights, simulated speech lifecycle, playback animation, text submission, pinyin, topics, history and reduced motion passed.
- Live browser: playback enters talking animation; opening and closing topics works; sending 你好 produces a real reply and three history rows.
- Console: no application error observed; browser-extension metadata warnings excluded.
- Physical Android microphone not tested.

## Follow-up polish

P3: decorative topic icons and the user avatar are not pixel-identical to the illustrative mock. Standard existing controls remain in use; no fictional conversation entries are inserted.


---

# Earlier design QA

# Panda Go lessons 5–7 — v233 design QA

final result: passed

## Source and scope

Visual truth: the three approved image-gen-1/2/3 mockups from 10 November 2026, 1086×1448 pixels each. They depict lessons 5 (calendar), 6 (family portrait), and 7 (umbrella/weather). The incorrectly named `PandaGo_approved_L5_no_date.png` is a weather board with a blurred region; it was excluded.

Implemented application routes: `hsk1-fifth-v227.html`, `hsk1-family-v231.html`, `hsk1-weather-v231.html`. Existing 14-step curriculum and original storage keys are retained.

Browser evidence: `qa/v233/screens.zip` contains 42 actual browser captures, each cropped to the application viewport, 393×852 CSS/pixel dimensions at density 1. `qa/v233/PandaGo_v233_live_covers.jpg` combines the three live covers. The three `lesson*-comparison.jpg` images place reference and running cover/vocabulary states in the same image. This is browser-rendered HTML, not a generated UI mockup.

Reference phone chrome was cropped; source app regions are approximately 352×559 px. Each source crop retains its aspect ratio in the comparison board. The implemented Android-sized viewport is taller. Extra vertical room and bottom-anchored controls are expected; source and application heights must not be treated as identical. Full mockup boards include four sample screens, not 14 distinct screen specifications. The remaining screens use those same components while preserving the existing course structure.

## Findings and comparison history

1. P1, original version: flat SVG pandas, repeated side-by-side cover compositions, muted buttons and generic vocabulary. Fixed by replacing the entire isolated stylesheet and adding reference-based raster scenes, relatives, weather artwork, sakura decoration, coach characters and bright glossy controls.
2. P2, first implementation: the header pointed to a screenshot mosaic. Fixed with a separate transparent panda-face logo. Final captures show only the face.
3. P2, first implementation: ordinary system CJK fallbacks produced inconsistent glyph weights. Fixed with a locally bundled, licensed Noto Sans CJK SC subset; font synthesis allows readable bold glyphs. Text stays live and selectable.
4. P2, first implementation: cropped cover ribbons repeated below activities and arbitrary pictorial matches. Removed the ribbons, added small isolated coach characters to activities and illustrated dialogue bubbles. Family function words and weather/season terms now have semantic symbols.
5. P2, cover typography was too small relative to the reference. Enlarged the display title, kept the two-line calendar heading, and enlarged thematic word artwork. Recaptured the affected cover/vocabulary states.

Post-fix evidence: the three comparison boards; all 42 screenshots in `screens.zip`. No remaining actionable P0/P1/P2 visual issues were found in this scope.

## Required fidelity surfaces

- Typography: large purple display titles, clear bold Chinese words, tone marks preserved, readable pinyin/Russian. Live text is retained. The original course wording, ordering, vocabulary and instructions intentionally override wording/order in the illustrative mockups, as required by the user.
- Layout: centered cover copy over a full-width thematic scene; family vocabulary in illustrated horizontal rows; months/weather in paired cards; illustrated alternating dialogue bubbles; fixed bottom navigation and scrollable content. Tested at 360×800, 393×852 and 412×915. No horizontal overflow or hidden footer controls in 126 screen/viewport combinations.
- Color/tokens: light lilac/pink surfaces, deep purple text, pink glossy primary actions and circular pink audio buttons; themed lesson artwork follows the approved boards.
- Image quality: separate text-free 3D panda illustrations, consistent pink headphones, calendar with no date, family portrait, umbrella/clouds/rain/sun, relative/weather sprites. No smear overlays or blur filters. WebP assets are optimized for mobile display.
- Copy/content: baseline/current comparison of all 42 screens confirms identical educational text, audio button targets/roles/availability and serialized study state. Existing achievement/progress keys are unchanged. No audio file was modified.

## Functionality and verification

Passed:

- `node scripts/verify-hsk1-fifth-v227.cjs`
- `node scripts/verify-panda-go-approved-v231.cjs`
- `node scripts/verify-lessons-preserved-v233.cjs` — 42 screens, 98 enabled audio buttons, all original files exist, zero unavailable buttons, curriculum and saved state equal to baseline.
- `node scripts/verify-offline.cjs` — 141 shell resources; original download/retry behavior retained, updated release resources added to optional download inventory.
- Real browser: lesson start/next, original audio playback entered busy state, reload restored the study screen, weather listening answers unlocked the next step, three builder exercises unlocked handwriting, handwriting animation launched.
- Browser error logs: no application-origin console errors in inspected lesson tabs. Extension-origin browser infrastructure messages were excluded.
- `git diff --check`

Physical Android microphone capture was not tested. Browser viewport QA covers mobile layout; it is not a physical-device hardware test. Voice recordings are byte-for-byte unchanged.

## Follow-up polish

P3: Individual raster drawings are faithful recreations, not literal pixel extracts from the mockup board. The reference's family vocabulary illustration uses a younger sister while this course's first group contains the older sister; the existing lesson text was preserved. The taller Android viewport contains more breathing room than the short phone frames in the boards.
