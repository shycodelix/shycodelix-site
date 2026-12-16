# The world layer (Phase 2)

The Streamer Room (Room 07) is the spawn of a growing world. Phase 2 builds the
model that world needs — pure, data-first modules under `lib/world/` — and lets
the existing three.js room render it. The room is the renderer; the world layer
is the model it reads. Nothing here imports three.js or touches the DOM, so it
runs under `node --test` and proves its own rules.

> **Where it lives, and why not `packages/avante-embedded`.** The plan named the
> engine package. In the site, `packages/avante-embedded` is a *vendored* copy,
> pinned by digest in `embedded.manifest.json` and checked by
> `scripts/check-embedded.mjs` — adding files there would break that gate or be
> overwritten on the next vendor. So the world layer lives in the site-owned
> `lib/world/`, next to `lib/room07/`. It ships in the site patch set.

## Subsystem 1 — the cell graph + streaming loader (`lib/world/cells.js`)

The world is a graph of **cells**. Cell 0 is the Streamer Room, the spawn; from
it a door leads to the tower corridor, the corridor to the lift lobby, the lobby
to the street:

    room07 ──door── corridor ──hall── lift-lobby ──lift── street

A **streaming loader** keeps the active cell and its neighbours (to a radius)
*live* and *frees* the rest, so the world can grow past one room without loading
all of it. State is immutable: every function returns new state, never mutates.

### API

| function | does |
| --- | --- |
| `CELLS` | the four shipped cells, each `{ id, name, exits:[{to,via}] }`; the room carries `spawn:true` |
| `assertWorld(cells)` | refuses a broken world: duplicate id, no/many spawn, an exit to an unknown cell |
| `cellById(id, cells)` / `spawnCell(cells)` / `exitsOf(id, cells)` | lookups |
| `neighbours(id, cells, radius)` | the cells within `radius` hops, by breadth first |
| `streamAround(activeId, cells, {radius})` | `{ live, freed }` — the loader's snapshot; the active cell is always live |
| `initWorld(cells, {radius})` | the starting state at the spawn |
| `enter(state, toId, cells)` | move along an exit; `{ok:true,state}` or `{ok:false,line}` — never a teleport |
| `serialize(state)` / `deserialize(blob, cells)` | the save blob; the live set is derived on load, never stored stale |

### Invariants (proved in `scripts/test-world-cells.mjs`, 7/7)

1. **exactly one spawn**, and it is the room (cell 0);
2. **every exit points to a real cell** — no dangling door;
3. the loader keeps **active + neighbours live and frees the rest**; the active
   cell is always live, and live/freed partition the world with no overlap;
4. a move is **honest** — you may only enter a cell an exit leads to, never
   teleport to one the active cell does not touch (property over every pair);
5. the **save round-trips** — `deserialize(serialize(state))` is the same state,
   with the live set recomputed from the graph.

## Subsystem 2 — the entity–component store (`lib/world/ecs.js`)

Entities are ids; components are named tables (`Map` from id to data). This is
the one place mutation is allowed — the store is updated in place so a frame
does not allocate — but it stays deterministic: ids are a monotonic counter, and
iteration follows a table's insertion order, sorted ascending by id.

| function | does |
| --- | --- |
| `createWorld()` | a fresh store |
| `spawn(w)` / `despawn(w, id)` / `alive(w, id)` | entities; despawn frees every component |
| `set/get/has/remove(w, id, name[, data])` | one component on one entity; a miss is undefined, never a throw; `set` on a dead id is a no-op |
| `count(w, name)` | how many entities carry a component |
| `query(w, ...names)` | the entities with ALL named components, ascending ids |
| `each(w, names, fn)` | the same, visited without building the result array per entity |

### Invariants (proved in `scripts/test-world-ecs.mjs`, 5/5)

