# Panda Street HSK2 — урок 1, утверждённый эталон 03.12.2026

Статус: approved visual target, implementation incomplete, DO NOT RELEASE.
Предыдущий коричневый макет отклонён. Новый визуальный источник: девять PNG из Panda-Street-HSK2-Lesson-1.zip. Разместить неизменённые байты в этом каталоге. Проверка по SHA-256 обязательна; наличие данного файла не означает, что PNG уже загружены.

- panda-lesson1-00-cover.png — ebf701c2c27e6a93d22eaf9249ce210bf2c132d1bb38f08481c3335cfe9cb449
- panda-lesson1-01-words.png — 00a113d6294666a238a165e6cf355ab2dddc5b40d3cc404174f06f85bb38af6a
- panda-lesson1-02-phrases.png — 5937150b4b569f969e84fd1c97a59698acce00067a8a75ed7de8fc3b237de416
- panda-lesson1-03-listening.png — 1b338d250e817f73421ebdc57a6f9a3152fe792750d8c5a82f22ca8f0f526105
- panda-lesson1-04-pronunciation.png — ce16c96e74ea1f19864bbdf11d05195efcbc72b88737edf88087b6e36e2f9e95
- panda-lesson1-05-call.png — 45b53db3ab3f73adb5936363c7c63a41740ea66b96e32163ce2718f033564b0e
- panda-lesson1-06-builder.png — efa61c87653d842133b6c2fcd657bcbb5673fe686ce3bfc59a305625f8a0a4fb
- panda-lesson1-07-challenge.png — 3f926e1a0c2d8c60cb20511422202de52030155836fa84f0075b7096891c4e8b
- panda-lesson1-08-results.png — a1e680973307f7d209bbb785b2b41a9569d397ff0e454b4205fbc7056941bc24

## Visual invariants
Full-height mobile layout (100dvh), no empty bands above or below, no stretch of characters or text, no quality-degrading recompression, no invented replacement artwork. Preserve sakura, gold borders, glossy purple buttons, cream cards. Girl only on cover; male character in listening and challenge, approved male recordings. Original illustration aspect ratios; adapt live cards and layout rather than stretching complete screenshots. Actual controls remain live.

## Content invariants
Baseline 52ae0f4a74c258ad010c857503ef6e7b1a34201e. Keep the existing lesson1-content, audio, dialogue, progress and handwriting data. 8 words; 17 colloquial phrases; 3 handwriting characters; constructions and speech secret (死, 吧, 儿化); two listening exercises; three builder tasks; six call topics; text and voice modes; actual learner results. Do not silently adopt new mockup text or fabricated scores/audio duration. For 我有点忙 use four syllables and real assessment only if available. Preserve existing voice and audio availability flags.

## Initial implementation
New lesson-one vocabulary renderer connected to existing handlers, 5+3 words, handwriting entry retained, legacy design override disabled for that renderer only. Original PNGs pending import. Other screens still use the old renderer and are not approved. No production changes. Do not merge until all screens have current real browser screenshot evidence and all educational regressions pass.