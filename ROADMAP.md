# Roadmap

What is left, in the order it should be taken, and why it was not taken in the
pass that wrote this file. Every item names the file it touches and the check
that proves it. Nothing here adds a runtime npm dependency.

## Still open

- **Workbench and Contrast: fixes committed, first re-run pending.** Contrast's
  byline ink and plate are fixed, the launch-go hint sits at full ink, and the
  sweep now judges the hero's resting entry instead of its scrubbed exit (the
  same deliberate-state precedent as the `.words` exclusion) and keeps the
  most-revealed sighting per text — the runs on `6751e82` proved the two real
  pairs and left only timeline positions, which `33e21f5` stops judging. The
  Accessibility job was first infra (the newest runner image ships without the
  font packages `install-deps` asks for; the browser is mandatory, the extras
  advisory) and is now a real page check: its one violation, the terminal's
  lane and profile pills naming themselves differently to axe than to a
  reader, is fixed in `33e21f5`. A run of `4882822` or later is the verdict;
  Workbench failed once after a travel click and its failure now prints the
  room's own state (`aria-pressed` of the Phone rail button, the overlay
  count, paused/driving, focus, the HUD's rows).
- **The touch HUD has no way to open the phone.** `touchUi` matches on
  `(pointer: coarse), (max-width: 64rem)`, and that surface's HUD is MobileHud's
  stick and its four-button cluster — crouch, camera, crew, pause — with no
  phone, map or travel control, while the quick wheel's PHONE row only prints a
  crew line. On a phone or a narrow laptop the GPS overlay (`M`) and the pause
  menu's travel list are the only ways out of the room, and one of them needs a
  keyboard. `components/openworld/MobileHud.js` owns the cluster; the pause
  menu's travel panel is the pattern to copy.

1. **Consumer pins off `fb41fc8`.** The site's own lock has already moved: the
   peer pass rebuilt the fork in-tree (`device.rs`, `sens.rs`) and re-stamped
   `engine.lock.json` at `7ff7edf…` with a rebuilt wasm, merged here as
   `db8b615`. The two downstream consumers (`avante`, `avanteesports`) are
   still at `fb41fc8`: a bump there needs the vendored copy re-synced at a
   revision whose checks have been read here. `../avante/avante-engine` sits
   at `c202628` (anim, body, colliders, driving, nav, stream, world, `sim.js`,
   device/sens, ai-cli);
   what still holds the consumers is the fork's own source set, which the
   scheduled build moves when it takes a green head.
2. **Room props with weight.** The room's props are drawn at fixed map
   positions — a pole, a case, a bumper — and the engine's `step_body`,
   `Aabb` push-out and swept ray are pure and already vendored, so a knockable
   mug is a per-prop body plus a same-flight projection rather than a new
   dependency. What it needs is the decision this file cannot make alone: a
   click that grabs, or a walk that bumps, and what the mug does when it
   lands. `components/RoomWalk.js` owns the projection; the crate's
   `crates/avante-engine/src/physics.rs` owns the math.
3. **A drive-in garage bay.** `lib/openworld/garage.js` has the cars, paints,
   tunes and mods and the pause menu can apply all of them, but there is no
   room to drive into: the bay is a prefab plus a trigger in
   `components/RoomWalk.js` and a lift camera in
   `components/openworld/render3d.js`, and it needs the prefab graph
   (`packages/avante-engine/src/prefabs.js`) to place it beside the penthouse
   driveway before the trigger has anything to point at.
4. **Upscaling the site's own imagery.** The 3D assets are real now (see Done),
   but the reader's photography, the OG cards and the favicons are what they
   were. That is an artwork pass with a licence and provenance record per file,
   not a build fix, and it was not started here.
5. **Vercel's deploy failures were the server build's import depth.** The
   webhook route lives four directories deep and its two relative imports were
   written three deep; the fixed imports turned the deploy green and it has
   stayed green through every push since.

## Done in the passes this file records

- **The re-shelled desk's top bar paints its labels — verified.** Read in a
  browser at 393×852 on the current preview: `.mb` ink resolves `#f7f5ef` on
  `color-mix(in oklab, #111110 78%, transparent)` glass (≈17:1; ≈9:1 over the
  mint bloom), clock and five triggers legible in two captures, no console
  errors. The earlier near-black band was the desk's first frame (entrance
  animation at opacity 0), not a token failure: `.desk` carries
  `data-theme="paper"` with no `data-tone`, so the light-ink-on-dark-glass
  pairing holds.
- **The street's traffic is the kit's car, instanced per part.** `trafficField`
  in `components/openworld/district3d.js` clones the manifest's fitted CC0 city
  car, measures each part's transform inside it, and draws the whole street as
  one `InstancedMesh` per part, painted per instance; the boxes remain only as
  the no-model fallback. `render3d.js` hands the same loaded model over when it
  lands and rebuilds the living layer, and a traffic rebuild disposes instance
  buffers only, never the geometry the coupe is wearing.
  `scripts/test-openworld.mjs` holds the heading as a direction (a fitted
  column is not unit length), the shared geometry, and all three fallbacks.
