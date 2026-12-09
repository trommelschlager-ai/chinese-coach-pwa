# Contextual tone contract (research only, 2026-12-09)
The existing context table is explicit and small, not a general sandhi engine. No change to production modules.
- 13 existing target phrases: third-tone sandhi (你好, 哪里), 一/不, neutral tone, third-tone contextual shape, conservative null expectation for 我每天 and 个 in 一个.
- 39 synthetic guard checks (three verification states per phrase). Even reviewed boundaries and text match must not produce grades or affect progress.
- Nine useful but unlisted contexts, including 不对, 一起, 一看, 想买, 我很好, 谢谢, 朋友, 东西; expected current result is unknown-target and no grade. These are gaps, not validated new acoustic labels. 一二三 is an example where numeral context matters.
- Tone 3 before a non-third tone often has a low/half-third contour; tone 3 at a phrase boundary may vary. Do not require a full falling-rising contour in every position. Neutral tone is not a fifth fixed pitch shape. 一/不 must be resolved in context; lexical pinyin is not proof of surface tone.
- Test checks existing contracts only. Passing does not prove acoustic accuracy or establish natural-speech coverage. Subsequent acoustic tests require independently reviewed surface labels and boundary annotations. No new recording or vendor call.