1. ids are unique and monotonic; despawn frees the entity;
2. set/get/has/remove round-trip; a miss is undefined, never a throw;
3. query/each return exactly the entities with all named components (property);
4. despawn leaves no component data behind — no dangling row;
5. iteration is deterministic — ascending id, stable across calls.

## Subsystem 3 — collision honesty (`lib/world/physics.js`)

A mover is a floor point with a radius; solids are axis-aligned rectangles in
X–Z (walls, desk, shelf); a bound is the rectangle the mover must stay inside
(the room). `resolve`/`step` return a position that is never inside a solid and
never past the bound, and that **slides** along a wall rather than stopping
dead. This is the Phase-1 "camera never leaves the room through a wall"
invariant at world scale, and the floor of the character controller to come.

| function | does |
| --- | --- |
| `rect(minX,maxX,minZ,maxZ)` | a solid or bound rectangle |
| `penetrates(x,z,r,solid)` | is the mover inside the solid (radius-inflated)? |
| `clampToBound(x,z,r,bound)` | keep the mover inside the bound |
| `resolve(x,z,r,solids,bound)` | push out of solids + clamp to bound; bound-aware so a wall-flush solid never shoves the mover through the wall |
| `step(from,to,r,solids,bound)` | move then resolve; `hit` true when a wall/bound changed the move |

### Invariants (proved in `scripts/test-world-physics.mjs`, 6/6)

1. after a step the mover overlaps no solid (property, 400 runs);
2. after a step the mover is inside the bound — never through a wall (property);
3. a clear move is unchanged (no false stop);
4. a blocked axis still slides on the other;
5. resolve is deterministic and idempotent.

> INV2 is also the fails-before/passes-after test for a real bug: the first
> resolver pushed a mover off a wall-flush solid straight through the room wall.
> The bound-aware `pushOut` fixes it, and the property pins it.

## Subsystem 4 — clock, time of day, weather (`lib/world/clock.js`)

The model the sky reads. Game minutes in `[0, 1440)`; default start is a warm
late afternoon (17:00), then a real cycle. Pure and deterministic — same elapsed
time, same sky.

| function | does |
| --- | --- |
| `createClock({start,speed})` / `advance(clock, dtSeconds)` | game minutes, speed in minutes/second; advance is pure and wraps at midnight |
| `timeOfDay(clock)` | `{hour, minute, frac}` |
| `phaseOf(frac)` / `sunAt(frac)` / `sunFor(clock)` | phase name; sun `{elevation, azimuth, light, warmth, up}` |
| `WEATHERS` / `fogFor(kind)` / `weatherForDay(day,seed)` / `weatherFor(clock,{elapsedDays,seed})` | weather kinds + fog; deterministic per day |

### Invariants (proved in `scripts/test-world-clock.mjs`, 5/5)

1. the clock advances continuously and wraps cleanly at the day boundary;
2. the sun is up by day, below at night; light 0 at night, peaks at noon; elevation continuous;
3. the default start is the warm late afternoon the brief asks for;
4. weather always gives a finite fog ≥ 0 and a known tint — it never blanks;
5. determinism — same elapsed time, same time/sun/weather.

## Subsystem 5 — the character controller (`lib/world/controller.js`)

Third-person, model only. `controllerStep(state, input, dt, {solids, bound})`
walks/runs/jumps/crouches the body on the floor, trails the camera with weight
(it eases, never snaps) and pushes its FOV with speed, and keeps **both** the
body and the camera honest through the subsystem-3 resolver — so the camera
never passes through a wall.

| piece | behaviour |
| --- | --- |
| speeds | `speedFor` orders crouch < walk < run; diagonals clamped to unit (not faster) |
| jump | only from grounded; gravity returns it; lands on the floor, never through it |
| camera | eases toward a point `CAM_DIST` behind the body; resolved honest each step |
| FOV | pushes up with speed to `FOV_MAX`, eases back to `FOV_BASE`, clamped in range |

### Invariants (proved in `scripts/test-world-controller.mjs`, 7/7)

