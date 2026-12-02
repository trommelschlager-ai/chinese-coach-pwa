# Full lesson visual review — 2026-12-02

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
