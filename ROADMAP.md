# Roadmap

What is left, in the order it should be taken, and why it was not taken in the
pass that wrote this file. Every item names the file it touches and the check
that proves it. Nothing here adds a runtime npm dependency.

## Still open

1. **The two `rd-link` hovers the sweep still fails.** After the dark-band,
   capabilities, badge and sepia-accent fixes, exactly four failures remain:
   `a.rd-link` "Résumé (PDF)" and "Creator room" hovered, on light (2.07/2.27)
   and sepia (1.74/1.72). `scripts/contrast-audit.mjs` now prints the measured
   fg/bg and the ancestor chain in the tail list, so the next run names the band
   these two links sit on — read it, then scope the readable accent to that
   container in `app/ReaderReference.css` the way the contact block was scoped.
2. **Contrast for the new chrome.** `.wb-progress`, `.wb-compare`,
   `.wb-compare-labels` and `.tools-engine-panel` join the sweep in all three
   CRT modes: a desk mode in `scripts/contrast-audit.mjs` that opens the
   TOOLS window, toggles the CRT setting and walks the workbench's own text.
3. **Two slots, exercised.** `lib/wasm/client.js` keeps two worker slots so a
   photograph and a diff do not queue behind each other; nothing yet opens two
   tools at once, so the pool is a shape and not a fact. Extend
   `scripts/workbench-browser.mjs`: drop a picture in `RASTER.TXT`, open
   `STUDIO.TXT` and assert both finish.
4. **The tab at 320px.** The TOOLS tab now carries `· JS fallback`, and three
   tabs on a thumb-width bar are already `overflow-x: auto`: check the label
   wraps rather than ellipsing the engine away, and that Stop does not wrap
   under `RASTER.TXT`'s canvas. A 320px pass of
   `scripts/workbench-browser.mjs` is the check.
5. **Read the `wasm-opt` run.** `.github/workflows/wasm.yml` now pins Binaryen
   `version_123` by SHA-256, optimises with `-O3` and the module's four
   features, and `scripts/check-wasm.mjs` stamps the measured size plus 10% as
   the budget instead of the fixed 375 kB. The next workflow run either proves
   the flags or names the one that failed; when it passes, record the new size
   in `docs/engine.md`.
6. **One voice for Stop, the ceiling and reset.** A stopped run now lands in
   the bin with "A stopped run is in the Recycle Bin.", `reset()` clears the
   tool's timing, and the client owns one sentence for Stop — read the four
   surfaces (the bin entry, the toast, RASTER's note, the engine panel's Last
   task) together and make sure each says what the visitor needs, once.
7. **The bench in CI, optionally.** `scripts/bench-wasm.mjs --wasm` needs the
   committed module, which the build job has. A manual-dispatch step that runs
   it and prints the ratio into the job log would put a number beside every
   engine change; keep it out of the required path.
8. **Run the live check.** `npm run check:seo:live -- https://shy-jble.freemilk.app`
   now also fetches the deployed engine and holds it to the committed stamp's
   byte length and `application/wasm`. It is opt-in; run it after the next
   deployment.
9. **Read the audit's new surfaces.** The a11y audit now opens the TOOLS folder
   and `RASTER.TXT` through the deep links instead of hunting for an icon, and
   audits RASTER at 320px. The next run either proves those surfaces or names
   what it found in them — read the findings before touching the tools.
10. **Confirm the reflow fixes.** The Links card's grid tracks and the email
    break now (`app/globals.css`), and the desktop's windows, titles and
    taskbar shrink or wrap at doubled root text (`app/pixel-os.css`). The next
    Accessibility run either passes the two 200% checks or prints a new width
    to chase.
11. **Confirm the clip names.** The clip buttons lost their paraphrasing
    `aria-label` for a spoken "Play " prefix (`app/work/ClipGallery.js`); the
    next run should clear `label-content-name-mismatch` on every case study
    that has clips, not only Avante's.
