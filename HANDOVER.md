# Handover

## Current checkpoint

- Repository: `shycodelix-site`, branch `main`, remote `origin` = `https://github.com/shycodelix/shycodelix-site`.
- The roadmap implementation is in the working tree and is being completed for commit and push on request. The current code has not yet passed CI.
- Keep the JavaScript Next.js static-export stack and the existing editorial/8-bit identity. No runtime dependencies, CMS, or API keys were added.
- Manual visual, device, and screen-reader QA remains for the user.

## Included in this revision

- Added `DESIGN.md`, extracted the shared screensaver registry, lazy-loaded desktop window bodies, and moved the command palette site-wide with keyboard navigation, focus handling, copy feedback, and a modal background.
- Added route metadata and structured data, build-stamped sitemap dates, and an opt-in live SEO checker.
- Hardened the static shell endpoint with request validation and limits, bounded provider responses and timeouts, health reporting, and a short-lived bounded answer cache; the terminal reports fallback/cache provenance and aborts on unmount.
- Expanded export checks for 404 layouts, route JSON-LD, share-card PNG dimensions, and gzip JavaScript budgets; expanded storage, worker, accessibility, and workbench tests, including Chromium/Firefox/WebKit smoke coverage.
- Updated CI and README coverage documentation. No generated output or lockfile changes are intended.

## Verification

- The last pushed code commit is `19dc665` (`fix: isolate typecheck config from Next build`); CI for that commit failed in `scripts/check-export.mjs` on 404 metadata and raw JavaScript budgets. This revision addresses those findings; confirmation is pending a new CI run.
- The prior preview build failed at the `node:22-slim` image step without an actionable source error. Do not claim the preview is current unless a later publish succeeds.
- No manual browser, visual, device, or screen-reader review has been performed.

## Scope

- Content changes ship through a build and deploy; do not add a no-op `/api/revalidate` endpoint.
- The live SEO check is opt-in and uses Node's standard library; it is not part of CI.