- **Recorded, wrongly, as "the four browser jobs were re-pointed at the desk
  that exists".** They were not, and this file said so in the past tense for a
  pass that only produced the paragraph. CI on `a373b84` is the evidence: the
  motion contract still waits for a boot screen and a taskbar, the workbench
  flow still walks `.win[data-win=…]` windows, the desk contrast sweep's root
  selector still matches nothing, and the a11y audit still opens `?win=` deep
  links. See the first item under **Still open** for the diagnosis, the two
  generations of DOM, and the selectors involved. Nothing below this line that
  claims the browser jobs pass is worth reading until they do.
- **The desk's own real violations are fixed.** axe called `.mb`'s
  `role="menubar"` a critical (`aria-required-children`) — the bar is a
  disclosure pattern, so the role without its required children is gone and
  the triggers keep `aria-haspopup`. The phone HUD's sticks and car button
  failed `label-content-name-mismatch`: the accessible name now carries the
  visible glyph word ("Move", "Look", "car"), which is the word a voice-control
  user says.
- **The new desk's logic gate runs in CI.** `check:design`, `check:components`,
  `check:desktop`, `check:craft`, `check:glb` and `check:images` are pure node,
  so they joined the build job — the desk's reducer, registry, search, shell,
  worker runner and VFS are held to the gate every push, where the old browser
  flows used to carry that coverage. The world and HUD gates stay in their own
  browser jobs: their wrappers skip (exit 2) where no Chromium can launch.
- **The penthouse shell is generated, not hand-placed.** Baseboard, crown mould
  and an LED cove are derived from the room's own 16×12 map — one instanced trim
  profile per visible wall face, each inset 4 mm so no two faces are coplanar, so
  the doorway is a gap in the run because the floorplan says it is. Corner
  pillars and a cased opening (header 2.15 m, 0.22 m jambs, brass threshold) give
  the exit a reveal. Props themselves are untouched: this pass is the architecture
  they stand in.
- **The Rust toolchain works in this workspace.** `rustup` repaired its partial
  toolchain here; `cargo check` passes for `crates/avante-engine` natively and for
  `wasm32-unknown-unknown`, and `cargo test` passes. The engine still needs the
  sandbox features (spatial hash, capsule colliders, 120 Hz fixed step, vehicle
  controller, traffic pathing, animation state machine, sector streaming), so the
  crate builds but the upgrade is not written.

## Still open after the sandbox pass

1. **Rigged NPCs.** The player avatar is a rigged CC0 `.glb`; the district crowd
   is still instanced limb parts, and a street of people still reads as one
   silhouette repeated. Needs several distinct rigged characters and
   `SkeletonUtils.clone()` + a mixer per instance.
2. **Real architecture outdoors.** `district3d.js` is a primitive kit by design
   (skyline, street furniture, traffic). Vendoring Kenney/Quaternius `.glb` kits
   and instancing *those* is the stage that would end the block-built city.
3. **Interactive prop models.** Desk, monitors, tower, mic, TV and collectibles
   are handcrafted three.js primitives, not `.glb` props, and tabletop physics is
   not wired.
4. **The GTA-scale HUD pass** (radar sizes and safe areas, floating sticks,
   speed/gear pill, phone consolidation) and the four-viewport check.
5. **The site-wide artwork upscale** — photography, OG cards, favicons.
6. **Consumer propagation.** `avante` clones; `avanteesports` and `clipfarm`
   need credentials this workspace does not have.

- **Vercel builds again, and the reason is a Next rule, not a Vercel quirk.**
  Eighteen production deploys died on
  `ENOENT … .next/server/app/api/[...path]/route_client-reference-manifest.js`.
  The file was never generated: `app/api/[...path]/route.server.js` carries
  `.server` so the static export omits the route, which makes the webpack entry
  `…/route.server`, and Next 16.5's `flight-manifest-plugin.js` emits a client
  reference manifest only for an entry matching `/\/route$/` (pages may carry an
  extension, route handlers may not). The trace still listed the file, Next's own
  standalone copy warned about it, and Vercel's output collector made it fatal.
  `scripts/patch-opennext-bundle.mjs` now reads every `*.js.nft.json`, writes the
  empty manifest Next would have written into both the server tree and the
  standalone copy, and re-reads them — a missing one is a red build here, not a
  dead deploy there. `scripts/lib/route-manifest.mjs` holds the exact shape and
  `scripts/test-route-manifest.mjs` holds it to three tests. First green
  production deploy: `dpl_4h9hzHTmLdHg3rwjt2ncFHiA5BRT` (commit `4ff900a`).
- **`/api/health` measures the deployment it runs on.** The route handed the
  static worker a 404 `ASSETS` mock, so `home`/`sitemap` read 404 and every
  Vercel request answered 503 `degraded`. On a Node host the binding now proxies
  to the deployment's own origin, and the home probe asks for `/` and
  `/index.html` because a server build answers one and a static export the other.
  Vercel production now reports `{"status":"ok","checks":{"home":200,"sitemap":200}}`.
