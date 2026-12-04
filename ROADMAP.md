# Roadmap

What is left, in the order it should be taken, and why it was not taken in the
pass that wrote this file. Every item names the file it touches and the check
that proves it. Nothing here adds a runtime npm dependency.

## Still open

1. **The unused `image` crate.** `cargo test` prints `unused dependency
   image` for `crates/shy-wasm-tools/Cargo.toml`: the PDF writer keeps the JPEG
   bytes a browser's canvas produced, so nothing decodes a picture in Rust. Remove
   it and take the smaller build; the removal triggers the WASM workflow, so it
   lands with the next crate change rather than on its own.
2. **The two `rd-link` hovers.** The sweep on `6c35400` prints the measured
   fg/bg and the ancestor chain for the pair that still fails (light and sepia).
   Read that line, then scope the readable accent to the band those two links sit
   on in `app/ReaderReference.css`, the way the contact block was scoped.
3. **Contrast for the new chrome.** `.wb-progress`, `.wb-compare`,
   `.wb-compare-labels` and `.tools-engine-panel` need a desk mode in
   `scripts/contrast-audit.mjs`: open TOOLS through the deep link, toggle the
   three CRT settings and walk the workbench's own text.
4. **Two slots, exercised.** `lib/wasm/client.js` keeps two worker slots; the
   folder mounts one panel at a time, so a browser sees them only with a panel
   and a window tool at once. `scripts/workbench-browser.mjs` can drop a picture
   in `RASTER.TXT` and open `STUDIO.TXT` while it runs.
5. **Read the workbench run.** The new flow (divider, engine tag, two-page PDF
   round trip, deep link, 320px) has not passed yet: read the job's log on
   `6c35400` and fix what it names.
6. **Read the accessibility run.** It now reaches TOOLS/ and `RASTER.TXT`
   through the deep links and audits RASTER at 320px. Read its findings: they
   decide whether the divider, Stop and the boot's status line are named.
7. **The boot's status line in the audit.** The desk now says "The startup
   screen was skipped this time, not booted." through `say`; check it is a
   `role="status"` a screen reader reaches, and that it is one line.
8. **The address after Back.** `panelLink` writes the panel into the address;
   a check that pressing "← Folders" clears `tool=` from the URL would prove
   the pair, beyond the unit test in `scripts/test-tools.mjs`.
9. **The live check, run.** `npm run check:seo:live -- https://shy-jble.freemilk.app`
   now holds the deployed engine to the stamp's byte length and
   `application/wasm`. It is opt-in; run it after a deployment.
10. **The bench's numbers.** `scripts/bench-wasm.mjs` exists and the manual
    `bench` job in `ci.yml` runs it; the ratio has not been printed yet. Run
    the dispatch, then record the two numbers in `docs/engine.md`.
11. **`wasm-pack` 0.13.1 → 0.15.1.** The runner warns that a newer
    `wasm-pack` exists. Pin 0.15.1 in `.github/workflows/wasm.yml`, rebuild,
    and confirm the 311 kB module and the eleven exports are unchanged.
12. **`strip = true` and the target features.** `wasm-pack` warns that
    `crates/shy-wasm-tools/Cargo.toml`'s `strip = true` hides the
    `target_features` section it needs. The workflow's `wasm-opt` now does the
    size work, so the strip can go; check the module does not grow by more than
    the 342 kB budget.
13. **The diff at 320px.** `STUDIO.TXT`'s side-by-side toggle pairs the
    engine's rows into two columns; on a thumb-width window two columns are one
    word wide. A `320px` pass should check it wraps to one column instead.
14. **A stopped run's cost.** `EnginePanel`'s `Last task` is the last run that
    finished; after `reset()` it is cleared. A check that Stop does not leave a
    time behind would make "a stopped run costs nothing" a fact.
15. **The files card and the folder.** `components/Tools.js`'s recent list and
    the engine badge both write to `localStorage` and to the same event; a check
    that neither drifts from the other after a reload is the cheap one.
16. **The lint covers the new scripts.** `eslint.config.js` covers
    `scripts/*.mjs`; `scripts/bench-wasm.mjs` and `scripts/contrast-audit.mjs`
    are new code paths, so a lint of the scripts alone would catch an unused
    import before a run does.

## Done in the passes this file records

- `wasm-opt` at last: the workflow pins Binaryen `version_123` by SHA-256 and
  runs `-O3` with `--enable-bulk-memory`, `--enable-nontrapping-float-to-int`,
  `--enable-sign-ext` and `--enable-mutable-globals`; 348642 bytes became
  318176, and the stamp writes the budget as the measured size plus 10%
  (342 kB). `docs/engine.md` and the README carry those numbers.
- A boot the boundary caught says so: `components/BootBoundary.js` calls
  `onFailed`, and `components/Desktop.js` says "The startup screen was skipped
  this time, not booted." through the toast a screen reader already reads.
- The benchmark has a home: `.github/workflows/ci.yml`'s `bench` job runs on
  manual dispatch and prints the JavaScript path and the committed module.
- The folder is checked at 320px: `scripts/workbench-browser.mjs` opens TOOLS on
  a thumb-width page and asserts the window does not scroll sideways.
