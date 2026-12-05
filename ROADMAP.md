# Roadmap

What is left, in the order it should be taken, and why it was not taken in the
pass that wrote this file. Every item names the file it touches and the check
that proves it. Nothing here adds a runtime npm dependency.

## Still open

1. **The walked room, in a browser.** `components/RoomWalk.js` now carries
   thirteen props with their own dialogue, a roaming ShyBot, a telemetry badge,
   a live mini-map, a jitter toggle and dual touch sticks. A workbench-flow
   pass should walk to the monitor and boot the OS, land on `?win=specs`,
   `?win=skullmug`, `?win=nightrun` and `?win=kit`, read the mug's and the
   bot's typewriter boxes, hear the locked door refuse, and drag both sticks on
   a 320px page.
2. **The walked room, in the audit.** `scripts/a11y-audit.mjs` should visit
   `/os/?mode=room` at 320px and check the canvas's name, the prompt's
   `role="status"`, the dialogue's group and button, the mini-map's name, and
   that the sticks and Use button are 44px.
3. **The walked room, in the contrast sweep.** `scripts/contrast-audit.mjs`
   gains a `--room` root (`.rw`): the badge, the five HUD buttons, the prompt
   and the dialogue held to AA, walked once — the room is one dark surface, so
   it needs no theme loop.
4. **Sticker collection.** `components/SkullMug.js` carries `STICKERS` with
   line-index metadata that nothing reads yet: unlocking a sticker when its
   line is fully typed, a collection strip in the window, and a count beside
   the site's other secrets.
5. **NIGHT_RUN, in a browser.** `components/NightRun.js` is new: a
   workbench-flow pass should steer across the three lanes, take one wreck,
   and prove the best distance survives a reload from `localStorage`.
6. **The case-study pages' reflow, chased with names.** CI's 200%-text runs
   reported 320px widths of 542–788px on `/work/*` pages. The a11y audit's
   overflow check now names the widest spilling element with its width and how
   far it spills; run it, then fix the culprits it names in
   `app/work/case-study.css` and `app/globals.css` — by element, not by
   guesswork.
7. **The section in the address.** The rail publishes its destination to
   `data-rd-tab` and `sessionStorage` (`components/readerTabs.js`); writing
   `?section=<id>` with `replaceState` as the observer settles would make a
   shared reader link open on the chapter it was shared from. Read it back in
   `components/Nav.js` beside the saved-progress restore.
8. **The palette affordance on the rail.** `components/ReaderPalette.js`
   answers ⌘K / Ctrl+K and its footer says so; the rail itself carries no hint
   that the palette exists. One `kbd` chip beside the mark in
   `components/Nav.js` is the whole change.
9. **Live check, run.** `npm run check:seo:live -- https://shy-jble.freemilk.app`
   holds the deployed engine to the stamp's byte length and
   `application/wasm`. Opt-in; run it after the next production deployment.
10. **The bench's numbers.** The manual `bench` job in `ci.yml` runs both
    paths; the ratio has not been printed. Run the dispatch, then record the
    two numbers in `docs/engine.md`.
11. **Two slots, in parallel.** The flow runs the folder's picture and the
    engine panel's sample in one page, but one after the other. Two *parallel*
    tools need a slow fixture, which a browser cannot make honest.
12. **A stopped run's cost.** `EnginePanel`'s `Last task` is the last run that
    finished; a browser check that Stop leaves no time behind would make "a
    stopped run costs nothing" a fact.
13. **The recent list and the badge.** `components/Tools.js`'s recent list and
    the engine badge both write to `localStorage` and listen to one event; a
    check that neither drifts after a reload is the cheap one.
14. **The window boundary, contained.** `components/WindowBoundary.js` now
    wraps every window body; `scripts/motion-contract.mjs` should throw
    deliberately inside one window (a route with a faulting fixture) and assert
    the desk, the taskbar and the other windows survive, and the fault is on
    `window.__shyWindowFaults`.
15. **The desktop error page, exercised.** `app/os/desktop/error.js` renders
    only when the shell itself fails. The recovery path — "Reset desktop
    session" clears the saved layout and display keys and keeps the scores —
    is unit-tested in `scripts/test-storage.mjs`; a browser pass that seeds
    corrupt state and follows the reset button would make it end-to-end.
16. **The skit, in a browser.** `components/SkullMug.js` types its lines,
    answers X / Enter / Space and keeps its record in this tab only; a
    workbench-flow pass should press X three times, check the dialogue is text
    a screen reader reads, that Esc closes it onto the MEMES icon, and that no
    TOOLS window opened.
17. **The tab's width, confirmed.** The taskbar's tab carries 12rem so
    "TOOLS · JS fallback" is whole and the bar scrolls; a 360px pass of
    `scripts/workbench-browser.mjs` should check the tag is whole.
18. **`wasm-pack` 0.15.1.** The runner warns a newer version exists. Pinning
    needs the release's SHA-256 beside the download, the way Binaryen is
    pinned; not taken because 0.13.1 is the only version a runner has proven
    here.
19. **The welcome's programme list.** `components/Desktop.js`'s welcome window
    lists stream_kit, the clips, Work.exe and cmd.exe but not the games folder
    it sits next to; one bullet for GAMES/ (now six games, NIGHT_RUN.EXE
    included) keeps the note honest.

## Done in the passes this file records

