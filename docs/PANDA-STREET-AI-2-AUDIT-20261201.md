# Panda Street AI 2.0 — audit checkpoint 2026-12-01

Branch: feat/street-brain-v2-20261130; PR #336. Baseline 2c9dbeecf515291d761a58ef7547ec7a8b4: three CI workflows passed (46537706778, 46537706761, 46537706769). Subsequent audit patches require new CI.

## Scope and evidence
Read call engine, preview voice/recovery and topic UI, exact male registry, roadmap, Street HSK1 map and lesson 3/4–7 data, HSK2 life-course base catalog and app. This is a source/code audit, not a real-device or acoustic evaluation. HSK2 visual/storyboard overlays may differ from base catalog; HSK1 lessons 1–2 and Street HSK2-specific content require a complete follow-up crosswalk.

## Course coverage
Street HSK1 map: 1 Greetings (partial), 2 Introduction (partial), 3 Particles (no dedicated scenario), 4 Food/cafe (partial restaurant), 5 Street directions (taxi does not cover walking directions), 6 Work (partial), 7 Plans/meetings (plans but no dedicated meeting dialogue).
HSK2 base catalog: Daily routine (partial), Work/study (partial), Hobbies (partial), City (missing), Transport (partial taxi), Cafe/restaurant (partial), Shopping/prices (partial), Friends/meetings (missing dedicated scenario), Yesterday/experience (missing), Future/plans (partial). These are base data labels, not a claim about final visual map.

## Priority findings and actions
- P0: Many valid lesson replies were absent from the anchored answer regexes. Added source-derived daily, restaurant, hobby, workplace and shopping/transport variants. Regression tests include examples from course data. Full vocabulary and all 30 HSK2 scene pairs not yet validated.
- P0: Audio gaps. Exact static inventory below. No automatic voice substitution or claim of verified acoustic quality. Approved male registry has 197 normalized distinct phrases, including entries whose source review remains pending; registration alone is not audio quality confirmation.
- P0: SpeechRecognition depends on browser service; permission, network, no-speech and timeout recovery exists. Real Android microphone and pronunciation/tone scoring remain unverified. Low confidence previously bypassed call counters; corrected without advancing the task.
- P1: Clarified time was lost; preserve time with activity and prefer explicitly restated time. Workplace already supplied should not be requested twice. Restaurant should not complete before requesting/confirming the bill; additional order and no-more-items now lead to a bill question.
- P1: Free chat remains a finite question bank; shared engine is only used for read-only assessment in call mode. No unrestricted semantic conversation. Need curriculum-aware intent coverage and unknown handling without false acceptance.
- P1: Topic picker does not enforce completed lesson gating; mapping/optional practice policy requires explicit design decision before release. Missing dedicated themes above.
- P1: Persona register coverage is partial, not separate voice intonation or facial expression. Exact approved portrait and real-device UI still need checking against owner reference.
- P2: Summary corrections/counters are session-local; no acoustic tone grading. Explicitly label examples, retry counts and recognized text as separate from mastery.

## Missing vocabulary / constructions to prioritize (examples from sources, not exhaustive)
- Street 3: 呀、呢、吧、嘛、哦、嗯、那、呗、啦; reply patterns 我知道了、好呀、那就明天见呗.
- Street 5 / HSK2 City: 地铁站在哪儿、怎么走、一直走、往左拐、往右拐、离、附近、旁边、前面、后面、远不远、快到了.
- Street 6 / HSK2 Work: 几点下班、要帮忙吗、同事、会议、任务、电脑、发邮件、会/不会.
- Street 7 / HSK2 Friends: 约、见面、什么时候、地点、有空、没空、迟到、等、联系.
- HSK2 Transport: 坐地铁、公交车、换车、买票、从…到…、需要多久.
- HSK2 Shopping: 颜色、大小、号、试试、适合、贵、便宜、比、更.
- HSK2 Yesterday: 昨天、前天、已经、刚才、后来、过、没有、去过、看见.
- HSK2 Future: 明天、下周、下个月、希望、可能、如果…就…、因为…所以….
- Daily and food examples now patched: 每天、先…再…、常常、洗脸、刷牙、还没呢、来碗面吧、少放点儿辣、请给我、还要. Further verification required.

## Static audio inventory after audit patches
Method: collect distinct first Chinese literals in turn()/registerLine() and {zh:'…'} source forms; normalize punctuation and whitespace and compare with male registry, including batch clips. Includes some model/example and unreachable literals, excludes dynamic concatenations and second turn() argument models; this is a preliminary recording candidate inventory, not an exhaustive playback audit.
107 distinct literal strings; 82 without exact male entry.

