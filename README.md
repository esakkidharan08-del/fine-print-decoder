# Fine Print Decoder

A privacy-first reading aid for rental agreements, job offers, terms and subscriptions, and loan or service documents. Paste text or open a local file, then see plain-language notes attached to the exact clauses that may cost money, time, or control.

> This is a heuristic reading aid, not legal advice. It does not say whether a clause is legal or enforceable. Legal claims in the content are marked `[TODO: verify with a lawyer or the current state law]`.

> The accuracy numbers below come from synthetic documents written for this repository. They are not a measure of legal accuracy and were not produced with real agreements or client data.

## What it does

- Splits pasted or extracted text into clauses with character positions.
- Detects document type, or accepts a manual choice.
- Runs 60 local rules across rental, employment, terms, loan, and common concerns.
- Links every flag back to the source words in the Redline Reader.
- Scores the document and separates three deal-breakers from lower-priority notes.
- Estimates a worst-case exit cost from numbers found in the text.
- Produces a copyable negotiation message and a print-friendly checklist.
- Compares two versions of a document side by side.
- Offers 25 short negotiation playbooks.
- Works in English, Tamil, and Hindi, with native review still pending for the two translations.

## Privacy boundary

Fine Print Decoder keeps document text in the browser tab.

- No accounts, database, analytics, cookies, `localStorage`, `sessionStorage`, or IndexedDB.
- Text extraction for PDF, DOCX, and images runs on the device with `pdfjs-dist`, `mammoth`, and Tesseract.js.
- The service worker caches app assets for offline use. It never stores documents or results.
- Results live in React context only. Refreshing `/result` shows the empty state.
- The optional AI clause explainer is off by default. When enabled, it sends one selected clause after an explicit consent step. The default build makes no document network calls.

The test suite includes a static privacy check that scans client sources for `fetch` calls.

## Run locally

Use Node.js 20 or newer.

```bash
npm ci
npm run dev
```

Open `http://localhost:3000`. The service worker registers only in production, so test offline behavior with `npm run build` followed by `npm start`.

### Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm start` | Serve the production build |
| `npm run typecheck` | TypeScript strict check |
| `npm run lint` | ESLint via Next.js |
| `npm test` | Vitest suite |
| `npm run test:watch` | Watch mode |
| `npm run accuracy` | Regenerate `ACCURACY.md` from synthetic fixtures |
| `npm run qa:visual` | Browser click-through and screenshots against a running production server |
| `node scripts/generate-fixtures.mjs` | Regenerate `fixtures/documents.json` from fixture source data |

`postinstall` copies the PDF worker and Tesseract language data into `public/`. Those generated files are gitignored.

## Architecture

```text
app/                    App Router pages, metadata, sitemap, robots, and the optional API route
components/             Client components for intake, result, scoring, compare, and playbooks
lib/engine/             Pure deterministic analyzer: normalize, segment, detect, extract, rules, score, cost, compare, rewrite
lib/extract/            Local PDF, DOCX, and OCR adapters
lib/i18n.ts             Interface strings and language helpers
lib/content.ts          Localized rule copy and interpolation
data/rules/*.json       60 rule specifications, grouped by document type
data/rule-copy.json     English, Tamil, and Hindi copy for every rule, plus review metadata
data/playbooks.json     25 negotiation playbooks with review metadata
fixtures/documents.json 56 synthetic documents with expected labels
scripts/                Fixture generator, accuracy report, asset copy
tests/                  Vitest coverage for engine, data, privacy, and scoring behavior
docs/                   Vercel guide, QA evidence, screenshots
```

### Analysis pipeline

1. `normalize` creates cleaned text and a character map back to the original.
2. `segment` splits clauses without merging numbered headings into earlier clauses.
3. `detect` scores document-type signals. A manual choice overrides detection.
4. `extract` finds numeric facts and document-type-scoped economics.
5. `rules` evaluates `present` and `missing` rules, including numeric and custom checks.
6. `score` produces the score, band, confidence, counts, and up to three deal-breakers.
7. `cost`, `compare`, and `rewrite` turn findings into the timeline, version diff, and plain-language rewrites.

The engine has no React, browser, or network dependency. It can be called from tests, a server, or a client component.

## Editing rules

A rule lives in `data/rules/<type>.json`. A `present` rule uses `match.anyOf`, optional `allOf` and `noneOf`, severity, weight, a family, and a playbook ID. A `missing` rule uses `requiresAny` and `absent`. A numeric check adds `extract`, `pattern`, `compare`, `value`, and `label`.

After changing a rule:

