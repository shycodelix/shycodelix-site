# Streamer room: what mengto.com does, with the numbers

Source read on this pass: `https://mengto.com/` (entry `assets/index-2Ndkexn_.js`),
then the room chunks it loads. Values are copied from the minified three.js code
in those files, not from screenshots. Each row says where it came from so the next
pass can check it again.

Files read (sizes as fetched):
- `assets/main-DFRRQeqZ.js`, 833,121 characters, scene, camera, page turn, UI
  (downloaded to scratchpad and searched)
- `assets/interior-CRsUGQVN.js`, 55,952 characters, room furniture, consoles,
  station sign, cartridges, wall and window
- `assets/workshop-b0Q0727V.js`, 21,061 characters, shared materials, the
  baked light fields, the paint shader

Not read on this pass: `three.core-BQbykuMo.js` (three.js itself), the
`bed-*`, `video-*` and `skill-reader-*` chunks, and the `.gz` binary assets
(`irradiance.columns.gz`, `surface-light.columns.gz`, `arrival-bed.glb.gz`).

## 1. Build-up (loading)

| value | number | source |
| --- | --- | --- |
| loader steps | 5: "Tuning receiver", "Assembling the room", "Receiving room assets", "Preparing room lighting", "Drawing the first frame" | index, `a(e)` |
| minimum step the needle reports | `(e-1+t)/5` | index, `d(e,t)` |
| room starts only when visible | IntersectionObserver `threshold: [0, 1e-6]` | index, `S(e)` |
| fixed-step loop | target 60 Hz, `u = 1000/60`, runs at most 0.75 of a frame early, samples the fps over 8 frames | index, `C(e,t,n)` |
| GPU back-pressure | up to 2 unfinished fences before the next submit | index, `x(e)` |
| asset fetch | all rooms fetched at once; bedding decoded in a worker, falls back to main thread | index, `y`, `v` |
| fonts | `12px "JetBrains Mono"` loaded before the room starts | index, `k()` |

## 2. Camera

Poses (eye, look-at, field of view in degrees), from the `dp` table and `fp`/`pp`
in main:

| pose | eye (m) | look at (m) | fov |
| --- | --- | --- | --- |
| seat | -0.171, 1.48, 1.946 | -0.053, 1.23, -1.9 | 56.3 |
| side | 0.24, 1.46, 1.22 | 1.16, 1.0, 0.07 | 72 |
| ceiling | 0.035, 1.968, -1.96 | 0.01, 1.624, -0.96 | 68.9 |
| close (book) | 0.347, 1.601, 1.39 | 0.711, 1.06, 0.265 | 36.89 |
| cable | 0.425, 1.585, -0.945 | 0.646, 1.505, -1.953 | 58, focus 1.x |

Movement (damping, `X.damp(current, target, lambda, dt)`, higher is faster):

| what moves | lambda | source |
| --- | --- | --- |
| camera x (side-to-side) | 3.4 | main, `d=X.damp(n.position.x,a,3.4,t)` |
| camera x, second rig | 10 | main, `X.damp(a.position.x,i,10,e)` |
| wall and ceiling blend | 9 | main, `o=(n,r)=>X.damp(n,r,9,e)` |
| book z (rise toward reader) | 17 | main, `X.damp(t.book.position.z,e,17,n)` |
| shelf rotation | 8 | main, `X.damp(h.rotation.y,n,8,e)` |
| focus / fov blend | 13 | main, `C=X.damp(C,S,13,t)` |
| cover open | 7 | main, `X.damp(u,f,7,e)` |
| sway | 16 | main, `X.damp(b,s,16,t)` |
| light torch | 19 | main, `X.damp(n.torchPower.value,l,19,e)` |

Field of view: `o.fov = lerp(t.fov, 31, focus)` on the desk close-up, and
`lerp(e.fov, 32, P)` on the second rig. The focus value is clamped 0..1.

Pinned overview: `X.lerp(e.fov,32,P)` and `clearViewOffset()` when P reaches 1.

Our room (`components/room07/Room07.js`): camera 56 degrees, eye at
0.1, 1.62, 1.55 (standing), eye follows `routeAt` with damping 2.2 per second.
Their room is about 3.0 m wide and 3.65 m deep (`ROOM` bounds in interior: x
-1.45..1.58, z -2.1..1.55, ceiling 2.95). Ours is 4.2 by 3.6 by 2.7 m. The two do
not match, and we keep ours.

## 3. Light

Their scene has no realtime lights. The `lights` search in main came back empty,
and the room is lit by baked fields:

- room visibility field: 72 x 66 x 92 cells, RGBA8, world box origin
  (-1.52, -0.08, -2.20), size 3.17 x 3.11 x 4.0 m (workshop, `B`)
- surface light atlas: 256 x 1536, 8-bit, two regions split at z -1.602..1.602
  (floor and wall) and -1.46..1.59 x -2.1..1.54 (workshop, `W`, `oe`)
- contact shade: 2-channel contact shadow under each cabinet, `G = 2.4` m
  (workshop, `G`)
- the window light is a `2.95 x 1.51` m rectangle at (1.566, 1.05, -1.64),
  `meetingStileZ 0.29` (interior, `K`)

Colours that set the light (hex, as written in the material and canvas code):

