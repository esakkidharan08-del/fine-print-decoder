# Deploy to Vercel

Fine Print Decoder deploys as a static-heavy Next.js App Router app with one optional API route. No database, object store, or persistent server state is required.

## Before you start

- Use Node.js 20.x in the Vercel project settings.
- The repository root is the project root.
- Build command: `npm run build`.
- Output directory: `.next` (Next.js default).
- Install command: `npm ci`.

## Steps

1. Import the repository into Vercel.
2. Set the environment variables below.
3. Add the production domain to `NEXT_PUBLIC_SITE_URL`.
4. Deploy with the default Next.js preset.
5. Open the deployed URL and run the smoke test at the end of this guide.

## Environment variables

| Name | Value | Required | Notes |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | `https://your-domain.example` | Yes for correct metadata | `[TODO] Use the real production domain. No trailing slash.` |
| `NEXT_PUBLIC_AI_EXPLAIN_ENABLED` | `false` | No | Public flag for the optional button. Keep `false` unless you enable the feature. |
| `ENABLE_AI_EXPLAIN` | `false` | No | Server flag. The API returns `404` unless this is exactly `true`. |
| `OPENAI_API_KEY` | empty | Only when AI is enabled | Server-only secret. Never expose it to the client. |
| `AI_EXPLAIN_BASE_URL` | `https://api.openai.com/v1` | No | Any OpenAI-compatible chat completions endpoint. |
| `AI_EXPLAIN_MODEL` | `gpt-4o-mini` | No | Model name for the explainer. |

Both AI flags must be `true` for the button and route to work. With the defaults, the build makes no document network calls.

## Headers and offline behavior

Security headers and the production Content-Security-Policy are defined in `next.config.mjs`. The CSP allows self-hosted scripts, styles, workers, and WASM for local extraction and OCR.

The service worker at `public/sw.js` registers only in production. It caches app assets for offline use. It does not cache pasted text, uploaded files, results, or comparisons. To test offline behavior, use a production build, not `npm run dev`.

## Smoke test after deploy

1. Open `/` and confirm the masthead, intake sheet, and privacy line render.
2. Select the language control and switch to Tamil, then Hindi, then English. The page text should change and the native-review note should remain visible.
3. Toggle large text and high contrast. The page should reflow without overflow.
4. Paste a short agreement and choose `Decode this document`. The result page should show the Redline Reader and score.
5. Open `/compare`, `/playbooks`, a playbook detail page, `/privacy`, and `/help`. Each route should load directly.
6. Refresh `/result`. It should show the empty state, proving results are not persisted.
7. Check `/sitemap.xml` and `/robots.txt`. The sitemap should use the production domain.
8. Confirm there are no console errors and no network request containing document text when the AI feature is off.

## If the build fails

- Run `npm ci`, `npm run typecheck`, `npm run lint`, `npm test`, and `npm run build` locally with Node 20.
- Confirm the postinstall asset copy succeeded. `public/pdf.worker.min.mjs` and `public/tesseract/eng.traineddata.gz` should exist after install.
- Confirm `NEXT_PUBLIC_SITE_URL` has no trailing slash.

## Legal and language review

Deployment is a technical step, not legal approval. Keep the `[TODO: verify with a lawyer or the current state law]` markers until a qualified reviewer has checked the relevant jurisdiction. Tamil and Hindi copy remains machine drafted and marked `native review pending`.
