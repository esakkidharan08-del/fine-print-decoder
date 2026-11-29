# Design direction

## Design read

The landing page follows the dealt direction **product-performs** (seed `1783520183`). The result workspace follows the app-screen direction **framed-sheet** (seed `1479291316`). Both share one palette and one typeface, so the page and the product read as the same object.

Explicit dials: ENERGY 2 (quiet, but alive through working controls), RHYTHM 3 (each section has its own composition), MOTION 2 (staggered arrivals, one pinned story, one count animation).

The decision is to show the decoder doing its job instead of describing it. The homepage is built from working fragments of the real interface: the intake sheet, a clause X-ray toggle, an editable exit-cost slider, a score that can be corrected, and a negotiation ask that can be copied. The result screen is a framed sheet where the annotated document stays in view and the score and missing-clause notes sit beside it.

This is a resolved direction, not a draft without direction.

## Motif

The annotated agreement is the motif. At page scale it becomes an intake sheet with real document tabs. At app scale it becomes a ruled clause with a berry highlight and a margin note. The score is a ruler with an ink stamp, not a circular gauge. The motif comes from the artefact the user is holding, so it does not need an illustration.

- Interface fragments are real controls with real content, marked `data-ui`, never grey bars or fake windows.
- Berry marks the reader's hand and the risk that needs attention. It never carries meaning alone.
- Teal marks fair wording and privacy status, with a text label alongside it.
- Tabs are document-type controls, not decoration.

## Palette

| Token | Value | Use | Reason |
| --- | --- | --- | --- |
| Paper | `#FFFFFF` | Result sheets and controls | A white sheet reads as a printed agreement laid on a cool desk. |
| Paper 2 and 3 | `#F4F7F8`, `#E9EFF1` | Recessed areas, tabs, margin notes | Close blue-grey steps separate layers without adding a second hue family. |
| Desk | `#DCE7EB` | Page ground and app frame | The cool ground gives the sheet an edge without a drop shadow. |
| Ink | `#0E2430` | Body text and primary buttons | Deep slate keeps long legal text calm and highly readable. |
| Ink soft and pencil | `#314B56`, `#506A74` | Secondary copy and metadata | Two quiet steps keep hierarchy without grey-on-grey body text. |
| Rule | `#DCE6EA` | Sheet and panel edges | About 1.27:1 on white, so the boundary is a whisper and not a grid. |
| Berry | `#9D174D` | Risk, focus ring, selected tab | One saturated pen colour marks what needs attention. |
| Teal | `#0F6E75` | Fair wording and privacy status | A semantic counter-signal that stays distinct from the neutral ground. |

The fixed light theme is deliberate. This is a reading surface for legal text, not a dark developer tool. Accessibility is handled with large-text and high-contrast modes instead of a dark theme.

## Typography

- Hanken Grotesk is used for both the page and the interface, with tight tracking on the large headline and normal tracking inside controls. The page and its fragments therefore feel like one product.
- Noto Sans Tamil and Noto Sans Devanagari load only when those locales are selected. Headings and long words wrap anywhere, and the two script-heavy locales get smaller display steps, so a language switch changes the words without changing the layout.
- No Newsreader, Libre Franklin, or decorative monospace face remains. Rule IDs use the same grotesk at a smaller size, with `tabular-nums` on UI figures so numbers do not jitter when the slider moves.
- Type sizes keep a small set of deliberate steps: 14, 15, 16, 18, 24, 30, 36, and the 75px page headline.

## Page composition

The page has one pair of equal outer margins at every width. The first screen puts the short headline in the upper-left third, the working intake fragment at actual interface size beside it, and a quiet guide link under the main action. Capabilities follow as a single-column sequence of 5/7 rows: a two-line statement on one side and a different cropped fragment on the other. One section pins a fragment while three short statements change it. The call to action opens with the first step already available, and the footer is a single quiet line.

The rhythm changes between the intake, the proof row, the capability rows, the pinned story, the playbook list, and the call to action. No section is a repeated card grid. Whitespace separates sheets, and the ground carries no decorative grid.

## App-screen composition

The result screen is a framed-sheet layout. One tinted frame holds the header, and the work sits on white sheets with a hairline edge, 12px corners, and no shadow. The document column carries clauses in their source order. A narrow right rail holds the score, confidence notes, and missing-clause list. On smaller widths the rail drops below the document rather than squeezing beside it.