1. 你今天为什么这么累？
2. 工作太忙了。
3. 怎么了？
4. 我有点儿累。
5. 您还需要什么？
6. 您现在要买单吗？
7. 要辣的吗？
8. 您怎么付款？
9. 您好，您去哪儿？
10. 您着急吗？
11. 到了，您在哪儿下车？
12. 您好，您想吃什么？
13. 您想喝什么？
14. 您好，您想买什么？
15. 您要多少？
16. 你家有几口人？
17. 你有兄弟姐妹吗？
18. 你平时喜欢做什么？
19. 你周末有空吗？
20. 你有几个兄弟姐妹？
21. 你为什么喜欢这个爱好？
22. 辛苦了！
23. 没关系。
24. 多休息吧。
25. 那你先吃饭吧。
26. 你在哪里工作？
27. 你每天工作几个小时？
28. 你是起床、上班，还是做别的事？
29. 你是下班、睡觉，还是做别的事？
30. 您好！您最近怎么样？
31. 喂，最近怎么样？
32. 哟！最近怎么样？
33. 最近在忙什么呀？
34. 请问您最近在忙什么？
35. 说吧，最近忙什么？
36. 哟，最近忙啥呢？
37. 下次再聊呀！
38. 今天就聊到这里，再见！
39. 行，今天先聊到这儿！
40. 好啦，下次接着聊！
41. 今天怎么这么累呀？
42. 您今天为什么这么累？
43. 说说吧，今天为什么这么累？
44. 今天怎么累成这样了？
45. 你晚上做什么呀？
46. 请问您晚上做什么？
47. 说吧，晚上做什么？
48. 哟，晚上做什么呀？
49. 你是做什么工作的呀？
50. 请问您做什么工作？
51. 说说吧，你做什么工作？
52. 哟，你是做什么工作的？
53. 你想聊什么呀？
54. 请问您想聊什么？
55. 说吧，你想聊什么？
56. 哟，今天聊点儿什么？
57. 太好了！
58. 很高兴听到这个消息。
59. 不错！
60. 哟，真不错！
61. 辛苦啦，休息一下吧。
62. 您辛苦了。
63. 别太累了，休息一下。
64. 今天辛苦啦！
65. 我是你的中文学习伙伴。
66. 我帮你学中文。
67. 我喜欢和你聊天。
68. 会啊，我们聊聊吧！
69. 我是虚拟熊猫，住在你的手机里。
70. 我是虚拟熊猫，没有年龄。
71. 我不用吃饭。你呢？
72. 我在和你聊天。
73. 早上做什么？
74. 晚上做什么？
75. 你在工作吗？
76. 你喜欢做什么？
77. 有哥哥姐姐吗？
78. 你觉得今天过得怎么样？
79. 这道菜二十元。
80. 大概三十元。
81. 这个十元。
82. 很高兴认识你！

## Release gate
New CI green; actual Android microphone + playback test, verify exact portrait and active UI, complete curriculum crosswalk including Street HSK2, record prioritized missing approved male clips, retest audio manifest, no false tone grading, only then merge/publish. Do not modify ordinary Panda AI.

## Follow-up checkpoint: curriculum expansion
Added three scenarios sourced from Street HSK1 lessons 5 and 7 and HSK2 base catalog: directions, meetings, yesterday/experience. Directions is learner-as-guide practice, not actual navigation. Meetings accepts refusal and does not continue to time/place after refusal. Optional final particles 呀、啊、呢、啦、吧、呗 are accepted only when the remaining answer independently matches the current task; no stripping of aspect markers or negation. Dedicated particle teaching scenario, city location relations, full transport, all 30 HSK2 source scenes, free semantic conversation, and curriculum gating remain outstanding. Seven new prompts match existing male registry entries (地铁站在哪儿、怎么走、远不远、你明天有空吗、一起吃饭吧、几点见、在哪儿见); recording review is not inferred from lookup. Three additional missing exact male prompts: 你昨天做什么了？、你昨天上班了吗？、你去过上海吗？. Previous static audio inventory is a historical checkpoint, not a current exhaustive total. New unit and simulated-browser regression tests added; await CI and real Android evaluation. No release or main-branch change.

## Semantic intelligence checkpoint
Baseline 1d7c2606148431f76f8c9e2a60384de3c312bd94 (86 commits): all three automatic checks passed. Added conservative context-bound equivalence rules for mood, meal status, occupation, commute, availability and busyness. Preserve original utterance and canonical interpretation in session-only evidence; do not strip negation or question markers to force a match. Free call now accepts supported explicit mood self-reports, asks a bounded contextual follow-up, handles replies (including the reciprocal meal question) and allows direct questions without losing a pending follow-up. Counts separate questions, accepted messages/answers and semantic variants. Not unrestricted semantic AI: the reviewed patterns remain finite; general open-ended statements, broader paraphrases, correction quality, audio coverage and real device verification are outstanding. Ordinary Panda AI and its shared engine remain unchanged. Unit and simulated-browser checks added; no publication before CI and device tests.

