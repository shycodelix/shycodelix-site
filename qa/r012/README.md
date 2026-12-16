# R-012 — real pictures at 390 and 1440

All seven shots are from the CI capture workflow (`Capture a page`) on
SwiftShader, at DPR 2, full page, with no downscale. Each PNG sits in
`qa/captures/<name>.png` next to `qa/captures/<name>.json`, the `stats()`
record taken at the shutter. The workflow uploads only `captures/*.png`
because its upload path is `captures/*.png` (changing it needs `workflow`
scope); the JSON here is the exact `capture-stats {...}` line from each
capture job log. The script also writes `captures/<name>.json` in CI.

`/pro/` does not exist in the app router (`app/pro` is absent). It is skipped
and has no capture.

## Shots

| Shot | Size (px) | State | Why |
| --- | --- | --- | --- |
| `home-1440` | 2880 x 15184 | **Good** | Full page (1440 x 7592 CSS, 9 viewport tiles stitched 1:1 at DPR 2, no repeated content). Hero, work, what I do, clients, contact and footer all present. Four corner labels visible at the top. No canvas or black frame. |
| `home-390` | 780 x 13886 | **Good, one overlap** | Full page (390 x 6943 CSS, 9 tiles). Body text is readable and all four corner labels are present. Caveat: the fixed bottom-left `about` label sits on the orange `content` highlight in the intro at scroll top and partly hides that word. |
| `os-1440` | 2880 x 1800 | **Good** | `/os` redirects to `/os/desktop/`; the desktop, window and icons are drawn. Four corner labels visible. No canvas, no black frame. |
| `os-390` | 780 x 1688 | **Good, small chrome** | The redirected desktop is drawn at 390. Four corner labels visible. Caveat: the desktop menu bar and dock labels are very small at 390; the open Finder window text is readable. |
| `room-1440` | 2880 x 1800 | **Good** | Room 07 exit enters the Kanda Street world; `__sandboxReady` true, `data-node="kanda-street"`, heading `Kanda Street`, 2D canvas 256/256 sampled pixels non-blank with 9 colours. Four corner labels visible. No console errors. |
| `room-390` | 780 x 1688 | **Good, crowded controls** | Same world-ready checks (2D canvas 256/256 non-blank, 8 colours). Four corner labels readable. Caveat: the bottom action buttons overlap the `KANDA STREET` location strip, and the help line sits behind the `about`/`play` labels. Main title and HUD text are readable. |
| `room-390` phone (`room-phone-390`) | 780 x 1688 | **Good, same crowding** | Phone overlay `[data-sandbox="phone"]` is open on the Map app (`state.phoneOpen: true`), over the same Kanda Street world. Four corner labels visible. Same bottom-control crowding as `room-390`; the phone panel text is readable. |

## FPS is not a performance read

`room-1440` reports 9 fps, `room-390` 28 fps and `room-phone-390` 24 fps in
`stats().sandboxPerf`. These are **SwiftShader software rasteriser numbers on a
free CI runner, not a performance read**. Read fps on real hardware.

## Runs and commits

| Shot | Capture run | Site commit |
| --- | --- | --- |
| `home-1440` | 49772889365 | `ab3437a4` |
| `home-390` | 49772889064 | `ab3437a4` |
| `os-1440` | 49763316128 | `27186cb1` |
| `os-390` | 49763316187 | `27186cb1` |
| `room-1440` | 49765512456 | `48d25102` |
| `room-390` | 49765512495 | `48d25102` |
| `room-phone-390` | 49765513017 | `48d25102` |

Dispatch inputs for every shot: `app=0`, `filmstrips=0`, `reduced=0`,
`tip=""`, `scroll=""`; route `/` for home, `/os` for os, `/room/` for room;
size 1440x900 or 390x844. `room-phone-390` is the same `/room/` dispatch with
`phone` in its name, which makes the capture script press the Phone button
after the world is ready.

## What this pass fixed along the way

- `capture-world.mjs` now takes full-page page shots, writes `stats()` next to
  the PNG, enters the room world and waits for `window.__sandboxReady` and
  `kanda-street`, and can open the phone overlay.
- SwiftShader repeated the top of a page past 8192 device pixels in one
  `fullPage` screenshot. Tall pages now scroll one viewport per tile and stitch
  viewport shots 1:1 at DPR 2; fixed corner labels are hidden after the first
  tile so they appear once.
- `SandboxWorld.js` wrote to the getter-only `window.__sandbox.perf` every
  second; removed that redundant write so room captures have no console errors.
- Site lint fixes from R-013 (`SandboxWorld.js`, `test-sandbox.mjs`,
  `test-tools.mjs`) are in the same pass. No speed target is claimed.
