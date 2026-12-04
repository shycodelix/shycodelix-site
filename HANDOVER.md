# Handover

## Current checkpoint

- Repository: `shycodelix-site`, branch `main`, remote `origin` = `https://github.com/shycodelix/shycodelix-site`.
- The workbench now has a Rust + WebAssembly compute engine (`crates/shy-wasm-tools`), a module worker (`public/tools/tools.worker.js`), a shared protocol and JS fallback (`public/tools/`), and a client (`lib/wasm/client.js`). `RASTER.TXT` and `STUDIO.TXT` use it; the badge in the TOOLS header reports which engine answered.
- **No Rust toolchain exists on this device.** The crate has never been compiled here. `.github/workflows/wasm.yml` did it instead: the job on `53db23b` compiled the crate, and the artifact it committed (`public/wasm/shy_wasm_tools.js` + `_bg.wasm`, 310 kB) is in the build, so the worker now loads the Rust module and the badge reads `WASM · Rust`. `wasm-opt` is off because the bundled binaryen predates the bulk-memory instructions Rust emits; the reason and the flags to re-enable it are written beside the setting in `Cargo.toml`.
- Keep the JavaScript Next.js static-export stack, existing dependencies and editorial/8-bit identity. No runtime npm dependency, CMS or API key was added; the Rust crates are build-time only.
- Manual visual, device and screen-reader QA remains for the user. Nothing was looked at in a browser.

## Included in this revision

- `crates/shy-wasm-tools`: pixel pipeline, trim box, palette, line diff (`similar`), waveform peaks, WAV trim/fade, `SRT`→`VTT`, PDF page count and header check (`lopdf`), `abi_version()`. A GitHub runner compiled it successfully on `da75c86`; the job then failed at `wasm-opt`, whose validator predates the bulk-memory instructions Rust emits, so `Cargo.toml` now sets `wasm-opt = false` and keeps `opt-level = "s"` + LTO.
- `public/tools/protocol.js` is the one wire (op table, request shape, transfer lists) for page, worker and tests; `public/tools/engines.js` is the same operations in JS; `public/tools/tools.worker.js` loads the wasm module if present and otherwise answers from the fallback.
- `lib/wasm/client.js` owns the worker: one instance, ready handshake with an 8 s ceiling, 25 s per run, cancellation by terminating the thread, and a main-thread path when no worker exists.
- `RASTER.TXT` offloads pixelate/colour-blind/dither to the engine with a transferred buffer and a run-id guard; `STUDIO.TXT` sends diffs over 12,000 characters to it and does not build the local table at all. `components/EngineBadge.js` shows the engine in the TOOLS header.
- `scripts/test-wasm.mjs` is the ninth suite: protocol shape, fallback parity, and a read of the worker source so an import the export has not got fails CI.
- `scripts/check-export.mjs` now fails when the worker is missing, imports a file the export lacks, or when the committed wasm glue and module disagree or are not a WebAssembly binary. `.github/workflows/wasm.yml` builds and commits the artifact.
- The feeds from the previous pass (`public/feed.xml`, `public/feed.json`), the palette's story index, the 404 recovery and `/work` freshness all remain in place.

## Deliberately not built

- **`/api/revalidate`.** The static export has no ISR or runtime secret store. A route that returned 200 without invalidating anything would be a stub.
- **A service worker.** An app-shell cache over per-build chunk names is the stale-HTML/stale-chunk problem `check-export` exists to catch.
- **`images_to_pdf` in Rust.** PDF *inspection* is in the crate; assembly still uses `lib/pdf.js`. The Rust writer (DCTDecode passthrough + xref) is the next engine item in `ROADMAP.md`, because a hand-written PDF with no local test is a broken download waiting to happen.
- **`MEDIA.EXE` and `PAGES.PDF` wiring.** Their ops (`audio.peaks`, `audio.wav`, `audio.vtt`, `pdf.pages`) are implemented in the crate, the worker and the fallback, and covered by tests, but the two tool windows still call their JS paths. Wiring them is one item each in `ROADMAP.md`.

## Verification

- The FreeMilk preview build succeeded from these files, so every touched module compiles and `prebuild` still writes the feeds.
- The crate compiles: the “WASM engine” workflow built it on a runner and committed the 310 kB module. `cargo` itself has still not run on this device.
- GitHub CI failed twice on the Node suites, both times on test expectations of mine rather than on the code — a block average asserted picture-wide instead of per block, a palette fixture with one black pixel where the assertion counted two, and an age test sitting on a rounding edge. `53db23b` and `05ee5ce` fix them, and `scripts/test.mjs` now repeats the assertion message at the end of the log, not only the test's name. The run carrying those commits is the one to read.
- The worker's behaviour in a real browser (transfer, cancellation, the badge) has not been observed: nothing was opened.
- Manual visual, device and screen-reader QA has not been performed.

## Scope

- Content changes ship through a build and deploy; do not add a no-op `/api/revalidate` endpoint.
- The live SEO check is opt-in and uses Node's standard library; it is not part of CI.
- The engine is optional by design: deleting `public/wasm/` must always leave a working TOOLS/ folder.