1. the body never ends inside a solid or past the bound (property, 120 runs × up to 120 steps);
2. stance speeds order crouch < walk < run;
3. a jump leaves the ground only when grounded, and lands back on the floor (no double jump, never falls through);
4. the camera has weight — eases a fraction, never overshoots, converges at rest;
5. FOV pushes with speed, eases back, always in `[FOV_BASE, FOV_MAX]`;
6. the camera is honest too — never inside a solid or past the bound (property);
7. a step is deterministic.

## Subsystem 6 — the whole-world save (`lib/world/save.js`)

One versioned blob holds everything that must survive a reload: the cell state,
the ECS store, the clock, the character and the day/seed. `loadWorld` rebuilds
the live state and **recomputes the cell loader's live set from the graph**,
never trusting it from the blob.

| function | does |
| --- | --- |
| `saveWorld(state)` | `{cells, ecs, clock, controller, elapsedDays, seed}` → a v1 blob string |
| `loadWorld(blob, cells)` | back to full state; live set recomputed; refuses a bad/future version |
| `liveFor(cellState, cells)` | the live set a loaded state should have |

### Invariants (proved in `scripts/test-world-save.mjs`, 5/5)

1. the whole world round-trips — same cell, trail, clock, character, day/seed;
2. the ECS store round-trips — entities, components, and numeric ids (not the
   JSON string keys); a random store too (property);
3. the live set is derived on load, not read from the blob;
4. a bad or future version is refused, never half-loaded.

## Subsystem 7 — cell-transition doors (`lib/world/doors.js`)

A door sits at a spot in one cell and leads to another. Using it from within its
radius moves you to the target cell — through the same honest `cells.enter`, so a
door can never go where the graph forbids — and drops you at the paired door's
entry point. This is the way out of the room: room → corridor → lift lobby →
street, and back.

| function | does |
| --- | --- |
| `DOORS` | the six doors of the first four cells |
| `assertDoors(doors, cells)` | refuses a door the graph forbids |
| `doorsIn(cellId)` / `nearDoor(cellId, pos)` | the doors in a cell; the nearest one you are standing in |
| `tryDoor(state, pos)` | use a door: `{ok, door, state, entry}` or `{ok:false}`; input untouched |

### Invariants (proved in `scripts/test-world-doors.mjs`, 6/6)

1. every door agrees with the graph — real cells, target is an exit;
2. a door only fires inside its radius (property, 300 runs);
3. using a door moves you to the target cell and recomputes live;
4. doors are reversible — a return door sits exactly at the entry point;
5. `tryDoor` is deterministic and never mutates its input.

## Phase 2 status

All seven subsystems are built and proved — **41/41** across the seven
`test-world-*` suites. The model is complete: a growing cell world with
streaming, an ECS, honest collision, a day/weather clock, a third-person
controller, a whole-world save, and doors out of the room.

## Phase 3 — GTA-6 features (models first, render in CI)

Phase 3 wires the model into the three.js room (render, one HDRI/sun/ACES,
before/after frame numbers at 390 and 1440 — that part runs in the browser
workbench/CI) and layers the GTA-6 features on top, in the brief's order. Each
feature follows the Phase 2 pattern: a pure, data-first model in `lib/world/`
with property tests that run under `node --test`, then render/UI on top.

### Feature 1 — arcade vehicles (`lib/world/vehicles.js`)

A car is a point with a heading, speed and damage. `driveStep` applies throttle,
steering, brakes and the handbrake, moves along the heading, and stays honest
through the subsystem-3 resolver (a wall stops it and adds damage). Two CC0
presets (`hatch`, `coupe`) give the numbers; the glTF bodies are pending in
`docs/assets-ledger.md`.

| function | does |
| --- | --- |
| `CARS` / `createCar(preset, at)` | two presets; a car instance |
| `driveStep(car, input, dt, {solids,bound})` | one tick; `input {throttle,steer,brake,handbrake}` |
| `topSpeed(car)` | top speed after damage |
| `enterCar(car, who)` / `exitCar(car)` | occupancy; exit drops you clear |

