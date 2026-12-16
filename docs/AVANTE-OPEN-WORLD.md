# Avante Open World

The `/os` surface is the shy district, walked in first person on Avante Engine.
It is one raycaster at 320×200 upscaled nearest-neighbour, so it runs on a phone
without a 3D dependency, and it is lit and dressed like a modern open world.

## Addresses

| Address | What you get |
| --- | --- |
| `/os` | The flat creator room: desk, monitor, chat rail, aim trainer. |
| `/os?mode=room` | The walked district. The original address, unchanged. |
| `/os?mode=world` | The same walk, under the name it answers to now. |
| `/os?mode=open-world` | The same walk again. Old links never break. |

## Controls

| Key | Action |
| --- | --- |
| `W A S D` / arrows | Walk (throttle and steer in the coupe) |
| mouse | Look (pointer lock), or drag on a phone |
| `E` | Use what is in front of you; advance dialogue; get out of the car |
| `Space` | Jump on foot, handbrake in the car |
| `C` | Crouch |
| `F` | Swap protagonist (SHY ↔ CREW) |
| `Q` / `Tab` | Quick-action wheel; `1`–`5` picks |
| Mouse | Pointer lock is taken on the transparent 2D canvas, so it works over the WebGL view too |
| `V` | Camera: chase, hood, bumper (in the car) |
| `H` | Horn |
| `L` | Headlights |
| `R` | Next radio station |
| `G` | Photo mode (the sim holds still) |
| `P` / `Esc` | Pause menu |
| `Esc` (in a menu) | Settings → pause menu, in that order |

Touch controls appear on a coarse pointer **or at `max-width: 64rem` (1024px)**, so a
landscape tablet cannot end up with no keyboard and no sticks.

On a touch device the two sticks, **Use**, **Jump**, **Crouch**, **Cam**,
**Persona** and **Pause** are always on, and the pause menu's *Force touch
controls* setting turns them on for a desktop too.

## The pause menu and its settings window

`P` or `Esc` opens the pause menu: resume, photo mode, fast travel (penthouse,
coastal boulevard, neon block, stunt ramp), the world's status (district, street,
vehicle, top speed, drift score, look, engine backend, frame rate) and **Settings**.

Settings opens as a window inside the pause menu, with four tabs:

- **Graphics & Low-Poly** — Modern vs **PSX low-poly**, three presets, quality
  tier, wet reflections, horizon fog, bloom, frame cap.
- **Camera & Controls** — chase/hood/bumper, look sensitivity, head bob, force
  touch controls.
- **Audio & Radio** — sound, volume, station.
- **Avante Engine** — automatic quality (the governor may only demote), backend
  and artifact readout, HUD, radar, reset to defaults.

Every setting applies immediately, is written through the zod schema in
`lib/openworld/settings.js` to `shycodelix.openworld.settings.v1`, and a
malformed stored value falls back per field rather than losing the object.
Escape is layered through `components/escStack.js`: settings close first, then
the menu, and the world only resumes when the menu is gone.

## The world

- **Two protagonists** — SHY (lead, low camera) and CREW · SHYBOT (taller,
  faster, green HUD accent), each with its own remembered position and spawn
  line.
- **The coupe** — the Rust vehicle model owns the gearbox; the room integrates
  its speed into floor metres. Handbrake slides score drift, which pays out in
  hype when the car straightens. The ramp on the north end of the boulevard
  launches the camera if you hit it with speed.
- **Hype / heat** — five stars, persisted, raised by using props, driving,
  drifting and using the boost tool. Reading a prop pauses the decay: attention
  is not exploration.
- **Radio** — three procedural stations; the step and blip pitch follow the one
  that is on.
- **Kiosks** — the street kiosk, the arcade and the sign launch
  `AVANTE_ARENA.EXE`, `WANGAN.EXE` and `LANE_CLASH.EXE` in the desktop.
- **Photo / reel mode** — frames the district, freezes the sim without hiding the
  HUD, and toggles a 16:9 frame or a 9:16 reel crop with one button.

## Side activities

Three rotating objectives, persisted in `shycodelix.openworld.missions.v1`:

| Activity | Target | Progress counts |
| --- | --- | --- |
| Drift | 300 points in one slide | the best scored slide (handbrake + speed) |
| Top speed | 120 km/h | the session's highest speed |
| Air | 3 ramp launches | launches since the activity became active |

