# Extracting Avante Engine

The engine already lives in one folder. This file is the list of what has to
leave with it, what has to stay behind, and the one command that copies it.

## What moves

| Path | Why |
| --- | --- |
| `packages/avante-engine/src/` | The JS runtime (`engine.js`), the device/tier facade (`facade.js`), the barrel. No imports outside this folder. |
| `packages/avante-engine/package.json` | The public entrypoints: `.`, `./engine`, `./facade`. |
| `crates/avante-engine/` | The Rust core: ECS, physics, vehicle, the raw ABI, the wasm-bindgen bindings behind the `bindings` feature. |
| `public/avante/avante_engine.wasm` | The built raw artifact, import-free by contract. |
| `public/avante/pkg/` | The wasm-bindgen artifact and glue (`avante_engine_bg.wasm`, `avante_engine.js`). |
| `scripts/build-avante.sh` | Raw build → copy → bindings build → stamp. |
| `scripts/stamp-avante.mjs` | Writes `public/avante/build.json` (source hash, sizes, export/import counts). |
| `scripts/check-avante.mjs` | The ABI, stamp and shim guard. |
| `scripts/smoke-avante.mjs` | Instantiates the generated glue in Node and drives a scene. |

## What stays

- `lib/avante/engine.js` and `lib/avante/facade.js` — two-line re-export shims
  so site code keeps importing `../lib/avante/*`. A standalone repo does not
  need them; the site does.
- `lib/openworld/settings.js` — the settings schema and the three look presets
  (Modern, PSX low-poly, Performance). These are *presentation profiles* and can
  move with the engine later; today they are shared with the site's pause menu,
  so they stay in `lib/` until a second consumer wants them.
- Everything with lore in it: props, districts, radio station names, persona
  copy, the desktop, the games. None of it is imported by the engine package.

## The command

```sh
node packages/avante-engine/scripts/export.mjs --out ../avante-engine
```

It copies the paths above into `--out` under a flat layout (`sdk/`, `crate/`,
`artifacts/`, `scripts/`), writes a repository README and a `.gitignore` for the
new repo, and refuses to overwrite a non-empty directory unless `--force` is
passed. `--check` lists what would be copied without writing anything — that is
the mode CI can run.

## After copying

1. `cargo test` in `crate/` (the core has no site dependencies, so this is the
   whole test story for the Rust half).
2. `cargo install wasm-bindgen-cli --version 0.2.130` and run
   `scripts/build-avante.sh` from the new root; the raw artifact must report
   **0 imports** and the bindings artifact **2**.
3. `node scripts/smoke-avante.mjs` — it loads the glue, spawns, fires, drives and
   frees. If that passes, the package is portable.
4. Update `package.json` `name`/`version` and publish, or vendor the folder.
