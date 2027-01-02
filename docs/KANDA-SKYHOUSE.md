# Kanda Afterlight · Kanda Skyhouse

**Kanda Afterlight** is the browser game; **Kanda Skyhouse** is its first
playable interior. Open it from [Shy Play](https://shycodelix.vercel.app/play/), the desktop Library, or `/penthouse/`.
The browser build opens borderless and links back to Play. Kanda Skyhouse and Room 03 share the same game route.
The former Avante link (`?app=aow`) starts in the foyer. The old Room 07 links (`/room/`, `?app=room07`, `?app=openworld` and
`#openworld`) still start in the renamed Room 03 studio.
The old district and street sandbox have no game launchers.

From the foyer, walk north to the studio door on the east wall, open it,
then walk east to the shelf. Enter Room 03 to read a book, turn a cartridge
or play a CRT game. Returning resumes the same indoor position.

## Interior and actions

- Elevator foyer: lift to the tower lobby and first street, whole-home dusk/sunrise controls and entry bench.
- Kitchen/bar: slatted island, stools, dining furniture and a working in-world espresso prop.
- Panorama lounge: TV, radio that plays original synthesized notes, movable ball, and skyline.
- Primary suite: bed, bedside lamp and opening wardrobe.
  The authored suite is one unlit mesh, so `bedside-light.js` adds each lamp to its vertex
  colours when a switch changes or the model arrives. Off restores the authored values exactly.
  The marble side tables and books are baked with the room and do not respond yet.
- Spa bath: shower activation and glass, vanity, and bath fixtures.
- Room 03 studio: a lived-in work room with a lamp-lit desk, a window over a fictional Seoul riverside, the on-air desk and the preserved book, cartridge, and arcade experience at the media shelf.
- Every room boundary and player movement runs through Avante Engine’s public
  JavaScript room solver at fixed 60Hz. The published engine has no Rust room solver
  yet; the renderer is Three.js, not a replacement physics engine.

The deck glimpsed from the glass remains scenery. The lift
is the only way out, to the first street below. In-world controls are simulations; going on air is not a real livestream.
Content is not a replication of a Rockstar property or its art.

## Controls

- WASD/arrows or the fixed left stick to walk (touch: a second finger looks around); Shift to jog.
- Drag the scene or use Q/R to turn. E or the onscreen Use button operates the nearest fixture.
- V cycles Chase, Eye, and Portrait. Portrait lets you inspect the character without moving.
- Select “Enter Room 03” in the studio and use “Return to penthouse” to go back.

## Assets and verification

- The character is the existing Grab3D clothed male `/assets/open-world/characters/q-toonshooter-runner-casual-male.glb` in the checked-in Open World manifest (CC0 1.0, skin and real walk/run animation clips). [Original source](https://grab3d.com/models/characters/man-in-t-shirt/).
- The interior structure, furnishing mesh designs, skyline and effects are new original geometry; no third-party game textures, models or audio are imported.
- Run `node scripts/verify-3d-assets.mjs` and `node --test scripts/test-penthouse.mjs scripts/test-room07*.mjs scripts/test-sandbox.mjs`.
- Verify the actual rendered rig, movement, controls and layouts at desktop and phone sizes with `node scripts/penthouse-browser.mjs https://<preview>`. A missing model is reported; it is not silently replaced with a box.
- Shader/WebGL-unavailable hosts retain the real simulation and a floor-plan view rather than claiming to render 3D.
  If the browser restores WebGL, 3D returns without resetting the room.

### Interior rendering and movement

The paired ink landscapes, marble, oak grain, limewash, cloth and woven runner are original 128 × 128
procedural maps in `lib/penthouse/surfaces.js`. The upholstery uses the
rounded box geometry bundled with Three.js. The lounge window light is
a stylized projection that fades with the blind travel. Contact shadows
follow the simulated support under each prop. No external media is required.

The chase view samples the same sculpt at a lower resolution. Its body
uses the MIT-licensed meshoptimizer simplifier bundled with Three.js.
It reuses the rig's vertex attributes with a smaller triangle index. When
WebAssembly is unavailable, the full body remains usable. Portrait mode
restores the full body and creates the close-up sculpt on first use. The knit collar covers the cut at the original
shirt. While walking, the rig turns toward actual travel and scales its
animation to the distance covered. Walking builds to full speed over eight
fixed steps. Carrying reduces speed by 16%. Releasing the controls stops
movement immediately. A loose item checks both horizontal axes against
solid obstacles before the engine resolves gravity and support.

## Living in the apartment

The Library launcher and `/penthouse/` use the same scene and room step.
The old `/room/` route selects `?room=studio`. This starts near the shelf.

- Walk to the west end of the kitchen. Press E at the fridge and G to take
  the tray. Close the fridge, move to the adjacent microwave, open it, put
  the meal in and start it. Eight seconds **of simulation time** after the
  hatch shuts, the chime sounds and the display reads READY. Take the
  steaming tray and close the oven. G at the open fridge stores the meal.
  Leave it on the shelf for eight simulation seconds to chill it for another
  cycle. Opening an appliance brings it into view. Walk, turn or change
  view to release the camera. Jog overrides the slower pace in the aisle.
  Switching desktop windows or visiting Room 03 pauses the apartment,
  including its radio.
- G grabs the tray, journal, ceramic mug, studio camera or foyer valet key. G places the held prop on a
  free nearby surface, or drops it under gravity. The on-screen controls
  show the same actions. Jog toggles faster touch movement.
- The drawers, island cabinets, kitchen tap and espresso machine are separate
  stations. In the lounge the remote works from the sofa. Lower the blinds by
  the north glass. Both lamps have switches and the left light can be used
  from bed. The quilt unfolds when you lie down. E gets up. The wardrobe slides along the wall.
- The bathroom has running water, a shower pan and glass, and a flushing
  toilet. The studio desk switches the monitors and mic indicator on air.
  Audio is locally synthesized with Web Audio after a user gesture.
- Carry the studio camera and press P or tap Take photo to capture the current 3D view
  without interface overlays. Switch to Eye to frame a first-person shot. Save photo downloads a
  PNG to your device; nothing is uploaded. The shutter is unavailable in floor-plan mode.
- Walk to the studio PC and press E or tap Use Studio PC. Your character walks to the chair and sits, then the PC launches the 12 existing Shy games in a separate keyboard scope. Back to penthouse closes the PC and leaves you in the chair: G opens it again, E or a fresh push to walk stands you up exactly where you were. With something in hand, or on the floor plan, the PC opens at once.
- Room 03 is one baked mesh plus a chair, rebuilt with `node scripts/asset-authoring/room03.mjs` (`--check` compares it with the source). No Blender, no outside art. Until it loads, or if it fails, plain furniture stands in. `scripts/kanda-room03-browser.mjs` plays the whole evening three times.
- In Portrait, drag or hold Q/R to orbit. The playable character uses the
  existing CC0 mesh below the collar, skeleton, and locomotion clips.
  `portrait.js` builds an original head, eyes, hair, hoop and collar in
  geometry. It binds to the Head joint. The seat and reclining poses are
  procedural. The game loads no photos as textures.

### Portrait references

Only existing Shy photos were used for visual study. The files are not
redistributed as game assets or relicensed. The current fringe and nose ring
follow [main.jpg](/photos/main.jpg). The About portraits and portfolio
provide additional views in [Lionne](/photos/web/lionne-img_4795.jpg),
[Abaddon](/photos/web/abaddon-4t1a0694.jpg), and
[BOOM](/photos/web/boom-bme01139.jpg) and a
[standing reference](/photos/web/boom-bme01127.jpg). Those shoots show
older hairstyles. The side profile, back of the newer hair, and parts of
the silhouette obscured by clothing are estimates. The result is a stylized
game likeness. It is not a scan.

### Reproduction

After building the export and serving it at the origin in `BASE`, run

```sh
node --test scripts/test-penthouse.mjs
node scripts/skyhouse-play.mjs "$BASE" /tmp/skyhouse
node scripts/skyhouse-portrait.mjs "$BASE" /tmp/portrait
node scripts/penthouse-browser.mjs "$BASE"
node scripts/workbench-browser.mjs "$BASE"
```

The scripts use Chromium with software WebGL. They produce test evidence
for desktop and emulated touch input. Real phone GPU performance and audio
output require separate device checks.

See [the Skyhouse 3D pipeline](SKYHOUSE-3D-PIPELINE.md#review-a-visual-change-on-the-hosted-build) for before/after capture and the hosted release checklist. The pipeline also documents the original CAD skyline, offline checks and candidate authoring tools.

## Afterlight swarm pass (R-148, 2026-12-19)

- **Physics:** `packages/avante-engine/src/room.js` adds exported `resolveBodyContacts()` and calls it after the body step. Loose props now exchange mass-weighted horizontal and vertical impulses with restitution and sleeping bodies wake on contact. `scripts/test-room-step.mjs` failed 4/4 against the old solver and passes 4/4 now, covering unequal-mass exchange, momentum direction, wake/sleep and a fast-check property that a contact never pushes two bodies closer together.
- **Graphics:** `lib/penthouse/scene.js` adds a dusk sky dome with stars and moon glow, a PMREM `RoomEnvironment` map at low intensity, Standard materials only on hero surfaces (`stone`, `warm`, `metal`, `pane`, `black`, `brass`, `rail`), tuned fog, exposure and lights, and larger rooftop neon signage on the existing skyline towers. Large plaster and ceiling surfaces stay Lambert so the software-WebGL cost stays bounded.
- **Free assets:** `lib/penthouse/world-dressing.js` builds a rooftop terrace in front of the panorama glass with original palms, planters, neon blades, string bulbs, low-poly lamps and barriers, and a quay road below. PolyHaven CC0 1k bundles `street_lamp_01`, `WetFloorSign_01` and `concrete_road_barrier` are kept whole with licences and provenance under `public/assets/kanda/polyhaven/` and listed in `public/assets/kanda/manifest.json`. The wet floor sign is loaded on the terrace; the 30k/60k lamp and barrier scans stay absorbed but out of the mobile frame budget. The existing CC0 `ToyCar.glb` from the Open World ledger is parked on the terrace, so no vehicle file is duplicated. No paid assets and no vendor edits.
- **Lounge planter (PR #59 adopted, not merged):** Hosanna's pre-existing candidate at https://github.com/shycodelix/shycodelix-site/pull/59 head `c97da68f182a516a291ab7f36d133f3636f1245f` (CI run 50496334120 passed) is adopted in this commit. The tall `lounge-plant` gets one opaque vertex-coloured canopy mesh from original geometry in `lib/penthouse/foliage.js`: bent leaf blades, subtle ribs, a tapered branching stalk and a dark soil inset. The pot base, footprint and existing collision stay unchanged; the compact foyer and studio plants keep their old geometry. Per-prop meshes drop from 10 to 4 before scene batching; nominal triangles drop from 1,320 to 1,104. The PR itself was not merged or force-pushed. The focused test failed before the change (`0 !== 1` opaque foliage batches) and passes 5/5 after; site `npm test` is 833 tests (832 pass, 1 skipped), and typecheck, `check:motion` and `build:export` pass.
- **Frame rate (consistent before/after: both heads built as static exports on the same machine and measured with the same headless Chromium software WebGL harness, same 4 s sample, dpr 1, viewports 390×844 and 1440×900):** before (site `1a6b53f4`) measured **7.1 fps at 390** (29 frames/4.10 s, avg 141.37 ms, p95 183.3 ms, calls 71, 62,533 triangles, shading `textured`) and **2.6 fps at 1440** (11 frames/4.17 s, avg 378.77 ms, p95 450 ms, calls 137, 65,801 triangles, shading `detailed`), zero page errors. After (this commit, the pass plus the adopted planter) measured **5.0 fps at 390** (20 frames/4.02 s, avg 200.82 ms, p95 233.3 ms, calls 96, 80,279 triangles, shading `textured`) and **1.9 fps at 1440** (8 frames/4.13 s, avg 516.64 ms, p95 566.6 ms, calls 165, 83,583 triangles, shading `detailed`), zero page errors. Both runs use `scripts/kanda-bench.mjs` and the same Chromium; `canvas.dataset.floorShading` and the native dpr path are unchanged, and the benchmark viewport uses deviceScaleFactor 1. This is a visual pass with **no speedup claim**; the software rasterizer pays for the added PBR/sky work, and real phone GPU performance was not measured. Earlier live-origin vs local-export numbers are superseded by this consistent pair.
- **Invariants touched:** body–body separation never increases after a contact resolve and momentum stays mass-weighted (proved in `scripts/test-room-step.mjs`); the tall planter keeps one opaque canopy mesh, finite vertices, the original footprint and envelope, and compact planters stay unchanged (proved in `scripts/test-skyhouse-props.mjs`); no reduced motion (`check:motion` clean); native dpr and floor shading modes unchanged (`resize()` keeps dpr, `canvas.dataset.floorShading`); the room renders with zero page errors in the bench run.
- **Kanda raise (R-154, 2026-12-20):** the lounge planter is now captured in-frame at 1440 and 390 (`qa/kanda-lounge-planter-{1440,390}.png`, `data-zone="lounge"`, zero page errors) and reads as one opaque broadleaf canopy with gloss and no gaps. Material response rises with clearcoat `MeshPhysicalMaterial` on the wet quay road, terrace deck, glass balustrade and wet-floor puddles; environment intensity is 0.42 with higher metal/brass/glass `envMapIntensity`, and a warm terrace rim light balances the sunset. The sky shader now carries procedural cloud bands, horizon city glow and a wider moon halo; fog is rebalanced (`0x3d2848`, density 0.0145). A batched exterior contact-shadow texture covers planters, palm trunks and every placed model. Nine whole CC0 Open World assets are reused from their existing absorb-ledger rows (`vehicle-city-car`, `vehicle-sedan`, `vehicle-box`, `vehicle-ambulance`, `hydrant.glb`, `bench-plaza.glb`, `mailbox.glb`, `vending.glb`, `dumpster.glb`) through `lib/penthouse/kanda-assets.js`; `public/assets/kanda/manifest.json` links each row to its ledger name and no file is duplicated or edited. `scripts/test-kanda-dressing.mjs` proves the whole-file, CC0 and ledger mappings plus the render changes (10/10 after; the contract assertions fail on the prior source).
- **Kanda R-154 frame rate (same machine, same static-export harness, headless software WebGL, 4.4 s rAF sample, dpr 1, 390×844 and 1440×900):** before site `5f969f65` measured **3.2 fps at 390** (13 frames/4.03 s, avg 310.24 ms, p95 366.6 ms, calls 96, 80,279 triangles) and **1.2 fps at 1440** (5 frames/4.02 s, avg 803.3 ms, p95 866.7 ms, calls 165, 83,583 triangles). After this raise measured **2.0 fps at 390** (9 frames/4.4 s, avg 488.88 ms, p95 533.3 ms, calls 158, 194,389 triangles) and **0.9 fps at 1440** (4 frames/4.4 s, avg 1099.95 ms, p95 1249.9 ms, calls 262, 225,711 triangles). Both numbers went down because nine whole glTF models add triangles and draws; **speed is not the target of this pass**, and real phone GPU performance was not measured. Motion stays on, native dpr is unchanged, and the bench runs report zero page errors. Invariants touched: every reused asset remains whole, CC0 and matched to the absorb ledger (proved 10/10 by `test-kanda-dressing.mjs`); planter capture remains in the lounge with zero errors; no reduced-motion downgrade (`check:motion`).

## Lift, lobby and first street · R-465

Walk to the lift in the foyer with empty hands and call it. Skyhouse pauses
behind it. The lift rides down to the lobby of the Central Tower, and the glass
door opens onto the block around it. Ask the guide in the lobby for the way to
each side of the block. Ride back up from the lift, or use **Return to Skyhouse**
or Escape at any time. Either way you return to the same spot and view.

- Layout, doors, collision and the way home come from the engine's
  `seoul-first-block.js`, on this site's own 60 Hz room step. The copied engine
  files differ from the engine by one import path, and a test pins them.
- `lib/penthouse/street-scene.js` draws that layout with light baked into vertex
  colours. Everything in it is original geometry and lettering.
- Only the tower is open. Every shop has a closed shutter and a notice, and no
  prompt. Shops open in R-466.
- Without WebGL the street map and all controls still work.
- Not here yet: people, traffic, sound, weather and saving your place on the
  street. Leaving the street always returns you home.

## Lantern Lane · R-167

Choose **Rain walk** from the foyer with empty hands. Skyhouse pauses and
keeps its room and exact return point. This is one optional, bounded walk inside Kanda, with no new launcher.
Walk forward using W or the pad. Drag to look, or use Q/R. At the blue
machine, press E for yuzu or 2 for tea, or tap a drink. After the can reaches
the tray, use E or the action buttons to collect, inspect and open it. A visit
contains one can. Return to Skyhouse or press Escape to leave.

- Avante [R-167](https://github.com/shycodelix/avante/pull/22) at
  `8570bafb0a85e801067abb16cdb57e6de754dd27` supplies the two verbatim modules
  `room-session.js` and `rain-block.js`. The host's current 60 Hz room step and
  embedded asset pool remain unchanged.
- Original Three geometry, procedural lettering, can wraps, wet road maps,
  lamp shading, puddles, rain, Web Audio synthesis and the shopkeeper's
  one-line written greeting. No imported voices, music or reference media.
- The single optional model is the existing CC0 `bench-plaza.glb` in
  `public/assets/open-world/props`, credited to Grab3D in Avante's absorb
  ledger. The loader checks the 964,980 bytes and ledger SHA-256 before
  parsing. The authored footprint and a simple seat remain if the model fails.
- Run `node scripts/rain-block-browser.mjs http://127.0.0.1:3617 captures` against
  a served export. The test uses desktop keys and emulated touch. It turns to
  the bench, times GLB parse and image decode separately from WebGL upload
  submissions, checks actual resource deletion, forces a failed request,
  and holds three real image decodes across exit and reopen. GPU queries
  require EXT_disjoint_timer_query_webgl2. Null means unavailable. A load
  start budget never guarantees a frame deadline or limits decode time.

### Retro character (R478, default since R-477)

The PS2-era head is the default since R-477: at the same cameras it keeps the face, piercing and chain, reads closer to the baked rooms, and Portrait view draws 95,004 triangles instead of 161,604 at 1440 and 87,076 instead of 152,848 at 390. Open `/penthouse/?avatar=original` for the denser head. It has lower-density authored face/collar geometry, broad dark fringe clumps over a continuous scalp backing, restrained vertex color and matte hair, retaining the original eye shape, fuller lips, nose hoop and silhouette. No portrait texture or new network dependency is added. This uses the same CC0 body, skeleton/weights, 1.79 m layout height and animation/physics/camera code. Removing the query parameter restores the default on reload. The comparison script captures original and retro at matched browser dimensions (1440×900 and 390×844), with identical camera path and initial state, and reports scene geometry/request counts. The visual pilot is not a claim of physical-device FPS or a photographic scan.

**Collar, neck and chain (R482, second pass).** `lib/penthouse/collar.js` owns everything between the shirt and the jaw, and replaces the collar described in the next paragraph. The shirt is cut at its own neckline: faces that touch the cloth stay, and their neck-side corners are drawn down to that line. A ribbed crew band and a thin chain lie on a table of the shirt surface, measured from the licensed mesh by `node scripts/lib/neckline.mjs`. Band and chain take the bone weights of the cloth under them. The neck starts with the shirt and ends with the head, so it bends when the head moves instead of swinging out of the collar. All of it is original geometry in one extra skinned mesh with vertex colour: no texture, asset or dependency was added. The default chase head uses the closed hair backing as well, so the scalp no longer shows at the nape or crown. Known small marks: an orange fleck on the back of the shirt is in the source texture, and a few pixels of it can show on the shoulder crest in close-up.

First pass: R482 retains only the original outer shoulder faces crossing the collar cut to close the notch in both portrait profiles. The head cut, torso vertex attributes, skeleton, body height and camera/interaction routes remain intact. The real-GLB geometry regression probes the shoulders and exposed front neck in both LODs and both styles and checks source-face provenance. Added crossing faces must have all three bind-space vertices outside the central neck (60 mm in absolute X); the earlier wider criterion kept dark original-body faces that protruded above the collar in actual front-view captures. On an avatar source change, Workbench builds one matching before export from the first-parent avatar source and the same remaining checkout. It runs both local exports sequentially in a single SwiftShader Chromium process, alternating before/after order across dimensions and profiles. The fixed chase and front portrait measurements consume consecutive opt-in events emitted after real game render submissions: eight warm-up renders followed by 20 render-to-render intervals (150-second deadline), with checks for a connected, visible scene, an actually attached and visible avatar, loaded dressing, intact WebGL context, idle engine state (not moving/running/resting), actual mode/pose and contiguous serials. The actual owning HUD must be ready, avatar-ready and idle before and after the sample; transient HUD mismatches during confirmed valid engine draws are counted and logged rather than mistaken for simulation changes. Invalid render state rejects with individual field values. Both before and after exports use the same instrumentation. This avoids estimating drawing progress from a separate RAF loop or React HUD counters. They report nearest-rank p50/p95/max, backing size/DPR, actual draw calls, triangles and asset requests; captures are taken outside the measurement. These bounded software-rendered submission intervals show the measured workload, not GPU-present timing, a physical-device FPS guarantee or speed target.


## Lounge satin-oak floor (R-165)

The lounge floor only uses three independent CC0 Poly Haven `wood_floor` maps
(1k albedo, OpenGL normal, roughness). Source data and attribution are in
`public/assets/kanda/floor/PROVENANCE.md`, `public/assets/kanda/manifest.json`
(`floor`), and the offline-authored source file
`assets/source/kanda-lounge-floor.blend`. `lib/penthouse/lounge-floor.js` sets
the 1.7 m tile and `lib/penthouse/scene.js` applies it only to the lounge room;
the 390-width mobile Lambert fallback gets the same albedo. Bedroom floor,
floor y, room bounds, coffee-table collision box, lighting, camera and viewport
are unchanged. Blender is not used at runtime and no dependency was added.
Captures and the before/after texture, drawcall and software-WebGL timing
reading are in `qa/r165/README.md`.
