# Room 07 — implicit invariants, proved or broken (2026-12-13)

Each invariant is stated, then what proves it. Run the tests with:

    node --test scripts/test-room07.mjs     # 13 tests, fast-check properties
    node scripts/workbench-browser.mjs      # browser flow against `out/`

| invariant | verdict | proof |
| --- | --- | --- |
| every object is reachable | **proved** | `nothing behind a wall is reachable` and `picking takes the nearest solid hit` (properties over random hits), plus the browser sweep in `workbench-browser.mjs`: a 32×29 grid of real client points through the room's own raycast finds at least five ids (`sign`, `cartridge-gold`, `book-a`, `book-b`, `console-front`). |
| the scene loads in every desk theme | **not proved** | The room is a canvas plus a HUD inside the window; the desk's glass/classic shell only swaps `.desk` classes and tokens, and the room reads none of them. Reasoned, not tested: no test drives each shell variant into the room. |
| no WebGL context leak on route change | **proved** | `workbench-browser.mjs` navigates to `/links/` after the room: `[data-room="room07"]` count 0, `window.__room07` and `window.__room07Pick` deleted. The unmount path disposes geometries, textures and materials, `renderer.dispose()` and `forceContextLoss()`. |
| assets are credited | **proved** | `npm run check:licences` (licences.json entry `mengto-room07-skills`, MIT, with URLs) and `licenses.txt` lines for the five skills and the mengto.com capture; `npm test` includes `test-licences`, which fails on an unlisted kind or a missing URL. |
| no accent outside `#FE3C01` | **proved** | `the room uses the one accent and no second orange`: scans every file in `components/room07/` for `#FE3C01` and for four neighbouring oranges; the HUD's dot and the spine mark both use `ACCENT`. |
| motion is never downgraded | **proved** | `the room never downgrades its motion`: no `prefers-reduced-motion` branch and no `motionScale` read in `components/room07/`; `npm run check:motion` reports clean (no downgrade anywhere). The sign, camera drift and hover lift run on `requestAnimationFrame` for every visitor. |
| the sign never blanks | **proved** | `the sign keeps a floor of light at every elapsed second` — property over 0–3600 s, emission floor 0.08 (the paint is multiplied up from 0.7, so the panel never goes dark). |
| a picked object returns exactly where it left | **proved** | `a cartridge returns to the exact saved transform` — property over random position/quaternion pairs. |
| a turning leaf keeps its width | **proved** | `leaf keeps its width at every point of the turn` — polyline length within 6 mm of 0.208 m for 80 random turns. |
| the window manager stays well formed | **proved** | `the window manager keeps unique ids, a top window and a known app` — property over random open/focus/close sequences. |
| a nonsense motion setting resolves to Full | **proved** | `a nonsense motion scale resolves to full motion` (`5b821987`). |

## Broken, with the counterexample

- **Cmd+Shift+K must not summon Spotlight** (`b20135a6`) is **broken**:
  `lib/desktop/windows.js` guards `altKey` but not `shiftKey`, so the chord
  opens Spotlight. The test pins the counterexample so the break is visible:
  `assert.equal(SHORTCUTS.spotlight({ metaKey: true, key: "k", shiftKey: true }), true)`
  — an input of `Cmd+Shift+K` returns `true`. Not fixed here: this change
  rebuilds the room, and the desk's shortcut map is a separate behaviour.
