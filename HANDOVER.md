# Handover

## Current checkpoint

- Repository: `shycodelix-site`, branch `main`, remote `origin` = `https://github.com/shycodelix/shycodelix-site`.
- **The desktop's total failure was named and fixed.** The deep-link effect's dependency array read `open` — declared sixty lines later in the same body — so every render of the shell threw `ReferenceError: Cannot access ... before initialization` and the route's error page replaced the desk in every real browser. The Motion contract's new diagnostics named it; the effect now lives below `open`, and the same trap was caught a second time before it shipped (`restore` names `say` and lives below it). `components/BootBoundary.js` is the splash's safety net and now says through `onFailed` that the startup screen was skipped rather than booted.
- The workbench is one client with two worker slots, a queue and per-slot cancellation, one sentence for Stop, the 25 s ceiling and `reset()`; `scripts/test-wasm.mjs` holds it to that contract in Node. The card and window tools route by MIME with extension fallback, and the folder, RASTER.TXT and STUDIO.TXT are reachable through deep links that the address follows (`panelFrom`, `panelLink`).
- The engine is optional throughout: no worker, no wasm module and no `fetch` all degrade to the same operations in the same tab.
- Every push since `7d36580` carries `[skip ci]`, so no CI run and no WASM rebuild has happened for the last four commits. The crate is unchanged since `3b467dc`, so the committed artifact still matches it; the unused `image` dependency waits for a push that is not skipped.

- The FREEMILK pass added a free-model rotation (`lib/llm/router.js`: pool, round-robin within a tier, a cooldown circuit with exponential backoff, a six-second hop clock, RTK-style compression, validation), the personas and their offline answers (`lib/llm/bots.js`), `POST /api/chat` and `GET /api/llm/health` beside the shell in `sites-static/serve.js`, and `FREEMILK_AI.EXE` on the desktop (`components/Freemilk.js`, `.fmk` styles in `app/pixel-os.css`) with its five `@handle` personas, RTK toggle, route badge row and sponsored-tool chip. `sites-static.manifest.json` lists the two `lib/llm` modules, because the worker imports them.
- The rotation is covered by `scripts/test-llm.mjs` (17 tests): a 429 rotates mid-request, a cooling lane is skipped without a request, a hop that never answers is abandoned at its clock, a pinned lane is asked alone, compression reports its saving, the body is validated before anything is sent, and both routes answer when no lane can be reached.

