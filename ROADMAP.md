# Roadmap

The next pass, in the order it should be taken. Every item names the file it
touches and the check that proves it, so "done" is a command's output rather
than an opinion. Nothing here adds a runtime npm dependency.

## Performance & WASM

1. **Assembly in Rust.** `crates/shy-wasm-tools/src/pdf_ops.rs` gains
   `images_to_pdf(blob, lengths)`: JPEG passthrough as `DCTDecode`, anything else
   decoded and re-encoded through `image`, one page a picture, a hand-built xref.
   `ToolPdfLab.js` asks the engine first and keeps `lib/pdf.js` as the fallback.
   Proof: a `tests/ops.rs` that reads the output back with `lopdf` and finds the
   page count and MediaBox.
2. **A second thread.** `lib/wasm/client.js` keeps a pool of two, so a photograph
   and a diff do not queue behind each other; `poolSize()` derives from
   `navigator.hardwareConcurrency`, is unit-tested, and the abort path terminates
   only the slot it owns.
3. **Trim in `PIXELS.EXE` through the engine.** `ToolImageLab.js` measures the
   alpha box with `image.trim` once when a file loads and caches it in a ref, so
   `draw()` stays synchronous and the box is known before Trim is pressed.
4. **WAV from the engine.** `MEDIA.EXE`'s trim export calls `audio.wav` instead of
   `lib/wav.js`, which stays as the fallback; the two headers are already the
   same contract.
5. **Re-enable `wasm-opt`.** Pin a Binaryen that knows bulk memory and set
   `wasm-opt = ["-O", "--enable-bulk-memory", "--enable-nontrapping-float-to-int"]`
   in `Cargo.toml`; measure the delta and lower the budget in
   `scripts/check-wasm.mjs` to the new size plus 10%.
6. **A benchmark that is a number.** `scripts/bench-wasm.mjs` runs one fixture
   both ways and prints both timings, so "accelerated" stops being a claim.

## UX & Motion

7. **Progress that is progress.** `pipeline` splits into row stripes for
   pixelation and ordered dithering (Floyd–Steinberg stays whole, because its
   error crosses rows), posts `{ type: "progress" }`, and `RASTER.TXT` shows a
   percentage only when there is one.
8. **A stop button.** The busy strip in `RASTER.TXT` gains `Stop`, which aborts
   the controller and ends the worker; the note says the run was stopped.
9. **Before and after on one picture.** `RASTER.TXT` gains a draggable divider over
   the canvas — the comparison a dither tool is actually used for.
10. **The diff reads like an editor.** `STUDIO.TXT` gains a side-by-side toggle
    over the same rows and a copy button for the unified text, reusing the
    clipboard feedback in `components/ReaderPalette.js`.
11. **An engine panel that can measure itself.** `components/EngineBadge.js` gains
    `Run a sample`: one 1 MP fixture, both paths, two numbers, printed in place.
12. **The panel's focus contract.** Opening it focuses Close and closing returns
    focus to the badge, the way the boss key hands focus back; `a11y-audit` asserts
    the tab order never leaves the panel.

## Desktop OS / tools

13. **Deep links into the folder.** `?win=tools&tool=raster` on `/os/desktop`
    opens TOOLS/ on that panel; `lib/tools.js` gains `panelFrom(search)` with a
    unit test, and an unknown panel opens the folder instead of nothing.
14. **A stopped job goes in the bin.** A run ended by the 25 s ceiling or by Stop
    drops `engine stopped` into the recycle bin, so the one place that records
    closed windows records this too.
15. **The taskbar says which engine.** The TOOLS window's taskbar entry appends
    `· Rust` or `· JS` from `engineState()`, visible without opening the folder.

## SEO & Accessibility

16. **The folder is in the audit.** `scripts/a11y-audit.mjs` opens the desktop,
    opens TOOLS/, then RASTER.TXT and STUDIO.TXT at 320px, and checks the engine
    panel's dialog role, its focus return and the two live regions.
17. **Contrast for the new chrome.** `.tools-engine`, `.tools-engine-panel` and
    `.wb-progress` join `scripts/contrast-audit.mjs` on the pixel surface, in all
    three CRT modes and under `--contrast-more`.
18. **Keys in the folder's own help.** `R` (raster) and the existing `/` are listed
    in `components/Tools.js`'s shortcut row and the README, not only in a `title`.
19. **The engine's notes get a page.** Move the README's engine section into
    `docs/engine.md` (crate, worker, fallback, budget, build) and leave the README
    pointing at it, the way it points at `HANDOVER.md`.

## Developer Experience

20. **The live check reads the engine.** `scripts/check-seo-live.mjs` fetches
    `/wasm/shy_wasm_tools_bg.wasm` from the deployed host and asserts
    `application/wasm`, a 200, and the same stamp as the committed artifact.
21. **A stamp is not optional in CI.** Once `public/wasm/build.json` exists (it
    does), `check-wasm` fails if it is missing, so a fresh clone cannot hide the
    drift the workflow has already recorded once.

## Done in the passes this file records

- `crates/shy-wasm-tools` compiles on a runner, its native tests pass, and it
  ships a 310 kB module with a stamp of its sources.
- The worker, protocol, JS fallback and client exist; `RASTER.TXT` and `STUDIO.TXT`
  use them, `MEDIA.EXE` and `PAGES.PDF` read from them, and the folder reports
  which engine answered.
- `npm run check:wasm` validates the pair, the exports, the default binding, the
  binary, the size budget and the source stamp; `wasm.yml` runs `cargo test` before
  building and stamps what it built.
- The freshness label's day arithmetic is fixed, and the test runner repeats a
  failing assertion's message at the end of the log.