Panel borders are deliberately light. Controls can use a darker boundary because they need a stronger affordance. All panel radii are 12px, and all interactive targets remain at least 44px high.

## Motion

The page uses staggered `.reveal` entrances on the first screen, a short `page-enter` fade on every route change, and scroll-triggered `.scroll-reveal` arrivals on content below the fold. The scroll arrivals settle from a slight scale so the page reads as sheets being laid on the desk as the reader reaches them. The one static 3D cue is the score stamp: a small perspective tilt makes it read as an impression pressed into the sheet, not a floating badge. The hero itself does not animate beyond its original load reveal. A pinned story advances with ordinary scrolling, and one short count animation runs when the exit-cost slider changes. Nothing hijacks the scroll.

Every motion rule has a `prefers-reduced-motion` fallback: the reveal elements render at full opacity, the route fade is skipped, and the cost figure jumps straight to its new value. If JavaScript fails, the `reveal-ready` class is never set and all scroll content stays visible. Focus, hover, and drag feedback work without motion.

## Imagery

The honest pictures on a software page are the working interface fragments. Four or more real `data-ui` fragments appear on the homepage, each with live labels, real numbers, and a real state. There are no project photographs, product shots, or footage to show, and stock imagery would misrepresent the product, so the two inspector warnings for `no-real-pictures` and `no-footage` are accepted and defended rather than filled with invented assets.

## Accessibility decisions

- Every control has at least a 44px target, including the language menu and the X-ray toggle.
- The skip link and a visible berry focus ring come before visual polish.
- Large text raises the root font size. High contrast swaps paper, ink, and rule tokens together.
- Berry and teal always carry a text label, never meaning by colour alone.
- Native semantics are preserved: tabs use `role="tablist"`, toggles use `aria-pressed`, and live values use live regions.
- Layouts hold at 1440px, 768px, 390px and 360px in English, Tamil and Hindi with no horizontal overflow and no clipped text.

## Plain copy and guide

The visible copy says what to do next: paste the agreement, read the marks, check the cost, copy a request. Legal nouns are replaced with plain words where the meaning survives the change. The homepage demo clause, margin notes and story rows are localized too, so switching language does not leave an English sentence behind.

The guide is one short route with four native links in an ordered list. It lives in the header menu and under the hero action. It teaches the sequence of the product rather than explaining a keyword, and it keeps the same keyboard path as every other link: Tab reaches it, focus is visible, and Enter follows it. Its wording is machine drafted for Tamil and Hindi and still needs native review.

## One-line reasons for major decisions

- Working fragments: seeing the decoder act is stronger proof than a feature list.
- Equal outer margins: asymmetry belongs inside the grid, not in the page frame.
- Cool desk ground: the screen should feel like a fresh office copy, not a dashboard.
- Hairline panels: the sheet edge should be visible without turning the screen into boxes.
- One grotesk face: the marketing page and the product are the same interface language.
- Ruler score: a score should feel measured, not gamified.
- Sticky header: preferences stay reachable while reading a long clause list.
- No stock imagery: the artefact itself is the visual.
- Full clause list on the result screen: hiding source text behind a "View all" control would defeat a clause-by-clause review, so the long scroll is intentional.
- Route fade: a short enter acknowledges a page change without a curtain or a blocking loader.
- Scroll settle: below-fold sheets arrive from a slight scale as the reader reaches them, so motion follows reading rather than distracting from the first screen.
- Tilted stamp: a small perspective turn gives the score the feel of a pressed mark without a shadow or a badge.
- No animated hero: the intake must be usable on first paint, not after a showreel.
- Four-step guide: a first-time reader needs the order of operations before the feature vocabulary.
- Plain demo copy: a language switch must not leave an English clause behind in the working fragments.
- Script-aware type: Tamil and Hindi keep the same layout when long words would otherwise break a narrow column.

## Verification

The source design lint reports `0 FAIL, 0 WARN`. The rendered homepage reports `0 FAIL, 2 WARN` (the two accepted imagery warnings). The rendered result screen reports `0 FAIL, 1 WARN` (the accepted below-fold note for the full clause list). The latest click-through is `47/47`, including the language layout matrix and the guide route. The full functional, accessibility, and visual QA record is in `docs/QA.md`.
