# The reference room, measured — mengto.com and ROOM-07

Read on 2026-12-14, from the served files, not from screenshots:

| what | where | size |
| --- | --- | --- |
| the page shell | `https://mengto.com/` | 9 231 B HTML |
| the entry module | `/assets/index-2Ndkexn_.js` | 10 468 B |
| the room chunk | `/assets/interior-CRsUGQVN.js` | 55 952 B |
| the engine + scene chunk | `/assets/main-DFRRQeqZ.js` | 834 267 B |
| the stylesheet | `/assets/index-Co7YmPRY.css` | 19 915 B |
| the skill index | `MengTo/Skills` `ROOM-07.md` (MIT) | — |

The live home is his sketchbook now; the room is the `interior` chunk of the same
build. Every number below is copied from those files. Where a value could not be
read without running the page, the row says so instead of guessing.

## 1. The room, and how it is built

- **One merged batch per material.** The room is not a scene graph of hundreds of
  meshes. It is a batcher with five verbs — `face`, `box`, `rod`, `wire`, `put` —
  and each one appends into a single geometry. That is why a room with hundreds of
  props, keys, sockets and cable segments is a handful of draws.
- **The room's size is a constant, not a scale.** `x: 1.566, y: 1.05, z: -1.64,
  width: 2.95, height: 1.51, meetingStileZ: 0.29` is the door opening; the berth is
  `1.78 × 1.28 m`; the quilt's stitch grid is `0.181 m` by `0.206 m`.
- **Geometry is modelled in millimetres.** Every builder call takes mm and divides
  by 1 000 once (`e.box(...a(t,n,i), 166*.001, 266*.001, 43*.001)`), so the numbers
  in the source are the object's real size.
- **Rounding is real geometry.** Panel edges are extruded paths with
  `bevelThickness: 0.0025, bevelSize: 0.0025, bevelSegments: 3, curveSegments: 6` —
  2.5 mm chamfer in three segments. A cheaper box would read as cardboard.
- **Cables are tubes, not lines.** A cable is `rod(a, b, 0.0118 − 45e-5·k)` over
  18 radial segments, and a run of five rods per plug; the aerial wire is
  `wire(points, 0.0077, wire, 12)`.
- **Aged plastic is a shader, not a texture.** The ABS material gets
  `emissive = colour, emissiveIntensity 0.027`, and then three maps:
  swatch at `0.22 m`, mottle at `0.36 m`, veil at `0.075 m`. The ageing is
  `yellow = resinAge*(.31 + .62*cloud + .26*lip)`,
  `diffuse *= vec3(1, 1−.137·yellow, 1−.49·yellow)` (yellowing is two thirds
  green, half blue), dirt mixed to `vec3(.37, .27, .17)` at up to 96 %, rubbed
  plastic to `vec3(.76, .65, .45)` at 22 %. Edge wear is a margin measurement in
  mm (`edgeMM = 1000*min(margin)`), so the shine sits on a 0.4–5.5 mm lip.

## 2. The light

There are **no light objects** in the room chunk: 0 `PointLight`, 0 `SpotLight`,
0 `DirectionalLight`, 0 `HemisphereLight`, 0 `AmbientLight`, no shadow map, no
tone-mapping or exposure override. The light is **baked into vertex attributes**
and read by the standard material's own shader:

- `attribute vec4 foldLight` — the crease/bounce term, and
- `attribute vec3 fixtureLight` — the local fixture term,

carried as varyings `clothLight` and `clothFixture` and mixed in the fragment
shader (`diffuseColor.rgb *= ...`). One `onBeforeCompile` per material family
(`WOVEN_CLOTH: 1`, `moulded-abs`, `pressed-enamel`, `rear-panel-contact`) and a
`customProgramCacheKey` per family, so the variants do not recompile per draw.

The emissive temperatures, verbatim:

| surface | colour | intensity | note |
| --- | --- | --- | --- |
| warm brass plate | `#ffdbab` | `0.115` | the service light's own reflection |
| warm cabinet legend | `#ffeedb` | `0.13` | legend atlas, `alphaTest 0.38` |
| cool CRT screen | `#dcefff` | `0.94` | `roughness 0.19`, the room's brightest thing |
| aged ABS | its own colour | `0.027` | see §1 |

