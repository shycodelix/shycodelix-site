# Roadmap

What is left, in the order it should be taken, and why it was not taken in the
pass that wrote this file. Every item names the file it touches and the check
that proves it. Nothing here adds a runtime npm dependency.

## Still open

1. **The desktop did not render under `no-preference` motion.** The Motion
   contract fails on `/os/desktop/` because `.startbtn` never appeared; the run
   before this pass only timed out on the locator, so the contract now waits for
   the button as a named check and reports the page's own errors beside it. Read
   that line before touching `components/Desktop.js`: the desktop renders under
   `reduce`, which is a different path to the same markup.
2. **The reader's small text is below AA.** `scripts/contrast-audit.mjs` reports
   25 elements: `p.rd-sec-eyebrow` at 3.75:1 and `em.rd-num` at 2.12:1 on all
   three surfaces, `a.rd-link:hover` at 2.07:1 (light) and 1.73:1 (sepia), a
   plain `a:hover` at 3.96:1 (sepia), and `span.cs-index-badge` at 3.24:1. The
   eye can be read from `app/v2-reader.css`, but the *background* the audit
   measures against is not obvious from the source, so this needs the printed
   ratio after a change rather than a guess — one selector at a time.
3. **Re-enable `wasm-opt`.** A Binaryen that knows bulk memory, in
   `crates/shy-wasm-tools/Cargo.toml`, then lower the budget to the new measured
   size plus 10%. Not taken because the last attempt failed at `wasm-opt` itself
   and the flags are a guess until a runner proves them.
4. **Two slots, exercised.** `lib/wasm/client.js` keeps two worker slots so a
   photograph and a diff do not queue behind each other; nothing yet opens two
   tools at once, so the pool is a shape and not a fact. A browser check drops
   a picture in `RASTER.TXT`, opens `STUDIO.TXT` and asserts both finish.
5. **Progress for Floyd–Steinberg.** Its error crosses rows, so stripes would
   change the result: `pipelineStripeRows` refuses that dither and the strip
   slides instead. The operation has to be split before the bar can be honest.
6. **A stopped job goes in the bin.** A run ended by the 25 s ceiling or by Stop
   drops an entry into the recycle bin. Not taken: `bin` holds window ids, so
   this needs the bin to hold entries rather than ids — a list visitors restore
   from.
7. **The trim box is measured before it is needed.** `PIXELS.EXE` kicks the
   measurement off when the picture loads; if the engine answers after the file
   changed, the promise is dropped on identity and the note never says the box was
   ready, so a visitor who presses Trim at once gets the local read. Say which of
   the two answered.
8. **Contrast for the new chrome.** `.wb-progress`, `.wb-compare`,
   `.wb-compare-labels` and `.tools-engine-panel` join
   `scripts/contrast-audit.mjs` in all three CRT modes. Not taken because the
   sweep is browser-driven.
9. **The folder is in the audit.** `scripts/a11y-audit.mjs` opens the desktop,
   TOOLS/ and `RASTER.TXT` at 320px and checks the divider's and Stop's names,
   the strip's `role="status"`, the engine panel's dialog role, focus return and
   live regions, and that a deep link leaves the desk reachable. Not taken for
   the same reason.
10. **The live check reads the engine.** `scripts/check-seo-live.mjs` fetches
    `/wasm/shy_wasm_tools_bg.wasm` and asserts `application/wasm`, a 200 and the
    committed stamp. Not taken: it is an opt-in check against the deployed host.
11. **The bench script.** `scripts/bench-wasm.mjs` runs one fixture through
    `engines.js` and — with `--warehouse` — through the committed module in Node
    via `initSync`, printing both numbers, so "accelerated" is a number and not a
    claim.
12. **The diff reads like an editor.** `STUDIO.TXT` gains a side-by-side toggle
    and a copy button, with the engine's `text.diff` unchanged behind it.
13. **The tab at 320px.** The TOOLS tab now carries `· JS fallback`, and three
    tabs on a thumb-width bar are already `overflow-x: auto`: check the label
    wraps rather than ellipsing the engine away, and that Stop does not wrap
    under `RASTER.TXT`'s canvas.
14. **A run that cost nothing should not keep its time.** The engine panel's
    `Last task` line and the badge's `· working` are two readings of one state;
    a stopwatch that survives `reset()` is the one case where they disagree.

## Done in the passes this file records

- The workbench flow covers the writer and the divider: `scripts/workbench-browser.mjs`
  drags `RASTER.TXT`'s divider and reads the clip it moved, checks the
  taskbar's `· Rust` / `· JS`, builds two pages in `PAGES.PDF`, downloads the
  blob, checks one page a picture, opens it again through the folder and reads
  "2 page objects", then follows a deep link into the folder and checks the
  address it leaves behind. Written in this pass; the job that runs it is what
  proves it, and the log tail now repeats what the page itself said.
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
- A deep link opens a panel and the address follows it: `panelFrom(search)` and
  `panelLink(search, id)` in `lib/tools.js`, applied once by `Desktop.js` and
  written back by `Tools.js` on every open and close, with unit tests in
  `scripts/test-tools.mjs`.
- The TOOLS tab in the taskbar appends which engine answered (`· Rust`,
  `· JS`, `· JS fallback`) from the same `shy:engine` event the badge reads.
- MEDIA.EXE draws its waveform from `audio.peaks` and writes its mono WAV
  through `audio.wav`; PAGES.PDF prints the engine's parsed page count beside
  the declared one; PIXELS.EXE measures its trim box through `image.trim`.
- PC_SPECS.SYS has an Engine row and ShyBot says one line while a task runs.
- `docs/engine.md` records the crate, the operations, the worker and the build.
- The freshness label's day arithmetic is fixed (`DAY` in `lib/feed.js`), and the
  test runner repeats a failing assertion's message at the end of its log.
