# Roadmap

What is left, in the order it should be taken, and why it was not taken in the
pass that wrote this file. Every item names the file it touches and the check
that proves it. Nothing here adds a runtime npm dependency.

## Still open

0. **The stamp is older than its crate.** CI's build job failed on `6c499f5`
   with exactly the sentence this file warned about: the module was built from
   `291f70db…` and the crate is now `fb852dcb…`, because the push that removed
   `image` carried `[skip ci]` and a skipped push starts no workflow. Two
   attempts to start the rebuild from here: a real doc update under `crates/**`
   pushed without the skip — which GitHub did not answer with a WASM run — and
   this pass's change to `.github/workflows/wasm.yml` itself, which also makes
   the workflow cheap to answer: `node scripts/check-wasm.mjs --fresh` skips
   the four-minute build when the stamp already matches. The lesson stands: a
   crate change never ships in a `[skip ci]` commit. If the workflow still does
   not answer, the remaining starts are a manual dispatch of "WASM engine" or
   merging Dependabot's open PR #3 (`actions/setup-node` 4 → 6, whose branch a
   WASM run has already rebuilt) — both need the owner's hand.
1. **The desk sweep's first run.** `scripts/contrast-audit.mjs --desk` is
   written: the same collector on a second root (`.desk[data-pixel="8bit"]`),
   opened on `?win=tools&tool=raster`, walked in the three CRT settings, and in
   CI's contrast job beside the reader sweeps. The run either holds the
   workbench's text to AA or prints the pair that fails. `.wb-compare-labels`
   is `aria-hidden`, so it is excluded by design — the range's `aria-valuetext`
   carries the reading.
2. **The a11y audit's new findings.** It reaches TOOLS and `RASTER.TXT` through
   the deep links and audits RASTER at 320px; the next run's findings decide
   whether the divider, Stop and the engine panel's dialog role are named.
3. **The reflow checks.** The Links card's grid tracks and the email break,
   and the desktop's windows, titles and taskbar at doubled root text. The
   next Accessibility run either passes the two 200% checks or prints a width
   to chase.
4. **The clip names, confirmed.** `app/work/ClipGallery.js` carries a
   `sr-only` "Play " before each title; the next a11y run either clears
   `label-content-name-mismatch` on every case study with clips or prints the
   clip that still fails.
5. **The Studio pair, confirmed.** `app/pixel-os.css` stacks the diff's pair
   below 34rem; `scripts/workbench-browser.mjs` counts one computed track on a
   thumb and two on a desk. The next run either passes it or prints the
   tracks.
6. **A stopped run's cost.** `EnginePanel`'s `Last task` is the last run that
   finished; a browser check that Stop leaves no time behind would make "a
   stopped run costs nothing" a fact.
7. **The recent list and the badge.** `components/Tools.js`'s recent list and
   the engine badge both write to `localStorage` and listen to one event; a
   check that neither drifts after a reload is the cheap one.
8. **The tab's width, confirmed.** The taskbar's tab carries 12rem so
   "TOOLS · JS fallback" is whole and the bar scrolls; a 360px pass of
   `scripts/workbench-browser.mjs` should check the tag is whole.
9. **Live check, run.** `npm run check:seo:live -- https://shy-jble.freemilk.app`
   holds the deployed engine to the stamp's byte length and
   `application/wasm`. Opt-in; run it after a deployment.
10. **The bench's numbers.** The manual `bench` job in `ci.yml` runs both
    paths; the ratio has not been printed. Run the dispatch, then record the
    two numbers in `docs/engine.md`.
11. **`wasm-pack` 0.15.1.** The runner warns a newer version exists. Pinning
    needs the release's SHA-256 beside the download, the way Binaryen is
    pinned; not taken because 0.13.1 is the only version a runner has proven
    here.
12. **`strip = true`.** `wasm-pack` warns the strip hides the
    `target_features` section it notes. Keeping it is the decision: the
    external `wasm-opt` does not remove names, so dropping the strip grows the
    module past the 342 kB budget. Revisit only with a measured pair.
13. **Two slots, in parallel.** The flow runs the folder's picture and the
    engine panel's sample in one page, but one after the other. Two *parallel*
    tools need a slow fixture, which a browser cannot make honest.
14. **The skit, in a browser.** `components/SkullMug.js` types its lines,
    answers X / Enter / Space and keeps three stickers in this tab only; a
    workbench-flow pass should press X three times, check the dialogue is text
    a screen reader reads, that Esc closes it onto the MEMES icon, and that no
    TOOLS window opened.
15. **The skit at 320px.** The skull, the mug and the dialogue scale by
    `clamp()` so the box keeps a full line on a thumb.
16. **The reader's hovered links.** `.rd-link:hover` now takes the sheet's ink
    and keeps the accent on the underline; the next sweep either passes or
    prints the pair that still fails.
17. **The boot's status line in the audit.** The desk says "The startup screen
    was skipped this time, not booted." through the toast; a check that it is
    one reachable `role="status"` is cheap.
18. **The lint covers the new scripts.** `eslint.config.js` matches every
    `**/*.mjs`; what is missing is a run that says so.
19. **The walked room, in a browser.** `components/RoomWalk.js` is a canvas
    raycaster — WASD and the arrows walk, the pointer locks to look, [E] uses
    the prop in front of you, Esc steps back to the flat room. A browser pass
    should walk to the monitor and boot the OS, land on `?win=specs` and
    `?win=skullmug`, ponder the mug through its five lines, and read the
    locked door's joke.
