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

/* The Secrets mockup is a single teaching scene above a separate example. */
body[data-screen=lesson][data-stage="1"][data-substep="1"] main[data-ref-kind=secrets] #view {
  align-content: start;
  gap: clamp(3px,.65dvh,6px);
  padding: 3px 4px;
}
[data-ref-kind=secrets] .secret-tabs {
  display: grid;
  grid-template-columns: .8fr 1.13fr 1.1fr .95fr;
  gap: 3px;
}
[data-ref-kind=secrets] .secret-tabs button {
  display: flex;
  align-items: center;
  justify-content: center;
  min-width: 0;
  min-height: 44px;
  padding: 2px;
  gap: 2px;
  color: var(--street-ink);
  background: var(--street-paper);
  box-shadow: var(--street-paper-shadow);
  border: 1px solid var(--street-rim);
  border-radius: 999px;
  font-size: clamp(9px,2.7vw,13px);
  font-weight: 850;
  white-space: nowrap;
}
[data-ref-kind=secrets] .secret-tabs button[aria-current] {
  background: var(--street-green-paint);
  color: #fffdeb;
}
[data-ref-kind=secrets] .secret-tabs svg {
  width: clamp(13px,4vw,18px);
  height: clamp(13px,4vw,18px);
  flex: none;
  border-radius: 30%;
}
[data-ref-kind=secrets] .secret-heading {
  position: relative;
  isolation: isolate;
  overflow: hidden;
  display: grid;
  grid-template-columns: 19% minmax(0,1fr);
  grid-template-rows: auto 1fr;
  align-items: center;
  column-gap: 3px;
  padding: 1px 5px 5px;
  min-height: clamp(78px,13.7dvh,116px);
  border: 2px solid var(--street-rim);
  border-radius: 20px 20px 6px 6px;
  background: var(--street-paper);
  box-shadow: var(--street-paper-shadow);
}
[data-ref-kind=secrets] .secret-heading h1 {
  margin: 0;
  padding: 1px 0 2px;
  max-width: 97%;
  background: none;
  border: 0;
  box-shadow: none;
  color: #4a160b;
  text-align: left;
  font-size: clamp(22px,min(7.2vw,3.8dvh),33px);
  font-weight: 900;
  line-height: .99;
}
[data-ref-kind=secrets] .secret-heading .phrase-screen-count {
  grid-column: 1/-1;
  justify-self: center;
  padding: 2px 15px 3px;
  border: 1px solid #f4ed92;
  border-radius: 999px;
  background: var(--street-green-paint);
  color: #fffdf0;
  font-weight: 900;
  font-size: clamp(14px,4.5vw,23px);
  line-height: 1.05;
}
[data-ref-kind=secrets] .secret-heading .secret-title-icon {
  width: 100%;
  max-height: 66px;
  mask-image: radial-gradient(ellipse at center,#000 56%,transparent 85%);
}
[data-ref-kind=secrets] .secret-heading .secret-landscape {
  position: absolute;
  right: 0;
  top: 0;
  height: 76%;
  width: 25%;
  z-index: -1;
  mask-image: linear-gradient(90deg, transparent, #000 29%);
}
body[data-screen=lesson] main[data-ref-kind=secrets] #view .secret-scene {
  display: grid;
  grid-template-columns: 34% minmax(0,1fr);
  grid-template-rows: 1fr auto;
  align-items: center;
  gap: 3px;
  min-height: clamp(111px,22.9dvh,208px);
  margin-top: -5px;
  border-radius: 0 0 16px 16px;
  background: linear-gradient(#ffe8b1,#f8cf8d);
}
body[data-screen=lesson] main[data-ref-kind=secrets] #view .secret-scene > .secret-panda-art {
  grid-row: 1/3;
  align-self: end;
  width: min(112%, 19dvh);
  height: auto;
  max-height: none;
}
body[data-screen=lesson] main[data-ref-kind=secrets] #view .street-secret-term {
  position: relative;
  align-self: stretch;
  align-content: center;
  gap: 6px;
  margin: 6px 3px 3px 0;
  padding: 2px;
  background: var(--street-paper);
  box-shadow: var(--street-paper-shadow);
  border: 2px solid #fff4d8;
  border-radius: 24px;
}
body[data-screen=lesson] main[data-ref-kind=secrets] #view .street-secret-term .zh {
  font-size: clamp(48px,min(18vw,10dvh),84px);
}
body[data-screen=lesson] main[data-ref-kind=secrets] #view .street-secret-term .py {
  font-size: clamp(24px,8.5vw,40px);
  font-weight: 900;
}
[data-ref-kind=secrets] .secret-gloss {
  margin: 0 3px 0 0;
  padding: 3px 2px;
  background: var(--street-paper);
  box-shadow: var(--street-paper-shadow);
  border-radius: 999px;
  border: 1px solid #fff4d8;
  font-size: clamp(16px,5.25vw,25px);
  font-weight: 900;
  text-align: center;
}
body[data-screen=lesson][data-stage="1"][data-substep="1"] main[data-ref-kind=secrets] #view .secret-meaning {
  background: var(--street-paper);
  border: 2px solid #fff3d4;
  border-radius: 16px;
  box-shadow: var(--street-paper-shadow);
  margin: 0;
  padding: 4px;
  gap: 3px 5px;
  line-height: 1.08;
  font-size: clamp(12px,3.8vw,18px);
}
[data-ref-kind=secrets] .secret-meaning dt { background: var(--street-green-paint); }
body[data-screen=lesson][data-stage="1"][data-substep="1"] main[data-ref-kind=secrets] #view .secret-example {
  position: relative;
  isolation: isolate;
  grid-template-columns: minmax(0,1fr);
  justify-items: start;
  padding: 5px 51px 4px 10px;
  gap: 0;
  min-height: clamp(106px,17.4dvh,161px);
  color: #4a160b;
}
[data-ref-kind=secrets] .secret-example > strong {
  background: var(--street-green-paint);
  color: #fffdeb;
  font-size: clamp(17px,5.4vw,27px);
  padding: 1px 10px 3px;
  border-radius: 12px;
}
body[data-screen=lesson][data-stage="1"][data-substep="1"] main[data-ref-kind=secrets] #view .secret-example .zh {
  font-size: clamp(35px,min(12vw,6.6dvh),58px);
  font-weight: 900;
  line-height: 1.02;
}
[data-ref-kind=secrets] .secret-example > div:last-of-type {
  position: relative;
  grid-row: 3;
  font-size: clamp(19px,6.4vw,31px);
  font-weight: 900;
  line-height: 1.05;
}
[data-ref-kind=secrets] .secret-example .secret-desk {
  inset: 3px 4px auto auto;
  width: 41%;
  z-index: -1;
}
[data-ref-kind=secrets] .secret-example .secret-play { right: 8px; bottom: 8px; }
body[data-screen=lesson] main[data-ref-kind=secrets] #view .secret-notes {
  margin: 0;
  background: transparent;
  box-shadow: none;
  border: 0;
  padding: 0;
  font-size: 13px;
}
[data-ref-kind=secrets] .secret-notes[open] { grid-column: 1/-1; }
[data-ref-kind=secrets] .secret-notes summary {
  display: grid;
  place-items: center;
  position: absolute;
  right: 3px;
  top: 4px;
  min-height: 44px;
  padding: 0 5px;
  font-size: 11px;
  cursor: pointer;
}
[data-ref-kind=secrets] .secret-notes summary span {
  border-radius: 999px;
  padding: 2px 5px;
  background: #fff3d4;
  border: 1px solid #c99750;
}
@media (max-height:700px) {
  body[data-screen=lesson] main[data-ref-kind=secrets] #view .secret-scene { min-height: 112px; }
  body[data-screen=lesson] main[data-ref-kind=secrets] #view .secret-scene > .secret-panda-art { width: 100%; }
  body[data-screen=lesson][data-stage="1"][data-substep="1"] main[data-ref-kind=secrets] #view .secret-meaning { font-size: 12px; }
  [data-ref-kind=secrets] .secret-heading { min-height: 77px; }
  [data-ref-kind=secrets] .secret-heading .secret-title-icon { max-height: 48px; }
}
@media (min-width:900px) and (max-height:850px) {
  body[data-screen=lesson] main[data-ref-kind=secrets] #view .secret-scene { min-height: 136px; }
  body[data-screen=lesson] main[data-ref-kind=secrets] #view .secret-scene > .secret-panda-art { width: min(112%, 135px); }
}

`;