Completing one pays +12 hype, says so on the HUD note, and advances to the next.
The logic is pure (`lib/openworld/missions.js`) and covered by tests; the pause
menu's *Activity* row and the HUD's side-activity card read the same state.

## Camera

The chase camera is a spring arm: in the coupe it lerps toward the car and snaps
on foot, so a turn reads as weight rather than a pivot. `prefers-reduced-motion`
gets the rigid camera, because the lag is the effect and the effect is decoration.


## Mouse sensitivity, in centimetres

The engine converts sensitivity the only way that transfers: by the distance a
hand travels for one full turn.

```
cm/360° = (360 × 2.54) / (DPI × sensitivity × yaw)
in/360° = cm/360° / 2.54
eDPI    = DPI × sensitivity
target  = source × (sourceYaw / targetYaw) × (sourceDPI / targetDPI)
```

`yaw` is degrees of camera rotation per mouse count. `packages/avante-engine/src/sensitivity.js`
holds the catalogue (VALORANT, CS2, Apex, Farlight 84, Roblox, PUBG, Overwatch 2,
Marvel Rivals, Fortnite, CoD/Warzone, Rainbow Six, Deadlock, Tarkov, Rust and
Avante itself) and `crates/avante-engine/src/sens.rs` mirrors the same maths with
its own tests. Every shipped preset is one feel at 1600 DPI, 21.38 cm/360°:

| Game | Preset | eDPI |
| --- | --- | --- |
| VALORANT `[VAL]` | `0.382` | `611.2` |
| CS2 / Apex / Farlight | `1.2145892` | `1943.34` |
| Roblox | `0.094` | `150.4` |
| PUBG | `39` | `62400` |

Where it is used:

- **`TOOLS/SENS_CONVERTER.EXE`** — swap games, change either DPI, copy a value,
  read the whole matrix at once, and **Apply to Avante Open World & Arena**,
  which writes the world's own settings and announces it (`avante:sens`) so an
  already-open world picks it up on the next frame.
- **Pause → Camera & Controls** — DPI, sensitivity profile, the number in that
  game's units, the cm/360° and eDPI it implies, and the four calibrated presets.
- **The world's mouse look** — `lookGain()` turns the profile into a camera
  multiplier where 1.0 is the reference feel, so moving your VALORANT number
  across moves your head the same distance per count. Clamped to 0.2–4×.

## Adaptive 60–240+ FPS

`packages/avante-engine/src/device.js` profiles the device and then keeps it honest.

- **Profiling** (`measureRefresh`, `profileFor`) samples 26 animation frames after
  mount, buckets the median to a real refresh rate (60/75/90/120/144/165/240/360)
  and combines it with `hardwareConcurrency`, `deviceMemory`, DPR, mobile form
  factor and reduced-motion to land on `potato`, `performance`, `balanced`, `high`
  or `ultra`. No signal is required; a browser that answers nothing is a 60 Hz
  desktop.
- **Governing** (`createAdaptiveGovernor`) watches P95 frame time in two-second
  windows. Two over-budget windows step the render scale down one rung
  (1.35 → 1.15 → 1 → 0.85 → 0.75 → 0.6); three windows with real headroom step it
  back up. A single hitch is not a verdict.
- **Pacing** — the simulation keeps its fixed 20 Hz clock (12 under reduced
  motion); WebGL renders every animation frame. `Target FPS: Auto` follows the
  measured display, and `120`/`144`/`240` set an explicit ceiling without
  speeding up the sim.
- **Where to see it** — Pause → Avante Engine shows the detected device, display
  refresh, render scale and P95 frame time; `Target FPS` and `Auto-detect &
  adaptive scaling` live beside them and persist through the zod schema.


## Procedural districts

The city around the penthouse is generated, seeded and deterministic, in both
languages:

- `packages/avante-engine/src/procgen.js` — `worldSeed`, `generateNear` (the chunks inside a world-space radius, the streaming entry point), (preset, decimal or any
  word), `mulberry32`, `chunkHash`, `generateChunk`, `generateAround`,
  `worldSummary`. A 16×16-cell chunk is a pure function of `(seed, cx, cz)`:
  blocks with footprints and heights, palm scatter, traffic lanes and
  pedestrians, zoned into Bayshore Beachfront, Downtown Neon, Industrial Docks
  and Causeway Keys by distance ring plus deterministic jitter.
