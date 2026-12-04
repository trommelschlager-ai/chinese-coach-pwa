const CACHE='chinese-coach-pwa-v602-panda-dialogue-approved-menu-street-v12-v588-lessons-city-context-shopping-context-living6-audio86-street-approved-ui-v1-audio37-movie-context1-chat-cards1-hsk2-topic-entry2-memory-summary1-street-sakura-20261129-full-answer1-street-7-lessons-v1-sakura-final-20261129-street-audio107-ink-covers-2-simple-home-2-course-cover-40742-approved-covers-edges-4-hsk1-map-1-panda-hsk-audit-shell2-release-integration-cache1-street-call-integration1-shared-natural-dialogue1-approved-offline-assets2-speech-layout3-shared-fact-review2-speech-grid4-routine-context1-street-hsk2-offline1-jade-mobile-acceptance1-grammar-contrast2-street-pilot-mic-recovery1-grammar-specificity3-street-audit-p0-reconcile1-wake-time-reconciliation1-street-hsk2-pack01-writing-fit-recap-fit-current-main-course-call-reference-locked-r2';
// Only the application shell is required for an update. Pictures and audio are resumable downloads.
// v262: refresh the active worker after updated lesson-two audio assets.
const CORE=["./hsk-course-cover.html","./assets/hsk1-course-cover-40741.webp","./assets/hsk2-course-cover-40742.webp","./assets/panda-natural-statements-v552.mjs?v=563&rev=568","./assets/panda-ai-natural-voice-batch01-v546.mjs?v=546","./assets/panda-approved-voice-registry-v516.mjs?v=546","./assets/panda-hsk2-preview-audio-v1.mjs?v=546","./assets/panda-hsk2-preview-ui-v1.mjs?v=547","./assets/panda-hsk2-preview-v506.css?v=546","./assets/panda-approved-soft-v500.js?v=546","./assets/panda-ai-natural-voice-batch01-20261124/PA-001.mp3","./assets/panda-ai-natural-voice-batch01-20261124/PA-002.mp3","./assets/panda-ai-natural-voice-batch01-20261124/PA-003.mp3","./assets/panda-ai-natural-voice-batch01-20261124/PA-004.mp3","./assets/panda-ai-natural-voice-batch01-20261124/PA-005.mp3","./assets/panda-ai-natural-voice-batch01-20261124/PA-006.mp3","./assets/panda-ai-natural-voice-batch01-20261124/PA-007.mp3","./assets/panda-ai-natural-voice-batch01-20261124/PA-008.mp3","./assets/panda-ai-natural-voice-batch01-20261124/PA-009.mp3","./assets/panda-ai-natural-voice-batch01-20261124/PA-010.mp3","./assets/panda-hsk2-my-day-scenario-v1.mjs?v=539","./assets/panda-street-approved-male-mp3-v1.mjs?v=1","./assets/panda-street-male-voice-v1/01.mp3","./assets/panda-street-male-voice-v1/02.mp3","./assets/panda-street-male-voice-v1/03.mp3","./assets/panda-live-dialogue-v272.mjs?v=536","./assets/panda-everyday-meaning-v515.mjs?v=536","./assets/panda-everyday-meaning-v515.mjs","./assets/panda-ai-xiaoxiao-new-replies-20261122/panda01.mp3","./assets/panda-ai-xiaoxiao-new-replies-20261122/panda02.mp3","./assets/panda-ai-xiaoxiao-new-replies-20261122/panda03.mp3","./assets/panda-ai-xiaoxiao-new-replies-20261122/panda04.mp3","./assets/panda-ai-xiaoxiao-new-replies-20261122/panda05.mp3","./assets/panda-ai-xiaoxiao-new-replies-20261122/panda06.mp3","./assets/qa-v411/panda-voice-v422.mjs?v=422","./assets/panda-hsk2-preview-core-v1.mjs?v=563&rev=576","./assets/panda-hsk2-preview-core-v1.mjs?v=564&rev=577","./assets/panda-hsk2-preview-v506.css?v=511","./assets/panda-hsk2-brain-v1.mjs?v=523","./assets/panda-hsk2-basic-context-v1.mjs?v=5","./assets/panda-hsk2-brain-data-v1.mjs","./assets/panda-clarification-map-v504.mjs?v=505","./assets/panda-clarification-voice-20261122/index.mjs?v=505","./assets/hsk2-lesson1-voice-v459.js?v=459","./panda-ai-hsk2-preview.html","./assets/panda-mobile-v394.css?v=394","./hsk2-life-course.html","./assets/hsk2-lesson-theme-v451.css?v=451","./assets/hsk2-panda-return-chat-v419.css?v=419","./assets/hsk2-panda-chat-clean-v420.css?v=420","./assets/hsk2-exact-overlay-v415.js?v=420","./assets/panda-live-screen-v270.mjs?v=465","./assets/panda-live-v346.mjs?v=453","./assets/panda-chat-corrections-v377.css?v=454","./assets/panda-approved-soft-v500.js?v=502","./panda-voice-pilot.html","./hsk2-bastian-intro.html","./assets/approved-course-v390/art-fit-v391.js?v=394","./assets/hsk2-day-first-ui-v1.js?v=413","./assets/hsk2-lesson1-android-fixes-v416.css?v=416","./assets/hsk2-lesson1-three-page-v418.css?v=418","./assets/pandago-art-touch-feedback-v395.js?v=417","./assets/hsk2-exact-overlay-v415.css?v=415","./assets/hsk2-approved-v414/01-words.webp","./assets/hsk2-approved-v414/02-rule.webp","./assets/hsk2-approved-v414/03-speech.webp","./assets/hsk2-approved-v414/04-test.webp","./assets/hsk2-approved-v414/05-examples.webp","./assets/hsk2-approved-v414/06-panda-ai.webp","./assets/hsk2-six-screens-v414.js?v=418","./assets/hsk2-six-screens-v414.css?v=414","./assets/hsk2-day-inline-ai-v414.js?v=415","./assets/hsk2-day-topic-one-v391.js?v=391","./assets/hsk2-day-no-scroll-v398.css?v=413","./assets/hsk2-day-scene-v413.css?v=413","./assets/panda-reference-v175.css?v=175","./assets/guided-voice-v1506.js?v=1","./assets/guided-introduction.js?v=151","./start-chinese.html","./hsk1-map.html","./assets/hsk1-v371-background.webp","./assets/hsk1-v371-header.webp","./assets/hsk1-v371-panda.webp","./assets/hsk1-map-v252.css?v=258","./assets/hsk1-v371-actions.webp","./hsk1-rhythm.html","./hsk1-lesson.html","./assets/hsk1-foundations-v152.css?v=171","./assets/hsk1-journey-approved-v176.css?v=176","./assets/hsk1-foundations-v152.js?v=230","./assets/hsk1-voices-map-v160.js?v=160","./assets/hsk1-foundations-data-v152.js?v=188","./assets/hsk1-intro-v188.css?v=188","./assets/hsk1-intro-v188.js?v=188","./assets/assemble-alive-v149.js?v=378","./assets/assemble-alive-v149.css?v=1","./assets/dialogue-player-v144.js?v=148","./assets/word-examples-v144.js?v=145","./assets/hanzi-paper-v141.png","./assets/panda-go-hero-clean-v174.webp","./assets/hanzi-approved-v141.png","./index.html","./hanzi-lab.html","./game.html","./travel.html","./assets/travel-entry-v1.css?v=1","./assets/travel-wow-v1.css?v=2","./assets/travel-voice-v1.js?v=3","./assets/travel-voice-v1.css?v=2","./assets/dialogue-voices-map.js?v=73","./assets/dialogue-voices-v73/status.json","./manifest.webmanifest","./assets/final-design.css?v=41","./assets/six-lessons-menu.css?v=2","./assets/menu-v3-approved.css?v=1","./assets/menu-v3-approved.js?v=3","./assets/panda-approved-lesson-ui-v129.css?v=1","./assets/panda-approved-lesson-ui-v129.js?v=1","./assets/menu-v3-approved.webp","./assets/learning-quality.css?v=53","./assets/semantic-art.js?v=29","./assets/voice-settings.js?v=61","./assets/listening-lab.js?v=61","./assets/pronunciation-hub.js?v=98","./assets/human-audio-map.js?v=106","./assets/study-audio-map.js?v=59","./assets/basic-word-audio-map.js?v=66","./assets/learning-quality.js?v=145","./assets/simple-learning.css?v=118","./assets/approved-lesson-design.css?v=56","./assets/mobile-compact-v60.css?v=61","./assets/pinyin-combinations.css?v=65","./assets/approved-lesson-design.js?v=112","./assets/clean-learning-sections.js?v=119","./assets/hsk1-roadmap-v103.js?v=103","./assets/clean-learning-sections.css?v=119","./assets/approved-screens-v109.css?v=112","./assets/hsk1-roadmap-v103.css?v=103","./assets/ui-polish-v69.css?v=69","./assets/ui-polish-v70.css?v=70","./assets/ui-polish-v71.css?v=71","./assets/game-practice-v102.js?v=119","./assets/game-sakura-petals-v126.js?v=1","./assets/game-original-listening-v86.css?v=87","./assets/game-practice-v76.css?v=77","./assets/game-practice-entry-v76.css?v=76","./assets/approved-v95.css?v=97","./assets/chinese-pastel-wallpaper.svg","./assets/game-polish-v77.css?v=77","./assets/game-immersive-v78.css?v=79","./assets/game-standalone-v80.css?v=88","./assets/game-crisp-build-choose-v89.css?v=94","./assets/game-approved-layout-v85.css?v=87","./assets/offline-pack.json","./assets/vendor/hanzi-writer.min.js","./icons/icon-192.png","./icons/icon-512.png","./icons/maskable-512.png","./assets/audit-fixes-v98.css?v=98.2","./assets/restore-design-v99.css?v=99.2","./assets/game-static-background-v102.css?v=108","./assets/progress-store-v98.js?v=98","./assets/daily-study-v98.js?v=117","./assets/approved-mobile-v112.css?v=119","./assets/vendor/icons/arrow-left.svg","./assets/vendor/icons/volume-2.svg","./assets/vendor/icons/message-circle-more.svg","./assets/panda-v130.css?v=151","./assets/hsk-approved-three-screens-v151.css?v=151","./assets/panda-word-sentences-v148.js?v=148","./assets/panda-v393-polish.css?v=393","./assets/bastian-split-v394.js?v=394","./assets/bastian-two-screen-v393.css?v=393","./assets/approved-course-v393-viewport.css?v=393","./assets/panda-hsk-scenic-v315.css?v=315","./assets/panda-hsk-two-levels-v314.css?v=314","./hsk1-hsk2-bridge.html","./assets/hsk2-speaking-v324.css?v=324","./assets/hsk1-hsk2-bridge-compact-v323.css?v=323","./assets/hsk2-one-screen-v323.css?v=323","./hsk1-second-v203.html","./hsk2-start.html","./assets/hsk2-compact-refinement-v328.css?v=328","./assets/hsk2-panda-new-v328.svg","./assets/hsk2-five-attempts-banner-v326.css?v=326","./assets/panda-guide-v215.svg","./assets/chinese-waterfall-banner.svg","./hsk2-introduction.html","./assets/hsk2-audio-v330.js?v=343","./assets/hsk2-audio-v330.css?v=339","./assets/hsk2-fixes-v329.css?v=329","./assets/hanzi-exact-v141.css?v=145","./assets/hanzi-exact-v141.js?v=145","./assets/hanzi-phrases-v141.js?v=141","./assets/hsk1-archive-style-v178.css?v=179","./assets/hsk1-separate-steps-v178.js?v=179","./assets/hsk1-compact-v180.css?v=180","./assets/hsk1-compact-v180.js?v=181","./assets/hsk1-coach-v181.css?v=181","./assets/hsk1-clarity-v182.css?v=182","./hsk1-first-v189.html","./assets/hsk1-first-v189.css?v=300","./assets/hsk1-first-v189.js?v=300","./assets/hsk1-native-clean-v198.js?v=198","./assets/native-owner-v200.js?v=200","./assets/lesson-viewport.js?v=237","./assets/owner-audio-v237.js?v=237","./assets/fallback-audio-v237.js?v=237","./assets/lesson-audio-source.js?v=282","./assets/hsk1-v371-ribbons.webp","./assets/panda-topic-catalog-v374.css?v=374","./assets/panda-mobile-cleanup-v378.css?v=378","./assets/panda-live-audio.mjs?v=451","./assets/hsk2-user-voice/phrase-index-v332.js?v=336","./assets/panda-voice-pilot.css?v=326","./assets/panda-ask-catalog-v326.mjs?v=436","./assets/panda-basic-conversation-v323.mjs?v=336","./assets/panda-live-dialogue-v272.mjs?v=434","./assets/panda-home-photo1-v319.css?v=319","./assets/panda-home-approved-photo1-v319.jpg","./hsk2-city-work.html","./assets/hsk2-speaking-v326.js?v=345","./assets/hsk2-premium-v352.css?v=353","./assets/hsk2-lesson1-fidelity-v356.css?v=357","./assets/hsk2-life-approved-fullscreen-v412.png","./assets/hsk2-life-welcome-v412.css?v=412","./assets/hsk2-approved-20261117/home.jpg","./assets/hsk2-approved-20261117/lesson1.jpg","./assets/hsk2-approved-20261117.css?v=432","./assets/hsk2-approved-20261117.js?v=432","./assets/panda-topics-compact-v436.css?v=436","./assets/panda-audio-study-v436.mjs?v=436","./assets/hsk2-storyboard-v433.css?v=433","./assets/hsk2-storyboard-v433-avatar.jpg","./assets/hsk2-responsive-v439.css?v=439","./assets/hsk2-viewport-v440.css?v=440","./assets/panda-error-coach-v441.mjs?v=441","./assets/hsk2-day-upgrades-v441.css?v=441","./assets/hsk2-day-upgrades-v441.js?v=443","./assets/hsk2-lilac-pink-v444.css?v=444","./assets/panda-v130.js?v=approved-covers-edges-4","./assets/hsk2-home-v445.webp","./panda-tone-ma-practice.html","./assets/panda-tone-ma-pilot-v463.mjs?v=468","./assets/panda-tone-analytics-v457.mjs?v=468","./assets/panda-tone-recording-analysis-v465.mjs?v=467","./assets/hsk1-tone-practice-bridge-v463.js?v=463","./panda-tone-exercises.html","./assets/panda-tone-exercises-v469.mjs?v=469","./assets/panda-tone-lesson-entry-v469.js?v=469","./assets/hsk2-life-course-app-v1.js?v=553","./assets/hsk2-storyboard-v439.js?v=553","./assets/hsk2-storyboard-v439.js?v=20261126-mobile","./assets/hsk2-grammar-review.js?v=507","./assets/hsk2-catalog-premium-v1.css?v=509","./assets/panda-approved-hanzi-ui-v129.css?v=1"];
/* v345: install the essential shell only. Audio and optional pictures remain in the repository
 * and are cached on first use or through the explicit offline-course download. */
