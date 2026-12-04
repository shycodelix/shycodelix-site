# Handover

## Current checkpoint

- Repository: `shycodelix-site`, branch `main`, remote `origin` = `https://github.com/shycodelix/shycodelix-site`.
- Implementation commit `ee545f7` (`Harden storage and exported-site checks`), lint fix `fa4a5b6` (`fix: remove unsupported lint suppressions`), routing types `9c6c351` (`feat: type workbench routing contracts`), and build-configuration fix `19dc665` (`fix: isolate typecheck config from Next build`) are pushed to `main`.
- The reader motion pass is `f7e40e0` (`fix: give the reader's motion one owner per property`), pushed to `main`.
- The roadmap pass added the per-route work below: a generated `public/content.json` feed (`scripts/content-feed.mjs`, run from `prebuild`), a shared `scripts/import-shim.mjs`, `GET /api/health` reporting the archive snapshot with tests in `scripts/test-worker.mjs`, per-route JavaScript budgets, skip-target and breadcrumb requirements and the beat-keyframe ownership check in `scripts/check-export.mjs`, share cards for `/links`, `/os` and `/os/desktop`, `CONTENT_STAMP` in the sitemap, a reader destination live region, a shared Escape stack (`components/escStack.js`), a lazily fetched lab canvas and on-screen-gated lab monitor, a 30fps-capped headline shuffle, and `npm run verify`.
- The reader motion pass fixed the property fights that read as glitching: the destination beat no longer animates `transform` (it masked what GSAP scrubs), the hero entrance reveals the photograph inside each frame instead of writing the scrub's `y`/`opacity`, and the brand strip no longer transitions a value it retargets every frame. The beat's timing is now one token (`READER_MOTION.kinetic`) published to CSS.
- Added `npm run check:content` (a build-time check of the content modules: photo paths, share cards, Drive ids, section ids, case-study order), the footer's content stamp, and `GET /api/health` in `sites-static/serve.js`.
- `check-export` was already failing on `main` before this pass; its 404 detection now understands the folder form, the JavaScript budget measures gzip instead of raw bytes (the unit its own comment describes), and the links page declares its share card again.
- Manual visual and device QA remains with the user; CI has not yet run for this pass.

- The FREEMILK pass added a free-model rotation (`lib/llm/router.js`: pool, round-robin within a tier, a cooldown circuit with exponential backoff, a six-second hop clock, RTK-style compression, validation), the personas and their offline answers (`lib/llm/bots.js`), `POST /api/chat` and `GET /api/llm/health` in `sites-static/serve.js` with the terminal's `/api/shell` moved onto the same rotation, and `FREEMILK_AI.EXE` on the desktop (`components/Freemilk.js`, `.fmk` styles in `app/pixel-os.css`) with its four `@handle` personas, RTK toggle, route badge row and sponsored-tool chip. `sites-static.manifest.json` now lists the two `lib/llm` modules, because the worker imports them.
- The rotation is covered by `scripts/test-llm.mjs` (17 tests): a 429 rotates mid-request, a cooling lane is skipped without a request, a hop that never answers is abandoned at its clock, a pinned lane is asked alone, compression reports its saving, the body is validated before anything is sent, and both routes answer when no lane can be reached.

### Deliberately not built

- **`/api/revalidate`.** The site is `output: "export"`: there is no ISR, no revalidation cache and no runtime secret store to authenticate a hook against. A route that answered 200 without invalidating anything would be a stub pretending to be a feature; the honest version needs a host with ISR or an on-demand builder, so it waits for that host.

## Completed

- Local file selection/drop, validation and feedback; paste and file handoff across text, JSON, colour, URL, timecode, image, audio, video and PDF tools.
- Image workflows include verified AVIF output and ASCII-art generation. Audio trim exports WAV; supported browsers can trim/mute video with preview, download and stream cleanup. Source files remain unchanged.
- Corrected ASCII brightness ordering and transparent-pixel whitespace output; browser-independent tests cover the regression.
- Added guarded JSON storage helpers for recent tools, desktop layout and achievements, with tests for malformed, unavailable and throwing storage.
- Added strict TypeScript checking for the JSDoc storage and workbench-routing boundaries in `tsconfig.check.json`, keeping Next.js from treating the partial check as app-wide TypeScript; ESLint remains a pinned CLI without a site runtime dependency.
- Renamed the achievement store module to avoid a case-only collision with the `Achievements` UI component, and removed a CSS compatibility warning from the case-study gallery.
- Expanded CI checks for exported canonical/Open Graph/Twitter metadata and local social images; added route-specific metadata for Links and Desktop.
- Accessibility CI audits reader, work index, case study, desktop and TOOLS at 320, 375, 768, 1024 and 1440px, including reflow, serious/critical axe findings and browser console errors.
- Browser coverage exercises paste/file handoff and generated image/audio/video fixtures. No external service or uploaded test media is used.

## Verification

- This pass, locally: `npm run lint`, `npm run typecheck`, `npm run check:content`, `npm test` (94 tests), `npm run build` and `node scripts/check-export.mjs` all pass. The export check reports 14 pages, the beat keyframes leaving `transform` alone, and the heaviest route at 332 kB of its 460 kB budget (`os/desktop`); the reader's first-load JavaScript is 199 kB.
- The reader was exercised in a browser against the static export: the oversized title's computed transform tracks scroll while the beat runs (`rd-beating` active, `rdKinetic` applying to the section heading), the hero line keeps its own `rhClip` reveal, the strip's transform has no transition, and the console has no errors.
- Playwright's Chromium cannot launch in this workspace (missing system GLib libraries, and `install-deps` needs root), so the CI motion/contrast/a11y suites were not run here; the browser check above used the chat's cloud browser instead.
- After the CI result is available, record its final status and run URL here.

## Follow-up roadmap

- Manual QA: desktop and touch devices; the palette's grouped list and the Escape stack (one overlay at a time); paste/file permissions; local media conversion; video codec and capture support across browsers.
- `/api/revalidate` when the site is hosted somewhere that has ISR; until then `public/content.json` and `GET /api/health` are the machine-readable surface.
- Type coverage: extend beyond `lib/storage.js` and `lib/tools.js` to stable media-handoff boundaries; avoid a wholesale migration.
- Resilience: add targeted storage migration, quota and privacy-mode tests if persistence behavior expands.
- Accessibility and SEO: address any strict CI findings, then verify search and social previews on the live host after deployment.

## Scope

The existing JavaScript Next.js static-export stack is retained. TypeScript checks the storage and workbench-routing boundaries; ESLint is invoked as a pinned CLI, and `axe-core` remains CI-only. No secrets or runtime service dependencies were added.
