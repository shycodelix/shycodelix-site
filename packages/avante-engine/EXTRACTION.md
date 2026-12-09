# Extracting Avante Engine

The engine already lives in one folder. This file is the list of what has to
leave with it, what has to stay behind, and the one command that copies it.

## What moves

The export keeps the repository's own paths. That is not laziness: the build,
stamp, guard and smoke scripts are relative to the repository root, so a tree
that renames `crates/avante-engine` to `crate/` is a tree whose own
`scripts/build-avante.sh` cannot find its crate. A copied script must run
unchanged in the copy.

| Path | Why |
| --- | --- |
| `packages/avante-engine/src/` | The JS runtime (`engine.js`), the device/tier facade (`facade.js`), the barrel. No imports outside this folder. |
| `packages/avante-engine/package.json` | The public entrypoints: `.`, `./engine`, `./facade`, … `./media-compute`. |
| `packages/avante-engine/src/media-compute.js` | The vendored SDK media half (scoring, captions, framing). Pinned by `VENDOR.md` and checked by `scripts/test-avante-vendor.mjs`. |
| `packages/avante-engine/VENDOR.md` | The commit and digests the vendored copy must match. |
| `packages/avante-engine/scripts/vendor-media.mjs` | Refreshes the vendored copy from a commit, refusing a digest that moved without `--accept`. |
| `engine.lock.json` | The pin: the `shycodelix/avante` commit the Rust core is built from. `scripts/fetch-engine.sh` turns it into a checkout; the crate is not copied. |
| `public/avante/avante_engine.wasm` | The built raw artifact, import-free by contract. |
| `public/avante/build.json` | The stamp: byte count, digest, ABI exports, source hash. |
| `public/avante/pkg/` | The wasm-bindgen artifact and glue (`avante_engine_bg.wasm`, `avante_engine.js`). |
| `scripts/build-avante.sh` | Raw build → copy → bindings build → stamp. |
| `scripts/stamp-avante.mjs` | Writes `public/avante/build.json`. |
| `scripts/check-avante.mjs` | The ABI, stamp and shim guard. |
| `scripts/smoke-avante.mjs` | Instantiates the generated glue in Node and drives a scene. |
| `lib/avante/engine.js`, `lib/avante/facade.js` | Two-line re-export shims, kept so the site's imports never changed. `check-avante` asserts they stay re-exports, so the export carries them rather than teaching the guard a special case. |

## What stays

- `lib/openworld/settings.js` — the settings schema and the three look presets
  (Modern, PSX low-poly, Performance). These are presentation profiles and can
  move with the engine later; today they are shared with the site's pause menu,
  so they stay in `lib/` until a second consumer wants them.
- Everything with lore in it: props, districts, radio station names, persona
  copy, the desktop, the games. None of it is imported by the engine package.

## The command

```sh
node packages/avante-engine/scripts/export.mjs --check
node packages/avante-engine/scripts/export.mjs --out ../avante-engine
node packages/avante-engine/scripts/export.mjs --out ../avante-engine --verify
```

- `--check` lists the files and writes nothing (CI-safe).
- `--out` copies them, then writes a root `package.json` (`build`, `check`,
  `smoke`, `test`), a README and a `.gitignore`. It refuses a non-empty target
  without `--force`.
- `--verify` then runs, **inside the exported directory**: `cargo test`,
  `scripts/build-avante.sh`, `scripts/check-avante.mjs` and
  `scripts/smoke-avante.mjs`, and fails the export if any of them fails. This is
  the mode that answers "does the extracted tree actually build", and the answer
  is the command's exit status rather than a claim.

## After copying

1. `npm run build` (or `bash scripts/build-avante.sh`) — the raw artifact must
   report **0 imports** and the bindings artifact **2**.
2. `npm test` — `cargo test`, the stamp/ABI guard, and the smoke test that
   instantiates the glue, spawns, fires, drives and frees.
3. Update `package.json` `name`/`version` and publish, or vendor the folder.
