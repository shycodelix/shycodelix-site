# Roadmap

What is left, in the order it should be taken, and why it was not taken in the
pass that wrote this file. Every item names the file it touches and the check
that proves it. Nothing here adds a runtime npm dependency.

## Still open from the engine pass

1. **Assembly in Rust.** `crates/shy-wasm-tools/src/pdf_ops.rs` gains
   `images_to_pdf`: JPEG passthrough as `DCTDecode`, a hand-built xref, one page
   a picture, with `ToolPdfLab.js` asking the engine first and `lib/pdf.js` as
   the fallback. Not taken because a PDF written blind and shipped as a download
   is worse than one written in JS that is proven: the crate's fixture has to
   exist first, and `cargo` does not run here.
2. **A second thread.** `lib/wasm/client.js` keeps a pool of two so a photograph
   and a diff do not queue behind each other. Not taken because the single slot is
   the only path that has been exercised at all; a pool doubles the state that
   no browser here can test.
3. **Re-enable `wasm-opt`.** A Binaryen that knows bulk memory, in
   `crates/shy-wasm-tools/Cargo.toml`, then lower the budget to the measured
   size plus 10%. Not taken because the last attempt failed at `wasm-opt` itself
   and the flags are a guess until a runner proves them.
4. **Progress that is progress.** `pipeline` splits into row stripes for
   pixelation and ordered dithering, posts `{ type: "progress" }`, and
   `RASTER.TXT` shows a percentage only when there is one. Not taken because
   Floyd–Steinberg's error crosses rows, so a stripe would change the result —
   the operation has to be split first, not the bar.
5. **Before and after on one picture.** A draggable divider in `RASTER.TXT` over
   the source and the result. Not taken: it is a second canvas and a clip in the
   tool window, and nothing here can see whether it lands.
6. **The diff reads like an editor.** `STUDIO.TXT` gains a side-by-side toggle
   and a copy button. Not taken for the same reason: it is a UI this pass could
   not look at, and the unified text is already correct.
7. **Deep links into the folder.** `?win=tools&tool=raster` on `/os/desktop`
   opens TOOLS/ on that panel: `lib/tools.js` gains `panelFrom(search)` with a
   unit test, and `Desktop.js` reads it once on mount. Not taken because
   `Desktop.js` is 1,481 lines of window state and the handoff shape has to be
   matched to what `open(id, handoff)` expects, not guessed.
8. **A stopped job goes in the bin.** A run ended by the 25 s ceiling drops
   `engine stopped` into the recycle bin. Not taken: `bin` holds window ids, so
   this needs the bin to hold entries rather than ids, and that is a change to a
   list visitors can restore from.
9. **The taskbar says which engine.** The TOOLS window's taskbar entry appends
   `· Rust` or `· JS`. Not taken: the taskbar renders every window's title from
   one place in `Desktop.js` that this pass did not read.
10. **The folder is in the audit.** `scripts/a11y-audit.mjs` opens the desktop,
    TOOLS/, RASTER.TXT and STUDIO.TXT at 320px, and checks the engine panel's
    dialog role, focus return and live regions. Not taken: the audit is the one
    place that would fail CI, and it runs in a browser this pass cannot see.
11. **Contrast for the new chrome.** `.tools-engine-panel`, `.tools-engine[data-engine="wasm"]`
    and `.wb-progress` join `scripts/contrast-audit.mjs` in all three CRT modes.
    Not taken for the same reason: the sweep is browser-driven.
12. **The live check reads the engine.** `scripts/check-seo-live.mjs` fetches
    `/wasm/shy_wasm_tools_bg.wasm` and asserts `application/wasm`, a 200 and the
    committed stamp. Not taken: it is an opt-in check against the deployed host,
    and it needs the same header reading as the other routes.

## Found by this pass's audit

13. **A Node test that reads the client.** `lib/wasm/client.js` touches no
    browser at import (`WORKER_URL` is a string; `ensure()` is what starts a
    worker), so `scripts/test-wasm.mjs` can import `engineState()` and
    `runLocal` and assert that `runLocal` answers the same shape the worker
    does. That is the cheapest way to keep the two paths together without a
    browser.
14. **The sample announces itself.** `EnginePanel`'s sample paragraph is a
    `role="status"`, so the two timings are read out rather than appearing
    between two buttons.
15. **The trim box is measured before it is needed.** `PIXELS.EXE` kicks the
    measurement off when the picture loads; if the engine answers after the file
    changed, the promise is dropped on identity — the note never says the box was
    ready, so a visitor who presses Trim at once gets the local read. Say which
    of the two answered.
16. **One cancel path.** `RASTER.TXT`'s Stop, the 25 s ceiling and `reset()`
    all end a worker; the note in each case should say the same sentence, so a
    stopped run reads as one thing.
17. **`tool-input-short` and the sample buttons.** Check the new `Stop` button
    at 320px: `.wb-progress` is a flex row with a button in it, and the longest
    label plus the button may wrap under the canvas.
18. **The bench script.** `scripts/bench-wasm.mjs` runs one fixture through
    `engines.js` and — with `--warehouse` — through the committed module in
    Node via `initSync`, printing both numbers, so "accelerated" is a number and
    not a claim.

## Done in the passes this file records

- The crate compiles on a runner, its native tests pass, and it ships a 310 kB
  module with a stamp of its sources; `check:wasm` validates the pair, the ten
  exports, the default binding, the binary, the budget and the stamp, and fails
  when the stamp is missing.
- The engine panel exists, measures one sample both ways, takes focus and returns
  it; RASTER.TXT shows a progress hairline with elapsed seconds, marks its stage
  busy, offers Stop, offers Retry when the browser fell back, and re-runs on `R`.
- MEDIA.EXE draws its waveform from `audio.peaks` and writes its mono WAV
  through `audio.wav`; PAGES.PDF prints the engine's parsed page count beside
  the declared one; PIXELS.EXE measures its trim box through `image.trim` once.
- PC_SPECS.SYS has an Engine row and ShyBot says one line while a task runs.
- `docs/engine.md` records the crate, the operations, the worker and the build.
- The freshness label's day arithmetic is fixed (`DAY` in `lib/feed.js`), and the
  test runner repeats a failing assertion's message at the end of its log.