- **The character is CC0.** `CesiumMan` (CC-BY-4.0, carrying a Cesium trademark
  the grant does not cover) and the unused `Fox` (CC-BY-4.0 rigging) are gone;
  Vuena's CC0 blocky hero takes the avatar — 1.80 m, soles at y = 0, ten clips,
  so `render3d.js` picks the walk clip by name and finds the character by `role`
  instead of a hard-coded id. Every manifest row is CC0 now.


- **The car slot is a real car, and the garage paints it.**
  `public/assets/open-world/vehicles/CityCar.glb` (CC0, Innerscene, 46628
  bytes, 4.09 × 1.37 × 2.02 m, 22 parts) is a manifest row the build gate
  verifies, and `components/openworld/gltf.js` grows the three halves the slot
  needed: `fitVehicle` turns a nose-along-Z car onto the district's +X heading,
  scales its longest run to the coupe's 1.9 m, puts the tyres on y = 0 and
  centres it on its own axis; `tagVehiclePaint` derives the garage's respray tag
  from the kit's material names (`Kit white`, `Kit blue`) while refusing glass,
  tyres, lamps and chrome, so `setVehicle` colours the body instead of nothing;
  and `wheelSpinNodes` keeps the tyre and hub nodes a car can actually roll on —
  a node whose geometry is not on its own origin would orbit a point beside the
  car rather than spin, so it is left static instead. `render3d.js` swaps the
  body into the coupe (procedural parts hidden, underglow kept, fallback intact
  when a fetch fails) and turns the wheels by distance over the 0.16 m tyre,
  and `stats().carPaint` reports how many materials a respray would reach.
  `scripts/test-openworld.mjs` holds all three: the fitted car is 1.9 m on X
  with its tyres at zero and centred, only paint is tagged, and a wheel whose
  geometry sits off its origin is not animated.

- **The third-person body is a real rigged character.** `components/openworld/gltf.js`
  fetches the verified manifest and loads each row with three's GLTFLoader,
  returning only what arrived — a manifest that cannot be read, a loader that
  will not import or a binary that fails to parse all resolve to an empty
  array, and the caller keeps drawing what it had. In
  `components/openworld/render3d.js` the character row takes over the
  third-person avatar: fitted to 1.7 m with its feet on the floor and centred
  on its axis (`fitAvatar`, which refuses a model with no extent rather than
  dividing by zero), its one walk clip driven at the pace the sim measures, the
  capsule assembly kept as the fallback and disposed only when the model takes
  over. `stats()` reports `models` and the pause menu's status reads it in a
  `Models` row, so a fallback is visible rather than silent.
  `scripts/test-openworld.mjs` holds the module's contract: a manifest that
  cannot be parsed or is empty yields no models and never an error, and a
  fitted body stands 1.7 tall with its feet at zero.
- **The light surface's byline carries the plate too.** The pill was dark-only,
  and the light sweep read the dusk ink — #666259 — straight on the field's
  dark pools at 2.51:1, the same failure the dark surface had at 3.1:1, in the
  other direction. The plate is declared once for both surfaces now, each at
  the strength its own sheet needs over the extreme cell its canvas paints:
  88% of the dark sheet (as it was) and 94% of the light one.
- **The walk looks both ways before it gives up.** Two cold CI runs lost the
  BOOT prompt with four passes that all turned left; the search now swings
  right on every other pass, eight passes in all, which is how a person finds
  a desk in a dark room rather than how a stopwatch assumes one. The browser
  jobs also cache the Playwright browsers by the lockfile, so the cold
  download that both failures rode on happens once per toolchain, not once per
  run.

- **The zone sweep was blind to opaque paint, and three of its failures were
  its own.** The walk read a computed `rgb(r, g, b)` — three numbers, no
  alpha — as "clear", so it walked straight past the solid orange
  `.rd-capabilities` band and the CTA's own pill and then measured their copy
  against the raw bloom cell: 1.34:1 on a heading that sits on opaque orange
  at 5.6:1. `scripts/zone-text-contrast.mjs` reads every paint through the
  shared readback now, so the alpha comes out of the pixels (opaque is 1), a
  painted band or panel is seen, and the foreground is read through the same
  normaliser. The one failure left on the dark surface was real: the hero's
  muted byline.
- **The byline carries its own plate.** "Usually replies within a day ·
  Philippine time" sat straight on the field on the dark surface — the hero's
  band is transparent there on purpose — and the brightest cell read it at
  3.1:1. `app/ReaderReference.css` gives that one line a pill of its own at
  88% of the reader's background, which holds 4.5:1 against the dusk ink even
  over the brightest cell, and the hero keeps its field around it. The band
  under the whole hero stays transparent on dark: closing the first screen
  off from the field it exists to show was the wrong way to save one line.
- **The hero's own band is in the sweep now.** The composite's band list named
  the reading bands and the contact and foot blocks, and stopped there: the
  hero's sticky band was the one painted ancestor the walk skipped, so copy
  sitting directly on it was measured against the bare veil. It is
  `.rd-hero-sticky` in `BANDS` — 90% of #101010 on light, 78% of the reader
  surface on dark — which closes the item that had been open since the zone
  script learned to composite at all.
