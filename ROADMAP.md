# Roadmap

What is left, in the order it should be taken, and why it was not taken in the
pass that wrote this file. Every item names the file it touches and the check
that proves it. Nothing here adds a runtime npm dependency.

## Still open

1. **The writer is proven by a browser, not only by `cargo test`.**
   `scripts/workbench-browser.mjs` builds two pages in `PAGES.PDF`, downloads
   the blob and reads the page count back through `pdf.pages`, so the round trip
   through the crate is what makes the writer trustworthy. `tests/ops.rs` already
   round-trips it natively through `lopdf`; this is the same claim in the
   browser, where the bytes are offered to a visitor.
2. **Re-enable `wasm-opt`.** A Binaryen that knows bulk memory, in
   `crates/shy-wasm-tools/Cargo.toml`, then lower the budget to the new measured
   size plus 10%. Not taken because the last attempt failed at `wasm-opt` itself
   and the flags are a guess until a runner proves them.
3. **Two slots, exercised.** `lib/wasm/client.js` keeps two worker slots so a
   photograph and a diff do not queue behind each other; nothing yet opens two
   tools at once, so the pool is a shape and not a fact. A browser check drops
   a picture in `RASTER.TXT`, opens `STUDIO.TXT` and asserts both finish.
4. **Progress for Floyd–Steinberg.** Its error crosses rows, so stripes would
   change the result: `pipelineStripeRows` refuses that dither and the strip
   slides instead. The operation has to be split before the bar can be honest.
5. **The address follows the panel.** A deep link opens a panel, but nothing
   writes it back: `history.replaceState` in `Tools.js` should make the copied
   address name the panel that is on screen, and clear it on Back.
6. **The taskbar says which engine.** The TOOLS window's taskbar entry appends
   `· Rust` or `· JS`. Not taken: `Desktop.js` renders every window's title
   from one place, and a title that changes under the pointer is its own problem.
7. **A stopped job goes in the bin.** A run ended by the 25 s ceiling or by Stop
   drops an entry into the recycle bin. Not taken: `bin` holds window ids, so
   this needs the bin to hold entries rather than ids — a list visitors restore
   from.
8. **The trim box is measured before it is needed.** `PIXELS.EXE` kicks the
   measurement off when the picture loads; if the engine answers after the file
   changed, the promise is dropped on identity and the note never says the box was
   ready, so a visitor who presses Trim at once gets the local read. Say which of
   the two answered.
9. **Contrast for the new chrome.** `.wb-progress`, `.wb-compare`,
   `.wb-compare-labels` and `.tools-engine-panel` join
   `scripts/contrast-audit.mjs` in all three CRT modes. Not taken because the
   sweep is browser-driven and nothing here can run one.
10. **The folder is in the audit.** `scripts/a11y-audit.mjs` opens the desktop,
    TOOLS/ and `RASTER.TXT` at 320px and checks the divider's and Stop's names,
    the strip's `role="status"`, the engine panel's dialog role, focus return and
    live regions, and that a deep link leaves the desk reachable. Not taken for
    the same reason.
11. **The live check reads the engine.** `scripts/check-seo-live.mjs` fetches
    `/wasm/shy_wasm_tools_bg.wasm` and asserts `application/wasm`, a 200 and the
    committed stamp. Not taken: it is an opt-in check against the deployed host.
12. **The bench script.** `scripts/bench-wasm.mjs` runs one fixture through
    `engines.js` and — with `--warehouse` — through the committed module in Node
    via `initSync`, printing both numbers, so "accelerated" is a number and not a
    claim.
13. **The diff reads like an editor.** `STUDIO.TXT` gains a side-by-side toggle
    and a copy button, with the engine's `text.diff` unchanged behind it.
14. **`tool-input-short` and the sample buttons.** Check Stop at 320px:
    `.wb-progress` is a flex row with a button beside it, and the longest label
    plus the button may wrap under the canvas.
15. **A run that cost nothing should not keep its time.** The engine panel's
    `Last task` line and the badge's `· working` are two readings of one state;
    a stopwatch that survives `reset()` is the one case where they disagree.

## Done in the passes this file records

- The crate compiles on a runner, its native tests pass, and it ships a 340 kB
  module with a stamp of its sources; `check:wasm` validates the pair, the
  eleven exports, the default binding, the binary, the 375 kB budget and the
  stamp.
- `images_to_pdf` writes a JPEG into a page as `DCTDecode`, with an object tree
  and an xref table it builds itself; invalid parallel arrays return an empty
  buffer, which `PAGES.PDF` reads as "use `lib/pdf.js`". `tests/ops.rs`
  round-trips two pages through `lopdf` and checks the embedded JPEG is the one
  the browser made.
- `lib/wasm/client.js` keeps two lazy worker slots, a queue, per-slot
  cancellation, one sentence for Stop, the 25 s ceiling and `reset()`, and
  `poolSize()` / `engineState()` for a test to read without a browser.
- `scripts/test-wasm.mjs` holds the client to that contract in Node: two slots,
  an idle record, a run answered on this thread with `engine: "main"`, and the
  JS path declining to write a PDF rather than guessing one.
- `RASTER.TXT` shows source and result on one canvas with a draggable divider,
  offers Stop, draws a progress bar only from a number the engine actually
  reported, and counts the seconds beside it; the engine panel's sample line is a
  `role="status"`.
- A deep link opens a panel: `panelFrom(search)` in `lib/tools.js`, applied once
  by `Desktop.js` and opened by `Tools.js`, with a unit test in
  `scripts/test-tools.mjs`.
- MEDIA.EXE draws its waveform from `audio.peaks` and writes its mono WAV
  through `audio.wav`; PAGES.PDF prints the engine's parsed page count beside
  the declared one; PIXELS.EXE measures its trim box through `image.trim`.
- PC_SPECS.SYS has an Engine row and ShyBot says one line while a task runs.
- `docs/engine.md` records the crate, the operations, the worker and the build.
- The freshness label's day arithmetic is fixed (`DAY` in `lib/feed.js`), and the
  test runner repeats a failing assertion's message at the end of its log.
