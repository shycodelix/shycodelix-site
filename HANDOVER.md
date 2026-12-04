# Handover

## Current checkpoint

- Repository: `shycodelix-site`, branch `main`, remote `origin` = `https://github.com/shycodelix/shycodelix-site`.
- The workbench has a Rust + WebAssembly engine (`crates/shy-wasm-tools`), a module worker, a shared protocol and JS fallback (`public/tools/`), a client (`lib/wasm/client.js`) and the folder's own status: an engine panel, a progress strip, `R`, a `PC_SPECS.SYS` Engine row, a ShyBot line, and the ABI number kept in two places.
- `RASTER.TXT` and `STUDIO.TXT` use the engine; `MEDIA.EXE` draws its waveform from `audio.peaks` and writes its mono WAV through `audio.wav`; `PAGES.PDF` prints the parsed page count beside the declared one and now asks the engine to write a PDF before `lib/pdf.js`; `PIXELS.EXE` measures its trim box through `image.trim` when a picture loads, and the engine panel times one 64 × 64 sample both ways.
- `RASTER.TXT` shows the source over the result with a divider between them, offers Stop beside `R`, and grows a real bar only from a progress number the engine sent — a Rust call cannot report, so that strip slides instead of guessing.
- Keep the JavaScript Next.js static-export stack, existing dependencies and editorial/8-bit identity. No runtime npm dependency, CMS or API key was added; the Rust crates are build-time only.
- Manual visual, device and screen-reader QA remains for the user. Nothing was opened in a browser.

## Included in this revision

- `crates/shy-wasm-tools`: pixel pipeline, trim box, palette, line diff (`similar`), waveform peaks, WAV trim/fade, `SRT`→`VTT`, PDF page count and header check (`lopdf`), `images_to_pdf` (JPEG passthrough as `DCTDecode`, its own object tree and xref), `abi_version()`. `tests/ops.rs` is a native test of the numbers, run by `wasm.yml` before it builds, including a two-page round trip through `lopdf`.
- `wasm.yml` ran: `cargo test` passed, the module built (340 kB) and the artifact plus `public/wasm/build.json` (a hash of the crate's sources) were committed. `wasm-opt` is off because the bundled binaryen predates bulk memory; the flags to re-enable it are beside the setting.
- `npm run check:wasm` validates that artifact without a toolchain: the pair, the eleven exports, the default binding, the binary, the 375 kB budget and the stamp. It is part of `verify` and of CI's build job.
- The freshness label's day arithmetic is fixed: `24 * MINUTE` is twenty-four minutes, which is what turned five days into "10mo ago" in the palette and on `/work`.
- The test runner repeats a failing test's assertion message at the end of the log, not only its name — the log tail is the only part read from here, and it has taken four rounds to see one message.

## Deliberately not built

- **`/api/revalidate`.** The static export has no ISR or runtime secret store. A route that returned 200 without invalidating anything would be a stub.
- **A service worker.** An app-shell cache over per-build chunk names is the stale-HTML/stale-chunk problem `check-export` exists to catch.
- **A PDF parser for a file somebody else wrote.** `lopdf` counts its pages; nothing repairs or rewrites one, and `PAGES.PDF` reads and never edits.

## Verification

- The FreeMilk preview build succeeded from these files after the last commit (`84f61bf`), so every touched module compiles and the export is produced.
- CI, by commit: lint, typecheck, `check:content`, `check:wasm` (eleven exports, 375 kB), the nine Node suites, `npm run build` and `check:export` pass on `7fec692` and `ab244ff`. Two browser jobs fail on `ab244ff`: Contrast (25 elements below AA — the reader's `rd-sec-eyebrow`, its `rd-num`, `a.rd-link:hover` at 1.73–2.07 and `cs-index-badge` at 3.24) and Motion contract (`.startbtn` never appeared on `/os/desktop/` under `no-preference`, so the desktop did not render; the log shows a locator timeout and nothing about why). Workbench flows and Accessibility were still running when that pass ended.
- The WASM engine job passed: `cargo test` ran natively on the crate, the 340 kB module was built, and `public/wasm` plus its source stamp were committed. The first attempt failed: `images_to_pdf` shadowed the `u32` a pixel count needs, so the crate did not compile.
- Not verified: anything that needs a browser — the worker's transfer path, the progress strip and Stop, the engine panel's sample and focus, the badge in the three CRT modes, the trim measured on load, the WAV from the engine — and manual visual, device and screen-reader QA. Nothing was opened in a browser.

## Scope

- Content changes ship through a build and deploy; do not add a no-op `/api/revalidate` endpoint.
- The live SEO check is opt-in and uses Node's standard library; it is not part of CI.
- The engine stays optional: deleting `public/wasm/` must leave a working TOOLS/ folder, and a browser without workers must leave a working one too.