- **The stop ladder opens on the heaviest dither.** The Stop button was
  already painted in the same commit that sets `aria-busy` (the state updates
  batch), so the ladder's three rungs were the poll's tick racing the run's
  own length — a none-dither on the 900 px cap is a window of a millisecond.
  `scripts/workbench-browser.mjs` starts on floyd, where the run outlasts the
  tick, and keeps the lighter rungs as the fallback.
- **The one readback is held to its shape by a unit test.** Sharing the parser
  (below) removed the drift between copies; `scripts/test-colour-probe.mjs`
  keeps it that way in unit time: the shared source keeps its sentinel, its
  pixel read and its refusal, no caller re-declares an inline copy, and a
  caller whose `addInitScript` did not run fails loudly. The check that dies
  when the readback drifts is no longer a browser job five minutes into the
  contrast pass.
- **The zone sweeps finished, and the caption sweep got its first verdict.**
  With opaque paint visible to the walk, dark 1440, dark 393 and light 1440
  all read 0 below AA — the sweep's earlier reds were its own. The job then
  reached `scripts/caption-contrast.mjs` for the first time: the frames-strip
  labels sit on a 0.28 full-bleed veil, which white text clears at ~2:1 over
  a bright photograph. `app/ReaderReference.css` gives the strip's label
  lines a plate of their own at 0.86 of the caption's scrim colour — the
  picture stays visible around the words, and the plate is the surface the
  glyphs actually sit on, which is the box the caption sweep measures.
- **The plate's first run named its own two leaks.** The interior cleared,
  but the sweep reads the label's box whole: the plate's rounded corners were
  un-plated pixels at worst 1.12:1, and the note line's 0.82 opacity dimmed
  the plate with the ink — its interior read exactly 4.15:1, the arithmetic
  of 0.82 × 0.86. The plate is square and the note is full opacity, so every
  pixel in the measured box is painted at 0.86, which holds 4.5:1 over the
  brightest pixel a photo can put behind it.
