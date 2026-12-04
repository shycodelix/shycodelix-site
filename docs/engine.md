# The workbench engine

TOOLS/ has one engine and four ways to get it, and the folder says on its face
which one answered. This is the long version of that badge.

## The crate

`crates/shy-wasm-tools` is Rust compiled to WebAssembly with `wasm-bindgen`
(`--target web`). It is built on a GitHub runner, not on the machine this
repository is written on, and the artifact is committed:

- `public/wasm/shy_wasm_tools.js` — the glue (`__wbg_init` is its default
  binding; `import("../wasm/shy_wasm_tools.js")` from the worker is what loads it)
- `public/wasm/shy_wasm_tools_bg.wasm` — the module, about 341 kB
- `public/wasm/build.json` — a hash of `Cargo.toml` and `src/*.rs`, written by the
  workflow after it builds. `npm run check:wasm` recomputes the hash, so a crate
  change that was never rebuilt fails rather than shipping the old engine.

`abi_version()` is 1 in both places it is written down: the crate exports it, and
`public/tools/protocol.js` holds the number the worker compares against before
it calls anything. If an argument list moves, the worker falls back instead of
calling a function whose shape changed under it.

## The operations

| Op | Crate | Where it is used |
| --- | --- | --- |
| `image.pipeline` | pixelate, simulate, ordered and Floyd–Steinberg dither | `RASTER.TXT` |
| `image.trim` | alpha bounds | `PIXELS.EXE` (measured once on load) |
| `image.palette` | the most common colours | `atlas` |
| `text.diff` | line diff (`similar`) | `STUDIO.TXT` |
| `audio.peaks` | bucket peaks, one per bar | `MEDIA.EXE` |
| `audio.wav` | trim, fade and a 16-bit header | `MEDIA.EXE` (mono; stereo stays in `lib/wav.js`) |
| `audio.vtt` | `SRT` → `VTT` | `MEDIA.EXE` |
| `pdf.pages` | page count from the object tree (`lopdf`) | `PAGES.PDF` |
| `pdf.images` | JPEG passthrough in pages, an object tree and an xref | `PAGES.PDF` (Rust only; `lib/pdf.js` when it declines) |

## The worker

`public/tools/tools.worker.js` is a module worker. It loads the glue if the
artifact is there, otherwise answers from `public/tools/engines.js` — the same
operations, in the same worker, so a slow file never blocks a frame either way.

A request is `{ type: "run", id, op, payload, version }`; the reply is
`{ type: "done", id, result, engine, ms }` or `{ type: "error", id, message }`,
plus `{ type: "ready", engine }` once. Buffers are transferred, not copied, so a
caller must not read a payload after `run()`. `lib/wasm/client.js` gives each run
25 seconds and cancels by terminating the thread — there is no way to interrupt a
WebAssembly call from outside it. A browser without workers runs the same
operations on this thread and the badge says `JS fallback`.

## The build

`npm run check:wasm` needs no toolchain: it checks the pair, the exports, the
default binding, the binary and the budget, and compares the stamp with the crate.
`.github/workflows/wasm.yml` runs `cargo test` (the native tests of the
operations), builds with `wasm-pack` and stamps what it built. `wasm-opt` is off:
the Binaryen the installer provides predates the bulk-memory instructions Rust
emits, and the flags to re-enable it are beside the setting in `Cargo.toml`.
