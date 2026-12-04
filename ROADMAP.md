# Roadmap

What is left, in the order it should be taken, and why it was not taken in the
pass that wrote this file. Every item names the file it touches and the check
that proves it. Nothing here adds a runtime npm dependency.

## Still open

1. **Name the boot's own crash.** The boot screen threw at mount in production —
   every real browser (`no-preference`) landed on the route's error page instead
   of the desk, while CI's other jobs never saw it because Chrome's headless
   shell defaults to `prefers-reduced-motion: reduce`, which skips the boot.
   `components/BootBoundary.js` now contains the failure: the desk renders and
   `window.__shyBootError` carries the message, and `scripts/motion-contract.mjs`
   reads it on the failing page. Read that name from the next Motion log, fix the
   throwing line, and keep the boundary as the splash's safety net.
2. **The contrast sweep should say where a "span" lives.** The dedupe key is
   `sel|text`, so a failing `.` or a bare span cannot be traced to its section
   from the worst-list. Extend `scripts/contrast-audit.mjs` to print the
   ancestor chain (three steps) in the tail list, then re-read the two numbers
   this pass could not pin: `em.rd-num` "." at 2.12:1 and any leftovers after
   the capabilities, dark-band and sepia-accent fixes in `app/ReaderReference.css`
   and `app/v2-reader.css`.
3. **Re-enable `wasm-opt`.** A Binaryen that knows bulk memory, pinned in
   `.github/workflows/wasm.yml`, then lower the budget in
   `scripts/check-wasm.mjs` to the new measured size plus 10%. Not taken because
   the last attempt failed at `wasm-opt` itself and the flags are a guess until a
   runner proves them.
4. **Two slots, exercised.** `lib/wasm/client.js` keeps two worker slots so a
   photograph and a diff do not queue behind each other; nothing yet opens two
   tools at once, so the pool is a shape and not a fact. Extend
   `scripts/workbench-browser.mjs`: drop a picture in `RASTER.TXT`, open
   `STUDIO.TXT` and assert both finish.
5. **Progress for Floyd–Steinberg.** Its error crosses rows, so stripes would
   change the result: `pipelineStripeRows` refuses that dither and the strip
   slides instead. Split the loop in `public/tools/engines.js` into row bands
   that post progress between bands without changing the arithmetic.
6. **A stopped job goes in the bin.** A run ended by the 25 s ceiling or by Stop
   drops an entry into the recycle bin. `bin` in `components/Desktop.js` holds
   window ids, so this needs the bin to hold entries rather than ids — a list
   visitors restore from.
7. **The trim box is measured before it is needed.** `PIXELS.EXE` kicks the
   measurement off when the picture loads; if the engine answers after the file
   changed, the promise is dropped on identity and the note never says the box
   was ready. Say which of the two answered in `components/ToolImageLab.js`.
8. **Contrast for the new chrome.** `.wb-progress`, `.wb-compare`,
   `.wb-compare-labels` and `.tools-engine-panel` join
   `scripts/contrast-audit.mjs` in all three CRT modes. Not taken because the
   sweep is browser-driven.
9. **The folder is in the audit.** The a11y audit's TOOLS section never found
   the icon (`surface-not-audited` at all five widths): either the desk had not
   rendered on the second visit in that tab or the locator misses the icon's
   text. Make `scripts/a11y-audit.mjs` open the folder through the deep link
   (`?win=tools`) instead of hunting for an icon, and audit `RASTER.TXT` at
   320px with the divider's and Stop's names, the strip's `role="status"`, the
   engine panel's dialog role, focus return and live regions.
10. **Console capture in the other browser scripts.** The motion contract now
    records `console` errors and `window.__shyBootError`; a boundary-swallowed
    crash is invisible to `pageerror` alone. Give
    `scripts/workbench-browser.mjs` and `scripts/a11y-audit.mjs` the same
    collector so the next failure names itself.
11. **The live check reads the engine.** `scripts/check-seo-live.mjs` fetches
    `/wasm/shy_wasm_tools_bg.wasm` on the deployed host and asserts
    `application/wasm`, a 200 and the committed stamp. Opt-in, not CI.
12. **The bench script.** `scripts/bench-wasm.mjs` runs one fixture through
    `engines.js` and — with `--warehouse` — through the committed module in Node
    via `initSync`, printing both numbers, so "accelerated" is a number and not a
    claim.
13. **The diff reads like an editor.** `STUDIO.TXT` gains a side-by-side toggle
    and a copy button, with the engine's `text.diff` unchanged behind it.
14. **The tab at 320px.** The TOOLS tab now carries `· JS fallback`, and three
    tabs on a thumb-width bar are already `overflow-x: auto`: check the label
    wraps rather than ellipsing the engine away, and that Stop does not wrap
    under `RASTER.TXT`'s canvas.
15. **A run that cost nothing should not keep its time.** The engine panel's
    `Last task` line and the badge's `· working` are two readings of one state;
    a stopwatch in `RASTER.TXT` that survives `reset()` is the one case where
    they disagree.
16. **The Avante buttons say one thing and are named another.** axe's
    `label-content-name-mismatch` (serious) on the Avante case study's three
    list buttons at every width: the visible text is not part of the accessible
    name. Fix in `app/work/AvanteStudy.js` or its source list.
17. **200% text must not overflow at 320px.** The Links page overflows to 603px
    and the desktop to 397px under doubled root text (both flagged serious by
    the audit). Find the fixed-width element in each — on the desktop likely a
    window's minimum width — and let it wrap or shrink.

## Done in the passes this file records

- The boot can no longer take the desktop down: `components/BootBoundary.js`
  catches a throw at Boot mount, skips the splash the same way Skip does, and
  records the message for the Motion contract to name. The crash itself was
  found because the preview reproduced it in a real browser while every CI job
  that served the export without `reducedMotion` emulation rendered the desk —
  Chrome's headless shell reports `reduce` by default, which skips the boot.
- The reader's measured contrast failures got their mechanisms: the near-black
  bands on the warm surfaces borrow the dark surface's accent (hovered links
  were dark red on charcoal), the orange capabilities band takes near-black soft
  copy and numerals (3.75:1 and 1.6:1), the reader's case-index badge takes the
  near-black pill the case-study sheet already used (3.3:1), and sepia's accent
  darkens to #9d4526 so a hovered plain link clears 4.5:1. The next Contrast
  sweep prints the new ratios; whatever remains is item 2.
- The workbench flow covers the writer and the divider: `scripts/workbench-browser.mjs`
  drags `RASTER.TXT`'s divider and reads the clip it moved, checks the
  taskbar's `· Rust` / `· JS`, builds two pages in `PAGES.PDF`, downloads the
  blob, checks one page a picture, opens it again through the folder and reads
  "2 page objects", then follows a deep link into the folder and checks the
  address it leaves behind.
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
