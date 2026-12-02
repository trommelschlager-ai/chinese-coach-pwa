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
