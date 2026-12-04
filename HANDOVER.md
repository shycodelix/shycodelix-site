# Handover

## Current checkpoint

- Repository: `shycodelix-site`, branch `main`, remote `origin` = `https://github.com/shycodelix/shycodelix-site`.
- The workbench has a Rust + WebAssembly engine (`crates/shy-wasm-tools`), a module worker, a shared protocol and JS fallback (`public/tools/`), a client (`lib/wasm/client.js`) and the folder's own status: an engine panel, a progress strip, `R`, a `PC_SPECS.SYS` Engine row, a ShyBot line, and the ABI number kept in two places.
- **The desktop's boot crashed at mount in production.** Every real browser landed on the route's error page instead of the desk under normal motion; CI never saw it because Chrome's headless shell reports `prefers-reduced-motion: reduce` by default, which skips the boot. Confirmed on the FreeMilk preview in a real browser. `components/BootBoundary.js` now contains the throw: the desk renders, the splash is skipped the way Skip skips it, and `window.__shyBootError` carries the message for `scripts/motion-contract.mjs` to name. The throwing line itself is still unknown — item 1 in `ROADMAP.md`.
- The reader's four measured contrast mechanisms are fixed in `app/ReaderReference.css` and `app/v2-reader.css` (near-black bands borrow the dark accent, the orange capabilities band takes near-black copy and numerals, the reader's badge takes the near-black pill, sepia's accent darkens). The next Contrast sweep prints the ratios; traceable leftovers are item 2.
- Keep the JavaScript Next.js static-export stack, existing dependencies and editorial/8-bit identity. No runtime npm dependency, CMS or API key was added; the Rust crates are build-time only.
- Manual visual, device and screen-reader QA remains for the user.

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

- CI, by commit: lint, typecheck, `check:content`, `check:wasm` (eleven exports, 375 kB), the nine Node suites, `npm run build` and `check:export` pass on `7fec692`, `ab244ff` and `50b1ce9`. On `50b1ce9` all four browser jobs failed: Motion (the boot crash above), Contrast (25 elements below AA, mechanisms now fixed), Accessibility (the desktop's surfaces were the error boundary, so TOOLS was never audited; `label-content-name-mismatch` on the Avante study; 200% text overflow on Links and the desktop) and Workbench (the desk never rendered). All four are expected to change with this pass; the logs, and `ROADMAP.md` items 9, 16 and 17, say what is next.
- The WASM engine job passed: `cargo test` ran natively, the 340 kB module was built, and `public/wasm` plus its source stamp were committed. `wasm-opt` is off because the bundled binaryen predates bulk memory; the flags to re-enable it are beside the setting.
- The FreeMilk preview reproduced the boot crash before this pass; republish it before judging the desktop in a browser.
- Not verified in a browser from here: the worker's transfer path, the progress strip and Stop, the engine panel's sample and focus, the trim measured on load, the WAV from the engine — and manual visual, device and screen-reader QA.

## Scope

- Content changes ship through a build and deploy; do not add a no-op `/api/revalidate` endpoint.
- The live SEO check is opt-in and uses Node's standard library; it is not part of CI.
- The engine stays optional: deleting `public/wasm/` must leave a working TOOLS/ folder, and a browser without workers must leave a working one too.
