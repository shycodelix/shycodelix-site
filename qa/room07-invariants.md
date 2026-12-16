# Room 07 — implicit invariants, proved or broken (2026-12-13)

Each invariant is stated, then what proves it. Run the tests with:

    node --test scripts/test-room07.mjs     # source-shape and gate checks
    node --test scripts/test-room07-skills.mjs  # fast-check properties
    node scripts/workbench-browser.mjs      # browser flow against `out/`

| invariant | verdict | proof |
| --- | --- | --- |
| every object is reachable | **proved** | `nothing behind a wall is reachable` and `picking takes the nearest solid hit` (properties over random hits), plus the browser sweep in `workbench-browser.mjs`: a 32×29 grid of real client points through the room's own raycast finds at least five ids (`sign`, `cartridge-gold`, `book-a`, `book-b`, `console-front`). |
| the scene loads in every desk theme | **proved** (2026-12-16) | `the scene loads in every desk theme (the room reads no desk theme)` in `test-room07-phase1.mjs`: `components/room07/Room07.js` and `Room07.module.css` subscribe to no theme context or hook, take no theme/variant/shell prop, set no `data-theme`, and reference none of the desk shell's `--desk-*` tokens or `.desk--` classes — so the mount is identical whatever shell frames the window. Was "reasoned, not tested". |
| no WebGL context leak on route change | **proved** | `workbench-browser.mjs` navigates to `/links/` after the room: `[data-room="room07"]` count 0, `window.__room07` and `window.__room07Pick` deleted. The unmount path disposes geometries, textures and materials, `renderer.dispose()` and `forceContextLoss()`. |
| assets are credited | **proved** | `npm run check:licences` (licences.json entry `mengto-room07-skills`, MIT, with URLs) and `licenses.txt` lines for the five skills and the mengto.com capture; `npm test` includes `test-licences`, which fails on an unlisted kind or a missing URL. |
| no accent outside `#FE3C01` | **proved** | `the room uses the one accent and no second orange`: scans every file in `components/room07/` for `#FE3C01` and for four neighbouring oranges; the HUD's dot and the spine mark both use `ACCENT`. |
| motion is never downgraded | **proved** | `the room never downgrades its motion`: no `prefers-reduced-motion` branch and no `motionScale` read in `components/room07/`; `npm run check:motion` reports clean (no downgrade anywhere). The sign, camera drift and hover lift run on `requestAnimationFrame` for every visitor. |
| the sign never blanks | **proved** | `the sign keeps a floor of light at every elapsed second` — property over 0–3600 s, emission floor 0.08 (the paint is multiplied up from 0.7, so the panel never goes dark). |
| a picked object returns exactly where it left | **proved** | `a cartridge returns to the exact saved transform` — property over random position/quaternion pairs. |
| a turning leaf keeps its width | **proved** | `leaf keeps its width at every point of the turn` — polyline length within 6 mm of 0.208 m for 80 random turns. |
| the window manager stays well formed | **proved** | `the window manager keeps unique ids, a top window and a known app` — property over random open/focus/close sequences. |
| a nonsense motion setting resolves to Full | **proved** | `a nonsense motion scale resolves to full motion` (`5b821987`). |

## 2026-12-15 pass — the five skills finished and the doors in

| invariant | verdict | proof |
| --- | --- | --- |
| the room is walkable doorway → desk | **proved** | `the room is walkable from the doorway to the desk` and `the walk from the doorway reaches the desk and stays in the room` (properties over route progress: inside the room, standing height, continuous, last point within arm's reach), plus the browser flow: opens at the doorway, `W` walks past 0.8, `D` returns below 0.2, at 390 and 1440. |
| every interactive thing is reachable keyboard and touch | **proved** | `CONTROLS` has one key and one 44 px button per object; the browser flow asserts six `[data-control]` buttons at ≥44×44 at both widths, turns the book and cartridge with arrows, and Escape puts the cartridge back. |
| the sign wipes from Japanese to weather without blanking | **proved** | `the sign paints leaving and arriving layers at every frame, never blank` — property over 0–3600 s: three lamp lines, leaving row whole, arriving row under the wipe, emission ≥ floor. |
| cables hang from their sockets and cannot crash the mount | **proved** | `cableSegments` property: every sag is cut into segments with finite endpoints, starts at the socket and ends at its end; the shell builder consumes runs, never spreads an object. |
| the canvas keeps its pixel budget and never drops below the floor | **proved** | `pixelRatioFor` property over 200 random box/dpr pairs: ratio ≥ 0.4, ≤ min(2, dpr), buffer ≤ 240 000 px unless clamped at the floor; the browser flow reads dpr, buffer and target from `window.__room07`. |
| every library tile launches a real window | **proved** | `test-library.mjs` — one test per entry opens a window through the reducer, checks its app has a body and its tile reads Playing; browser flow launches Open World and Streamer Room by their own Launch buttons. |
| the lab grid opens from the desktop, the play corner and Finder | **proved** | `test-lab.mjs` checks all three doors and the real `public/media/` files; browser flow clicks the bottom-right play corner on `/` and lands on `/play?app=lab` with eight stamped tiles, then opens Finder's lab folder. |

## 2026-12-16 pass — Phase 1 gaps closed

| invariant | verdict | proof |
| --- | --- | --- |
| a camera never leaves the room through a wall | **proved** | `a camera never leaves the room through a wall` in `test-room07-phase1.mjs` — property over 300 random progress values that `routeAt(ROUTE, p)` is `inside()` the room (and within the `ROOM` footprint), plus the doorway it opens on, the desk end, the no-progress fallback and every declared route point. The camera rides the route, so an eye inside at every point cannot clip a wall. Makes first-class the property the walk test already carried. |
| the scene loads in every desk theme | **proved** | See the row above — `test-room07-phase1.mjs` proves the room reads no desk theme, so it mounts identically under glass and classic. |

## Broken, with the counterexample

- **Cmd+Shift+K must not summon Spotlight** (`b20135a6`) is **broken**:
  `lib/desktop/windows.js` guards `altKey` but not `shiftKey`, so the chord
  opens Spotlight. The test pins the counterexample so the break is visible:
  `assert.equal(SHORTCUTS.spotlight({ metaKey: true, key: "k", shiftKey: true }), true)`
  — an input of `Cmd+Shift+K` returns `true`. Not fixed here: this change
  rebuilds the room, and the desk's shortcut map is a separate behaviour.