## Context memory and reviewed recap checkpoint
Baseline fc66d347eb9bb10541189f4f2a5812dcbe3bc31c (99 commits): all three automatic checks passed (46545858600, 46545858577, 46545858522). Added a session-local first-person recap for reviewed daily activities, selected occupations and hobbies; Chinese, pinyin and Russian. Current corrected time is used; unsupported qualifiers and roleplay identities are excluded. Explicit action order is preserved; no order inferred from an unordered list. Explicitly revisiting one of four free topics selects an unanswered reviewed question; this is not global duplicate detection. No new persistent storage or arbitrary generated biography; broader narrative coverage, audio and actual Android mic still outstanding.
Future architecture (owner agreed in conversation): extract stable semantic/context/grammar logic into a shared Panda Brain core after Street validation, while keeping Panda AI and Street UI, character, voice, curriculum and memory consent boundaries separate. No migration of ordinary Panda AI in this PR. New regression and browser checks added, pending results.

## Reviewed correction checkpoint
Baseline 8a8f9d78ed57bea5334b7b31fbe96a8664b7c982 (105 commits): all three automatic checks passed (46546386386, 46546386790, 46546386582). Street's read-only practice adapter now distinguishes reviewed exact grammar-table corrections, classifier/register preferences and unverified suggestions. The call engine accepts a reviewed repair only if the corrected text independently matches the current task; corrected daily times use the same period and activity checks. Even high ASR confidence is not proof of what was spoken: a reviewed repair on voice input opens editable transcript confirmation rather than recording a grammar error. Typed confirmation enables the reviewed correction with explanation. Accepted short and colloquial replies do not require expansion. Separate counters track grammar-error events in checked text, transcript checks, off-topic and unrecognized replies; no acoustic tone grade. Tests cover real grammar rules, name introduction, time order, false corrections and browser confirmation. These changes apply to scripted calls; broad free-chat correction, full grammar coverage, actual Android microphone, missing audio and integration into ordinary Panda AI remain outstanding. New CI pending; no release.

## Personalized error practice checkpoint
Baseline bf31fb2ad0cf3547ee47457825321f12e9c78a11: call and Android regression workflows passed; voice/shared-memory suite failed on a stale cache-busting version assertion in tests/panda-street-live-android-v2.test.mjs. Updated assertion to accept numeric version while retaining module path and recovery checks. Added optional post-call practice from the completed call's up-to-five distinct reviewed grammar corrections. Cards include translation, rule explanation and revealable correct Chinese/pinyin. Exact reconstruction is clearly labeled as pattern practice, not comprehensive language grading; alternative valid expressions are not called grammar errors. Unaided recall is separated from aided completion and mismatch counts; no changes to original call statistics or persistent learner storage. No practice card for unconfirmed voice recognition. Unit and browser checks added, pending results. Ordinary Panda AI and published version remain unchanged. Future work: reviewed variants for transfer exercises and separate opt-in cross-session review; missing audio and real Android mic remain release blockers.

## Spaced review checkpoint
Baseline 2903e392d24b91b47b3e0d774b408ba951989cfe (117 commits): all three automatic checks passed (46548176408, 46548176424, 46548176425). Added separate opt-in browser-local grammar review storage, capped at 100 distinct corrected examples, with up to five due cards per review. Completed calls supply verified corrections only, not raw speech or original erroneous utterances. Cards are due initially, then scheduled after 1, 3, 7, 14 and 30 days on unaided exact recall; aided recall resets to stage zero and schedules one day later. Later reviews stay at 30-day intervals. Deleting and disabling removes the local store; an already-open review cannot recreate it while disabled. Topic-menu opt-in, due count and explicit delete controls are connected. Practice is optional, not an automatic interruption of calls. Session practice and spaced practice are separate. No push notification, cloud sync, actual microphone evaluation, or integration into ordinary Panda AI. New clock-controlled unit tests and simulated browser consent/persistence/delete tests added; complete end-to-end due-review interaction still needs verification. No published release.

## Teacher Intelligence: grammar transfer checkpoint
Baseline 2bc791b0d189b242573c4ffd5097f4f67b9335cd (122 commits): all three automatic checks passed (46550539258, 46550536332, 46550536393). Added rule-linked transfer practice for eight narrow families of reviewed HSK grammar rules: time before verb, name with 叫, surname with 姓, residence with 住在, modal before action, 在 + location before verb, 没有 and 不是. Rule IDs from the existing reviewed correction engine are retained in correction cards and optional local review storage. The new task selects a sentence different from every corrected sentence in the completed call, deduplicates by rule family, and includes a Russian prompt and word chunks. Reviewed alternative word orders are accepted; unmatched input is a practice mismatch, not a general grammar verdict. Old cards without rule IDs and unsupported rules do not generate transfer tasks. Optional button after completed call; no forced extra tasks, no acoustic grading, no scheduling change based on transfer results. Unit and browser regression coverage added. Transfer exercises are finite, not an unrestricted generator. New checks pending; published app and ordinary Panda AI unchanged.