- **The light hero's muted line follows its band.** With the hero's sticky
  band in the sweep, the light surface's byline failed honestly: the band
  stays the dark one on light (`#101010` at 90%) and its copy keeps the dark
  surface's ink, but the byline read `var(--rd-dusk)` — the light theme's
  #666259, a dark grey on the dark band, at 2.5:1. The dusk token now follows
  the band inside the hero copy (the dark surface's #a9a49a), which clears
  the band's composite by a wide margin on both surfaces.
- **The room walk sweeps more of the room.** The boot prompt is missed when a
  cold runner leaves the fourth pass short of the monitor's reach: the walk
  is heading-based, and two degrees of start heading decide whether the
  spiral crosses the desk. Six passes with wider turns instead of four.
- **The models' gate is also a unit test.** `scripts/test-assets.mjs` runs
  `scripts/verify-3d-assets.mjs` through `spawnSync` and asserts both the exit
  code and the bounding-box line, so `npm test` fails on a model the build gate
  would reject — the gate is checked in unit time, not only when a browser is
  asked to publish.
- **Real models are in the repository, and the build will not start without them.**
  Three glTF binaries from Khronos' `glTF-Sample-Assets` are committed under
  `public/assets/open-world/` — `CesiumMan` (rigged, skinned, one animation),
  `Fox` (three cycles, a skin) and `ToyCar` (clearcoat/transmission/sheen
  materials) — 6 MB together, licences and per-file attributions recorded in
  `public/assets/open-world/manifest.json` and in `THIRD_PARTY_NOTICES.md`.
  `scripts/verify-3d-assets.mjs` reads the manifest and refuses the build when a
  row points at a missing file, a file under the claimed size, a header that is
  not `0x46546C67` with version 2, a declared length longer than the bytes on
  disk, a first chunk that is not JSON or does not parse to `asset.version:
  "2.0"`, a bounding box with no extent on any axis, or an `animated`/`skinned`
  claim the file does not keep. It runs from `prebuild`, so every Next build and
  every Vercel deploy is gated — the first pass that added it was verified by
  `publish_preview` running the gate on this tree.

- **One colour parser, three callers.** `scripts/lib/page-colour.mjs` holds the
  pixel-readback normaliser as an init script (`window.__rdColour`), installed
  with `page.addInitScript({ content: COLOUR_INIT })` before the first
  navigation in `scripts/contrast-audit.mjs` and `scripts/zone-text-contrast.mjs`.
  The audit's collector, its hover probe and the zone script's band read now
  call it rather than each declaring their own copy — and each caller throws if
  the readback is missing, because an audit that silently lost its parser would
  report zero failures. That was the item's whole complaint: a fix that landed
  in two copies left the third measuring nothing.

- **The district arrives in chrome.** `components/openworld/ChromePlate.js`
  paints a district's name as metal on a canvas — a light/dark/light ramp for
  the metal, one `source-atop` sheen swept across the letterforms, a hairline
  stroke where the reflection's edge sits — at the device's pixel ratio, with
  no sweep under `prefers-reduced-motion`. `components/RoomWalk.js` raises it
  as a transient `.rw-banner` for 2.4 s when `place` changes and drops it
  again, and the font is read back from the parent with `getComputedStyle`, so
  the metal and the readable copy cannot drift. The plate is `aria-hidden` and
  the district card keeps the readable name — which is also the only way this
  belongs on the site: a `background-clip: text` gradient has a transparent
  fill and measures as nothing in both contrast sweeps.

- **The HUD starts clean, and the keys start hidden.** `hudDetail` and `hints`
  are settings in `lib/openworld/settings.js` (`clean` and `false` by default),
  with the two rows that change them in
  `components/openworld/PauseMenu.js`'s Engine tab. `components/RoomWalk.js`
  puts the mode on the shell as `data-hud` and the stream scene as
  `data-stream` — state a check and a screen reader can read without a card —
  and `app/creator-room.css` hides the heat, activity, radio, protagonist and
  quality cards in clean mode, so what stays is the radar, the district, the
  one interaction pill and, while driving, a gear-and-speed card
  (`.rw-drive`, which steps aside in full detail because the radio card says
  the same numbers). `scripts/workbench-browser.mjs` reads the stream scene
  from the attribute now, and `scripts/test-openworld.mjs` holds the defaults,
  the per-field fallback and the round-trip.

- **The desk's settings are in one window.** Display, sound, wallpaper and
  reset stopped being a walk through two trays: `components/SystemSettings.js`
  (registered in `components/Desktop.js`'s registry as the `settings` window)
  owns them, and the tray's cyclers are shortcuts into it rather than a second
  place to change them. `lib/deskSettings.js` is the vocabulary both read, so
  the tray and the window cannot offer different options, and the 8-bit display
  mode is reachable only there. Merged from `origin/main` (`bc091c1`).

- **The engine's receipt crosses a reload, and a stop says how far it got.**
  `lib/engine-log.js` is the one place the receipt is written and read: a
  `sessionStorage` row the engine client keeps beside its in-memory copy, so
  the panel's "Last task" line is the line the closed page printed.
  `scripts/workbench-browser.mjs` runs a sample when the tab has no receipt,
  reads the line, reloads, and fails unless the line is unchanged — and a
  receipt is only ever written by a finished run, so a stopped run never
  claims one. `shy:task-stopped` and `shy:task-timeout` carry the elapsed
  milliseconds from the run's own clock, which is the only place they exist,
  and the Recycle Bin prints them: "A stopped run · text.diff · stopped after
  6.4 s". RASTER's reset still clears both, because a receipt that outlives
  its own reset is a claim the world no longer makes. Six facts in
  `scripts/test-worker.mjs` hold all of it: the round-trip, the six shapes
  that are not a receipt, a store that refuses every write, the reset, and
  the two durations a stop may print.

- **The room's camera has a field of view and the hour has a say.**
  `fov` and `timeOfDay` are two settings in `lib/openworld/settings.js`'s
  validated schema (74° by default — the picture the room shipped with, since
  0.75 on the camera plane *is* 73.7° — and `auto`, which follows the GMT+8
  clock). The pause menu's settings window gains the two rows the room never
  had: a 55–105° slider under Camera, and a Time-of-day preset next to Rain.
  Both are cosmetic unless the world reads them, so
  `components/RoomWalk.js` derives its camera plane from `state.fov`
  (`tan(fov/2)` — every wall, prop and billboard rides that one number) and
  its sky from the preset when it is set, so the HUD, the sky and the
  render loop agree. `scripts/test-openworld.mjs` holds the schema's halves:
  the default is the shipped picture, a valid pair round-trips, and a
  hand-edited 9001 or a retired phase falls back per field without taking
  the neighbour down.

- **The light reader's 1.08:1, again — the parser, not the page.** The
  audit's normaliser round-tripped colours through a 2D context's
  `fillStyle`, and Chromium echoes `color(srgb 1 1 1 / 0.9)` back unchanged:
  its digits then read as 0–255 channels, the 90%-white veil composited to
  26,26,26, and the light surface measured dark ink on near-black at 1.08:1 —
  the same number the old digit-grab produced. All three copies now fill one
  pixel and read it back: sRGB bytes for every syntax the page can use, a
  sentinel left behind for a value the browser cannot parse. The phone-width
  and light zone sweeps that ride on it went into the contrast job with the
  peer pass (`775a047`).
- **The flow reads the stop's receipt where it can.** The engine badge is the
  folder's (`components/Tools.js` renders it inside `.specs-head`, and an
  open panel replaces the whole window body), so the overlap section that
  read it in panel view — a 6 ms picture against a Playwright round trip —
  was unrunnable by design and is gone. The ladder keeps the browser stop
  evidence; "Last task" is read from the folder after the 1×1 re-run, and a
  stopped run cannot have written it.

- **The bands' 10% of field, measured.** `scripts/zone-text-contrast.mjs`
  keeps text whose nearest painted ancestor is a reading band and composites
  the band's paint (read through a one-pixel fill-and-readback, so a
  `color(srgb …)` answer cannot read as 0–255) over the field cell. The copy
  directly on the bands — the eyebrows, chip rows and counts the CSS sweep
  could only measure against the bare veil — is in the sweep now, and the
  script's own exit code is the check.