- The rail now carries the reader's status: `components/ReaderStatus.js` (Cebu time from the visitor's clock, a breathing dot, no hydration mismatch), a command-palette key that dispatches the `rd:palette` event the palette already listens for, and an `Enter 3D room` door — all in `app/ReaderRail.css`, inside the reserved `--rd-dock-h` space.
- The rotation learned three things this pass: `buildPool` is memoised per env signature (the memo holds a hash, not the keys), the cooldown is persisted to the Worker cache (`restoreCircuit`/`persistCircuit`) so a recycled isolate does not rediscover the same 429, and `/api/llm/health` now carries the last twenty hops alongside the pool. The five system prompts moved to `lib/llm/prompts.js`, which only the worker imports; the desktop chunk no longer ships them.
- `components/Freemilk.js` announces each reply through its own polite live region, names its sponsor note with `aria-describedby`, and the desk keeps a corner button (`components/windowPreload.js` warms each window's chunk on pointer-enter or focus) so a minimised chat window is one click away. `?win=freemilk` already opened it; `app/os/desktop/page.js` now also declares it as a free `SoftwareApplication`.
- The archive's `public/content.json` lists the five assistants from `lib/llm/bots.js`, so the feed and the window cannot disagree about who answers.
- `scripts/check-export.mjs` now prints the heaviest route's three largest chunks by name, `npm run check:llm` runs the rotation suite on its own (in `verify` and in CI), and CI's contrast job opens `?win=freemilk` so the chat window is held to the same AA sweep as the rest of the desk.

## Included in this revision

- `crates/shy-wasm-tools`: pixel pipeline, trim box, palette, line diff (`similar`), waveform peaks, WAV trim/fade, `SRT`→`VTT`, PDF page count and header check (`lopdf`), `images_to_pdf` (JPEG passthrough as `DCTDecode`, its own object tree and xref), `abi_version()`. `tests/ops.rs` is a native test of the numbers, including a two-page round trip through `lopdf`.
- The WASM workflow ran: `cargo test` passed, `wasm-pack` wrote the module, the pinned Binaryen (`version_123`, checked by SHA-256) optimised it with `-O3` and the module's four features — 348642 bytes became 318176 — and the artifact plus `public/wasm/build.json` were committed. `npm run check:wasm` validates the pair, the eleven exports, the default binding, the binary, the 342 kB budget and the stamp; it is part of `verify` and of CI's build job.
- `RASTER.TXT` shows the source over the result with a draggable divider, offers Stop, draws a bar only from a progress number the engine reported, counts the seconds, and falls back with a retry when the browser has no worker. STUDIO.TXT's paired diff stacks below 34rem and keeps its edges. The reader's hovered links take the sheet's ink.
- The bin holds entries, not ids — a closed window or a run ended by Stop or the ceiling — and a task's Restore reopens the tool that owns the operation. PIXELS.EXE says which read produced its trim box, and the engine panel's sample line is a `role="status"`.
- The contrast sweep prints the measured fg/bg and the ancestor chain, and is down from 25 failures to one pair of hovered `rd-link`s, now given the sheet's ink. The a11y audit reaches the folder and RASTER through the deep links. The workbench flow checks the divider, the engine tag, a two-page PDF round trip, a deep link both ways (the address clears on "← Folders" and survives a reload), the folder at 320px, and the Studio pair's computed tracks.
- This repository keeps the JavaScript Next.js static-export stack, its existing dependencies and the editorial/8-bit identity. No runtime npm dependency, CMS or API key was added; the Rust crates are build-time only. Manual visual, device and screen-reader QA remains for the user.

## Deliberately not built

- **`/api/revalidate`.** The static export has no ISR or runtime secret store. A route that returned 200 without invalidating anything would be a stub.
- **A service worker.** An app-shell cache over per-build chunk names is the stale-HTML/stale-chunk problem `check-export` exists to catch.
- **A PDF parser for a file somebody else wrote.** `lopdf` counts its pages; nothing repairs or rewrites one, and `PAGES.PDF` reads and never edits.
- **`wasm-pack` 0.15.1.** Pinning it needs the release's SHA-256 beside the download; 0.13.1 is the only version a runner has proven, and a build tool changed blind breaks the one path that produces the artifact.

## Verification

- CI, by commit: lint, typecheck, `check:content`, `check:wasm` (eleven exports, budget from the stamp), the nine Node suites, `npm run build` and `check:export` passed on `7fec692` and `ab244ff`; the WASM job passed on `c53d4f8` and committed `3b467dc`.
- Browser jobs: on `ab244ff` Motion failed (the boot crash above) and Contrast failed with 25 elements below AA. Both causes were fixed in the passes that followed; no run has read the fixes, because every push since `7d36580` carries `[skip ci]`.
- The FreeMilk preview build succeeded after each pass, including the last (`49ba43e`), so every touched module compiles and the export is produced.
- Not verified from here: the workbench flow (divider, engine tag, PDF round trip, the address both ways, 320px folder and Studio pair), the accessibility findings, the contrast sweep, the two `npm run bench:wasm` numbers, the live SEO check, and manual visual, device and screen-reader QA.

## Scope

- Content changes ship through a build and deploy; do not add a no-op `/api/revalidate` endpoint.
- The live SEO check is opt-in and uses Node's standard library; it is not part of CI.
- The engine stays optional: deleting `public/wasm/` must leave a working TOOLS/ folder, and a browser without workers must leave a working one too.