Invariants (proved in `scripts/test-world-vehicles.mjs`, 8/8): rest stays at
rest + drag coasts to a stop; speed bounded, brake/handbrake only slow; no
steering a parked car; never inside a solid/past the bound, a hit adds damage;
damage only rises, capped, cuts top speed; enter/exit occupancy; deterministic;
the two presets differ as a hatch and a coupe should.

### Feature 2 — streets: traffic and pedestrians (`lib/world/traffic.js`)

A lane is a polyline; an agent (car or pedestrian) rides it by distance `s`. A
step moves every agent forward but never closer than a gap to the one ahead
(car-following), and never past a closed signal's stop line. Cars ride road
lanes, pedestrians ride sidewalk lanes and cross only when their crossing opens.

| function | does |
| --- | --- |
| `LIMITS` / `GAP` | per-type speed limit and following gap |
| `laneLength(lane)` / `positionAt(lane, s)` | lane maths; point + heading |
| `createAgent(laneId, {s,type})` / `stepAgents(agents, dt, lanes, signals)` | agents; one tick |
| `agentPosition(agent, lanes)` | world position for the renderer |

Invariants (proved in `scripts/test-world-traffic.mjs`, 7/7): agent stays on its
lane, `s` monotonic and bounded; car-following keeps the gap (property, no
overlap); a closed signal halts agents at the line; a pedestrian never stands on
the road while its crossing is closed; speeds in `[0, limit]` (property);
deterministic.

### Feature 3 — the in-game phone (`lib/world/phone.js`)

A small reducer state machine: Up or P toggles it, the arrows move between its
three tabs (Map, Missions, Music), and Music carries a tiny player the audio
layer reads. The game keeps running behind it. Settings is deliberately **not** a
phone tab — the brief caps the phone at three tabs and settings live with the
world/room settings.

| function | does |
| --- | --- |
| `TABS` / `TRACKS` | the three tabs; the valid music tracks (incl. `off`) |
| `createPhone()` / `activeTab(phone)` | fresh phone; the current tab |
| `phoneReducer(phone, action)` | toggle/open/close/next/prev/tab/music |
| `keyToAction(key, phone)` | Up+P toggle; arrows navigate when open |

Invariants (proved in `scripts/test-world-phone.mjs`, 7/7): exactly three tabs,
state always valid; Up and P both toggle, close keeps the tab; next/prev cycle +
wrap, never out of range (property); unknown tab a no-op; music holds a real
track + boolean, silence never plays (property); deterministic, input untouched.

### Feature 4 — missions (`lib/world/missions.js`)

Each mission is a short runner: ordered objectives, each with a world marker,
and a reward paid once on the last. Objectives complete strictly in order, so
progress only moves forward. Two missions (`courier`, `sightseer`) start from
the room door.

| function | does |
| --- | --- |
| `MISSIONS` / `missionsFrom(cellId)` / `missionById(id)` | the two missions |
| `createMissionState()` / `currentObjective` / `progressFrac` | state + reads |
| `startMission` / `reachObjective` / `abandonMission` | the reducer |

Invariants (proved in `scripts/test-world-missions.mjs`, 6/6): two missions, both
start in the room; strict order, wrong marker a no-op; completes only when all
done, reward paid once on the last step; no completing without an active mission,
no starting two at once; progress 0→1 monotonic (property), abandon drops back
with no reward; deterministic, input untouched.

### Feature 5 — day/night + weather render params (`lib/world/sky.js`)

The day/night + weather *model* is the Phase-2 clock. This is the bridge that
turns its sun + weather into the numbers the renderer sets on one sun, one HDRI
and ACES: exposure, sun colour/intensity, ambient, and fog density/colour. The
render wiring (and the 390/1440 frame numbers) is the CI pass; this half is pure.