So the warm side is a **low, wide, saturated reflection** (0.115–0.13) and the
cool side is a **near-emissive screen** (0.94). That ratio — about 8:1 — is the
whole warm/cool read of the room.

The window is a real fixture, not a plane: a 256×1024 canvas is painted with
panel shading and mapped over `0.32 m` of the bulkhead, with the bulkhead UV
scaled `vec2(1.478, 1.122)` and the contact shadow painted at
`mix(vec3(.99), vec3(.30,.21,.14), 1−shade)`.

## 3. The camera

- Poses are data: `{ eye, quat, fov, fitAspect, focus }`, built from
  `lookAt(eye, target, up)`. `fitAspect` exists so a narrow screen fixes the
  lens instead of cropping the object.
- Measured `fov` values in the scene chunk: **27, 33, 34, 36.89, 37, 40 (×2), 43,
  44, 46, 47**. The room's own lenses sit in that band; 56° (our room) is wider
  than any of them.
- The camera does not snap. A pose change pushes `{mode, pose}` onto a stack and
  interpolates in `to(...)`; the only damping constant readable in the chunk is
  `MathUtils.damp(value, target, 19, dt)` on a torch power — i.e. a ~53 ms time
  constant at 60 Hz, which is "fast, but not a cut".
- `focus = eye.distanceTo(target)` is stored per pose, so depth of field, if any,
  is derived from the pose and never typed twice.

## 4. Hover, click, and the page

- The room's interactive labels are a single pick label per part
  (`e.pickLabel = "nes"` … `"snes"`, `"tower"`, `"monitor"`, `"keyboard"`,
  `"mouse"`, `"desktop"`), reassigned while the batcher is building. One mesh
  carries one action; a part is pickable because it was labelled, not because a
  raycast filter was written for it.
- Cursor and hover transitions: `transform .28s ease-out`, `transform .16s
  ease-out`, `opacity .18s ease-out`.
- The only named curve in the stylesheet is **`cubic-bezier(.19, .75, .24, 1)`**
  (one occurrence). Everything else is `ease-out`.
- `#project-visit` is pinned at `bottom: max(3.3rem, env(safe-area-inset-bottom))`
  — the same safe-area rule we use.
- Type: `JetBrains Mono`, `Card hand`, `system-ui, sans-serif`. No webfont
  download beyond the mono.
- **A reduced-motion branch exists** in their CSS
  (`@media (prefers-reduced-motion: reduce)`). Ours must not: motion is on for
  everyone. This is a deliberate difference, not an oversight.

## 5. The five codes, and what each one means in numbers

1. **build-a-cyberpunk-room.** The room is lit by its own fixtures, the warm one
   opposite the cool one, and every static surface is baked. Our door is a solid
   with no action: a ray that reaches it stops.
2. **build-readable-3d-books.** Two pages, hinge on the gutter, print UV `0..1`.
   A leaf may rotate; it may not scale. Ours is `leafAt()`.
3. **inspect-game-cartridges.** Lift, turn a full circle, return. Their slots are
   poses in the model, so "back" is equality with the stored pose.
4. **model-retro-consoles.** Two machines and a CRT, aged ABS (§1), keys in rows,
   cables as tubes (§1).
5. **animate-a-station-sign.** Their sign is a painted plate on a fixture; the
   wipe is what we added: two rows, hold 8 s, wipe 1.4 s per lamp, emission floor
   0.34 so the housing never goes dark.

## 6. What this file could not measure, and why

- The **exact easing of a room pose** (per-pose duration and curve). The `to()`
  call is minified and takes its timing from a table that is not a literal in the
  chunk; no browser may be started in this pass, so it was not traced at runtime.
- **Hover travel distance** (how far a hovered label moves). The transforms above
  are the only readable ones.
- **Frame cost of the reference.** Its room is not on the live home any more, so
  there is nothing to sample. Our own frame cost is in `qa/room-bench.json` for
  1440 at DPR 1; a DPR 2 "before" at 390 still does not exist.

Treat every number here as a value to reach for, and re-read this file before the
next pass so a change can be checked against it rather than against memory.