- `crates/avante-engine/src/procgen.rs` — the Rust twin, tested against vectors
  taken from the JavaScript side (hash `2923302419` at chunk 0,0 of the default
  seed; heights `[3, 3, 2, 6, 6, 4]`; six palms). If either implementation
  drifts, one of the two test suites goes red.
- `packages/avante-engine/src/assets.js` — the asset registry: 30 street assets
  with zone affinity, collider size, `[E]` action and lines, plus deterministic
  `scatterProps` that never places a prop inside a building.
- `components/openworld/district3d.js` — one mesh builder per registry id, the
  distant skyline from the generated blocks, and the ambient traffic and
  pedestrians that walk the promenade. `render3d.js` rebuilds all of it when the
  seed changes.
- World seed, zone counts and the seed's summary live in **Pause → World &
  Contracts**; the seed is stored in the save, so a link and a reload land in
  the same city.

## Contracts, heat and the save

- `packages/avante-engine/src/contracts.js` — four contracts (Midnight
  Time-Trial, Drift Zone, Creator Photo-Op, Hot Pursuit), each satisfied by a
  number the world already measures. `advanceContract` returns the same object
  when nothing moved (no re-render) and reports `completed` exactly once.
  Rewards jitter deterministically per seed.
- Heat rises from speed ≥ 70 km/h, a 140-point drift, airtime and a handbrake
  slide; it cools after 2.5 s of calm. A mod bay clears it outright.
- `packages/avante-engine/src/vehicles.js` — five vehicles (coupe, convertible,
  muscle, van, speedboat), three tunes, paint and underglow; `applyMods` is a
  pure transform, so a saved respray and the bay cannot disagree.
- `lib/openworld/save.js` — the zod save (`shycodelix.openworld.save.v1`):
  cash, rep, heat, seed, garage, paint, tune, contracts and landmarks. Unknown
  array entries are filtered rather than dropping the list, and an invalid field
  falls back alone.
- **Street stations** — payout ATM, espresso bar, burner phone, Rideout mod bay
  and EV charge post are real props with `[E]` actions, blips and consequences;
  the promenade also gained a palm, bench, hydrant and shipping container.

## Graphics

**Two renderers, one simulation.** `Modern` draws through WebGL2 with three.js
(`components/openworld/render3d.js`): perspective camera, PBR materials, shadows,
a clock-driven sky shader, wet-look clearcoat asphalt, emissive signage and
rain particles. `PSX low-poly` keeps the 320×200 raycaster exactly as it was.
The raycaster is also the fallback: if three cannot load or no WebGL2 context
exists, the 2D canvas keeps drawing and the pause menu's *Renderer* row says
`Canvas · raycaster`.


The default is the modern pipeline: a four-phase sky (dawn, day, dusk, night)
picked from the district clock, a sun or moon wash near the vanishing point,
horizon haze, wet-asphalt neon reflection, bloom over the street, and headlight
spill. The PSX mode keeps the raycaster and adds quantised wall geometry,
affine texture slide, dither and a scanline, and is available from the HUD's
**Low-poly** switch, the settings window, or the **PSX low-poly** preset.

## Engine packaging

`packages/avante-engine/` is the engine package: `src/engine.js` (runtime),
`src/facade.js` (tier detection, governor, dispose), `src/profiles.js` (the looks,
quality tiers and three presets — renderer profiles belong to the engine, not to
the site) and the public barrel. The
Rust core is `crates/avante-engine/`. `packages/avante-engine/EXTRACTION.md`
lists exactly what moves to a standalone repository, what stays, and
`node packages/avante-engine/scripts/export.mjs --out ../avante-engine`
assembles it (`--check` lists without writing).

## What is simulated, what is rendered

The honest split, so nothing here reads as more than it is:

