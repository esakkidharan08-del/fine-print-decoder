# Browser QA evidence

This report records a real-browser click-through of the production build. It is a UI and privacy check, not a legal review. Tamil and Hindi copy remains machine drafted and marked `native review pending`.

Run it with:

```bash
npm run build
npm start -- --port 3000
npm run qa:visual
```

The script uses local Chrome or Edge through `playwright-core`. Set `CHROME_PATH` if neither browser is in the default Windows location. It writes `docs/qa-results.json` and the screenshots below.

## Result

All 47 browser checks passed with headless Chrome at 1440x900, 768x900, 390x900 and 360x800 viewports. Machine-readable detail is in `docs/qa-results.json`.

## Click-through record

| Step | Control or route | Evidence |
| --- | --- | --- |
| 1 | Open `/` | HTTP 200, H1 visible, no horizontal overflow at 1440px |
| 2 | Press Tab | Skip link receives focus first |
| 3 | Home guide link | One "Open the guide" link is present |
| 4 | Language select, Tamil | `html lang` changes to `ta`; screenshot `screenshots/02-home-tamil.png` |
| 5 | Language select, Hindi | `html lang` changes to `hi` |
| 6 | Language layout matrix | English, Tamil and Hindi each fit with zero horizontal overflow at 1440px, 768px, 390px and 360px |
| 7 | Language select, English | Interface returns to English |
| 8 | Large text toggle | `large-text` class applied |
| 9 | High contrast toggle | `high-contrast` class applied; screenshot `screenshots/03-home-accessibility.png` |
| 10 | Contrast sampling | Body copy 20.1:1, margin note 12.84:1, metadata 11.1:1 |
| 11 | Primary nav links | Guide, Playbooks, Compare, Privacy and Help all return HTTP 200 |
| 12 | Decode with empty input | Inline error: "Paste some text or choose a file first." |
| 13 | Load a sample agreement | Result page opens with "Your annotated document" visible |
| 14 | Show plain language | Plain-language column appears; screenshot `screenshots/05-result-xray.png` |
| 15 | Show original | Source column returns |
| 16 | Exit-month slider | Set to 12; visible label updates to 12 |
| 17 | Cost details disclosure | Assumption list expands |
| 18 | Print checklist | Browser `window.print` called; local print dialog is the intended PDF path |
| 19 | Copy message | Button gives "Copied" feedback |
| 20 | Storage inspection | `localStorage.length = 0`, `sessionStorage.length = 0`, `document.cookie.length = 0` |
| 21 | Refresh `/result` | Empty state returns, confirming React-only state |
| 22 | Compare versions | Before and after inputs produce a comparison result section |
| 23 | Playbook filter | 25 total entries narrow to 9 rental entries |
| 24 | Read playbook | Detail route opens with an H1 |
| 25 | `/guide` | HTTP 200, four tutorial steps, first step link takes keyboard focus |
| 26 | `/privacy`, `/help`, `/offline` | Each returns HTTP 200 with a visible H1 |
| 27 | Unknown route | `/this-page-does-not-exist` returns HTTP 404 |
| 28 | Mobile menu at 360px | Menu opens and mobile nav is visible |
| 29 | Mobile layout | No horizontal overflow; first tab is 44px tall |
| 30 | Browser errors | No unexpected console errors and no page errors |
| 31 | Network boundary | No `/api/explain` POST with the AI feature off |

## Screenshots

- `screenshots/01-home-desktop.png`: landing page and intake sheet
- `screenshots/02-home-tamil.png`: Tamil interface and native-review note
- `screenshots/03-home-accessibility.png`: large text and high contrast
- `screenshots/04-result-desktop.png`: annotated result and score
- `screenshots/05-result-xray.png`: plain-language view
- `screenshots/06-compare.png`: before and after comparison
- `screenshots/07-playbooks.png`: filtered playbook list
- `screenshots/08-playbook-detail.png`: playbook detail
- `screenshots/09-privacy.png`: privacy page
- `screenshots/10-home-mobile-menu.png`: 360px menu and layout
- `screenshots/11-guide.png`: four-step tutorial

## Accessibility notes

- Focus is visible and the skip link is the first keyboard stop.
- Native controls carry their semantics: tabs use `role="tablist"`, filters use `aria-pressed`, and errors use `role="alert"`.
- The guide uses native links in an ordered list. The first step link takes focus, and every target is at least 44px high.
- The two language selects have unique generated IDs, so the label points to the control a user can actually see.
- Large text and high contrast are user preferences held in React state only.
- Red and green states are always paired with text labels.
- The cost count animation respects `prefers-reduced-motion`; other motion is limited to hover and focus feedback.

## Limits

- Automated contrast sampling covers representative text and surface pairs, not every possible state combination.
- The language layout matrix measures document width and visible text boxes. It does not read the screenshots visually; a human should still inspect the Tamil and Hindi screens before launch.
- Headless Chrome does not reproduce every screen reader. Manual keyboard and screen reader testing is still recommended before public launch.
- The browser check runs against a local production server. Vercel smoke steps are in `VERCEL.md`.