1. Add localized copy for its ID in `data/rule-copy.json`.
2. Add or update fixtures in `fixtures/documents.json` with expected present, absent, and missing labels. A false-positive fixture should list the rule in `expectedAbsent`.
3. Run `node scripts/generate-fixtures.mjs` if you changed fixture source data.
4. Run `npm test` and `npm run accuracy`.
5. Run `npm run typecheck` and `npm run lint`.

Rule patterns are plain JavaScript regular expressions compiled with the `i` flag. Keep them bounded. A rule that cannot explain itself in plain language should not be shipped.

## Languages and review status

Interface strings live in `lib/i18n.ts`. Rule copy lives in `data/rule-copy.json`. Playbooks live in `data/playbooks.json`.

Tamil and Hindi strings are machine drafted. Every localized rule and playbook carries a review status of `native review pending`. Do not describe these translations as professionally reviewed. The UI shows a native-review note, and the language selector uses native names.

## Optional AI clause explainer

The feature is hidden and the API returns `404` unless both flags are true:

```bash
NEXT_PUBLIC_AI_EXPLAIN_ENABLED=true
ENABLE_AI_EXPLAIN=true
OPENAI_API_KEY=your_server_side_key
```

- The client sends only the selected clause, capped at 3000 characters, plus the finding ID and consent flag.
- The route checks consent again, rejects short clauses, and returns `no-store` response headers.
- Rate limiting allows 10 requests per hour per forwarding address in memory. It resets on a cold start and is not a durable quota.
- `OPENAI_API_KEY` is server-only. Never prefix it with `NEXT_PUBLIC_`.

Read `.env.example` for all variables and `docs/VERCEL.md` for deployment steps.

## Synthetic accuracy report

This section is an embedded copy of `ACCURACY.md`. Regenerate that file with `npm run accuracy` and update this section when fixtures change.

<!-- accuracy:start -->
# Synthetic accuracy report

> These documents were written for this repository. No real agreement, client data, or legal decision is involved. This is a rule-label check, not a measure of legal accuracy.

Generated from `fixtures/documents.json` (56 synthetic documents).

## Label-level results

| Scope | Fixtures | Present labels | Found | Recall | Labelled false positives | Missing labels | Found | Recall |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| rental | 14 | 25 | 25 | 100.0% | 0 | 7 | 7 | 100.0% |
| employment | 14 | 22 | 22 | 100.0% | 0 | 5 | 5 | 100.0% |
| terms | 14 | 20 | 20 | 100.0% | 0 | 6 | 6 | 100.0% |
| loan | 14 | 20 | 20 | 100.0% | 0 | 6 | 6 | 100.0% |
| all | 56 | 87 | 87 | 100.0% | 0 | 24 | 24 | 100.0% |

Precision on labelled positives and negatives is 100.0%. Rules outside the three label sets are reported as unlabelled and are not counted as errors.

## Fixtures with a label miss

None. Every labelled rule was classified as intended.

## What this does not prove

- It does not prove that a clause is illegal or enforceable in any jurisdiction.
- It does not test real contracts, scanned PDFs, or OCR quality.
- It does not replace review by a qualified professional.
<!-- accuracy:end -->

## Accessibility

- Skip link, visible focus ring, keyboard-operable tabs, menu, buttons, and controls.
- 44px minimum targets, large-text mode, high-contrast mode, and 360px layout checks.
- Motion stays small: hover and focus feedback, plus a short cost readout change that respects `prefers-reduced-motion`.
- The print checklist is generated by the browser's print dialog, which preserves Tamil and Hindi Unicode better than a fixed PDF template.

Browser evidence and screenshots are recorded in `docs/QA.md` and `docs/screenshots/`.

## Deployment and contribution

- Deploy steps: `docs/VERCEL.md`.
- Visual direction and decision reasons: `DESIGN.md`.
- Contribution flow: open an issue or pull request, keep the engine pure, add fixtures for behavior changes, and keep the privacy check green.
- CI runs install, typecheck, lint, tests, accuracy, and build on pushes and pull requests to `main`.

## TODO before public launch

- [TODO: verify with a lawyer or the current state law] Review every legal note and playbook claim for each jurisdiction you serve.
- [TODO] Set `NEXT_PUBLIC_SITE_URL` to the production domain.
- [TODO] Confirm the copyright holder in `LICENSE`.
- [TODO] Commission native review for Tamil and Hindi strings and clear the `native review pending` status.
- [TODO] Decide whether to enable the optional AI explainer and add a server-side key if so.
- [TODO] Add a real contact or reporting address to the privacy and help pages.

## License

MIT. See `LICENSE`.