| System | State |
| --- | --- |
| Chunk generation (`generateChunk`, `chunkHash`, zones, blocks, palms, traffic and ped tables) | Real, deterministic, mirrored in Rust with pinned vectors |
| Street asset registry (`assets.js`, 30 ids) | Real, and `check:room` refuses a prop id that is neither registered nor handcrafted |
| District geometry (`district3d.js`) | Rendered from the generated blocks as a distant skyline; ambient cars slide the lane and pedestrians walk the promenade |
| Walkable streets beyond the penthouse | Not yet: the room's floor remains the handcrafted map. The district is scenery around it, not a second playable block |
| Vehicles | Five specs are simulated by the engine (`top`, `accel`, `grip`, `spool`, `drift`) and the bay's tune changes those numbers; the body, paint and underglow are rendered |
| Pedestrians and traffic AI | Lane-following and promenade walking; a horn within nine units stops the pavement and turns walkers towards the car. No pathfinding graph yet |
| Heat | Real: rises from speed, drift and handbrake, cools when calm, cleared by the mod bay, mirrored to the save |
| Contracts | Real: four contracts folded from the numbers the world already measures, paying once, stored in the save |
| Save | Real: zod-validated `localStorage`, per-field fallback, unknown array entries filtered |
| Photo mode | Captures the current frame into the photo count that the photo contract reads |

## Extracting the engine into another project

The engine is two implementations of one contract, and the export is what proves
they still agree. From a clean clone:

```bash
# 1. Build the Rust side and stamp its wasm into the JS barrel.
export PATH="$HOME/.cargo/bin:$PATH"
./scripts/build-avante.sh

# 2. The JS mirror's own contract tests, then the app's.
npm test
npm run check:room
npm run check:export

# 3. Extract a self-contained engine and run the extraction's own smoke test.
node packages/avante-engine/scripts/export.mjs --out /tmp/avante --verify
```

`--verify` runs `build-avante.sh` and `verify-avante.sh` inside the extracted
tree: the crate's own tests, the artifact guard, and `smoke-avante.mjs`, which
now drives the typed module and compares `chunk_data`/`chunks_near` against the
extracted `procgen.js` block for block. The vehicle catalogue is still only
tested on the JavaScript side — that is the one parity gap left.

## The boulevard gates

The time-trial contract counts hoops, not launches. `packages/avante-engine/src/gates.js`
owns both the geometry and the rule (`gateAt`, `gatesCleared`), the sim checks
them once per driving frame, and `render3d` draws the same three hoops from the
same list — so the ring that lights up is the ring that counted. A cleared hoop
turns mint and grows 8%; a completed trial resets all three.

A run is stored per seed in the save (`trials[seed]`, six seeds kept), with the
hoops it cleared, the stopwatch it was holding and its best time. Clearing a hoop or pausing writes that run immediately, and a `pagehide` flush catches a
closed tab, so reloading mid-trial comes back to the same mint rings and the
same clock. The HUD prints the clock (`mm:ss.cc`, running only while the coupe
is moving under it) and the best time on the seed. `?debug=1` exposes a
read-only `window.__avante()` snapshot — car position, cleared gates, contract
progress — for scripted review; it never writes and is absent without the flag.

A finished run also keeps its last three times and a run count (`runs`, `times`),
printed in Pause → World & Contracts beside a **Restart the time trial** button
that clears the lane without losing the seed's best. The save is version 2: a v1
save gains the field, and a stray top-level `gates` list from the first cut is
folded into the seed's run instead of being thrown away.

The hoops themselves are one instanced pass with a per-instance colour, so a
cleared hoop is a colour write and a 1.08 scale in the same draw; `setGates`
diffs the list, so the sim's repeated call is free. Clearing one kicks a short
puff of dust. `scripts/check-room.mjs` now searches the map from the visitor's
start to the coupe, because a prop that is on floor but walled off is just as
dead as one in a wall.

### Driving a trial from a script

`?debug=1` exposes a read-only snapshot; the cloud browser is software-rendered,
so a review script needs closed-loop control at ~2 FPS:

```js
// In the page (Playwright), read the sim without touching it.
const state = await page.evaluate(() => window.__avante());
// { player:{x,z,dir}, car:{active,x,z,dir,speed}, gates:[...],
//   trial:{seed,seconds}, contract:{index,progress,done}, paused }
```

