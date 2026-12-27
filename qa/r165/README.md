# R-165 — Kanda lounge satin-oak floor

Lounge-only floor change. No other room, prop, light, camera, collision box,
dependency or runtime Blender call changed.

## What changed

- `lib/penthouse/lounge-floor.js` — lounge floor constants: 1.7 m tile, three
  independent CC0 Poly Haven `wood_floor` maps (albedo, OpenGL normal, roughness).
- `lib/penthouse/scene.js` — only `id === "lounge"` swaps the procedural walnut
  material for the satin-oak maps. The 390-width mobile fallback (`textured`
  Lambert branch) still renders and gets the oak albedo. If any map fails to
  load, it falls back to the existing procedural floor.
- `public/assets/kanda/floor/` — final 1k JPG maps and `PROVENANCE.md`
  (attribution, source URLs, sha256 digests).
- `assets/source/kanda-lounge-floor.blend` — source .blend authored offline in
  Blender 4.5.0 with the three maps packed. Blender is not used at runtime.
- `public/assets/kanda/manifest.json` — `floor` row with source, CC0-1.0,
  attribution and per-map bytes/sha256.
- `scripts/test-kanda-lounge-floor.mjs` — fail-before / pass-after property tests.
- `scripts/capture-r165-lounge.mjs` — headless lounge capture + rAF timing.

## Texture bytes before / after

| | Before | After |
|---|---|---|
| Floor map files over network | 0 B (procedural texture) | 1,685,550 B (3 × 1k JPG) |
| Source texture data | 64×64 RGBA `DataTexture` = 16,384 B in memory | 3 × 1024×1024 JPG (albedo 734,493 B; normal 423,303 B; roughness 527,754 B) |
| GPU texture memory (RGBA8 + mipmaps, estimate) | ~21.8 KB | ~16.8 MB |

Albedo sha256 `2a1c07687b6dbb214c4b9213739c6d92d425f1f0fc8ab3ac157f105d78240789`;
normal `452247f0d0d1b7fc7f8324ff3b6ed60bcc6de1405f4284eeb8d9bce90d4939c2`;
roughness `061f1e1293251b2d28c76e3fac1ea9452b0e8648bb8f9b3728e09db386166e5c`.
The three maps are independent files. This is a texture-memory increase, and
there is no speed target or speedup claim.

## Captures

Same capture script, same walk sequence (entry to lounge, same waits), same
lighting and camera, viewport 1440×900 and 390×844, devicePixelRatio 2.
Canvas backing after the scene's own adaptive pixel-ratio back-off:
`979×540` at 1440 and `265×505` at 390 (canvas client `1440×795` and `390×743`).
Screenshots are 2880×1800 and 780×1688 PNG.

- Before: `before-lounge-1440.png`, `before-lounge-390.png`
- After: `r165-lounge-1440.png`, `r165-lounge-390.png`

Both pairs were looked at. The lounge floor changes from flat procedural walnut
to visible satin-oak planks; furniture, windows, lighting, HUD, pose and
viewport are unchanged. At 390 the `shading` attribute is `textured` (mobile
fallback) and the lounge floor renders; zero page errors at both widths.

## Drawcalls, triangles and frame timing

Headless Chromium software WebGL (SwiftShader), same `kanda-bench.mjs` rAF
method and 4 s sample used for R-154, dpr 1, walk to the same lounge pose.
**Software WebGL is not a real phone or a real GPU.** Frame counts are small
(5–17 frames); treat these numbers as the requested software-WebGL reading, not
a performance claim.

| Width | Build | fps | avg ms | p95 ms | frames | drawcalls | triangles |
|---|---|---|---|---|---|---|---|
| 1440 | before | 1.1 | 913.32 | 1033.3 | 5 | 221 | 223,847 |
| 1440 | after | 1.3 | 766.63 | 799.9 | 6 | 215 | 223,371 |
| 390 | before | 3.6 | 276.65 | 383.3 | 15 | 118 | 142,373 |
| 390 | after | 4.1 | 243.12 | 283.4 | 17 | 116 | 142,349 |

The floor is still one mesh and one draw call; map count adds no draw call. The
small call/triangle changes are run-to-run variation in the same scene. No
speed target; no speedup is claimed.

## Invariants and checks

- Collision footprint unchanged: `layout.js` is untouched; test asserts lounge
  bounds `[-9, 2, -8, 0.2]` and coffee-table prop `-4.24,-4.71,1.82,0.92,0.47`;
  floor mesh y stays `-0.013` and plane extents stay the room bounds.
- Bedroom floor unchanged: `surfaces.js` untouched; test asserts
  `floorSurface("bedroom")` pixels sha256 `2735a029…` (walnut).
- Mobile fallback renders: 390 capture has `shading: "textured"`,
  `loungeFloor: "ready"`, zero page errors; test asserts the albedo is assigned
  to the `textured` material and the `w<640?"textured":"detailed"` branch stays.
- Lounge pose, lighting, viewport: camera (fov 64), exposure 1.04,
  `environmentIntensity` 0.42, fog and lounge/rim lights are unchanged and
  asserted in the test; before/after captures use identical viewport and walk.
- No runtime Blender, no new dependencies: asserted in the test; `package.json`
  is unchanged (`three` stays `^0.187.0`).
- Studio PC: `node scripts/skyhouse-pc-browser.mjs http://127.0.0.1:3001`
  passed desktop and `KANDA_PC_MOBILE=1` mobile (12 games, Snake and Night Run,
  return position, no recursive world).

## Commands run

```sh
node --test scripts/test-kanda-lounge-floor.mjs      # baseline fail-before: 1 pass / 5 fail; after: 6/6 pass
node --test scripts/test-kanda-dressing.mjs scripts/test-kanda-lounge-floor.mjs scripts/test-skyhouse-pc.mjs  # 20/20 pass
npm test                                             # 860 tests, 859 pass, 1 skipped, 0 fail
npm run typecheck                                    # exit 0
npx --yes eslint@9.39.2 <changed files>              # exit 0
npm run build:export                                 # exit 0
node scripts/check-export.mjs out                    # exit 0
npm run check:motion                                 # clean
node scripts/check-licences.mjs --root .             # 22 entries, 74 asset files covered
```