12. **The boot's skip should be said, not silent.** When the boot boundary
    catches a throw, the desk just appears. A one-line `role="status"` on the
    desk ("The startup screen was skipped this time.") would tell a visitor
    what happened without pretending the machine did something it did not.
13. **`docs/engine.md` records the stamp's budget.** The stamp now carries
    `budgetKb` and `scripts/bench-wasm.mjs` exists; the doc says neither yet.
14. **`README.md` documents the two new commands.** `npm run bench:wasm` and
    the deep-link a11y audit belong beside `check:wasm` in the README's list.

## Done in the passes this file records

- The desktop's total failure in every real browser was a temporal-dead-zone
  error of the shell's own making: the deep-link effect's dependency array read
  `open`, which is declared sixty lines later in the same body, so every render
  threw and the route's error page replaced the desk. Named by
  `scripts/motion-contract.mjs` on the failing page; fixed by moving the effect
  below `open` in `components/Desktop.js`. The same trap was caught a second
  time before it shipped: `restore` names `say` and lives below it now.
- The boot can no longer take the desktop down: `components/BootBoundary.js`
  catches a throw at Boot mount, skips the splash the same way Skip does, and
  records the message for the Motion contract to name.
- The reader's measured contrast failures got their mechanisms: the near-black
  bands on the warm surfaces borrow the dark surface's accent, the orange
  capabilities band takes near-black soft copy and numerals, the reader's
  case-index badge takes the near-black pill, and sepia's accent darkens to
  #9d4526. 25 failures became 4, all one pair of hovered links (item 1).
- Floyd–Steinberg reports progress without changing a pixel: the pipeline's
  geometry and dither are split in `public/tools/engines.js`, the grey plane is
  computed once, and the diffusion is yielded band by band inside one call —
  `scripts/test-tools.mjs` holds the banded result to byte-for-byte parity with
  one pass. RASTER.TXT's strip is honest for the dither that could never be
  striped.
- A stopped run has an undo: the bin holds entries, not ids — a closed window
  or a run ended by Stop or the 25 s ceiling. `lib/wasm/client.js` says which
  operation was stopped; `components/Desktop.js` lists both kinds and a
  task's Restore reopens the tool that owns the operation.
- PIXELS.EXE says which read produced the trim box: the engine's, this
  thread's own, or none yet.
- STUDIO.TXT's diff reads like an editor: a side-by-side toggle that pairs the
  engine's rows into two columns, and a copy button with one sentence for the
  browser that refuses the clipboard.
- RASTER.TXT clears its own timing when the engine resets, so the tool's note
  and the engine panel's Last task line agree again (item 15 of the previous
  list).
- The a11y audit opens the folder and RASTER.TXT the way a link does
  (`?win=tools`, `?win=tools&tool=raster`) instead of hunting for an icon, and
  the workbench script prints console errors beside page errors — a
  boundary-swallowed crash is invisible to `pageerror` alone.
- `scripts/bench-wasm.mjs` prints one fixture through the JavaScript path and,
  with `--wasm`, through the committed module via `initSync`, as a median and a
  ratio (`npm run bench:wasm`).
- `scripts/check-seo-live.mjs` fetches the deployed engine and holds it to the
  committed stamp's byte length, the WebAssembly magic and `application/wasm`.
- The contrast sweep's worst list prints the measured fg/bg and the ancestor
  chain, so a "span" can be traced to its band (item 2 of the previous list).
- The workbench flow covers the writer and the divider: `scripts/workbench-browser.mjs`
  drags `RASTER.TXT`'s divider and reads the clip it moved, checks the
  taskbar's `· Rust` / `· JS`, builds two pages in `PAGES.PDF`, downloads the
  blob, checks one page a picture, opens it again through the folder and reads
  "2 page objects", then follows a deep link into the folder and checks the
  address it leaves behind.
- The crate compiles on a runner, its native tests pass, and it ships a 340 kB
  module with a stamp of its sources; `check:wasm` validates the pair, the
  eleven exports, the default binding, the binary, the budget and the stamp.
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
