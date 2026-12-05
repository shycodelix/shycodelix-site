# Roadmap

What is left, in the order it should be taken, and why it was not taken in the
pass that wrote this file. Every item names the file it touches and the check
that proves it. Nothing here adds a runtime npm dependency.

## Still open

1. **The case-study pages' reflow, chased with names.** CI's 200%-text runs
   reported 320px widths of 542–788px on `/work/*` pages. The a11y audit's
   overflow check names the widest spilling element with its width and how far
   it spills; the next Accessibility run prints the culprits, then they are
   fixed in `app/work/case-study.css` and `app/globals.css` — by element, not
   by guesswork.
2. **The reader hero's action links on the dark bands, in sepia and light.**
   The sweep's hover probe measured "Résumé (PDF)" and "Creator room" at
   1.1–1.6:1 in both warm surfaces, dark ink over a band it composited to
   `rgb(57,56,56)`. Which ancestor paints that band is not yet named — the
   sweep that would have said was measuring nothing (item fixed in the Done
   list below) — so the next Contrast run names it, then the fix lands in
   `app/ReaderReference.css` by element.
3. **The bench's numbers.** The manual `bench` job in `ci.yml` runs both
   paths; the ratio has not been printed. It needs a manual dispatch, which
   needs the owner's hand; the numbers then go in `docs/engine.md`.
4. **Two slots, in parallel.** The flow runs the folder's picture and the
   engine panel's sample in one page, but one after the other. Two *parallel*
   tools need a slow fixture, which a browser cannot make honest.
5. **A stopped run's cost.** `EnginePanel`'s `Last task` is the last run that
   finished; a browser check that Stop leaves no time behind would make "a
   stopped run costs nothing" a fact.
6. **`wasm-pack` 0.15.1.** The runner warns a newer version exists. Pinning
   needs the release's SHA-256 beside the download, the way Binaryen is
   pinned; not taken because 0.13.1 is the only version a runner has proven
   here.
7. **The browser jobs, read.** This pass's Workbench, Accessibility, Motion and
   Contrast jobs are still the ones that say whether the room, the game, the
   skit and the sweeps pass; read their findings before choosing the next
   browser-driven fix.

## Done in the passes this file records

- The live check runs clean on the canonical host. `npm run check:seo:live --
  https://shy-jble.freemilk.app` exits 0 over twelve routes — `/`, `/links`,
  `/work`, `/os`, `/os/desktop` and the seven case studies — holding each
  page's canonical, Open Graph URL, structured data and share card, then
  `robots.txt` and `sitemap.xml` (every route present), then the engine:
  `/wasm/shy_wasm_tools_bg.wasm` served as `application/wasm`, its first four
  bytes the WebAssembly magic, its length the one `public/wasm/build.json`
  records. Run it against `https://shycodelix.vercel.app` and it reports 36
  mismatches by design: every page names `shy-jble.freemilk.app` as canonical,
  so the Vercel host is a mirror rather than a second indexable origin. That is
  the intended answer, not a failure to chase.

- The reader's scroll glitch is fixed and verified in the preview: the rail's
  IntersectionObserver calls `setReaderTab` with the chapter it is already
  inside on every tick, and `syncReaderTab` wrote `data-rd-tab` unconditionally —
  an identical-value attribute write still queues a mutation record, so the
  kinetic beat re-masked every section for 760 ms on a 420 ms throttle while the
  scroll never left one chapter. `components/readerTabs.js` now writes the
  attribute (and the session store) only when the value turns, and
  `components/ReaderKinetic.js` drops a beat whose destination did not change.
  The preview re-check walked the whole work chapter in ~25 steps with zero
  re-masks and one single wipe at the 01→02 boundary.
- The first full CI read of the browser jobs named three crashes, and all
  three are fixed here: the Start menu rendered `avante.links` without
  `avante` in `components/Desktop.js`'s imports — a ReferenceError that
  replaced the whole desk with the route's error page the moment Start was
  clicked (Motion's bin flow caught it, with the desk state it was built to
  print); `scripts/a11y-audit.mjs`'s room check called a `thumb` helper
  defined inside its own `page.evaluate` from outside it; and
  `scripts/contrast-audit.mjs`'s `collect()` was a zero-parameter arrow whose
  page evaluate took the root selector as a parameter the call never reached,
  so every sweep measured 0 elements and only the hover probe had findings.
  The measured-nothing guard is now unconditional, so a sweep that reads no
  page fails on its own rather than by luck.