| function | does |
| --- | --- |
| `skyParams(sun, weather)` | render params from a sun + weather |
| `skyFor(clock, {elapsedDays, seed})` | the same straight from a clock |

Invariants (proved in `scripts/test-world-sky.mjs`, 5/5): exposure and ambient
floored above black day and night (property) — the sky never blanks; sun warm at
the horizon, neutral at noon; fog ≥ the weather's, colour in `[0,1]` (property);
every value continuous across the day (no pop at sunrise); deterministic.

### Feature 6 — sound mixer (`lib/world/audio.js`)

The mixer state only: a master, four channels (room tone, footsteps, engine, one
radio) and a mute. It starts **muted** — Web Audio silent by default behind one
pause-menu toggle. The Web Audio graph (CI/render) reads `effectiveGain`.

| function | does |
| --- | --- |
| `CHANNELS` / `createMixer()` | the four channels; a muted mixer |
| `toggleMute` / `setMaster` / `setChannel` | the controls |
| `effectiveGain(mixer, name)` / `mixSnapshot(mixer)` | gain the graph applies |

Invariants (proved in `scripts/test-world-audio.mjs`, 5/5): starts muted, every
effective gain 0 while muted; one toggle unmutes, effective = master × channel;
channel gains clamp to `[0,1]`, unknown channel ignored (property); the four
channels always exist; deterministic, input untouched.

### Feature 7 — local high scores (`lib/world/progress.js`)

A top-ten leaderboard kept on the machine: a cleaned name and a number each,
always sorted high → low. A score qualifies when the board is not full or beats
the lowest; `addScore` returns the rank so the UI can prompt for a name. Saves to
a versioned blob and round-trips (whole-world save is subsystem 6; this sits
beside it).

| function | does |
| --- | --- |
| `cleanName` / `createBoard` / `qualifies` | name hygiene; board; gate |
| `addScore(board, name, score)` → `{board, rank}` | add, returns rank or null |
| `topScore` / `saveBoard` / `loadBoard` | read; serialise; load |

Invariants (proved in `scripts/test-world-progress.mjs`, 5/5): always sorted and
within the cap (property); qualifies iff not full or beats the lowest, a reject
changes nothing; names trimmed/capped/upper/non-empty (property); round-trips,
bad version refused, load re-sorts/cleans; deterministic, input untouched.

### Feature 8 — minimap, compass, prompts (`lib/world/minimap.js`)

The HUD maths: a compass heading + cardinal, a radar projection of a world point
onto a round minimap (past the edge pins to the rim, never beyond), and
interaction prompts hidden by default (shown only next to something).

| function | does |
| --- | --- |
| `headingDegrees(yaw)` / `cardinal(deg)` / `compass(yaw)` | the compass |
| `minimapProject(point, center, {scale, radius})` | radar projection, edge-pinned |
| `interactionPrompt(target)` | hidden unless a target is given |

Invariants (proved in `scripts/test-world-minimap.mjs`, 4/4): heading wraps into
`[0,360)`, right cardinal at the eight points (property); centre → middle, linear
in range, past-edge pins to exactly the rim (property); prompts hidden by
default; deterministic.

## Phase 3 status (model layer)

All eight GTA-6 features now have their **model** built and proved in `lib/world/`
with property tests: vehicles, traffic, phone, missions, day/night+weather
(`sky.js`), sound, high scores, minimap. These run under `node --test`.

**What remains for Phase 3 is the render/UI + CI pass** (not runnable on this
box): wire the models into the three.js room and HUD, vendor the CC0 assets into
`docs/assets-ledger.md`, and capture the before/after draw-call, triangle and
frame-time numbers at 390 and 1440 through `workbench-browser.mjs` in CI.
controller, a whole-world save, and doors out of the room. **Phase 3** wires
this model into the three.js room (render, HDRI/sun/ACES, before/after frame
numbers at 390 and 1440) and layers the GTA-6 features on top.
