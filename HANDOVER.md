# Handover

## Current checkpoint

- Repository: `shycodelix-site`, branch `main`, remote `origin` = `https://github.com/shycodelix/shycodelix-site`.
- Roadmap `113da32`, upstream `f7e40e0` + `3b210ae` and the merge `058f023` are on `origin/main`, with `21a8a30` restoring the missing comma in `package.json`.
- CI failed on `21a8a30` at **lint**, not at the build: `sites-static/serve.js` exported `rememberAnswer`, `cachedAnswer` and `clearAnswerCache` twice (once where they are declared, once in the trailing list). The list is down to the three helpers that are not exported inline.
- Keep the JavaScript Next.js static-export stack, existing dependencies and editorial/8-bit identity. No runtime dependencies, CMS or API keys were added.
- Manual visual, device and screen-reader QA remains for the user.

## Included in this revision

- `public/content.json` is generated during `prebuild`; `npm run check:content` validates the content boundary and `npm run verify` runs the full local gate.
- `public/feed.xml` (RSS 2.0) and `public/feed.json` (JSON Feed 1.1) are generated from the same case-study records in `prebuild`, gitignored like the JSON snapshot, served with their own content types by `sites-static/serve.js`, `public/_headers` and `vercel.json`, and validated by `check-export` (present, well-formed, same story count, every link resolves).
- The command palette reads that snapshot when it opens: one fetch per tab, a five-second `AbortController` deadline, a shape guard in `lib/feed.js`, a visible failure line in the foot, and a `Stories · updated …` group that appears once a query is typed. `scripts/test-feed.mjs` is the eighth suite in `npm test`.
- `/work` shows the record's freshness and links the feed; `/` and `/work` declare both feeds in `alternates.types`; the 404 offers three stories and the two other surfaces and is `noindex`.
- The static shell endpoint validates and bounds requests and provider responses, times out upstream calls, reports source/timestamp provenance, and uses a bounded answer cache. `GET /api/health` checks the exported home page and sitemap and reports whether the optional content snapshot exists.
- The export checker validates route metadata, structured data, skip targets, local assets, share-card dimensions, sitemap targets, contrast support, both feeds, per-route gzip JavaScript budgets, and reader motion-property ownership.
- `ROADMAP.md` is the concrete next list, grouped so one pass can take a whole category.

## Deliberately not built

- **`/api/revalidate`.** The static export has no ISR or runtime secret store. A route that returned 200 without invalidating anything would be a stub, so it remains out of scope until the site is hosted with a real on-demand build/revalidation mechanism.
- **A service worker.** An app-shell cache over a static export with per-build chunk names is a stale-HTML/stale-chunk problem of exactly the kind `check-export` exists to catch. Offline support needs a versioned strategy first, not a cache rule.

## Verification

- The FreeMilk preview build succeeded from these files, which means `prebuild` wrote all three generated files and every touched module compiled.
- GitHub CI on the previous commit failed at lint (the duplicate export above); this revision fixes it, and the push that carries it should be read from the Actions tab.
- Local lint, typecheck, unit suites, export validation, contrast and browser jobs have not been reported for this revision.
- Manual visual, device and screen-reader QA has not been performed.

## Existing completed work

- Local workbench file validation and routing, browser-local image/audio/video/PDF workflows, and guarded local-storage helpers with tests.
- Strict TypeScript checks at the JSDoc storage and workbench-routing boundaries, without a wholesale migration; lint remains a pinned CLI.
- Accessibility, contrast, motion, content, export-integrity, worker, feed and browser-flow checks run in CI against the static export.

## Scope

- Content changes ship through a build and deploy; do not add a no-op `/api/revalidate` endpoint.
- The live SEO check is opt-in and uses Node's standard library; it is not part of CI.