- `scripts/workbench-browser.mjs` now walks the raycaster by holding W until
  the in-game prompt appears, rather than sleeping for an assumed travel time.
  It boots the OS from the monitor, walks to the tower and TV to verify their
  `?win=specs` and `?win=skullmug` routes, checks the mic's live/off toggle, and
  opens KIT through its actual `?win=kit` desktop deep link. Bounded turn holds
  only line up each route; prompt detection gates every interaction. The mic
  toggles the stream scene in `components/RoomWalk.js`; it does not open KIT.
- CI's Workbench log named the bug the folder's timeout had been pointing at
  all along: the welcome window's "Just looking around" fired its click and
  closed nothing, because the body's `close` received the click event as the
  window id and matched no window — the note sat on the desk for the rest of
  the session. `components/desk/Bodies.js`'s `BodyFor` now hands every written
  body a close that defaults to its own window: a string id passes through, a
  click event closes the window the body lives in.
- The Motion contract's bin flow dismisses the welcome note first (it works
  now), waits for the Start menu to actually open, and — when the menu does
  not — fails with the desk's own state (the start button, the open windows)
  instead of a locator timeout.
- The boundary is thrown at, and survives it: `components/desk/Bodies.js`'s
  error window throws on demand under `?win=error&fault=1` (once per page
  load, so "Reload this app" remounts a working window), the deep-link effect
  lets that one address through, and `scripts/workbench-browser.mjs` asserts
  the fault notice names the window, the taskbar outlives it, and the reload
  clears the fault.
- The workbench's memory is checked: `scripts/workbench-browser.mjs` reads the
  recent list after the flow's tool visits, reloads, and fails if the list
  drifted.
- The skit is in a browser: `scripts/workbench-browser.mjs` opens
  SKULLMUG_TV.EXE, presses X, waits for the caret to empty (the line fully
  read), and fails unless a sticker is named in the collection, the dialogue
  is a `role="status"`, and no TOOLS window opened.
- The taskbar's tab is measured: at 360px the flow fails if the TOOLS tab's
  engine tag clips rather than letting the bar scroll.
- The room and the game are read by the checks now: `scripts/contrast-audit.mjs`
  gains a `--room` root (`.rw`) swept once with no theme loop and a
  measured-nothing guard; `scripts/a11y-audit.mjs` gives `/os/?mode=room` a
  dedicated 320px pass (axe, reflow, the canvas's and mini-map's names, the
  sticks' and Use's 44px boxes); and `scripts/workbench-browser.mjs` opens the
  room (badge, mini-map, the PSX switch flipping its own state, Escape back to
  `/os/`) and plays NIGHT_RUN.EXE to a wreck, then reloads and reads the same
  best distance.
- Stickers are a collection: `components/SkullMug.js` grants a sticker when the
  line it lives on is fully read (`STICKERS`' line-index metadata finally
  read), the strip is display-only (`role="list"`, locked placeholders dashed),
  and the memory-card note counts `n of 3 stickers`.
- The section is in the address: `components/readerTabs.js` writes
  `?section=<id>` with `replaceState` once per destination change, and
  `components/Nav.js` reads it back ahead of the saved-progress restore, so a
  shared reader link opens on the chapter it named.
- The rail carries the palette's way in: a ⌘K chip in `components/Nav.js` that
  dispatches `rd:palette` — a button, not decor — styled in
  `app/ReaderTokens.css` and dropped at ≤22rem, where the three destinations
  and the mark fill the rail.
- A corrupt saved layout is survived end-to-end: `scripts/motion-contract.mjs`
  seeds a truncated `shycodelix.desktop`, reloads, and fails if the desk's
  taskbar is not standing.
- The welcome's programme list is honest: `components/desk/Bodies.js` adds the
  GAMES/ bullet (six games, NIGHT_RUN.EXE newest).
- The lab is walkable and furnished: `components/RoomWalk.js` is a first-person
  room — a 320×200 canvas raycaster upscaled nearest-neighbour, stepped at
  20fps (12 under reduced motion), bounded by its own map, with a window onto
  the night street (cars, a trading neon billboard, apartment lights), a
  wainscot and an LED wall strip, thirteen props, a patrol-looping ShyBot, a
  telemetry badge, a live mini-map, PSX texture-slide and vertex snapping with
  remembered toggles, jump and crouch, and dual touch sticks. The monitor
  boots the OS (`?from=room` offers the way back), the tower lands on
  `?win=specs`, the TV on `?win=skullmug`, the arcade on `?win=nightrun`, the
  mic toggles the stream scene, the poster opens the Avante case study, the
  mug, the keyboard, the deck, the beanbag, the jewel cases, the shelf, the
  plant, the bot and the door talk in a PSX typewriter box with a speaker line
  and voice blips behind the site's `shycodelix.sound` mute. It mounts through
  `components/RoomGate.js` behind `?mode=room` (lazy, never server-rendered).
  No dependency was added.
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