const CORE_ART=new Set(["./assets/hsk2-home-v445.webp","./assets/panda-home-approved-photo1-v319.jpg","./assets/panda-map-scene-hd-v319.webp","./assets/panda-map-traveller-hd-v319.webp","./assets/menu-v3-approved.webp","./assets/panda-go-hero-clean-v174.webp","./assets/hanzi-approved-v141.png","./assets/panda-reference-v175/bridge.webp","./assets/panda-reference-v175/mountain-stairs.webp","./assets/hanzi-paper-v141.png","./icons/icon-192.png","./icons/icon-512.png","./icons/maskable-512.png"]);
const COVER_SHELL=[
 "./assets/panda-approved-covers.css?v=edges-4",
 "./assets/panda-approved-covers.css",
 "./assets/panda-go-scenic-motion-v3.webp",
 "./assets/panda-go-scenic-sides-v4.webp",
 "./assets/panda-go-lake-extension.webp",
 "./assets/panda-street-sakura-cover.webp",
 "./panda-street-hsk1-map.html",
];
const STREET_SHELL=[
 "./panda-street-hsk2-course.html",
 "./assets/panda-street-hsk2-course.mjs",
 "./assets/panda-street-hsk2-course.mjs?v=street-cafe-full-pack01",
 "./assets/panda-street-hsk2-course-style-v1.css",
 "./assets/street-hsk2-cafe-scene.webp",
 "./assets/panda-street-audio/hsk2-pack01-20261202/01_hello_phone.mp3",
 "./assets/panda-street-audio/hsk2-pack01-20261202/02_how_recently.mp3",
 "./assets/panda-street-audio/hsk2-pack01-20261202/03_hmm.mp3",
 "./assets/panda-street-audio/hsk2-pack01-20261202/04_understood.mp3",
 "./assets/panda-street-audio/hsk2-pack01-20261202/05_i_see.mp3",
 "./assets/panda-street-audio/hsk2-pack01-20261202/06_continue.mp3",
 "./assets/panda-street-audio/hsk2-pack01-20261202/07_why.mp3",
 "./assets/panda-street-audio/hsk2-pack01-20261202/08_evening.mp3",
 "./assets/panda-street-audio/hsk2-pack01-20261202/09_whats_wrong.mp3",
 "./assets/panda-street-audio/hsk2-pack01-20261202/10_can_hear.mp3",
 "./assets/panda-street-audio/hsk2-pack01-20261202/11_no_problem.mp3",
 "./assets/panda-street-audio/hsk2-pack01-20261202/12_you_can_say_okay.mp3",
 "./assets/panda-street-audio/hsk2-pack01-20261202/13_you_can_say_tired.mp3",
 "./assets/panda-street-audio/hsk2-pack01-20261202/14_another_question.mp3",
 "./assets/panda-street-audio/hsk2-pack01-20261202/15_repeat.mp3",
 "./assets/panda-street-course-progress.js",
 "./assets/panda-street-hsk1-approved-v588.js?v=course-audit-1",
 "./assets/panda-street-hsk1-standard-v2.js?v=course-audit-1",
 "./assets/panda-street-polish.css?v=course-audit-2",
 "./assets/panda-street-voice-v20261125/56.mp3",
 "./assets/panda-street-voice-v20261125/57.mp3",
 "./assets/panda-street-voice-v20261125/58.mp3",
 "./assets/panda-street-voice-v20261125/59.mp3",
 "./assets/panda-street-voice-v20261125/60.mp3",
 "./assets/panda-street-voice-v20261125/61.mp3",
 "./assets/panda-street-voice-v20261125/62.mp3",
 "./assets/panda-street-voice-v20261125/63.mp3",
 "./assets/panda-street-voice-v20261125/64.mp3",
 "./assets/panda-street-voice-v20261125/65.mp3",
 "./assets/panda-street-voice-v20261125/66.mp3",
 "./assets/panda-street-voice-v20261125/67.mp3",
 "./assets/panda-street-voice-v20261125/68.mp3",
 "./assets/panda-street-voice-v20261125/69.mp3",
 "./assets/panda-street-approved-art-v582.js",
 "./assets/panda-street-approved-v582.css",
 "./assets/panda-street-hsk1-approved-v588.js",
 "./assets/panda-street-clean-cover-v563.webp",
 "./assets/panda-street-sakura-hd-v573.webp",
 "./assets/panda-street-sakura-reference-v567.webp",
 "./assets/panda-street-sakura-v1.css?v=20261129",
 "./assets/panda-street-hsk1-approved-v588.js?v=20261129",
 "./assets/panda-street-sakura-v1/card-left.webp",
 "./assets/panda-street-sakura-v1/card-right.webp",
 "./assets/panda-street-sakura-v1/cover.webp",
 "./assets/panda-street-sakura-v1/footer-left.webp",
 "./assets/panda-street-sakura-v1/footer-right.webp",
 "./assets/panda-street-sakura-v1/header-left.webp",
 "./assets/panda-street-sakura-v1/header-right.webp",
 "./assets/panda-street-sakura-v1/map.webp",
 "./assets/panda-street-extra-lessons-v1.js",
 "./assets/panda-street-sakura-v1.css?v=20261129-2",
 "./assets/panda-street-hsk1-approved-v588.js?v=20261129-2",
 "./assets/panda-street-lesson3-sakura-v1.css",
 "./panda-street-slang-lesson4-preview.html",
 "./panda-street-slang-lesson5-preview.html",
 "./panda-street-slang-lesson6-preview.html",
 "./panda-street-slang-lesson7-preview.html",
 "./assets/panda-street-approved-v582.css?v=588",
 "./assets/panda-street-approved-art-v582.js?v=588",
 "./assets/panda-street-hsk1-approved-v588.js?v=1",

 "./assets/panda-street-hsk1-standard-v2.css?v=3",
 "./assets/panda-street-hsk1-standard-v2.js?v=4",
 "./assets/panda-street-sakura-existing-hero.webp",
 "./panda-street-slang-lesson1-preview.html",
 "./panda-street-slang-lesson2-preview.html",
 "./panda-street-slang-lesson3-preview.html",
 "./assets/panda-street-lesson3.js",
 "./assets/panda-street-voice-v20261125.js",
 "./assets/panda-street-voice-v20261125/01.mp3",
 "./assets/panda-street-voice-v20261125/02.mp3",
 "./assets/panda-street-voice-v20261125/03.mp3",
 "./assets/panda-street-voice-v20261125/04.mp3",
 "./assets/panda-street-voice-v20261125/05.mp3",
 "./assets/panda-street-voice-v20261125/06.mp3",
 "./assets/panda-street-voice-v20261125/07.mp3",
 "./assets/panda-street-voice-v20261125/08.mp3",
 "./assets/panda-street-voice-v20261125/09.mp3",
 "./assets/panda-street-voice-v20261125/10.mp3",
 "./assets/panda-street-voice-v20261125/11.mp3",
 "./assets/panda-street-voice-v20261125/12.mp3",
 "./assets/panda-street-voice-v20261125/13.mp3",
 "./assets/panda-street-voice-v20261125/14.mp3",
 "./assets/panda-street-voice-v20261125/15.mp3",
 "./assets/panda-street-voice-v20261125/16.mp3",
 "./assets/panda-street-voice-v20261125/17.mp3",
 "./assets/panda-street-voice-v20261125/18.mp3",
 "./assets/panda-street-voice-v20261125/19.mp3",
 "./assets/panda-street-voice-v20261125/20.mp3",
 "./assets/panda-street-voice-v20261125/21.mp3",
 "./assets/panda-street-voice-v20261125/22.mp3",
 "./assets/panda-street-voice-v20261125/23.mp3",
 "./assets/panda-street-voice-v20261125/24.mp3",
 "./assets/panda-street-voice-v20261125/25.mp3",
 "./assets/panda-street-voice-v20261125/26.mp3",
 "./assets/panda-street-voice-v20261125/27.mp3",
 "./assets/panda-street-voice-v20261125/28.mp3",
 "./assets/panda-street-voice-v20261125/29.mp3",
 "./assets/panda-street-voice-v20261125/30.mp3",
 "./assets/panda-street-voice-v20261125/31.mp3",
 "./assets/panda-street-voice-v20261125/32.mp3",
 "./assets/panda-street-voice-v20261125/33.mp3",
 "./assets/panda-street-voice-v20261125/34.mp3",
 "./assets/panda-street-voice-v20261125/35.mp3",
 "./assets/panda-street-voice-v20261125/36.mp3",
 "./assets/panda-street-voice-v20261125/37.mp3",
 "./assets/panda-street-voice-v20261125/38.mp3",
 "./assets/panda-street-voice-v20261125/39.mp3",
 "./assets/panda-street-voice-v20261125/40.mp3",
 "./assets/panda-street-voice-v20261125/41.mp3",
 "./assets/panda-street-voice-v20261125/42.mp3",
 "./assets/panda-street-voice-v20261125/43.mp3",
 "./assets/panda-street-voice-v20261125/44.mp3",
 "./assets/panda-street-voice-v20261125/45.mp3",
 "./assets/panda-street-voice-v20261125/46.mp3",
 "./assets/panda-street-voice-v20261125/47.mp3",
 "./assets/panda-street-voice-v20261125/48.mp3",
 "./assets/panda-street-voice-v20261125/49.mp3",
 "./assets/panda-street-voice-v20261125/50.mp3",
 "./assets/panda-street-voice-v20261125/51.mp3",
 "./assets/panda-street-voice-v20261125/52.mp3",
 "./assets/panda-street-voice-v20261125/53.mp3",
 "./panda-street-ai-preview.html",
 "./assets/panda-street-day-night/night.webp",
 "./assets/panda-street-day-night/day.webp?v=2",
 "./assets/panda-brain-hsk1-v302.mjs?v=302",
 "./assets/panda-calendar-literal-v383.mjs?v=401",
 "./assets/panda-chat-corrections-v377.mjs?v=377",
 "./assets/panda-curriculum-tutor.mjs",
 "./assets/panda-grammar-hsk12-v1.mjs?v=1",
 "./assets/panda-grammar-hsk12-v2.mjs?v=2",
 "./assets/panda-grammar-voice-v451.mjs?v=451",
 "./assets/panda-hsk1-answerbank-v284.mjs?v=284",
 "./assets/panda-hsk1-extensions-v282.mjs?v=284",
 "./assets/panda-hsk1-patterns-v285.mjs?v=382",
 "./assets/panda-hsk1-variants-v301.mjs?v=301",
 "./assets/panda-hsk1-voice-v280.mjs?v=281",
 "./assets/panda-hsk2-bridge-v304.mjs?v=307",
 "./assets/panda-live-audio.mjs?v=282",
 "./assets/panda-live-audio.mjs?v=285",
 "./assets/panda-live-audio.mjs?v=307",
 "./assets/panda-live-audio.mjs?v=424",
 "./assets/panda-live-audio.mjs?v=live6",
 "./assets/panda-live-conversation-v266.mjs?v=270",
 "./assets/panda-live-drafts.mjs?v=live6",
 "./assets/panda-nonstop-v267.mjs?v=270",
 "./assets/panda-recorded-qa-v358.mjs?v=381",
 "./assets/panda-sentence-coach-v319.mjs?v=319",
 "./assets/panda-street-lesson1-luvvoice.m4a",
 "./assets/panda-street-shared-brain-v1.mjs?v=1",
 "./assets/panda-street-shared-brain-v1.mjs?v=3",
 "./assets/panda-street-shared-brain-v1.mjs?v=3-retry",
 "./assets/panda-street-shared-brain-v1.mjs?v=4",
 "./assets/panda-street-shared-brain-v1.mjs?v=4-retry",
 "./assets/panda-cross-character-memory-v1.mjs",
 "./assets/panda-street-face-rig-v1.mjs?v=3",
 "./assets/panda-street-live-v12.mjs?v=1",
 "./assets/panda-street-live-v12/sprites.mjs",
 "./assets/panda-street-live-v12/day.webp",
 "./assets/panda-street-live-v12/night.webp",
 "./assets/panda-street-face-rig-v1.mjs?v=3-retry",
 "./assets/panda-voice-clips-v365.mjs?v=365",
 "./assets/panda-voice-pilot-engine.mjs?v=live6",
 "./assets/panda-voice-v411.mjs?v=411"
];
// Versioned dependencies used by the current Panda AI pages.
const PANDA_CHAT_SHELL=[
 "./assets/panda-unified-context-v1.mjs",
 "./assets/panda-unified-semantics-v1.mjs",
 "./assets/panda-unified-replies-v1.mjs",
 "./assets/panda-unified-pilot-adapter-v1.mjs",
 "./assets/panda-unified-pilot-metadata-v1.mjs",
 "./assets/panda-live-v346.css?v=357",
 "./assets/panda-live-scenic-v350.css?v=367",
 "./assets/panda-live-effects-v352.css?v=352",
 "./assets/panda-live-fix-v353.css?v=353",
 "./assets/panda-live-animation-v354.css?v=354",
 "./assets/panda-live-stone-v355.css?v=363",
 "./assets/panda-live-stable-v364.css?v=364",
 "./assets/panda-live-contact-v365.css?v=365",
 "./assets/panda-day-first-play-v398.css?v=398",
 "./assets/panda-mic-help-v407.css?v=407",
 "./assets/panda-approved-soft-v500.css?v=527",
 "./assets/panda-hsk2-my-day-scenario-v1.css?v=2",
 "./assets/panda-hsk2-day-compact-ui-v1.css?v=2",
 "./assets/panda-hsk2-day-story-player-v1.css?v=2",
 "./assets/panda-hsk2-photo2-polish-v13.css?v=1",
 "./assets/panda-hsk2-speed-slider-v14.css?v=1",
 "./assets/panda-hsk2-chat-send-v15.css?v=1",
 "./assets/panda-hsk2-chat-mode-v16.css?v=1",
 "./assets/panda-natural-statements-v542.mjs?v=542",
 "./assets/panda-natural-statements-v544.mjs?v=544",
 "./assets/panda-natural-statements-v552.mjs?v=563&rev=568",
 "./assets/panda-memory-live-connector-v1.mjs?v=1",
 "./assets/panda-everyday-meaning-v515.mjs?v=543",
 "./assets/panda-hsk1-questions-v281.mjs?v=409",
 "./assets/panda-live-greetings.mjs?v=live7",
 "./assets/panda-live-lessons.mjs?v=live6",
 "./assets/panda-live-envelope.mjs?v=live6",
 "./assets/panda-live-rig.mjs",
 "./assets/panda-live-practice.mjs?v=265",
 "./assets/panda-live-prompts-v270.mjs?v=270",
 "./assets/panda-hsk2-day-coach-v1.mjs?v=398",
 "./assets/panda-context-flow-v376.mjs?v=376",
 "./assets/panda-calendar-literal-v383.mjs?v=405",
 "./assets/panda-nonstop-continuity-v425.mjs?v=425",
 "./assets/panda-family-turn-v426.mjs?v=427",
 "./assets/panda-conversation-memory-v430.mjs?v=430",
 "./assets/panda-topic-memory-v431.mjs?v=431",
 "./assets/panda-natural-memory-v435.mjs?v=435",
 "./assets/panda-live-face-v354.mjs?v=354",
 "./assets/panda-offline-memory-v1.mjs",
 "./assets/panda-memory-reviewed-samples-v1.mjs",
 "./assets/panda-approved-voice-registry-v516.mjs",
 "./assets/panda-hsk2-day-understanding-v1.mjs?v=7",
 "./assets/panda-hsk2-smalltalk-v16.mjs?v=3",
 "./assets/panda-live-dialogue-v272.mjs?v=409",
 "./assets/panda-live-audio.mjs?v=281",
 "./assets/panda-hsk2-smalltalk-v16.mjs?v=517",
 "./assets/panda-live-lesson2.mjs?v=live6",
 "./assets/panda-live-audio.mjs?v=436",
 "./assets/panda-hsk2-day-meaning-v380.mjs?v=380",
];
// Approved UI v547 is pre-cached alongside existing voice files.
CORE.push("./assets/panda-ai-approved-layout-v547.css?v=547&rev=565","./assets/panda-ai-approved-layout-v547.js?v=547","./assets/panda-ai-chat-readable-v551.css?v=551");
// Cache the active teacher-question conversation core.
CORE.push('./assets/panda-hsk2-preview-core-v1.mjs?v=563');
CORE.push("./assets/panda-ai-call-reference-v1.mjs?v=2","./assets/panda-ai-call-reference-v1.css","./assets/panda-ai-call-art-20261203/locked-incoming.webp","./assets/panda-ai-call-art-20261203/locked-active.jpg","./assets/panda-ai-call-art-20261203/dynamic-sprites.webp","./assets/panda-ai-call-pilot-v1.mjs?v=2","./assets/panda-ai-call-pilot-v1.mjs?v=8","./assets/panda-ai-call-pilot-v1.css?v=7","./assets/panda-ai-call-ringer-v1.mjs?v=2","./assets/panda-street-hsk2-lesson1-flow.mjs?v=20261203-call-ux","./assets/panda-street-hsk2-design-lock-v1.css?v=20261203-call-ux");
CORE.push("./assets/panda-hsk2-preview-core-v1.mjs?v=564");
CORE.push(...["./assets/panda-ai-voice-batch01-v563/PA-V563-01.mp3","./assets/panda-ai-voice-batch01-v563/PA-V563-02.mp3","./assets/panda-ai-voice-batch01-v563/PA-V563-03.mp3","./assets/panda-ai-voice-batch01-v563/PA-V563-04.mp3","./assets/panda-ai-voice-batch01-v563/PA-V563-05.mp3","./assets/panda-ai-voice-batch01-v563/PA-V563-06.mp3","./assets/panda-ai-voice-batch01-v563/PA-V563-07.mp3","./assets/panda-ai-voice-batch01-v563/PA-V563-08.mp3","./assets/panda-ai-voice-batch01-v563/PA-V563-09.mp3","./assets/panda-ai-voice-batch01-v563/PA-V563-10.mp3","./assets/panda-ai-voice-batch01-v563/PA-V563-11.mp3","./assets/panda-ai-voice-batch01-v563/PA-V563-12.mp3"]);
// Install only the home, HSK1 entry, writing and current Panda AI shell.
// These exact query variants point to the same static GitHub Pages file.
// Share bytes only within the new install cache; never alias older caches.
const INSTALL_ALIASES={"./assets/panda-live-audio.mjs?v=281":"./assets/panda-live-audio.mjs?v=282","./assets/panda-calendar-literal-v383.mjs?v=401":"./assets/panda-calendar-literal-v383.mjs?v=405","./assets/panda-everyday-meaning-v515.mjs?v=536":"./assets/panda-everyday-meaning-v515.mjs?v=543","./assets/panda-approved-voice-registry-v516.mjs":"./assets/panda-approved-voice-registry-v516.mjs?v=546","./assets/panda-live-audio.mjs?v=285":"./assets/panda-live-audio.mjs?v=282","./assets/panda-live-audio.mjs?v=307":"./assets/panda-live-audio.mjs?v=282","./assets/panda-live-audio.mjs?v=424":"./assets/panda-live-audio.mjs?v=282","./assets/panda-live-audio.mjs?v=436":"./assets/panda-live-audio.mjs?v=282","./assets/panda-live-audio.mjs?v=451":"./assets/panda-live-audio.mjs?v=282","./assets/panda-live-audio.mjs?v=live6":"./assets/panda-live-audio.mjs?v=282","./assets/panda-everyday-meaning-v515.mjs":"./assets/panda-everyday-meaning-v515.mjs?v=543","./assets/panda-approved-covers.css":"./assets/panda-approved-covers.css?v=edges-4","./assets/panda-hsk2-smalltalk-v16.mjs?v=3":"./assets/panda-hsk2-smalltalk-v16.mjs?v=517","./assets/panda-live-dialogue-v272.mjs?v=409":"./assets/panda-live-dialogue-v272.mjs?v=536","./assets/panda-live-dialogue-v272.mjs?v=434":"./assets/panda-live-dialogue-v272.mjs?v=536"};
CORE.push(...["./assets/panda-hsk2-preview-core-v1.mjs?v=563&rev=20261204-hints","./assets/panda-ai-call-pilot-v1.mjs?v=9","./assets/panda-ai-call-reference-v2.mjs?v=1","./assets/panda-ai-call-reference-v2.css","./assets/panda-ai-call-hint-audio-v1.mjs?v=20261204","./assets/panda-ai-call-art-20261204/locked-incoming.webp","./assets/panda-ai-call-art-20261204/locked-active.webp","./assets/panda-ai-call-art-20261204/dynamic-sprites.webp","./assets/panda-ai-call-hint-voice-20261204/CH-001.mp3","./assets/panda-ai-call-hint-voice-20261204/CH-002.mp3","./assets/panda-ai-call-hint-voice-20261204/CH-003.mp3","./assets/panda-ai-call-hint-voice-20261204/CH-004.mp3","./assets/panda-ai-call-hint-voice-20261204/CH-005.mp3","./assets/panda-ai-call-hint-voice-20261204/CH-006.mp3","./assets/panda-ai-call-hint-voice-20261204/CH-007.mp3","./assets/panda-ai-call-hint-voice-20261204/CH-008.mp3","./assets/panda-ai-call-hint-voice-20261204/CH-009.mp3","./assets/panda-ai-call-hint-voice-20261204/CH-010.mp3","./assets/panda-ai-call-hint-voice-20261204/CH-011.mp3","./assets/panda-ai-call-hint-voice-20261204/CH-012.mp3","./assets/panda-ai-call-hint-voice-20261204/CH-013.mp3","./assets/panda-ai-call-hint-voice-20261204/CH-014.mp3","./assets/panda-ai-call-hint-voice-20261204/CH-015.mp3","./assets/panda-ai-call-hint-voice-20261204/CH-016.mp3","./assets/panda-ai-call-hint-voice-20261204/CH-017.mp3","./assets/panda-ai-call-hint-voice-20261204/CH-018.mp3","./assets/panda-ai-call-hint-voice-20261204/CH-019.mp3","./assets/panda-ai-call-hint-voice-20261204/CH-020.mp3","./assets/panda-ai-call-hint-voice-20261204/CH-021.mp3","./assets/panda-ai-call-hint-voice-20261204/CH-022.mp3","./assets/panda-ai-call-hint-voice-20261204/CH-023.mp3","./assets/panda-ai-call-hint-voice-20261204/CH-024.mp3","./assets/panda-ai-call-hint-voice-20261204/CH-025.mp3","./assets/panda-ai-call-hint-voice-20261204/CH-026.mp3","./assets/panda-ai-call-hint-voice-20261204/CH-027.mp3","./assets/panda-ai-call-hint-voice-20261204/CH-028.mp3","./assets/panda-ai-call-hint-voice-20261204/CH-029.mp3","./assets/panda-ai-call-hint-voice-20261204/CH-030.mp3","./assets/panda-ai-call-hint-voice-20261204/CH-031.mp3","./assets/panda-ai-call-hint-voice-20261204/CH-032.mp3","./assets/panda-ai-call-hint-voice-20261204/CH-033.mp3","./assets/panda-ai-call-hint-voice-20261204/CH-034.mp3","./assets/panda-ai-call-hint-voice-20261204/CH-035.mp3","./assets/panda-ai-call-hint-voice-20261204/CH-036.mp3","./assets/panda-ai-call-hint-voice-20261204/CH-037.mp3"]);
CORE.push(...["./assets/panda-hsk2-preview-core-v1.mjs?v=563&rev=20261204-hints-student","./assets/panda-ai-call-pilot-v1.mjs?v=10","./assets/panda-ai-classic-hints-v2.mjs?v=3","./assets/panda-ai-call-hint-audio-v1.mjs?v=20261204-student","./assets/lesson1-xiaoxiao-v260/woshixuesheng.mp3"]);
CORE.push(...["./assets/panda-ai-call-pilot-v1.mjs?v=11","./assets/panda-ai-call-reference-v2.mjs?v=3","./assets/panda-ai-call-reference-v2.css?v=3"]);
CORE.push("./assets/panda-ai-call-pilot-v1.mjs?v=12");
CORE.push(...["./assets/panda-hsk2-preview-core-v1.mjs?v=563&rev=20261204-hints-student-tone1","./assets/panda-ai-call-pilot-v1.mjs?v=13","./assets/panda-ai-call-reference-v2.mjs?v=4","./assets/panda-ai-call-reference-v2.css?v=4","./assets/panda-ai-call-tone-targets-v1.mjs","./assets/panda-ai-call-tone-worker-v1.mjs","./assets/panda-ai-call-tone-capture-v1.mjs","./assets/panda-tone-validator-v6.mjs","./assets/panda-tone-validator-context-v01.mjs","./assets/panda-tone-validator-bridge-v02.mjs","./assets/panda-pitch-v5-fusion.mjs","./assets/panda-pitch-v5-hann.mjs","./assets/panda-pitch-v4-harmonic.mjs","./assets/panda-pitch-v5-strict.mjs"]);
CORE.push(...["./assets/panda-hsk2-preview-core-v1.mjs?v=563&rev=20261204-hints-student-tone2","./assets/panda-ai-call-pilot-v1.mjs?v=14"]);
CORE.push(...["./assets/panda-hsk2-preview-core-v1.mjs?v=563&rev=20261204-hints-student-tone3","./assets/panda-ai-call-pilot-v1.mjs?v=15","./assets/panda-ai-call-reference-v2.mjs?v=5","./assets/panda-ai-call-reference-v2.css?v=5"]);
CORE.push(...["./assets/panda-hsk2-preview-core-v1.mjs?v=563&rev=20261204-hints-student-tone5","./assets/panda-ai-call-pilot-v1.mjs?v=16","./assets/panda-ai-call-reference-v2.mjs?v=6","./assets/panda-ai-call-reference-v2.css?v=6"]);
CORE.push(...["./assets/panda-hsk2-preview-core-v1.mjs?v=563&rev=20261204-hints-student-tone6","./assets/panda-ai-call-pilot-v1.mjs?v=17","./assets/panda-ai-call-reference-v2.mjs?v=7","./assets/panda-ai-call-reference-v2.css?v=7"]);
CORE.push(...["./assets/panda-hsk2-preview-core-v1.mjs?v=563&rev=20261204-hints-student-tone7","./assets/panda-ai-call-pilot-v1.mjs?v=18","./assets/panda-ai-call-reference-v2.mjs?v=8","./assets/panda-ai-call-reference-v2.css?v=8"]);
CORE.push(...["./assets/panda-hsk2-preview-core-v1.mjs?v=563&rev=20261204-hints-student-tone8","./assets/panda-ai-call-pilot-v1.mjs?v=19","./assets/panda-ai-call-reference-v2.mjs?v=20","./assets/panda-ai-call-reference-v2.css?v=20","./assets/panda-tone-approved-art-20261204/tone-approved-active.webp","./assets/panda-tone-approved-art-20261204/tone-approved-sprites.webp"]);
CORE.push(...["./assets/panda-hsk2-preview-core-v1.mjs?v=563&rev=20261204-hints-student-tone9","./assets/panda-ai-call-pilot-v1.mjs?v=20","./assets/panda-tone-local-asr-v1.mjs?v=1"]);
CORE.push(...["./assets/panda-hsk2-preview-core-v1.mjs?v=563&rev=20261204-hints-student-tone10","./assets/panda-ai-call-pilot-v1.mjs?v=21","./assets/panda-tone-local-asr-v1.mjs?v=2","./assets/panda-tone-endpoint-v1.mjs","./assets/panda-tone-endpoint-v1.mjs?v=13"]);
CORE.push(...["./assets/panda-hsk2-preview-core-v1.mjs?v=563&rev=20261204-hints-student-tone19","./assets/panda-ai-call-pilot-v1.mjs?v=30","./assets/panda-tone-local-asr-v1.mjs?v=19"]);
CORE.push(...["./assets/panda-ai-call-tone-targets-v1.mjs?v=17","./assets/panda-ai-call-tone-worker-v1.mjs?v=18","./assets/panda-ai-call-tone-capture-v1.mjs?v=19"]);
CORE.push('./assets/panda-tone-validator-v6.mjs?v=14');
const INSTALL_SHELL=[
 "./assets/panda-approved-covers.css?v=edges-4",
 "./assets/panda-go-scenic-motion-v3.webp",
 "./panda-street-hsk1-map.html",
 "./hsk-course-cover.html",
 "./assets/hsk1-course-cover-40741.webp",
 "./assets/hsk2-course-cover-40742.webp",
 "./assets/panda-home-approved-39982.css",
 "./assets/panda-home-premium-20261130(1).webp",
 "./assets/approved-lesson-design.css?v=56",
 "./assets/approved-lesson-design.js?v=112",
 "./assets/approved-mobile-v112.css?v=119",
 "./assets/approved-screens-v109.css?v=112",
 "./assets/assemble-alive-v149.css?v=1",
 "./assets/assemble-alive-v149.js?v=378",
 "./assets/audit-fixes-v98.css?v=98.2",
 "./assets/basic-word-audio-map.js?v=66",
 "./assets/chinese-pastel-wallpaper.svg",
 "./assets/chinese-waterfall-banner.svg",
 "./assets/clean-learning-sections.css?v=119",
 "./assets/clean-learning-sections.js?v=119",
 "./assets/daily-study-v98.js?v=117",
 "./assets/dialogue-player-v144.js?v=148",
 "./assets/dialogue-voices-v73/status.json",
 "./assets/final-design.css?v=41",
 "./assets/game-immersive-v78.css?v=79",
 "./assets/game-polish-v77.css?v=77",
 "./assets/game-practice-entry-v76.css?v=76",
 "./assets/game-practice-v102.js?v=119",
 "./assets/game-practice-v76.css?v=77",
 "./assets/guided-voice-v1506.js?v=1",
 "./assets/hanzi-approved-v141.png",
 "./assets/hanzi-exact-v141.css?v=145",
 "./assets/hanzi-exact-v141.js?v=145",
 "./assets/hanzi-paper-v141.png",
 "./assets/hanzi-phrases-v141.js?v=141",
 "./assets/hsk1-archive-style-v178.css?v=179",
 "./assets/hsk1-clarity-v182.css?v=182",
 "./assets/hsk1-coach-v181.css?v=181",
 "./assets/hsk1-compact-v180.css?v=180",
 "./assets/hsk1-compact-v180.js?v=181",
 "./assets/hsk1-foundations-data-v152.js?v=188",
 "./assets/hsk1-foundations-v152.css?v=171",
 "./assets/hsk1-foundations-v152.js?v=230",
 "./assets/hsk1-intro-v188.css?v=188",
 "./assets/hsk1-intro-v188.js?v=188",
 "./assets/hsk1-journey-approved-v176.css?v=176",
 "./assets/hsk1-roadmap-v103.css?v=103",
 "./assets/hsk1-roadmap-v103.js?v=103",
 "./assets/hsk1-separate-steps-v178.js?v=179",
 "./assets/hsk1-voices-map-v160.js?v=160",
 "./assets/hsk2-lesson1-voice-v459.js?v=459",
 "./assets/hsk2-user-voice/phrase-index-v332.js?v=336",
 "./assets/human-audio-map.js?v=106",
 "./assets/learning-quality.css?v=53",
 "./assets/learning-quality.js?v=145",
 "./assets/listening-lab.js?v=61",
 "./assets/menu-v3-approved.css?v=1",
 "./assets/menu-v3-approved.js?v=3",
 "./assets/menu-v3-approved.webp",
 "./assets/mobile-compact-v60.css?v=61",
 "./assets/native-owner-v200.js?v=200",
 "./assets/offline-pack.json",
 "./assets/panda-ai-approved-layout-v547.css?v=547&rev=565",
 "./assets/panda-ai-approved-layout-v547.js?v=547",
 "./assets/panda-ai-chat-readable-v551.css?v=551",
 "./assets/panda-ai-natural-voice-batch01-v546.mjs?v=546",
 "./assets/panda-approved-lesson-ui-v129.css?v=1",
 "./assets/panda-approved-lesson-ui-v129.js?v=1",
 "./assets/panda-approved-soft-v500.css?v=527",
 "./assets/panda-approved-soft-v500.js?v=546",
 "./assets/panda-approved-voice-registry-v516.mjs?v=546",
 "./assets/panda-ask-catalog-v326.mjs?v=436",
 "./assets/panda-audio-study-v436.mjs?v=436",
 "./assets/panda-basic-conversation-v323.mjs?v=336",
 "./assets/panda-brain-hsk1-v302.mjs?v=302",
 "./assets/panda-calendar-literal-v383.mjs?v=405",
 "./assets/panda-chat-corrections-v377.css?v=454",
 "./assets/panda-chat-corrections-v377.mjs?v=377",
 "./assets/panda-clarification-map-v504.mjs?v=505",
 "./assets/panda-clarification-voice-20261122/index.mjs?v=505",
 "./assets/panda-context-flow-v376.mjs?v=376",
 "./assets/panda-conversation-memory-v430.mjs?v=430",
 "./assets/panda-cross-character-memory-v1.mjs",
 "./assets/panda-curriculum-tutor.mjs",
 "./assets/panda-day-first-play-v398.css?v=398",
 "./assets/panda-error-coach-v441.mjs?v=441",
 "./assets/panda-everyday-meaning-v515.mjs?v=543",
 "./assets/panda-family-turn-v426.mjs?v=427",
 "./assets/panda-go-hero-clean-v174.webp",
 "./assets/panda-grammar-hsk12-v1.mjs?v=1",
 "./assets/panda-grammar-hsk12-v2.mjs?v=2",
 "./assets/panda-grammar-voice-v451.mjs?v=451",
 "./assets/panda-home-photo1-v319.css?v=319",
 "./assets/panda-hsk-scenic-v315.css?v=315",
 "./assets/panda-hsk-two-levels-v314.css?v=314",
 "./assets/panda-hsk1-answerbank-v284.mjs?v=284",
 "./assets/panda-hsk1-extensions-v282.mjs?v=284",
 "./assets/panda-hsk1-patterns-v285.mjs?v=382",
 "./assets/panda-hsk1-questions-v281.mjs?v=409",
 "./assets/panda-hsk1-variants-v301.mjs?v=301",
 "./assets/panda-hsk1-voice-v280.mjs?v=281",
 "./assets/panda-hsk2-basic-context-v1.mjs?v=5",
 "./assets/panda-hsk2-brain-data-v1.mjs",
 "./assets/panda-hsk2-brain-v1.mjs?v=523",
 "./assets/panda-hsk2-bridge-v304.mjs?v=307",
 "./assets/panda-hsk2-chat-mode-v16.css?v=1",
 "./assets/panda-hsk2-chat-send-v15.css?v=1",
 "./assets/panda-hsk2-day-coach-v1.mjs?v=398",
 "./assets/panda-hsk2-day-compact-ui-v1.css?v=2",
 "./assets/panda-hsk2-day-meaning-v380.mjs?v=380",
 "./assets/panda-hsk2-day-story-player-v1.css?v=2",
 "./assets/panda-hsk2-day-understanding-v1.mjs?v=7",
 "./assets/panda-hsk2-my-day-scenario-v1.css?v=2",
 "./assets/panda-hsk2-my-day-scenario-v1.mjs?v=539",
 "./assets/panda-hsk2-photo2-polish-v13.css?v=1",
 "./assets/panda-hsk2-preview-audio-v1.mjs?v=546",
 "./assets/panda-hsk2-preview-core-v1.mjs?v=563&rev=20261204-hints-student-tone19",
 "./assets/panda-hsk2-preview-ui-v1.mjs?v=547",
 "./assets/panda-hsk2-preview-v506.css?v=546",
 "./assets/panda-hsk2-smalltalk-v16.mjs?v=517",
 "./assets/panda-hsk2-speed-slider-v14.css?v=1",
 "./assets/panda-live-animation-v354.css?v=354",
 "./assets/panda-live-audio.mjs?v=282",
 "./assets/panda-live-contact-v365.css?v=365",
 "./assets/panda-live-conversation-v266.mjs?v=270",
 "./assets/panda-live-dialogue-v272.mjs?v=536",
 "./assets/panda-live-drafts.mjs?v=live6",
 "./assets/panda-live-effects-v352.css?v=352",
 "./assets/panda-live-envelope.mjs?v=live6",
 "./assets/panda-live-face-v354.mjs?v=354",
 "./assets/panda-live-fix-v353.css?v=353",
 "./assets/panda-live-greetings.mjs?v=live7",
 "./assets/panda-live-lesson2.mjs?v=live6",
 "./assets/panda-live-lessons.mjs?v=live6",
 "./assets/panda-live-practice.mjs?v=265",
 "./assets/panda-live-prompts-v270.mjs?v=270",
 "./assets/panda-live-rig.mjs",
 "./assets/panda-live-scenic-v350.css?v=367",
 "./assets/panda-live-stable-v364.css?v=364",
 "./assets/panda-live-stone-v355.css?v=363",
 "./assets/panda-live-v346.css?v=357",
 "./assets/panda-memory-live-connector-v1.mjs?v=1",
 "./assets/panda-memory-reviewed-samples-v1.mjs",
 "./assets/panda-mic-help-v407.css?v=407",
 "./assets/panda-mobile-cleanup-v378.css?v=378",
 "./assets/panda-mobile-v394.css?v=394",
 "./assets/panda-natural-memory-v435.mjs?v=435",
 "./assets/panda-natural-statements-v544.mjs?v=544",
 "./assets/panda-natural-statements-v552.mjs?v=563&rev=568",
 "./assets/panda-nonstop-continuity-v425.mjs?v=425",
 "./assets/panda-nonstop-v267.mjs?v=270",
 "./assets/panda-offline-memory-v1.mjs",
 "./assets/panda-recorded-qa-v358.mjs?v=381",
 "./assets/panda-reference-v175.css?v=175",
 "./assets/panda-sentence-coach-v319.mjs?v=319",
 "./assets/panda-topic-catalog-v374.css?v=374",
 "./assets/panda-topic-memory-v431.mjs?v=431",
 "./assets/panda-v130.css?v=151",
 "./assets/panda-v130.js?v=approved-covers-edges-4",
 "./assets/panda-v393-polish.css?v=393",
 "./assets/panda-voice-clips-v365.mjs?v=365",
 "./assets/panda-voice-pilot-engine.mjs?v=live6",
 "./assets/panda-voice-v411.mjs?v=411",
 "./assets/panda-word-sentences-v148.js?v=148",
 "./assets/pinyin-combinations.css?v=65",
 "./assets/progress-store-v98.js?v=98",
 "./assets/pronunciation-hub.js?v=98",
 "./assets/qa-v411/panda-voice-v422.mjs?v=422",
 "./assets/restore-design-v99.css?v=99.2",
 "./assets/semantic-art.js?v=29",
 "./assets/simple-learning.css?v=118",
 "./assets/six-lessons-menu.css?v=2",
 "./assets/study-audio-map.js?v=59",
 "./assets/travel-entry-v1.css?v=1",
 "./assets/ui-polish-v69.css?v=69",
 "./assets/ui-polish-v70.css?v=70",
 "./assets/ui-polish-v71.css?v=71",
 "./assets/vendor/hanzi-writer.min.js",
 "./assets/vendor/icons/arrow-left.svg",
 "./assets/vendor/icons/message-circle-more.svg",
 "./assets/vendor/icons/volume-2.svg",
 "./assets/voice-settings.js?v=61",
 "./assets/word-examples-v144.js?v=145",
 "./hanzi-lab.html",
 "./hsk1-lesson.html",
 "./hsk1-map.html",
 "./assets/family-cover-v235.webp",
 "./assets/hsk1-map-cartoon-v1-1.webp",
 "./assets/hsk1-map-cartoon-v1-2.webp",
 "./assets/hsk1-map-cartoon-v1-3.webp",
 "./assets/hsk1-map-cartoon-v1-4.webp",
 "./assets/hsk1-map-cartoon-v1-5.webp",
 "./assets/hsk1-map-cartoon-v1-7.webp",
 "./icons/icon-192.png",
 "./icons/icon-512.png",
 "./icons/maskable-512.png",
 "./index.html",
 "./manifest.webmanifest",
 "./panda-voice-pilot.html",
 "./assets/panda-ai-call-pilot-v1.mjs?v=2",
];
// The explicit course download also saves the additional route and Street assets.
const COURSE_SHELL=Object.keys(INSTALL_ALIASES).concat(CORE.filter(path=>!/.\.(?:mp3|ogg)(?:\?|$)/i.test(path)&&(!/.\.(?:png|jpe?g|webp)(?:\?|$)/i.test(path)||CORE_ART.has(path)))).concat(COVER_SHELL, STREET_SHELL, PANDA_CHAT_SHELL, ['./assets/panda-home-approved-four-levels.png','./assets/panda-home-approved-39982.css','./assets/panda-home-approved-39982.webp','./assets/panda-home-premium-20261130(1).webp','./panda-street-hsk1-map.html']).concat(["./panda-hsk2-tone-sentence-pilot.html","./panda-hsk2-tone-sentence-pilot.html?v=6","./assets/hsk2-tone-sentence-entry-v1.js?v=559","./assets/panda-tone-analytics-v457.mjs?v=468","./assets/panda-tone-recording-analysis-v465.mjs?v=467","./assets/panda-sentence-align-v4.mjs?v=4","./assets/hsk2-lesson1-voice-v459.js?v=459"]);
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(INSTALL_SHELL.map(path=>new Request(path,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 // Claim new pages immediately. Keep older audio caches intact; copying
 // thousands of media files during activation can prevent SW updates.
 await self.clients.claim();
})()));
async function activeCacheMatch(key){
 const current=await caches.open(CACHE);
 const exact=await current.match(key);if(exact)return exact;
 const scope=self.registration.scope;
 const url=new URL(typeof key==='string'?key:key.url,scope);
 for(const [alias,canonical] of Object.entries(INSTALL_ALIASES)){
  if(url.href===new URL(alias,scope).href){
   const sameRelease=await current.match(canonical);
   if(sameRelease)return sameRelease;
   break;
  }
 }
 return await caches.match(key);
}
async function network(request,timeout=12000,cache){const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),timeout);try{return await fetch(request,{signal:controller.signal,cache})}finally{clearTimeout(timer)}}
self.addEventListener('fetch',event=>{
 const req=event.request,url=new URL(req.url),scope=new URL(self.registration.scope);
 // Local preview must reflect edits before a production version is published.
 if(['localhost','127.0.0.1','terminal.local'].includes(url.hostname))return;
 if(req.method!=='GET'||url.origin!==self.location.origin||!url.pathname.startsWith(scope.pathname))return;
 // Never Cache.put a partial response. Keep downloaded MP3 playable offline:
 // on network failure, serve the requested bytes from a cached complete file.
 if(req.headers.has('range')){
  event.respondWith(network(req).catch(async()=>{
   const cached=await activeCacheMatch(new Request(req.url));
   if(!cached||cached.status!==200)return new Response('',{status:503});
   const bytes=await cached.arrayBuffer(),size=bytes.byteLength;
   const match=/^bytes=(\d*)-(\d*)$/.exec(req.headers.get('range'));
   const invalid=()=>new Response('',{status:416,headers:{'Content-Range':'bytes */'+size}});
   if(!match||(!match[1]&&!match[2]))return invalid();
   const start=match[1]?Number(match[1]):Math.max(0,size-Number(match[2]));
   const end=match[1]&&match[2]?Math.min(size-1,Number(match[2])):size-1;
   if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start>end||start>=size)return invalid();
   const headers=new Headers(cached.headers);headers.delete('Content-Encoding');headers.set('Content-Range',`bytes ${start}-${end}/${size}`);
   headers.set('Content-Length',String(end-start+1));headers.set('Accept-Ranges','bytes');
   return new Response(bytes.slice(start,end+1),{status:206,headers});
  }));return;
 }
 const isHome=url.pathname===scope.pathname||url.pathname===scope.pathname+'index.html';
 const navigation=req.mode==='navigate';
 const appCode=/\.(?:mjs|js|css)$/.test(url.pathname);
 // Pages serves the same HTML for all query parameters. Keep an offline
 // copy usable for both a direct link and a lesson step URL.
 const key=navigation?(isHome?'./index.html':url.origin+url.pathname):req;
 async function fetchAndSave(){
  const response=await network(req,12000,navigation||appCode?'no-cache':undefined);
  if(response.status===200){
   // A full cache or an interrupted write must never hide a fresh response.
   try{const cache=await caches.open(CACHE);await cache.put(key,response.clone())}catch{}
  }
  return response;
 }
 if(navigation){
  event.respondWith(fetchAndSave().catch(async()=>await activeCacheMatch(key)||await activeCacheMatch(req)||new Response('Материал ещё не сохранён. Подключи интернет и скачай его в настройках.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}})));
 }else if(appCode){
  // Never deliver a stale JS/CSS asset for a newer ?v= URL.
  event.respondWith((async()=>{
   // Network-first even when a versioned script was cached previously.
   // A failed Pages deployment or partial cache must not freeze old code.
   try{return await fetchAndSave()}catch{return await activeCacheMatch(req)||new Response('',{status:503})}
  })());
 }else event.respondWith(activeCacheMatch(req).then(hit=>hit||fetchAndSave()).catch(()=>new Response('',{status:503})));
});
// Remove only superseded Panda chat scripts/pages after all CURRENT chat assets
// are safely saved in the new cache. Preserve human MP3, HSK1 data and progress.
const PANDA_CURRENT=['./assets/panda-live-approved-v337.webp','./assets/panda-live-approved-v337.css?v=337','./assets/panda-live-approved-v337.mjs?v=337','./panda-voice-pilot.html','./assets/panda-live-audio.mjs?v=431','./assets/hsk2-user-voice/phrase-index-v332.js?v=336','./assets/panda-live-screen-v270.mjs?v=374',
 './assets/panda-ask-catalog-v326.mjs?v=374',
 './assets/panda-basic-conversation-v323.mjs?v=336',
 './assets/panda-voice-pilot.css?v=326','./assets/panda-live-dialogue-v272.mjs?v=434','./assets/panda-hsk1-questions-v281.mjs?v=319'];
const PANDA_LEGACY_PATHS=new Set(PANDA_CURRENT.map(path=>new URL(path,self.registration.scope).pathname));
async function pruneLegacyPandaAssets(){
 const current=await caches.open(CACHE);
 for(const path of PANDA_CURRENT)if(!await current.match(path))return false;
 const scope=new URL(self.registration.scope),names=await caches.keys();
 for(const name of names){
  if(name===CACHE||!name.startsWith('chinese-coach-pwa-v'))continue;
  const old=await caches.open(name);
  for(const request of await old.keys()){
   const url=new URL(request.url);
   if(url.origin===scope.origin&&PANDA_LEGACY_PATHS.has(url.pathname))await old.delete(request);
  }
 }
 return true;
}
self.addEventListener('message',event=>{
 if(event.data?.type==='PRUNE_PANDA_LEGACY'){
  event.waitUntil(pruneLegacyPandaAssets().catch(()=>{}));
  return;
 }
 if(event.data?.type!=='DOWNLOAD_COURSE'||!event.ports[0])return;
 const port=event.ports[0];
 event.waitUntil((async()=>{
  const cache=await caches.open(CACHE);let saved=0,failed=0,files=[];
  try{const response=await network(new URL('./assets/offline-pack.json',self.registration.scope));if(!response.ok)throw Error('manifest');files=(await response.json()).files;
   if(!Array.isArray(files))throw Error('manifest');
   files=[...new Set([...files,...COURSE_SHELL])];
   let cursor=0;const work=async()=>{while(cursor<files.length){const path=files[cursor++],url=new URL(path,self.registration.scope);
    if(url.origin!==self.location.origin||!url.pathname.startsWith(new URL(self.registration.scope).pathname)){failed++;continue}
    try{if(!await cache.match(url.href)){const response=await network(url.href);if(!response.ok)throw Error('file');await cache.put(url.href,response)}saved++}catch{failed++}
    port.postMessage({saved,failed,total:files.length,done:false});
   }};
   await Promise.all(Array.from({length:4},work));
   if(!failed){
    await cache.put('./offline-ready.json',new Response(JSON.stringify({saved,total:files.length,completedAt:new Date().toISOString()}),{headers:{'Content-Type':'application/json'}}));
    // Old cache entries are deleted only once latest Panda files exist in CACHE.
    await pruneLegacyPandaAssets().catch(()=>{});
   }
  }catch{failed++}
  port.postMessage({saved,failed,total:files.length,done:true});port.close();
 })());
});
