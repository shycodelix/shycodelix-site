# Roadmap

What is left, in the order it should be taken, and why it was not taken in the
pass that wrote this file. Every item names the file it touches and the check
that proves it. Nothing here adds a runtime npm dependency.

## Still open

1. **The desk has no contrast sweep.** `scripts/contrast-audit.mjs` walks
   `.page.rd` only. A `--desk` mode that opens `/os/desktop/`, goes into TOOLS
   through the deep link, toggles the three CRT settings and walks the
   workbench's own text would hold `.wb-progress`, `.wb-compare`,
   `.wb-compare-labels` and `.tools-engine-panel` to AA. It is a second root
   for the same collector, not a second sweep.
2. **The a11y audit's new findings.** It now reaches TOOLS and `RASTER.TXT`
   through the deep links and audits RASTER at 320px; read the next run's
   findings — they decide whether the divider, Stop, the boot's status line and
   the engine panel's dialog role are named.
3. **The reflow checks.** The Links card's grid tracks and the email break, and
   the desktop's windows, titles and taskbar at doubled root text. The next
   Accessibility run either passes the two 200% checks or prints a width to
   chase.
4. **The clip names, confirmed.** `app/work/ClipGallery.js` carries a
   `sr-only` "Play " before each title, so the accessible name is the visible
   text plus a spoken verb rather than a paraphrase of it; the next a11y run
   either clears `label-content-name-mismatch` on every case study with clips or
   prints the clip that still fails.
5. **The Studio pair, confirmed.** `app/pixel-os.css` stacks the diff's pair
   below 34rem and keeps the added and removed edges when it stacks;
   `scripts/workbench-browser.mjs` asserts one computed track on a thumb and two
   on a desk. The next run either passes it or prints the tracks it counted.
6. **A stopped run's cost.** `EnginePanel`'s `Last task` is the last run that
   finished; after `reset()` it is cleared, but Stop does not clear it. A check
   that a stopped run does not leave its time behind would make "a stopped run
   costs nothing" a fact.
7. **The recent list and the badge.** `components/Tools.js`'s recent list and
   the engine badge both write to `localStorage` and listen to one event; a check
   that neither drifts after a reload is the cheap one.
8. **The tab's width, confirmed.** `app/pixel-os.css` gives the taskbar's tab
   12rem instead of 9, because a 9rem cap turned "TOOLS · JS fallback" into
   "TOOLS · J…" and the engine was the one thing the tab was given to say. A
   360px pass of `scripts/workbench-browser.mjs` should check the tag is whole
   and the bar scrolls instead of ellipsing; the next run either passes it or
   prints what it measured.
9. **Live check, run.** `npm run check:seo:live -- https://shy-jble.freemilk.app`
   now holds the deployed engine to the stamp's byte length and
   `application/wasm`. It is opt-in; run it after a deployment.
10. **The bench's numbers.** `scripts/bench-wasm.mjs` exists and the manual
    `bench` job in `ci.yml` runs it; the ratio has not been printed. Run the
    dispatch, then record the two numbers in `docs/engine.md`.
11. **`wasm-pack` 0.15.1.** The runner warns that a newer `wasm-pack` exists.
    Pinning it needs the release's SHA-256 beside the download
    (`.github/workflows/wasm.yml`), the way Binaryen is pinned. Not taken
    because 0.13.1 is the only version a runner has proven here, and a build
    tool changed blind breaks the one path that produces the artifact.
12. **`strip = true` and the target features.** `wasm-pack` warns that
    `crates/shy-wasm-tools/Cargo.toml`'s `strip = true` hides the
    `target_features` section it notes. Keeping the strip is the decision: the
    external `wasm-opt` does not remove names, so removing the strip would
    grow the module past the 342 kB budget. Revisit only with a measured pair.
13. **Prepared statements and the two slots.** `lib/wasm/client.js` keeps two
    worker slots; `scripts/workbench-browser.mjs` now runs the folder's picture
    and the engine panel's sample in one page, but they run one after the
    other. Two *parallel* tools would need a slow fixture, which a browser
    cannot make honest.
14. **The reader's own small text.** The sweep's remaining failures are the
    two hovered `.rd-link`s; `app/v2-reader.css` now gives a hovered link the
    sheet's ink and keeps the accent on the underline. The next sweep either
    passes or prints the pair that still fails.
15. **The boot's status line in the audit.** The desk says "The startup screen
    was skipped this time, not booted." through the toast; a check that it is
    one `role="status"` line a screen reader reaches is cheap.
16. **The lint covers the new scripts.** `eslint.config.js` covers every
    `**/*.mjs`, so `scripts/bench-wasm.mjs` and `scripts/contrast-audit.mjs`
    are already linted; what is missing is a run that says so (`npm run lint`).
17. **The unused `image` crate.** `cargo test` prints `unused dependency
    image` for `crates/shy-wasm-tools/Cargo.toml`: the PDF writer keeps the
    JPEG bytes a canvas produced, so nothing decodes a picture in Rust. Removing
    it changes the crate, and only `.github/workflows/wasm.yml` can rebuild the
    artifact — so it lands with a crate change whose push is not `[skip ci]`,
    because a stamp older than its crate is exactly what `check:wasm` exists to
    catch.

## Done in the passes this file records

- STUDIO.TXT's side-by-side diff pairs the before and after lines, and below
  34rem the pair stacks into one column with the added and removed edges kept
  (`app/pixel-os.css`). `scripts/workbench-browser.mjs` opens the tool through
  the deep link on a 320px page, toggles the pair and counts the computed grid
  tracks: one on a thumb, two on a desk.
- The reader's hovered links: `app/v2-reader.css` gives `.rd-link:hover` the
  sheet's ink and leaves the accent on the underline, because the accent ink
  read at 2.07:1 on the hero's warm wash and 1.73:1 in sepia.
- The unused `image` crate is gone from `crates/shy-wasm-tools/Cargo.toml` —
  `cargo test` printed `unused dependency image`, and the PDF writer keeps the
  JPEG bytes a canvas produced. The WASM workflow rebuilds the artifact for it.
- The workbench flow runs two: the folder's picture and the engine panel's
  sample, both through one client, and asserts which engine answered.
- The workbench flow checks the address both ways
  (`scripts/workbench-browser.mjs`): "← Folders" clears `tool=` from it, and a
  reload keeps the panel the address names — an address that names a panel is a
  place a visitor can send, not a moment already over. The folder at 320px does
  not scroll sideways.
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
  #9d4526. 25 failures became 4, one pair of hovered links (item 14).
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
