# Assets ledger — Avante Open World

Every binary asset the world ships (model, texture, audio, HDRI) is listed here
with its licence and source URL. **No asset lands without a row.** Only CC0 or
permissive (Kenney, Quaternius, Poly Haven, ambientCG, glTF samples, freesound /
OpenGameArt) sources are used. The licence gate (`npm run check:licences`,
`test-licences`) fails on an unlisted or unsourced asset.

## Status

The Phase 2 world and the Phase 3 feature **models** are pure code — they ship
**no binaries yet**. The rows below are the assets those models will need; each
is marked *planned* until the file is actually vendored in the render pass, at
which point its row gets the real path, licence file and SHA.

| asset | used by | source | licence | status |
| --- | --- | --- | --- | --- |
| hatchback glTF | `vehicles.js` preset `hatch` | Kenney — Car Kit | CC0 | planned (render pass) |
| coupe / sports glTF | `vehicles.js` preset `coupe` | Quaternius — Ultimate Vehicles | CC0 | planned (render pass) |

Later Phase 3 features (streets, phone, missions, day/night, sound, minimap)
will add their own rows here — one HDRI (Poly Haven), street/prop meshes
(Kenney/Quaternius), and audio (freesound/OpenGameArt) — each CC0/permissive,
each with a URL and licence file, before any binary is committed.

## Kanda Afterlight (R-148, 2026-12-19)

| asset | used by | source | licence | status |
| --- | --- | --- | --- | --- |
| street_lamp_01 | Kanda exterior set (absorbed, not drawn) | Poly Haven | CC0-1.0 | whole 1k glTF bundle, `public/assets/kanda/polyhaven/street_lamp_01/`, SHA-256 `a7a79dd9…f213b` |
| WetFloorSign_01 | kept whole, not drawn since R-477 | Poly Haven | CC0-1.0 | whole 1k glTF bundle, `public/assets/kanda/polyhaven/WetFloorSign_01/`, SHA-256 `bd8197ea…125ca` |
| concrete_road_barrier | Kanda exterior set (absorbed, not drawn) | Poly Haven | CC0-1.0 | whole 1k glTF bundle, `public/assets/kanda/polyhaven/concrete_road_barrier/`, SHA-256 `b9c8961c…a4f5a3` |
| ToyCar.glb | Open World car (left the Kanda terrace in R-477) | Grab3D | CC0-1.0 | reused existing Open World asset, already in the manifest and root absorb ledger as `vehicle-toy-car` |

Each PolyHaven folder keeps its `LICENSE.txt` and `PROVENANCE.md` beside the
unmodified files; see `public/assets/kanda/manifest.json`. Original geometry in
`lib/penthouse/world-dressing.js` is MIT.