20. **The walked room, in the audit.** `scripts/a11y-audit.mjs` does not visit
    `/os?mode=room`: at 320px it should check the canvas's name, the prompt's
    `role="status"`, the dialogue's group and button, and that the walk
    buttons are 44px.
21. **The room's audio.** Footstep thuds and the mug's low-bit blips belong on
    the site's Web Audio clock, behind the global mute; the room is silent for
    now.
22. **The room's deep link in the palette.** `⌘K` offers pages but not
    `/os?mode=room`; add "Walk the room" beside Desktop in
    `components/ReaderPalette.js`.

## Done in the passes this file records

- The lab is walkable: `components/RoomWalk.js` is a first-person room — a
  320×200 canvas raycaster upscaled nearest-neighbour, stepped at 20fps (12
  under reduced motion), bounded by its own map, with a window onto the night
  street and seven props that answer [E]. The monitor boots the OS, the tower
  and the CRT and the arcade land on `?win=specs` / `?win=skullmug` /
  `?win=games`, the mug talks in a PSX typewriter box, the mic jumps to
  `/#about`, and the door is locked by the Touch Grass DLC. It mounts through
  `components/RoomGate.js` behind `?mode=room` (lazy, never server-rendered),
  the flat room links to it, and no dependency was added — the technique is
  the era's own.
- A link can name any window the desk has now: the deep link reads `?win=<id>`
  beyond the tools folder (`components/Desktop.js`), which is how the room's
  props land on PC_SPECS.SYS and SKULLMUG_TV.EXE. The welcome, error and bin
  windows stay out of it.

- The desk's sway has a setting: the Display tray cycles none, some and full
  (`components/Desktop.js`), the wallpaper's lean scales with it — full is
  what the desk has always done, so nobody's desktop changes under them — and
  it survives a reload beside the CRT setting. `full` switching the drift off
  resets the wall instead of leaving the last lean in place.
- The WASM workflow can skip its own build: `scripts/check-wasm.mjs --fresh`
  answers "does the stamp already match this crate" as an exit code, and
  `.github/workflows/wasm.yml` gates the toolchain, the build, the optimiser
  and the stamp behind it, so a workflow tweak no longer pays for a rebuild it
  does not need.

- The desk sweep is written: `scripts/contrast-audit.mjs --desk` walks the
  workbench's own text on a second root in the three CRT settings, and CI's
  contrast job runs it beside the reader sweeps.
- The skull has a face: `app/sprites.js` adds a 16-row `skull` sprite, the
  MEMES list and SKULLMUG_TV.EXE's title bar carry it instead of a monitor,
  and ShyBot's idle rotation and reactions gained the skit's voice ("Your
  memory card is corrupted. Emotionally."), which never appears inside a
  TOOLS window.
- The skit's camera breathes: a stepped two-pixel head-bob on `.sm-angle`
  under `prefers-reduced-motion: no-preference`, gone when the visitor asked
  for less motion, and never on the text.
- The stamp's budget is checked: `scripts/check-wasm.mjs` now fails a
  `build.json` whose `budgetKb` is not its own bytes plus 10%.
- The JS path's PDF answer is pinned by a test: `runLocal("pdf.images")`
  answers an empty buffer, which is the contract `PAGES.PDF` reads as "use
  `lib/pdf.js`".
- STUDIO.TXT's side-by-side diff pairs the before and after lines, and below
  34rem the pair stacks into one column with the added and removed edges kept
  (`app/pixel-os.css`). `scripts/workbench-browser.mjs` opens the tool through
  the deep link on a 320px page, toggles the pair and counts the computed grid
  tracks: one on a thumb, two on a desk.
- The reader's hovered links: `app/v2-reader.css` gives `.rd-link:hover` the
  sheet's ink and leaves the accent on the underline, because the accent ink
  read at 2.07:1 on the hero's warm wash and 1.73:1 in sepia.
- The unused `image` crate is gone from `crates/shy-wasm-tools/Cargo.toml`, and
  the WASM workflow rebuilt the artifact for it: 311 kB, stamped.
- The workbench flow runs two: the folder's picture and the engine panel's
  sample, both through one client, and asserts which engine answered.
- The workbench flow checks the address both ways
  (`scripts/workbench-browser.mjs`): "← Folders" clears `tool=` from it, and a
  reload keeps the panel the address names. The folder at 320px does not
  scroll sideways.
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
- `SKULLMUG_TV.EXE`: `components/SkullMug.js` — a faceted skull with a mug for
  a head, seven deadpan lines typed one glyph at a time, X / Enter / Space to
  advance, a rewind, and three stickers kept in `localStorage` in this tab
  only. The stage is CSS (`app/pixel-os.css`): clipped low-poly shapes, a
  Dutch angle, scanlines, a `role="status"` dialogue box, and a
  reduced-motion path that drops the angle. It lives in `MEMES/` only.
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
  #9d4526. 25 failures became 4, one pair of hovered links (item 16).
- Floyd–Steinberg reports progress without changing a pixel: the pipeline's
  geometry and dither are split in `public/tools/engines.js`, the grey plane is
  computed once, and the diffusion is yielded band by band inside one call —
  `scripts/test-tools.mjs` holds the banded result to byte-for-byte parity.
- A stopped run has an undo: the bin holds entries, not ids — a closed window
  or a run ended by Stop or the 25 s ceiling. `lib/wasm/client.js` dispatches
  `shy:task-stopped` and `shy:task-timeout`; `components/Desktop.js` lists
  both kinds and a task's Restore reopens the tool that owns the operation.
- PIXELS.EXE says which read produced the trim box: the engine's, this
  thread's own, or none yet.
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
