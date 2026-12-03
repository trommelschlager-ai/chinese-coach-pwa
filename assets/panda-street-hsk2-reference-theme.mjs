const nightHeader = new URL('./panda-street-hsk2-night-header.webp', import.meta.url).href;

// Shared finishes for live controls and panels, used in the page and in the lesson components.
export const referenceTheme = `
.ref-native-root[data-ref-kind] {
  --street-cream: #fff0c9;
  --street-paper: linear-gradient(160deg, #fff8df 2%, #ffe1aa 72%, #f5c376);
  --street-ink: #4b1b10;
  --street-pinyin: #343112;
  --street-rim: #ffe2a1;
  --street-paper-shadow: inset 0 0 0 1px #b7772e, inset 0 2px 3px #fff9e5, 0 2px 3px #7835084a;
  --street-gold-paint: linear-gradient(180deg, #ffcb68 0%, #c97522 15%, #95450a 44%, #592706 78%, #8d4007 100%);
  --street-green-paint: linear-gradient(180deg, #d6f548 0%, #63b51a 16%, #377f08 43%, #184505 78%, #35670b 100%);
  --street-lime: linear-gradient(180deg, #ffffdb, #ecf1b1 42%, #ccdf77 90%);
  --street-control-text: clamp(14px, 3.65vw, 18px);
}

.ref-native-root[data-ref-kind] .ref-ui-button {
  font-weight: 850;
  line-height: 1.12;
  border: 2px solid var(--street-rim);
  border-radius: 999px;
  min-height: 44px;
  box-shadow: inset 0 0 0 1px #a95f15, inset 0 2px 2px #fff4bc, 0 2px 3px #78350858;
}
.ref-native-root[data-ref-kind] .ref-ui-button:is(.ref-gold,.ref-green) {
  color: #fffbed;
  text-shadow: 0 1px 2px #421805;
  background: var(--street-gold-paint);
}
.ref-native-root[data-ref-kind] .ref-ui-button.ref-green { background: var(--street-green-paint); }
.ref-native-root[data-ref-kind] .ref-ui-button:is(.ref-pale,.ref-lime) {
  color: var(--street-ink);
  text-shadow: 0 1px #fff8dc;
  border-radius: 18px;
  background: var(--street-paper);
  box-shadow: var(--street-paper-shadow);
}
.ref-native-root[data-ref-kind] .ref-ui-button.ref-lime { background: var(--street-lime); }

.ref-native-root[data-ref-kind] :is(.nav-progress,.message-progress,.challenge-progress,.recap-progress,.phrase-step-progress) {
  color: var(--street-ink);
  font-weight: 900;
}
.ref-native-root[data-ref-kind] :is(.nav-dots,.message-dots,.challenge-progress-dots,.recap-progress-dots,.street-progress-dots) {
  gap: 3px;
  justify-content: center;
}

.ref-native-root[data-ref-kind=cover] .brand,
.ref-native-root[data-ref-kind=words] .brand,
body[data-screen=lesson] main.ref-native-root[data-ref-kind] > header:not([hidden]) {
  background: url("${nightHeader}") right center / auto 100% no-repeat, linear-gradient(90deg, #452109 28%, #743909 76%, #a34a15);
  border-color: #e7ae56;
}
.ref-native-root[data-ref-kind=cover] .cover-grid { gap: clamp(3px,.7dvh,6px); }
.ref-native-root[data-ref-kind=cover] .cover .start,
.ref-native-root[data-ref-kind=cover] .start {
  background: var(--street-gold-paint);
  box-shadow: inset 0 0 0 1px #7e3309, inset 0 0 0 3px #ffc55a, inset 0 4px 4px #ffe7a7, 0 3px 4px #77360865;
  color: #fffbed;
  text-shadow: 0 2px 3px #4f2006;
}
.ref-native-root[data-ref-kind=words] .write-title {
  color: #fff5d8;
  text-shadow: 0 1px 2px #4b230b;
  background: var(--street-gold-paint);
}
.ref-native-root[data-ref-kind=words] .write-cell {
  box-shadow: inset 0 0 0 1px #bb843d;
}

.ref-native-root[data-ref-kind=overview] .heading,
.ref-native-root[data-ref-kind=builder] .builder-title,
.ref-native-root[data-ref-kind=listening] .heading,
.ref-native-root[data-ref-kind=tones] .heading {
  background: var(--street-gold-paint);
  border-color: var(--street-rim);
  color: #fff7dd;
  box-shadow: inset 0 0 0 1px #9b5016, inset 0 2px 3px #ffdb9a, 0 2px 3px #6d2c0755;
}
.ref-native-root[data-ref-kind] :is(.heading,.builder-title) h1 {
  font-weight: 900;
  overflow-wrap: normal;
}
.ref-native-root[data-ref-kind=builder] .builder-title h1,
.ref-native-root[data-ref-kind=overview] .heading h1 { color: #fff7dd; }
.ref-native-root[data-ref-kind=listening] .player {
  color: #fffbed;
  background: var(--street-gold-paint);
  border: 2px solid var(--street-rim);
  box-shadow: inset 0 0 0 1px #a95f15, inset 0 2px 3px #fff4bc, 0 3px 4px #78350855;
}
.ref-native-root[data-ref-kind=listening] .choice { background: var(--street-paper); }
.ref-native-root[data-ref-kind=listening] .choice[aria-pressed=true] {
  background: var(--street-lime);
  color: var(--street-ink);
}
.ref-native-root[data-ref-kind=tones] .tone-guide { font-weight: 800; }

body[data-screen=lesson] main.ref-native-root[data-ref-kind] > .nav > .ref-gold {
  background: var(--street-gold-paint);
  color: #fff8dc;
  border-color: var(--street-rim);
}
body[data-screen=lesson] main.ref-native-root[data-ref-kind] > .nav > .ref-green {
  background: var(--street-green-paint);
  color: #fff8dc;
}
body[data-screen=lesson] main.ref-native-root[data-ref-kind] #view > h1 {
  letter-spacing: -.025em;
}
body[data-screen=lesson] main.ref-native-root:is([data-ref-kind=messages],[data-ref-kind=challenge],[data-ref-kind=recap]) #view > h1 {
  color: #fff6db;
  text-shadow: 0 1px 2px #3b1608;
  background: var(--street-gold-paint);
  border-color: var(--street-rim);
}
body[data-screen=lesson] main.ref-native-root[data-ref-kind=phrases] #view .phrase-hero-card,
body[data-screen=lesson] main.ref-native-root[data-ref-kind=secrets] #view .secret-example,
body[data-screen=lesson] main.ref-native-root[data-ref-kind=construction] #view .phrase-builder-note,
body[data-screen=lesson] main.ref-native-root[data-ref-kind=practice] #view .phrase-focus,
body[data-screen=lesson] main.ref-native-root[data-ref-kind=messages] #view .message-scene .cardline,
body[data-screen=lesson] main.ref-native-root[data-ref-kind=challenge] #view .challenge-question,
body[data-screen=lesson] main.ref-native-root[data-ref-kind=recap] #view .recap-story {
  background: var(--street-paper);
  color: var(--street-ink);
  box-shadow: var(--street-paper-shadow);
}
body[data-screen=lesson] main.ref-native-root[data-ref-kind=phrases] #view .phrase-controls .ref-ui-button,
body[data-screen=lesson] main.ref-native-root[data-ref-kind=messages] #view .message-controls .ref-ui-button {
  font-size: var(--street-control-text);
}
body[data-screen=lesson] main.ref-native-root[data-ref-kind=challenge] #view .challenge-mic {
  background: var(--street-green-paint);
  color: #fffbed;
  border-color: var(--street-rim);
}
body[data-screen=lesson] main.ref-native-root[data-ref-kind=challenge] #view .challenge-controls button:not(.challenge-mic),
body[data-screen=lesson] main.ref-native-root[data-ref-kind=recap] #view .recap-actions summary {
  background: var(--street-paper);
  box-shadow: var(--street-paper-shadow);
}

body[data-screen=lesson] main.ref-native-root[data-ref-kind=messages] #view .message-learner-text:has(.message-model-line) {
  display: grid;
  align-content: center;
  justify-items: center;
  gap: 1px;
  min-height: 48px;
  background: var(--street-lime);
  color: var(--street-ink);
}
.ref-native-root[data-ref-kind=messages] .message-model-label {
  font-size: 11px;
  font-weight: 750;
  line-height: 1.15;
}
.ref-native-root[data-ref-kind=messages] .message-model-line {
  font: 800 clamp(23px, 6.5vw, 33px)/1.1 var(--street-serif);
}

.ref-native-root[data-ref-kind=listening] .choice .ru {
  font-size: clamp(16px,4.35vw,22px);
  font-weight: 850;
  color: var(--street-ink);
}
.ref-native-root[data-ref-kind=tones] .tone b {
  color: var(--street-ink);
}
body[data-screen=lesson] main.ref-native-root[data-ref-kind=secrets] #view .street-secret-term .zh {
  font-size: clamp(38px, 12.25vw, 52px);
}
@media (min-height: 720px) and (max-width: 899px) {
  body[data-screen=lesson] main.ref-native-root[data-ref-kind=phrases] #view .phrase-hero-card .zh,
  body[data-screen=lesson] main.ref-native-root[data-ref-kind=practice] #view .phrase-focus .zh,
  body[data-screen=lesson] main.ref-native-root[data-ref-kind=challenge] #view .challenge-question .zh {
    font-size: clamp(35px, 10.1vw, 46px);
  }
  body[data-screen=lesson] main.ref-native-root[data-ref-kind=messages] #view .message-scene .zh {
    font-size: clamp(31px, 8.6vw, 41px);
  }
}
`;