- The lab is walkable and furnished: `components/RoomWalk.js` is a first-person
  room — a 320×200 canvas raycaster upscaled nearest-neighbour, stepped at
  20fps (12 under reduced motion), bounded by its own map, with a window onto
  the night street (cars, a trading neon billboard, apartment lights), a
  wainscot and an LED wall strip, thirteen props, a patrol-looping ShyBot, a
  telemetry badge, a live mini-map, a jitter toggle and dual touch sticks. The
  monitor boots the OS, the tower lands on `?win=specs`, the TV on
  `?win=skullmug`, the arcade on `?win=nightrun`, the mic on `?win=kit`, the
  poster opens the Avante case study, the mug, the keyboard, the deck, the
  beanbag, the jewel cases, the shelf, the plant and the bot talk in a PSX
  typewriter box with a speaker line and voice blips, and the door is locked by
  the Touch Grass DLC. Footsteps and blips run behind the site's
  `shycodelix.sound` mute. It mounts through `components/RoomGate.js` behind
  `?mode=room` (lazy, never server-rendered). No dependency was added.
- NIGHT_RUN.EXE exists: `components/NightRun.js` is a three-lane corridor
  runner in the shared arcade language (`app/pixel-os.css`), wired into
  `components/Desktop.js`'s registry, `components/Games.js`'s shelf and the
  room's arcade cabinet.
- A corrupt desktop can no longer take the shell with it: `lib/storage.js`
  sanitises the saved layout row by row (`sanitizeDesktopLayout` — bad rows
  dropped, duplicate ids collapsed, length capped), `components/Desktop.js`
  reads layouts through it, every window body mounts inside
  `components/WindowBoundary.js` (a fault is a notice in its own frame with
  Try again / Close), and `app/os/desktop/error.js` is the route's last line
  with a real "Reset desktop session" recovery path (`resetDesktopSession`
  clears the layout and display keys, keeps scores and secrets).
  `scripts/test-storage.mjs` holds all three to tests.
- The contrast sweep works again on both roots: `scripts/contrast-audit.mjs`
  passes its root selector into `collect()` and into both hover evaluates, so
  the reader and `--desk` sweeps run the same collector without a
  `ROOT is not defined` in the page.
- The workbench flow's welcome dismissal tolerates a context that has already
  been welcomed: `scripts/workbench-browser.mjs` waits for the window and
  continues when it never appears.
- The a11y audit's overflow finding names culprits: `scripts/a11y-audit.mjs`
  lists the widest spilling elements with their widths and how far past the
  viewport each spills.
- The work index's expandable notes cannot overflow a thumb:
  `app/work/case-study.css`'s `.cs-index-details dl` tracks use
  `minmax(min(10rem, 100%), 1fr)`.
- The desktop's total failure in every real browser was a temporal-dead-zone
  error of the shell's own making: the deep-link effect's dependency array read
  `open`, declared sixty lines later in the same body, so every render threw and
  the route's error page replaced the desk. Named by
  `scripts/motion-contract.mjs` on the failing page; fixed by moving the effect
  below `open` in `components/Desktop.js`. The same trap was caught a second
  time before it shipped: `restore` names `say` and lives below it now.
- `components/BootBoundary.js` catches a throw at Boot mount, skips the splash
  the way Skip does, and records the message for the Motion contract to name.
- The reader's hovered links: `app/v2-reader.css` gives `.rd-link:hover` the
  sheet's ink and leaves the accent on the underline, because the accent ink
  read at 2.07:1 on the hero's warm wash and 1.73:1 in sepia.
- The palette reaches the walked room: ⌘K / Ctrl+K lists "Walk the room"
  beside Desktop (`components/ReaderPalette.js`), and its footer names the
  shortcut.
- STUDIO.TXT's side-by-side diff pairs the before and after lines, and below
  34rem the pair stacks into one column with the added and removed edges kept
  (`app/pixel-os.css`); the workbench flow counts one computed track on a thumb
  and two on a desk.
- A stopped run has an undo: the bin holds entries, not ids — a closed window
  or a run ended by Stop or the 25 s ceiling. `lib/wasm/client.js` dispatches
  `shy:task-stopped` and `shy:task-timeout`; `components/Desktop.js` lists both
  kinds and a task's Restore reopens the tool that owns the operation.
- The workbench flow covers the writer and the divider:
  `scripts/workbench-browser.mjs` drags `RASTER.TXT`'s divider and reads the
  clip it moved, checks the taskbar's `· Rust` / `· JS`, builds two pages in
  `PAGES.PDF`, downloads the blob, checks one page a picture, opens it again
  through the folder and reads "2 page objects", then follows a deep link into
  the folder and checks the address it leaves behind.
- The WASM workflow ran: `cargo test` passed, `wasm-pack` wrote the module,
  the pinned Binaryen (`version_123`, checked by SHA-256) optimised it with
  `-O3` and the module's four features — 348642 bytes became 318176 — and the
  artifact plus `public/wasm/build.json` were committed. `npm run check:wasm`
  validates the pair, the eleven exports, the default binding, the binary, the
  342 kB budget and the stamp; it is part of `verify` and of CI's build job.
- `SKULLMUG_TV.EXE`: `components/SkullMug.js` — a faceted skull with a mug for
  a head, seven deadpan lines typed one glyph at a time, X / Enter / Space to
  advance, a rewind, and stickers kept in `localStorage` in this tab only. The
  stage is CSS (`app/pixel-os.css`): clipped low-poly shapes, a Dutch angle,
  scanlines, a `role="status"` dialogue box, and a reduced-motion path that
  drops the angle. It lives in `MEMES/` only.
- The TOOLS tab in the taskbar appends which engine answered (`· Rust`,
  `· JS`, `· JS fallback`) from the same `shy:engine` event the badge reads.
- `docs/engine.md` records the crate, the operations, the worker and the build.
