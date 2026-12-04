# Roadmap

The next pass, in the order it should be taken. Every item names the file it
touches and the check that proves it, so "done" is a command's output rather
than an opinion. Nothing here adds a runtime npm dependency.

## Performance & WASM

1. **Assembly in Rust.** `crates/shy-wasm-tools/src/pdf_ops.rs` gains
   `images_to_pdf(blob, lengths)`: JPEG passthrough as `DCTDecode`, anything else
   decoded and re-encoded through `image`, one page a picture, a hand-built xref.
   `components/ToolPdfLab.js` asks the engine first and keeps `lib/pdf.js` as the
   fallback. Proof: a `cargo test` that reads the output back with `lopdf` and
   finds the page count and MediaBox.
2. **A second thread.** `lib/wasm/client.js` keeps a pool of two, so a
   photograph and a diff do not queue behind each other; `poolSize()` derives
   from `navigator.hardwareConcurrency` and is unit-tested, and the abort path
   terminates only the slot it owns.
3. **Trim in `PIXELS.EXE` through the engine.** `components/ToolImageLab.js`
   measures the alpha box with `image.trim` when a file loads (once, in the
   worker) and caches it in a ref, so `draw()` stays synchronous and the box is
   already known by the time anyone presses Trim.
4. **WAV from the engine.** `MEDIA.EXE`'s trim export calls `audio.wav` instead
   of `lib/wav.js`, which stays as the fallback; the two headers are already
   byte-for-byte the same contract.
5. **Re-enable `wasm-opt`.** Pin a Binaryen that knows bulk memory and set
   `wasm-opt = ["-O", "--enable-bulk-memory", "--enable-nontrapping-float-to-int"]`
   in `crates/shy-wasm-tools/Cargo.toml`; measure the delta and lower the budget
   in `scripts/check-wasm.mjs` to the new size plus 10%.
6. **A benchmark that is a number.** `scripts/bench-wasm.mjs` runs the same
   fixture through `public/tools/engines.js` and the module and prints both
   timings, so "accelerated" stops being a claim in a document.

## UX & Motion

7. **Progress that is progress.** `image.pipeline` splits into row stripes for
   pixelation and ordered dithering (Floyd–Steinberg stays whole, because the
   error crosses rows), posting `{ type: "progress" }` per stripe; the strip in
   `RASTER.TXT` shows a percentage only when there is one.
8. **A stop button, not just a closed window.** The busy strip in
   `RASTER.TXT` gains `Stop`, which aborts the controller and ends the worker;
   the note says the run was stopped rather than failed.
9. **Before and after on one picture.** `RASTER.TXT` gains a draggable divider
   over the canvas — the comparison a dither tool is actually used for.
10. **The diff reads like an editor.** `STUDIO.TXT` gains a side-by-side toggle
    over the same rows and a copy button for the unified text, reusing the
    clipboard feedback already in `components/ReaderPalette.js`.
11. **An engine panel that can measure itself.** The panel from
    `components/EngineBadge.js` gains a `Run a sample` button: one 1 MP fixture,
    both paths, two numbers, printed in place.

## Desktop OS / tools

12. **Deep links into the folder.** `?win=tools&tool=raster` on `/os/desktop`
    opens TOOLS/ on that panel; `lib/tools.js` gains `panelFrom(search)` with a
    unit test, and an unknown panel opens the folder instead of nothing.
13. **A stopped job goes in the bin.** The recycle bin already records closed
    windows; a run ended by the 25 s ceiling or by Stop drops `engine stopped`
    there, so the one place that keeps a log keeps this too.
14. **The taskbar says which engine.** The TOOLS window's taskbar entry appends
    `· Rust` or `· JS` from `engineState()`, so the fact is visible without
    opening the folder.

## SEO & Accessibility

15. **The folder is in the audit.** `scripts/a11y-audit.mjs` opens the desktop,
    opens TOOLS/, opens RASTER.TXT and STUDIO.TXT at 320px, and checks the
    engine panel's `dialog` role, focus return, and the two live regions.
16. **The panel takes focus.** Opening `EnginePanel` moves focus to its Close
    button and closing returns it to the badge, the way the boss key hands focus
    back; `a11y-audit` asserts the tab order never leaves the panel.
17. **Contrast for the new chrome.** `.tools-engine`, `.tools-engine-panel` and
    `.wb-progress` join `scripts/contrast-audit.mjs` on the pixel surface, in all
    three CRT modes and under `--contrast-more`.
18. **Keys in the folder's own help.** `R` (raster), `Shift+R` (compare) and the
    existing `/` are listed in `components/Tools.js`'s shortcut row and in the
    README, instead of only in a `title` attribute.

## Developer Experience

19. **The live check reads the engine.** `scripts/check-seo-live.mjs` fetches
    `/wasm/shy_wasm_tools_bg.wasm` from the deployed host and asserts
    `application/wasm`, a 200, and the same source hash as the committed stamp.
20. **The engine's notes get their own page.** Move the README's engine section
    into `docs/engine.md` (crate, worker, fallback, budget, build) and leave the
    README pointing at it, the way `HANDOVER.md` is pointed at today.

## Done in the passes this file records

- `crates/shy-wasm-tools` compiles on a runner and ships a 310 kB module; the
  worker, protocol, fallback, client and badge all exist and `RASTER.TXT` and
  `STUDIO.TXT` use them.
- `npm run check:wasm` validates the pair, the ten exports, the size budget and
  the source stamp; `wasm.yml` runs `cargo test` before building, and the crate
  has its own integration tests.
- The folder reports itself: engine panel, `PC_SPECS.SYS` row, ShyBot line,
  progress strip with elapsed seconds, `aria-busy` stage, a retry for the
  no-worker path and `R` to re-run.
- `MEDIA.EXE` draws its waveform from `audio.peaks`; `PAGES.PDF` prints the
  engine's parsed page count beside the declared one.
- The freshness label's day arithmetic is fixed (`DAY` in `lib/feed.js`), and the
  test runner now repeats a failing assertion's message at the end of the log.
