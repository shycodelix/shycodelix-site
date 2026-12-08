# Engine drift: this fork against upstream `7ff7edf`

`crates/avante-engine` is a **fork** of `shycodelix/avante` `crates/avante-engine`,
pinned at `7ff7edf8c1be04c9c97b098b6877bbaaacba0641` in `engine.lock.json`. Until this
pass the vendored copy was a snapshot of an *older* upstream plus two local modules,
and its committed `.wasm` was built from a tree nobody could reconstruct: the hash in
the lock (`048c66bf…`) did not match a build of the vendored sources (`93d755da…`).

The tree is now upstream `7ff7edf` **plus** the fork's additions, so every upstream
commit is present and nothing local was dropped.

## What the fork adds

| file | what it adds | why the site needs it |
|---|---|---|
| `src/gates.rs` (fork-only, ~140 lines) | `GATES`, `Gate`, `gate_at()`, `gates_cleared()` — the three time-trial hoops and their cleared-bit mask | The world's time trial is defined in the engine, not the renderer: the same gate radii the sim checks are the ones drawn as tori. Upstream has no gates. |
| `src/sens.rs` (fork-only) | `cm_per_360`, `in_per_360`, `edpi`, `yaw_for`, `look_gain`, `convert_sensitivity` | The sensitivity panel converts between cm/360, eDPI and game yaw. Upstream carries no input-sensitivity maths. |
| `Cargo.toml` `[profile.release]` | `opt-level = "s"`, `lto = true`, `codegen-units = 1`, `panic = "abort"`, `strip = true` | The module is served to browsers: the size budget (`check:avante`, 96 kB) and the panicking-free raw ABI both depend on it. Upstream builds for its own targets. |
| `src/lib.rs` | `pub mod gates; pub mod sens;` and the re-exports `gate_at, gates_cleared, Gate, GATES`, `cm_per_360, convert_sensitivity, edpi, in_per_360, look_gain, yaw_for` | Declares the two modules above on the merged crate. |

## What the merge brought in from upstream

These were **missing entirely** from the vendored copy and are now present:

`src/anim.rs`, `src/body.rs`, `src/broadphase.rs`, `src/colliders.rs`,
`src/driving.rs`, `src/media.rs`, `src/nav.rs`, `src/scene.rs`, `src/stream.rs`,
`src/world.rs`, `benches/{media,queries}.rs` + baselines + `benches/support/`,
`examples/procgen_dump.rs`, `tests/{allocations,stream,engine_golden}.rs` and
`tests/fixtures/{engine,media,stream}-golden.json`.

The ABI grew from 20 exports to **25**, all upstream additions:
`av_biome`, `av_height`, `av_sector`, `av_sector_at`, `av_sector_digest`,
`av_sector_len`, `av_stats`, `av_stats_len` (plus the existing `av_*` surface).
Nothing the site called was removed.

## Exports the old binaries had and the sources never did

Rebuilding exposed a second kind of drift: `public/avante/pkg` was not a build of
`crates/avante-engine/src` either. `scripts/smoke-avante.mjs` drove five names on the
glue — `chunk_data`, `chunks_near`, `gate_data`, `gates_cleared`, `gate_at` — and
none of them exists in any revision of the sources (`git show a475a2c:crates/avante-engine/src`
has no match). They only ever existed in the committed binaries, built from a tree
that was not kept, which is exactly why "rebuild and compare" never worked.

Those five names are gone from the smoke test. What replaces them is a check a
rebuild can satisfy:

| assertion | what it catches |
|---|---|
| the raw module exports exactly the 24 `av_*` names plus `memory` | a dropped or added ABI export, in either direction |
| the bindings still expose `Avante`, `Nav`, `Rig`, `Streamer`, `WheeledCar`, `ground_query` | a glue/bindings mismatch, the failure that shows as a blank canvas |
| `generateChunk` / `generateNear` are deterministic for one seed and the ring contains its centre | the client-side district generator the site actually ships |
| the three hoops answer `gateAt` at their own centres and `gatesCleared` is order-independent | the client's copy of the time-trial rule |

The district and gate maths the site ships never lived in the engine boundary: they
are `packages/avante-engine/src/procgen.js` and `gates.js`. The Rust `gates` module is
used by the simulator's own stepping, which is why it stays in the crate.

## Reproducible build

```
npm run engine:rebuild
```

stamps `public/avante/build.json` and writes both artefacts. On this tree, with
`rustc 1.100.1` and `wasm-bindgen 0.2.130`:

| artefact | bytes | sha256 |
|---|---|---|
| `public/avante/avante_engine.wasm` (raw ABI) | 88,907 | `db48c0aba6b0a96b337ab52f559bdc773b6c7daf5aca16a013855bee1e5c6e44` |
| `public/avante/pkg/avante_engine_bg.wasm` (bindings) | 181,742 | see `public/avante/build.json` |

`sources` digest of the crate inputs: `09d41506162efc3f`. The digest list is derived
from `crates/avante-engine/src/*.rs` rather than hand-written, because the hand-written
list is what let upstream's ten new modules arrive without the digest noticing.

The committed artefacts are the output of this tree; `engine.lock.json` carries the
same hash, so "which engine is the site running" has one answer again.