| thing | colour | emissive | intensity | source |
| --- | --- | --- | --- | --- |
| warm ink (service light) | `#ffebd9` | `#ffebd9` | 0.245 | workshop, `ink` |
| warm paper | `#f8dea9` | `#f8dea9` | 0.13 | interior, `u` |
| lamp | `#d4c9ae` | `#d4c9ae` | 0.46 | interior, lamp |
| screen (CRT) | `#dcefff` | `#dcefff` | 0.94 | interior, `ne` |
| window sky gradient | `#0c203c`, `#476b94`, `#eda379` (horizon), `#122538` | | | main, `me` |
| window sun disc | `#ffe2a7`, radius 26 px at (225,133) | | | main, `me` |
| station sign housing | `#212a29`, tan `#bc8240`, cream `#e3d5ab`, text `#241f18` | emissive `#ffdbab` 0.115 | | interior, `fe` |
| enamel (painted) | base chosen per cabinet, roughness 0.72, clearcoat 0.48 at roughness 0.22, metalness 0.24 | | | workshop, `Ce` |

The `#dcefff` screen, `#ffebd9` warm ink and `#f8dea9` paper are the only light
sources they tint. Ours is `LIGHTS` in `lib/room07/skills.js`: window
`[0.62, 0.74, 0.85]` (cool), service `[1, 0.85, 0.62]` (warm). Those numbers are
our own, not theirs. Kelvin values were not found in the code, so no colour
temperature is claimed here.

## 4. Camera and hand moves (the page turn)

| move | duration | easing | keyframes | source |
| --- | --- | --- | --- | --- |
| card or spread arrive | 650 ms | `cubic-bezier(.26,.06,.25,1)` | `rotate(-15deg) scale(1.3)` to `none` | main, `receive`, `onSubmit` |
| secondary stamp | `u` ms | `cubic-bezier(.3,.03,.23,1)` | `rotate(5deg) scale(1.4)` at offset .48, then `translate(-50%,-50%)` | main, `receive` |
| idle wait for storage | 350 ms `timeout` | | | main, `requestIdleCallback(r,{timeout:350})` |
| server signal | 6500 ms timeout | | fetches `/api/room-signal` | main |

Our page turn (`components/room07/Room07.module.css`, `.leaf`): 420 ms,
`var(--ease-out)`, origin at the gutter. Theirs is 650 ms, a custom curve.

## 5. Hover and click feedback

- hover: `pointermove` picks at most every 70 ms; a changed label sets the cursor
  to `pointer`. Our `Room07.js` does the same (`lastPick`, 70 ms).
- click: the nearest hit with an action wins; a solid with no action ends the
  search (see `pick()` in `lib/room07/skills.js`).
- control buttons: 44 px minimum on the phone (`Room07.module.css`, `.control`).

## 6. Station sign

- canvas per row: 1536 x 300 px; the atlas is 1536 x 864 (render target
  "Sliding beads", `Zo`)
- rows are painted at `translate(0, r*300)` and wiped per row
- the sign is refreshed from a cached observation: `i = Date.parse(t) + _a`
  (`_a` is the cache lifetime, value not found in the read chunks)
- the sign's timing we use: `HOLD 8 s`, `WIPE 1.4 s`, `EMISSION_FLOOR 0.34`. These
  are ours. Their hold and wipe times were not read.

## 7. Sound

| cue | gain | playback rate | notes | source |
| --- | --- | --- | --- | --- |
| room ambience loop | 0.17 | 1 | `vs(e,t,n)` | main |
| key Enter | 0.45 | 0.72 + random 0.13 | `T(e)` | main |
| key Backspace | 0.34 | 0.84 + random 0.13 | | main |
| key other | 0.28 | 1.02 + random 0.13 | | main |
| knock | 0.2 | 0.77 | offset 0.08 s, length 0.19 s | main, `knock()` |
| select | 0.15 | 1 | sample 4 | main |
| gain ramp | | | `setTargetAtTime(..., 0.085)` | main |

The page-turn sound itself was not found as a named cue. Their turn sound is
not pinned here; it should be checked from the audio sample list
(`ks(d,f)`, `Os`) on the next pass.

## 8. Cartridges and books

- cartridges (`SKILL.md` of inspect-game-cartridges): tall case 120 x 133 mm,
  wide case 134 x 86 mm, shells 6.7 mm, bevel 0.7 mm
- metal coat (cartridge gold): metalness 0.85, roughness 0.30
- paper: dielectric, softer highlight
- rotate 15 degrees and the highlight crosses the grip; ink stays put

Our `SLOTS` and `CARTRIDGES` (`lib/room07/skills.js`) are not sized from these.
Our cartridge box is 0.19 x 0.035 x 0.13 m.

## 9. Retro consoles

Their CRT, console and cable layout is built in millimetres under a 0.001 scale
(`pe`, `ve`), with cable runs `wire([...], 0.0077, ...)`. Cable radius 0.0077 m
(7.7 mm), 0.0024 m for the sign wire. Our cables in `lib/room07/skills.js` are
now sagging chains of boxes, radius about 0.012 m (12 mm). They are not the same
radius.

## 10. Frame time and draw count

No new measurement was taken on this pass. The last recorded run is in
`qa/room-perf.md`: 129.65 ms at 1440, 54.73 ms at 390, 5 draw calls, 1,744
triangles, 0.24 ms of the room's own work. That run was software WebGL on a
VM with no GPU and is not the target device.

After this pass, the count is expected to stay at 6 draw calls (cables are merged
into the shell mesh). The triangle count rises by about 144: 2 cables x 6
segments x 12 triangles per box. This is a calculation, not a measurement.

Targets from the brief: 35 fps at 390 and 60 fps at 1440, devicePixelRatio 2,
on Intel HD 520. Not yet measured.

## Open

- three.core and the `bed-*` decoder were not read; the lighting sizes above
  come from the room chunks only.
- The page-turn sound and the sign's cache lifetime are not pinned.
- Their colour temperatures are not in Kelvin in the code; none is claimed.
- No measurement on the target device.