Hold `w`/`s`/`a`/`d` in bursts and re-read between bursts: the sim steps 0.2 s
per frame at that rate, so a 3 s hold is roughly six steps. The doorway from the
studio is at map columns 4–7, the coupe sits at (8.4, 9.3) and the hoops are at
x 4.6 / 10.2 / 14.0 on z 9.6. `?contract=trial` selects the run without playing
to it; `?stream=28` shrinks the streamed ring for a frame-budget review, and the
same snapshot carries `stream:{hits,misses,evictions,size,cap}` so the ring
cache's LRU can be measured rather than assumed.

The trial HUD shows the clock as text with a pace bar under it: the bar is how
much of the seed's best time the run has spent, drawn with `transform` so it
never touches layout. The stored board is the five fastest laps on the seed,
fastest first; a slower finish counts as a run but does not displace a faster
lap. Pause → Settings → *World & Contracts* holds the restart action and the
best time, and neither the hoops you cleared nor the clock you were holding is
lost on reload.

One rule this page learned the hard way: a `useCallback` dependency array is
evaluated during render, so it must never name a `const` declared further down
the component. Doing so throws `Cannot access '…' before initialization` at
mount, and the route's error boundary is all a visitor sees.

## The garage, and the reference class

Pause → Settings → *World & Contracts* → **Garage** lists two groups: the five
district machines (coupe, convertible, muscle, van, boat) and the **Asakura 6
reference class** — 18 cars whose handling was recompiled from a folder of
specification sheets by `packages/avante-engine/src/asakura.js` and
`scripts/import-asakura.mjs`. They drive the district's coupe body; what differs
is the curve (top speed, acceleration, grip, spool, drift), and the menu prints
the selected car's real figures rather than leaving the provenance to guess.
`lib/openworld/garage.js` is the single list the save enum, the bay, the renderer
and the HUD all read. See `ASAKURA6-INGEST.md` for what was imported and what
deliberately was not.

## The asset manifest

`lib/openworld/manifest.js` is the contract between "the engine knows a prop"
and "a renderer may draw it". It is built from the registry in
`packages/avante-engine/src/assets.js` and validated with `zod` the moment the
module loads, so a malformed row fails at import instead of at 2 a.m. in a
district with no benches.

Every row carries the five fields a pipeline actually needs:

- `id`, `label` — the registry's own id and the HUD's name for it.
- `category` — `vehicle | building | prop | foliage | signage`. It is derived
  once, from the engine's category, and signage is a reading-distance choice
  (billboards, awnings, storefronts) rather than a second registry field.
- `sourceLicense` — `custom` for geometry this repo builds, `CC0` for a free
  drop. A `CC0` row must name its kit in `OPEN_KITS` (Kenney city/car kits,
  Quaternius modular city), so provenance is a validated field and not a comment
  someone deletes.
- `lodTiers` — `near`/`mid`/`far` bands with a far edge in world units and a
  `detail` share. The bands are the district's real scale: the streamed ring
  reaches ~70 units and the fog closes at ~1/density (~33 at night). Bands are
  required to widen, because a nearer tier that reaches further would freeze
  `lodAt` on the wrong answer.
- `collisionBox` and `transform` — width/depth from the asset's own collider
  (the radius the sim already collides against), height per category, and the
  stock transform.

Dropping in a free kit is a one-line row, and it never touches the build:

```js
buildManifest({ drops: [{
  id: "kit-tower",
  category: "building",
  sourceLicense: "CC0",
  source: "glb",
  kit: "kenney-city",
  path: "/models/kit-tower.glb",   // a /public path, not a URL
}] });
```

Nothing is fetched at build time and no drop ships by default, so a `.glb` that
has not been dropped into `public/` yet is one validated row and a procedural
fallback rather than a broken build or a blank prop. `buildManifest` returns
`{ manifest, errors }` instead of throwing: a bad drop costs that drop, not the
world.

The renderer reads the bands: `district3d.skyline` keeps a palm's crown only
inside its `mid` band and drops the palm entirely past `far`, and reports what
it did under `userData.lod` (`trunks`, `crowns`, `culled`). `?debug=1` carries
`manifest:{entries,drops,byCategory,byLicense}` so a review can count the world
it is looking at.

## Atmosphere: haze, bounce and wet asphalt

The 3D picture has four moods — dawn, day, dusk, night — and each one is more
than a sky gradient:

