# R-124 — Room 07 and the Kanda Street sandbox

Built in one pass on `shycodelix-site` (`main`) with the engine-side asset
ledger in `shycodelix/avante` (`master`). The room opens at `/room`; the exit
door leads to Kanda Street.

## 1. Phase 1 — the Streamer Room

The room is `components/room07/Room07.js` with its five skills kept whole in
`docs/room07-skills/` (MIT, MengTo/Skills, own `LICENSE-MengTo-Skills`):
`build-a-cyberpunk-room`, `build-readable-3d-books`, `inspect-game-cartridges`,
`model-retro-consoles`, `animate-a-station-sign`. All five folders are present
at run time; nothing was fetched at run time.

Finished in this pass:
- a cyberpunk shell with a berth, quilt, poster wall and magenta/cyan tubes;
- a book-spine rail and readable titles in the book dialog, with gutter-pinned
  page turning;
- three cartridges on shelf slots, lifted and turned through 360° and returned
  exactly; two retro machines and a CRT with aged plastic, keys and sagging
  cables;
- the moving station sign, with a lit exit strip over the door;
- click, keyboard and 44 px touch controls for every hotspot, plus one clear
  **Exit to street** button and ray target that calls `onExit`;
- resolution is no longer traded for frame rate: the room stays at native
  device pixel ratio up to 2×, and motion stays on for everyone.

## 2. Phase 2 — the sandbox under the room

`lib/sandbox/world.js` holds the graph and rules; `components/sandbox/SandboxRoom.js`
starts in Room 07 and mounts `SandboxWorld.js` after the exit door.

- World graph: `streamer-room` → `kanda-street` → `meridian-plaza` ↔
  `dock-market`, `radio-row`. Every node has a name, district, walkable bounds
  and exit zones.
- On foot: WASD/arrows or the 44 px pad; the character walks through the exit
  door into Kanda Street, and exit zones move between nodes.
- Phone: a real overlay (P or Phone) with five apps — Map, Contacts, Wallet,
  Radio, Jobs. Movement pauses while it is open.
- Mission **Night Drop**: starts at the Kanda Street marker with E, ends at the
  Meridian Plaza marker with E, pays $250 and adds `Courier Pass`; the reward
  cannot be paid twice. The side gig at Radio Row pays $25 once.
- Save: `shycodelix.sandbox.save.v1` in localStorage, validated per field on
  read; reload resumes the node, money, inventory and mission state.

## 3. Phase 3 — GTA 6 feature list

| Feature | Status | Proof or reason |
| --- | --- | --- |
| Open world with districts | built | 5-node graph, districts Kanda / Downtown / Port / Neon; `test-sandbox` graph test |
| On-foot movement and camera | built | `movePlayer`, bounds, exit zones; browser flow + unit test |
| Vehicles and driving | built | `V` enters/exits coupe, `stepVehicle`, throttle/steer; unit test |
| NPC crowds with schedules | built | `npcSchedule` changes count/positions with the clock; unit test |
| Wanted level and police response | built | `G` raises heat 0–5, police units draw and chase; unit test |
| Radio stations with music | built | 3 stations, `R` cycles and plays synthesized WebAudio tones; unit test |
| Phone with apps | built | overlay with Map, Contacts, Wallet, Radio, Jobs; unit + browser test |
| Missions and jobs | built | Night Drop trigger → reward; unit + browser reload test |
| Side activities | built | Radio Row street photo side gig; unit test |
| Inventory and money | built | wallet app, HUD, mission/side rewards; unit test |
| Weather and day-night cycle | built | clock runs, weather and day phases draw tint/rain/fog; unit test |
| Dialogue and contacts | built | four contacts, phone contact call sets dialogue; unit test |
| Save and load | built | localStorage round-trip and per-field sanitize; unit + browser reload |
| Photo mode | built | `C` captures the live canvas into a preview and counts photos; unit + browser test |
| Pause map | built | `M` opens the map of all nodes with current/visited; unit + browser test |

Out of scope in this pass, with one reason each:

- **Online multiplayer** — no server or account system; this is single-player.
- **Recorded voice acting** — only short text dialogue is shipped; no paid audio.
- **Licensed radio music** — stations play synthesized original tones; no commercial music is pulled.
- **Full GTA-scale city** — five linked nodes are the first real graph; more art and streaming are needed.

## 4. Phase 4 — assets

Free/open-source only. No paid pack, subscription or paid licence was used.
Asset rows are in `shycodelix/avante` `registry/absorb-ledger.json` under
`assets` and rendered into `docs/ABSORB-LEDGER.md` (52 rows: 46 files under
`public/assets/open-world`, the generated manifest, and the five MengTo skills,
each with name, source URL, licence and SHA-256). Every shipped file is
CC0-1.0 or MIT; files whose licence banned commercial use or changes were not
used. Absorbed code stays in its own folder (the five skill folders, the CC0
Grab3D/Poly Haven models) and is never copied into Avante's MIT source.

## 5. Performance — before and after

Measured in the cloud browser Chromium with no GPU (software rasteriser),
390×844 and 1440×900, using real frame counts and `performance.now()` frame
spans. The room's own render time is `gpuMs`; full fps includes software
compositing. This is not a GPU claim.

| | before (recorded 2026-12-15 pass) | after R-124 |
| --- | --- | --- |
| Room 390×844, dpr 2 | 25 fps, 40.0 ms, adaptive ratio 0.55 | **12 fps**, 5 draws, 6 208 tris, native ratio 2 (780×1688 buffer), own render 0.32 ms |
| Room 1440×900, dpr 2 | 20 fps, 50.0 ms, adaptive ratio 0.4 | **3 fps**, 5 draws, 6 208 tris, native ratio 2 (2880×1800 buffer), own render 0.27 ms |
| World 390×844 | new | **60 fps**, 16.7 ms, 49 frames per 800 ms sample, native CSS buffer 390×844 |
| World 1440×900 | new | **60 fps**, 16.7 ms, 49 frames per 800 ms sample, native CSS buffer 1440×900 |

**Speed target is not met for the room on this hardware.** The quality bar is
35 fps at 390 and 60 fps at 1440. Native-resolution software compositing of the
room's WebGL surface caps this GPU-less runner at 12 / 3 fps; the room's own
draw is 0.32 / 0.27 ms and 5 draw calls. No resolution was lowered and no
effect or motion was removed. Proving the target needs a GPU-backed browser;
the world's 2D canvas reaches 60 fps in both widths. Screenshots are in
`qa/r124/`.

## 6. Checks

- `node --test scripts/test-sandbox.mjs` — 15/15, exit 0
- `node --test scripts/test-room07.mjs scripts/test-room07-skills.mjs scripts/test-room07-phase1.mjs` — 29/29, exit 0
- `npm run typecheck` — exit 0
- `npm run build:export` — exit 0
- `node scripts/check-licences.mjs --root .` — exit 0
- Browser flow on the built export: room at 390 and 1440, exit door into Kanda Street, phone overlay with contacts, pause map (5 rows), mission start → deliver → $250, reload resumes the mission/money/inventory, vehicle, radio, photo preview, all 44 px buttons.