- **"Last task" after a stop, proven.** `scripts/workbench-browser.mjs` reads
  the engine panel's line before each stop rung's picture is dropped and again
  after the stop, and fails unless the two match. A rung that finished before
  its Stop was painted cannot poison the next rung's baseline, because the
  next read is taken after that rung has settled.

- **The field on a dark phone, decided by looking at it.** Read in a browser at
  393×852 on the dark surface: the bands do not read as flat paper — the warm
  orange-to-brown bloom, its grid hairlines and its diagonal streaks are visible
  through the heading, the search row, the filter pills and the card copy, and
  turning the field off flattens those same bands to a dark brown with only faint
  rules, which is what confirms the field is coming through them. So
  `--rd-field-alpha` and the 90% in `app/ReaderField.css` stay as they are. The
  cost the look named is legibility, not the veil: the muted labels over the
  brightest part of the bloom — the hero's "Usually replies within a day", the
  card eyebrows and the chip rows — are the washed-out ones, and every one of
  them sits inside a band, which is exactly where the zone sweep stops
  compositing. That is the item left open above.

- Two slots run at once, proven: `scripts/workbench-browser.mjs` starts a floyd
  dither on the folder's 900 px sheet, opens the badge while the stage is
  still `aria-busy`, runs a sample, and fails unless the badge still says
  "working" when the sample answers — with one slot the sample's worker call
  would queue behind the picture and the badge would be idle by then.
- The bench's numbers are recorded, not claimed: the Monday `Engine benchmark`
  job (and a manual dispatch) runs both roads and `scripts/bench-record.mjs`
  rewrites the table between `docs/engine.md`'s `<!-- bench:start -->` markers
  — one fixture, 640×480 block 3 blind 2 dither 2: 8.7ms JavaScript, 11.0ms
  Rust, 0.8×, on the runner the job chose.

- The stop is proven in a browser as far as a page can see it:
  `scripts/workbench-browser.mjs` ladders RASTER's dithers until the Stop
  button is painted during a run, presses it from the page's own poll, and
  fails unless the tool says it stopped the run, the desk keeps the undo in its
  Recycle Bin, and the stage is idle again. "Last task" is the last run that
  *finished* — a cancelled run ends with an error and never writes that line —
  which is a rule of `lib/wasm/client.js`, not a thing a page can time: a 900 px
  floyd dither is about 6ms on this runner and the button is painted a frame
  later, so the earlier version of this check read the runs that finished
  honestly and could not tell which one had been stopped.