- The workbench flow covers the writer and the divider: `scripts/workbench-browser.mjs`
  drags `RASTER.TXT`'s divider and reads the clip it moved, checks the
  taskbar's `· Rust` / `· JS`, builds two pages in `PAGES.PDF`, downloads the
  blob, checks one page a picture, opens it again through the folder and reads
  "2 page objects", then follows a deep link into the folder and checks the
  address it leaves behind.
- The desktop's total failure in every real browser was a temporal-dead-zone
  error of the shell's own making: the deep-link effect's dependency array read
  `open`, declared sixty lines later in the same body, so every render threw and
  the route's error page replaced the desk. Named by
  `scripts/motion-contract.mjs` on the failing page; fixed by moving the effect
  below `open` in `components/Desktop.js`. The same trap was caught a second
  time before it shipped: `restore` names `say` and lives below it now.
- `components/BootBoundary.js` catches a throw at Boot mount, skips the splash
  the way Skip does, and records the message for the Motion contract to name.
- The reader's measured contrast failures got their mechanisms: the near-black
  bands on the warm surfaces borrow the dark surface's accent, the orange
  capabilities band takes near-black soft copy and numerals, the reader's
  case-index badge takes the near-black pill, and sepia's accent darkens to
  #9d4526. 25 failures became 4, one pair of hovered links (item 2).
- Floyd–Steinberg reports progress without changing a pixel: the pipeline's
  geometry and dither are split in `public/tools/engines.js`, the grey plane is
  computed once, and the diffusion is yielded band by band inside one call —
  `scripts/test-tools.mjs` holds the banded result to byte-for-byte parity.
- A stopped run has an undo: the bin holds entries, not ids — a closed window
  or a run ended by Stop or the 25 s ceiling. `lib/wasm/client.js` dispatches
  `shy:task-stopped` and `shy:task-timeout`; `components/Desktop.js` lists
  both kinds and a task's Restore reopens the tool that owns the operation.
- PIXELS.EXE says which read produced the trim box: the engine's, this thread's
  own, or none yet.
- STUDIO.TXT's diff reads like an editor: a side-by-side toggle that pairs the
  engine's rows into two columns, and a copy button with one sentence for the
  browser that refuses the clipboard.
- RASTER.TXT clears its own timing when the engine resets, so the tool's note
  and the engine panel's Last task line agree again.
- The a11y audit opens the folder and `RASTER.TXT` the way a link does
  (`?win=tools`, `?win=tools&tool=raster`), and the workbench script prints
  console errors beside page errors — a boundary-swallowed crash is invisible to
  `pageerror` alone.
- `scripts/bench-wasm.mjs` prints one fixture through the JavaScript path and,
  with `--wasm`, through the committed module via `initSync`, as a median and a
  ratio.
- `scripts/check-seo-live.mjs` fetches the deployed engine and holds it to the
  stamp's byte length, the WebAssembly magic and `application/wasm`.
- The contrast sweep's worst list prints the measured fg/bg and the ancestor
  chain, so a "span" can be traced to its band.
- The crate compiles on a runner, its native tests pass, and it ships a 311 kB
  module with a stamp of its sources; `check:wasm` validates the pair, the
  eleven exports, the default binding, the binary, the 342 kB budget and the
  stamp.
- `images_to_pdf` writes a JPEG into a page as `DCTDecode`, with an object tree
  and an xref table it builds itself; invalid parallel arrays return an empty
  buffer, which `PAGES.PDF` reads as "use `lib/pdf.js`". `tests/ops.rs`
  round-trips two pages through `lopdf`.
- `lib/wasm/client.js` keeps two lazy worker slots, a queue, per-slot
  cancellation, one sentence for Stop, the 25 s ceiling and `reset()`, and
  `poolSize()` / `engineState()` for a test to read without a browser.
- `scripts/test-wasm.mjs` holds the client to that contract in Node.
- `RASTER.TXT` shows source and result on one canvas with a draggable divider,
  offers Stop, draws a progress bar only from a number the engine reported, and
  counts the seconds beside it; the engine panel's sample line is a
  `role="status"`.
- A deep link opens a panel and the address follows it: `panelFrom(search)` and
  `panelLink(search, id)` in `lib/tools.js`, applied once by `Desktop.js` and
  written back by `Tools.js`, with unit tests in `scripts/test-tools.mjs`.
- The TOOLS tab in the taskbar appends which engine answered (`· Rust`,
  `· JS`, `· JS fallback`) from the same `shy:engine` event the badge reads.
- MEDIA.EXE draws its waveform from `audio.peaks` and writes its mono WAV
  through `audio.wav`; PAGES.PDF prints the engine's parsed page count beside
  the declared one; PIXELS.EXE measures its trim box through `image.trim`.
- PC_SPECS.SYS has an Engine row, and ShyBot says one line while a task runs.
- `docs/engine.md` records the crate, the operations, the worker and the build.
- The freshness label's day arithmetic is fixed (`DAY` in `lib/feed.js`), and the
  test runner repeats a failing assertion's message at the end of its log.