- **Humid haze.** The sky shader keeps its three stops; the hemisphere light
  takes the mood's `haze` as its sky colour and its `bounce` (a warm ground
  colour) as its floor. The warm floor is the golden-hour trick: it lifts every
  underside in frame, which is what makes late light read as light bouncing
  around the street instead of an orange filter on the lens.
- **Fog is a setting, in 3D too.** The pause menu's *Fog* toggle scales the
  scene's exponential density down to a third rather than removing it: a
  horizon with no atmosphere is a horizon with no distance.
- **Wet asphalt.** Each mood carries a `wet` constant, and rain overrides it.
  Wetness drives the street material directly — roughness 0.44 → 0.055,
  clearcoat roughness 0.18 → 0.03, metalness 0.06 → 0.3 — so the road gives the
  sky and the signs back instead of just being darker.
- **Neon on the road.** Eight stretched additive quads under the lane's light
  sources, plus a headlight beam and a tail-lamp streak that follow the coupe
  and only appear when the street is wet. One instanced draw for the pools, two
  planes for the car.
- **Subtle bloom and vignette.** A radial camera-facing sprite per sign is the
  cheapest bloom there is (no second render target), and a vignette plane on the
  lens multiplies the frame at the corners. Both are wired to the *Bloom* toggle,
  and the pools are wired to *Reflections*; *PSX Low-Poly* still swaps the whole
  pipeline for the raycaster, exactly as before.

`?debug=1` reports the result as `atmosphere:{phase,wet,reflections,glow,scale}`,
which is how `check:boot` proves the mood settled on a legal phase and a wetness
between dry and soaked.

## The phone and the map

`M` (or the HUD's *Phone* button) opens `components/openworld/Phone.js`. Its map is **painted from the generator**: `generateAround` at the car's position, each chunk tinted with its `ZONE_STYLE.ground`, buildings as footprints, the lane cross each chunk keeps clear, every district pinned at its own `districtSpawn` in its own accent, and the car as an arrow pointing where it points. Nothing in it is a shipped picture, so it cannot disagree with the road.

Its five district buttons call the same `travel("district:…")` the pause menu does: the visitor is put in the car on that district's first open road. Escape goes through `escStack`, so the phone is one rung of the same ladder as the pause menu and the photo frame.

The overlay's motion is the token layer's (`settle` for the scrim, `pop` for the slab, `glide` for the map), which is why it also answers `prefers-reduced-motion` without a second code path.

## Free assets: a catalogue, not a download step

The world is procedural. An asset is an upgrade someone asks for, so nothing in
this repo fetches bytes during a build, and every drop has a fallback inside
`packages/avante-engine` — an absent file is a downgrade, never a hole.

| File | What it is |
| --- | --- |
| `data/open-world-drops.json` | The catalogue: kit, licence, asset, slot, resolution, target, checksum. |
| `lib/openworld/drops.js` | The contract. Zod schemas plus the licence gate: `CC0`, `MIT` and `Apache-2.0` only, and a kit must name its authors. Filesystem-free, so a bundle can import it. |
| `lib/openworld/drops-fs.js` | Reads and validates the shipped catalogue for scripts and tests. |
| `scripts/sync-openworld-assets.mjs` | `--check` (default, offline), `--fetch` (bounded concurrency, md5 verified), `--write` (copy into `public/`), `--pin` (write the resolved checksum back), `--notices`. |
| `THIRD_PARTY_NOTICES.md` | Generated from the catalogue by `--notices`, so attribution cannot drift from what ships. |

`npm run assets:check` runs in CI. It never touches the network: it validates the
catalogue, prints which drops are on disk and which are falling back, and fails
only when a file that *is* on disk does not match its pinned md5 or size.

`npm run assets:sync` is the fetch. Upstream Poly Haven publishes a file index
with a url, an md5 and a byte count per file, which is what makes a pin possible:
the fetched bytes are hashed locally and compared to the index before they are
kept. A kit whose site answers 403 to a script (Kenney) or has no file-level API
(Quaternius) is recorded as a `manual` drop instead of being scraped.

The first sync pinned six Poly Haven surfaces at 1k — asphalt for the road and
the pit lane, anti-slip concrete for the plazas, a blue metal plate for the port —
4 014 932 bytes in total, all `CC0`, all held in a gitignored cache.