- `wasm-pack` is pinned the way Binaryen is: `.github/workflows/wasm.yml` takes
  the v0.15.1 tarball from `wasm-bindgen/wasm-pack`, checks its SHA-256
  (`4101010…7af2`, read from the release's asset list) before unpacking, and
  puts the binary on the path. The installer script it replaced fetched
  whatever version was current, so a rebuilt module came from a toolchain
  nobody chose.
- The browser jobs have been read, and what they named is fixed. The 320px
  sweep died on the reading surface's chip — below 48rem the row folds behind
  the HUD's "Aa" toggle, so the chip has no box and Playwright refuses the
  click; the sweep dispatches the click inside the page and fails loudly when
  the chip is missing or the surface did not switch. The `--rail` sweep
  composited backgrounds only down to the audited subtree, so the dark rail's
  own ink was measured as pale on white (1.12:1); the walk now starts at the
  document root. The light surface's hero hover pill inverted to white on
  #f7f7f4 (1.07:1) inside the dark band, and now inverts the other way there.
  The zone sweep measures text whose backdrop is the field itself, and it read
  the dark surface's own ink on a bloom of that field at 1.03–1.31:1.
- The copy rides on the surface's paper: `app/ReaderField.css` gives the
  reading bands, the contact band and the foot 90% of the surface's own
  background, which is at worst 7.2:1 against the dark ink even over a white
  cell, and the field is seen around and through them. Dimming the field was
  the wrong lever and was reverted: its pools accumulate additively, so a
  lower amplitude flattened the colour without moving the brightest cell.
- The case-study reflow is closed, and the a11y audit says so itself: 73
  surfaces across 320–1440px, 2808 rules passed and 13 200% text/reflow checks
  with 0 failing violations. The 320px widths of 542–788px on `/work/*` that
  opened this list are gone.
- The reader hero's links on the dark band are fixed by element, which is what
  the earlier item could not name: the band is the hero's own sticky, its ink
  is the hero's now (`app/ReaderReference.css`), the sepia surface that shared
  the finding is retired, and the hover pill inverts to the band's ink instead
  of the sheet's.
- The feeds the export needs are generated by the build that needs them:
  `build:export` never ran `prebuild`, so `out/feed.xml` and `out/feed.json`
  were missing and `/work`'s subscribe link was dead. It now runs the feed
  script itself.
- The room's Phone button keeps its visible text in its name: `aria-label`
  was "Phone" while the text is "Phone M", so axe read the shortcut as missing
  from the name (serious, every width, on the room and the creator room).
- The reading column's theme chip is measured where it is painted: the light
  sweep landed mid-reveal (six hero lines at 1.5:1, copy at 0.91 opacity) and
  now waits for the reveal's finite animations and the copy's opacity.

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


- **The corrupt-settings check reads both failure modes.** The motion contract
  used to seed a truncated blob (`{"theme":"paper","accent":"min`) — the
  unparseable half. A well-formed blob of the wrong shape
  (`{"theme":42,"accent":7,"motion":"sometimes"}`) is the schema's refusal and
  a different code path, so a desk that survived one and not the other had a
  hole nobody was testing. `scripts/motion-contract.mjs` seeds both, in one
  reload each, and both must leave the glass shell standing.
- **The engine gained the pieces this site's fork already proved.**
  `shycodelix/avante` now carries `crates/avante-engine/src/sens.rs` (the
  cm/360° converter, ported from `packages/avante-engine/src/sensitivity.js`
  and this fork's copy — one home for both), `crates/avante-engine/src/device.rs`
  (the Low/Balanced/High/Ultra profiles and the pure core of this site's
  `device.js`: bucketing, median refresh, P95, nearest rung) and
  `crates/avante-cli`, a native `avante` binary with `caps`, `sens`, `device`
  and `sector` commands whose JSON is the contract an LLM reads. The SDK
  mirrors it as `@avante/ai-cli` with `validateArgs`, and
  `scripts/test-ai-cli.mjs` holds the SDK's registry to `docs/CLI.md` so the
  two halves cannot drift. No dependency was added; the profiles never scale
  resolution below native, in either repo.
- **The street-traffic heading test reads a direction, not a length.** The
  fleet's new case asserted a matrix column of length 1, but the fitted body
  carries the model's own scale (0.95 — a 2 m box fitted to a 1.9 m car), so a
  correct car failed on its fit. `scripts/test-openworld.mjs` normalises the
  column and asserts the nose runs along +Z at yaw 0 and −Z at yaw π; the
  parked car's position check is unchanged. This was the single red in `npm
  test` on the merge commit, and it took the whole build job with it.
- **The corrupt-settings check now covers the third shape.** Truncated JSON,
  valid JSON of the wrong types, and now valid JSON that is not an object at
  all (`[]`) — a schema that reads keys off an array throws on the first
  property, and that throw at mount is the route's error page. Each seeds one
  reload and each must leave the glass shell standing.
- **The upstream CLI grew the two look commands.** `shycodelix/avante`'s
  `avante` binary now answers `yaw` (the yaw table, or one row) and `look`
  (the engine's gain and the cm/360° behind it), mirrored in `@avante/ai-cli`
  and documented in `docs/CLI.md`; the site's converter and the engine's
  camera now read one table instead of two.
- **The reader headings read the wrong token family.** `app/shy.css` painted
  `.rd-sec h2` with the global `--ink` and eyebrows with `--ink-faint`, which
  are `tokens.css`'s dark-surface semantics (`--n-50` off-white) and never flip
  with `data-rd-theme` — on the light surface that is off-white ink on white
  paper (1.09:1 on Experience/About, the rail tabs share the pattern). Both now
  read the reader tokens (`--rd-text`, `--rd-ink-soft`), which each section
  already re-scopes for its own surface (the lab, the dark wall, the orange
  band), so one rule is right on every surface instead of right on one.
- **The MOVE stick's name now starts with its visible word.** Axe's
  `label-content-name-mismatch` fired once per walked-room surface: the button
  shows `MOVE`, but its `aria-label` began "Movement stick…", and a
  voice-control user saying "MOVE" needs the word itself in the name. The label
  now opens `MOVE stick — …`.
- **Still open from the `6ae7073` contrast run:** the rail-tab links, the
  achievement/case-index links (off-white and mint on white in light), the
  `.rd-proof-note` muted lines and the hero buttons measured mid-entrance at
  `op=0.12`. The first three are the same token-family question in
  `ReaderRail.css`/the ach rules; the last is the sweep reading elements
  mid-animation. The zone sweeps (dark/light/393) were 0-below-AA on
  `41423eb`; this audit is the stricter all-text sweep.
- **The fork took upstream's `device.rs` and `sens.rs` finite checks.** The
  vendored crate now exports the same Low/Balanced/High/Ultra table the CLI
  and the typed bindings answer, and its converter refuses NaN/infinity like
  upstream instead of letting `> 0.0` comparisons wave them through (NaN fails
  every comparison, but the old form also let `inf` sens through to `inf cm`).

- **The rest of the `shy.css` token family, moved in one pass.** Achievement
  and case-index links read `--rd-text` now (was the dark-surface `--ink`),
  rail tabs read `--rd-ink-soft`/`--rd-text` (was `--ink-dim`/`--ink`), proof
  notes read `--rd-ink-soft` (was `--ink-faint`), and the ach/case-index hover
  is `--rd-accent-ink` instead of the mint `--signal`, which measured 1.39:1 on
  white in light — a hover nobody can read is not a hover state. The rebuild
  commit `df5bd57` landed on top of the previous pass, so the artifact digest
  is current again; Vercel rate-limited that deploy (24 h), host unaffected.

- **The contrast sweep is down to three classes, all named.** Status/proof
  copy read `--ink-dim` (a dark-surface mix, ~150 grey on white in light) —
  now `--rd-ink-soft`; proof tiles scope their own soft ink because
  `--paper-raised` is the dark token on every surface, so the page's light
  soft ink was dark grey on a near-black tile; and the audit's hover probe now
  settles 600 ms and skips still-transitioning elements (`op=0.12` entrance
  frames were being measured as colours). The walked-room prompt search runs
  14 passes after losing the desk at 8 on a cold runner.

- **Reader contrast is green end to end.** The `e326479`/`3737735` runs read
  0 below AA on dark and light (743 elements, incl. the prefers-contrast
  sweep) after the token-family moves. What's left of that job is the desk
  sweep: Finder column heads read `--ink-faint`, a 38% mix that lands at
  2.75:1 on the dark `--paper-raised` tile — now `--ink-dim`, the same 62%
  mix the desk's own contrast gate already measures. And the workbench's
  prompt wait now waits for *attached*, not *visible*: the walk stops the
  moment the prompt appears mid-fade, and `visible` timed out over a prompt
  that was already clickable.

- **The door back exists again, and the link hover inverts properly.** The
  re-shelled desk kept `.room-back` styles but dropped the element, so the
  room → desk flow had no way back; `DesktopShell` renders it again under
  `?from=room`. And `.rd-link:hover` in `shy.css` painted the text mint while
  `v2-reader.css` painted the pill ink — mint on the light pill measured
  1.24:1 at 320px dark. The mint now only colours the border; the text follows
  the inversion (paper on ink) it was always meant to.

- **The door back exists again, and the link hover inverts properly.** The
  re-shelled desk kept `.room-back` styles but dropped the element, so the
  room → desk flow had no way back; `DesktopShell` renders it again under
  `?from=room`. And `.rd-link:hover` in `shy.css` painted the text mint while
  `v2-reader.css` painted the pill ink — mint on the light pill measured
  1.24:1 at 320px dark. The mint now only colours the border; the text follows
  the inversion (paper on ink) it was always meant to.

- **The bot's answers come from the site's own lanes, and the host's env
  reaches them.** The worker adapter handed `/api/chat` and `/api/shell` an
  environment with no variables on a Node host, so no key ever reached a lane
  and the bot answered from the on-record facts no matter what was
  configured; `resolveEnv` now falls back to `process.env` there, and the
  chat pool's OpenAI lane honours `OPENAI_BASE_URL`. The webhook asks the
  multi-lane router first and renders the lane that answered; a persona
  fallback or zero hops is never presented as a model answer. Pasted text
  that Telegram split across updates coalesces inside the engine's 750 ms
  window before it is answered. What is still true: the desk's TELEGRAM rail
  row stays declared until the bridge's sessions persist server-side — the
  per-instance in-memory state a read endpoint would expose does not survive
  a cold start, and an endpoint that lies about sessions is worse than a row
  that says it is the desk's own.

- **The terminal contract is one surface.** `components/Terminal.js` rides the
  legacy pixel-OS shell (`Desktop.js`), which nothing imports since the desk
  re-shell; the live terminal is `components/desktop/Apps.js`, which already
  carries the picker, the profile pill, the structured-answer rendering and
  the axe-clean pill names. Parity with a dead shell is not a job; if the
  pixel OS ever returns, it returns through the desk's terminal.
- **The lane table is balance-gated, and the brief's lanes are all real.**
  Every model id the master-control brief names was verified against
  OpenRouter's live catalogue (474 lanes): the $0 free tier is now
  `recursive/flint-v1.1:free`, `nvidia/nemotron-3-ultra-550b-a55b:free`,
  `google/gemma-4-31b-it:free`, `nvidia/nemotron-3.5-super-vl:free`,
  `nvidia/nemotron-3.5-lightning:free`, `openrouter/free` plus the four
  classics, and the paid tier is `z-ai/glm-5.3-flash`,
  `minimax/minimax-m3.1-flash`, `deepseek/deepseek-v4.1-flash-1017` beside
  the existing glm-5.4 / ergo / kimi-pro lanes. The paid tier answers only
  when `AVANTE_PAID_LANES_ENABLED=true` and `GET
  openrouter.ai/api/v1/key` reports `limit_remaining` above
  `AVANTE_MIN_CREDIT_RESERVE_USD` (default `0.25`), cached 60 s per key; a
  402/403 from a paid lane drops the tier for the rest of that request. A
  missing key, a null cap, a failed check and the switch being off all read
  as locked — no spend is the default. `lib/llm/router.js`, asserted by
  `scripts/test-llm.mjs`.
- **The bot answers `/ava`, `/sync` and `/skills`.** `/ava` is one alias
  table (`TELEGRAM_COMMAND_ALIASES`, mirrored in
  `crates/avante-engine/src/telegram.rs`) that resolves to `/buffy` — the
  manager's own name in the chat is not a second surface. `/sync` reads the
  sync matrix (every wired repo, its role, the upstream-first push order,
  never a force); `/skills` reads the Freemilk-style intent → skill router
  and names the route a given prompt would auto-load. The command table,
  the vendored `packages/avante-engine/src/agent.js` mirror and both pinned
  test suites moved together; upstream's `AVA_MEMORY.md` and
  `ROADMAP_LEDGER.md` now carry the shared brain the consumers read.