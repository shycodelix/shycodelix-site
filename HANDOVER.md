# Handover

## Current checkpoint

- Repository: `shycodelix-site`, branch `main`, remote `origin` = `https://github.com/shycodelix/shycodelix-site`.
- Roadmap commit `113da32` and upstream commits `f7e40e0` and `3b210ae` are integrated by merge commit `058f023`, pushed to `origin/main`.
- Vercel reported invalid JSON in `package.json` on `058f023`; follow-up `21a8a30` adds the missing comma after `check:content` and is pushed to `origin/main`.
- The FreeMilk preview built and published successfully from the current files: `https://shy-jble--preview.freemilk.app`.
- Keep the JavaScript Next.js static-export stack, existing dependencies and editorial/8-bit identity. No runtime dependencies, CMS or API keys were added.
- Manual visual, device and screen-reader QA remains for the user.

## Included in this revision

- `public/content.json` is generated during `prebuild`; `npm run check:content` validates the content boundary and `npm run verify` runs the full local gate.
- The static shell endpoint validates and bounds requests and provider responses, times out upstream calls, reports source/timestamp provenance, and uses a bounded answer cache. `GET /api/health` checks the exported home page and sitemap and reports whether the optional content snapshot exists.
- The export checker validates route metadata, structured data, skip targets, local assets and share-card dimensions, sitemap targets, contrast support, per-route gzip JavaScript budgets, and reader motion-property ownership.
- `/links`, `/os` and `/os/desktop` have route-specific share cards. The sitemap uses `CONTENT_STAMP` with a safe fallback for an unset or invalid stamp.
- The reader command palette is global, route-aware and grouped. It retains focus/modal handling and copy feedback, and uses the shared Escape stack so one Escape closes only the top overlay. The reader also announces destination changes accessibly.
- The lab canvas is lazy-loaded; its monitor is visibility-gated; the desktop saver pauses when hidden and respects reduced motion; the headline shuffle is capped at 30fps. Reader motion ownership is covered by a built-CSS check.
- CI installs Chromium, Firefox and WebKit for the workbench smoke flows. The live SEO check (`npm run check:seo:live -- <URL>`) is opt-in and uses Node's standard library; it is not part of CI.

## Deliberately not built

- **`/api/revalidate`.** The static export has no ISR or runtime secret store. A route that returned 200 without invalidating anything would be a stub, so it remains out of scope until the site is hosted with a real on-demand build/revalidation mechanism.

## Verification

- The Vercel deployment for `058f023` failed before dependency installation because `package.json` was invalid JSON. The single syntax issue was fixed in `21a8a30`.
- The latest GitHub check lookup for `21a8a30` reports the Vercel production deployment as running; its result is not available yet.
- The FreeMilk preview build succeeded. Local lint, typecheck, unit tests, export validation and browser CI results have not been reported for this revision.
- Manual visual, device and screen-reader QA has not been performed.

## Existing completed work

- Local workbench file validation and routing, browser-local image/audio/video/PDF workflows, and guarded local-storage helpers with tests.
- Strict TypeScript checks at the JSDoc storage and workbench-routing boundaries, without a wholesale migration; lint remains a pinned CLI.
- Accessibility, contrast, motion, content, export-integrity, worker and browser-flow checks run in CI against the static export.

## Scope

- Content changes ship through a build and deploy; do not add a no-op `/api/revalidate` endpoint.
- The live SEO check is opt-in and uses Node's standard library; it is not part of CI.
