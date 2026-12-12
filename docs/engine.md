# The workbench engine

TOOLS/ has one engine and four ways to get it, and the folder says on its face
which one answered. This is the long version of that badge.

## The crate

`crates/shy-wasm-tools` is Rust compiled to WebAssembly with `wasm-bindgen`
(`--target web`). It is built on a GitHub runner, not on the machine this
repository is written on, and the artifact is committed:

- `public/wasm/shy_wasm_tools.js` — the glue (`__wbg_init` is its default
  binding; `import("../wasm/shy_wasm_tools.js")` from the worker is what loads it)
- `public/wasm/shy_wasm_tools_bg.wasm` — the module, 311 kB
- `public/wasm/build.json` — a hash of `Cargo.toml` and `src/*.rs`, written by the
  workflow after it builds. `npm run check:wasm` recomputes the hash, so a crate
  change that was never rebuilt fails rather than shipping the old engine. The
  stamp also carries the file count and the byte length, and the check derives
  its budget from that length — 311 kB measured, 342 kB allowed — so the budget
  is a number nobody guessed.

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
operations), builds with `wasm-pack` and stamps what it built. `wasm-pack`'s own
optimiser is off: the Binaryen it installs predates bulk memory, so the workflow
pins `version_123` by SHA-256 and runs `wasm-opt -O3` with
`--enable-bulk-memory`, `--enable-nontrapping-float-to-int`, `--enable-sign-ext`
and `--enable-mutable-globals` on the module after it is written. That took
348642 bytes to 318176, and the stamp `scripts/check-wasm.mjs --stamp` writes
now records the budget as the measured size plus 10% (342 kB), so growth is a
decision rather than a limit nobody chose. `public/wasm/build.json` carries the
same `budgetKb` for anyone reading the artifact alone.

`scripts/bench-wasm.mjs` (`npm run bench:wasm`) runs one fixture through
`public/tools/engines.js` and — with `--wasm` — through the committed module in
Node via `initSync`, printing both a median and a ratio. "Accelerated" is then a
number in a log, not a claim in a README.

The numbers land here without anyone's hand: the Monday schedule runs the
`Engine benchmark` job beside the drift audit (a manual dispatch does the same
on demand), and `scripts/bench-record.mjs` rewrites the record between the
markers below instead of appending forever.

<!-- bench:start -->
Recorded 2026-12-11 by the `Engine benchmark` job
on commit `37218d318cabbfdf6d79012a41d8b5aac273004b`:

| Fixture | JavaScript | Module (Rust) | Ratio |
| --- | --- | --- | --- |
| 640×480, block 3, blind 2, dither 2 | 13.7ms | 18.4ms | 0.7× |

Median of the job's rounds, on the runner the job chose — so the ratio is
what the same machine thought of both roads, not two machines compared.
<!-- bench:end -->

## Reading the pin: `check:avante:drift`

`engine.lock.json` records the upstream commit the module is built from, and
`check:avante` proves the committed WASM matches that snapshot. Neither can
see that upstream has moved, or that a second consumer pinned a different
commit, and that is the drift that actually hurts: two apps claim the same SDK
and are built from two different contracts.

`npm run check:avante:drift` reads all four sides and prints them:

| Side | Where it comes from |
| --- | --- |
| this repo's pin | `engine.lock.json` |
| upstream's manifest commit | `avante.manifest.json` over raw.githubusercontent |
| upstream's branch head | `git ls-remote`, which needs no token |
| every consumer's pin | the ledger in `engine.lock.json`, read from GitHub |

It also hashes `public/avante/avante_engine.wasm` and compares it with the
digest in upstream's manifest, which is the difference between "the pin is
stale" and "the bytes are not what the pin claims".

Network is optional: an unreachable upstream is reported and exits 0, so a
runner without egress does not fail a build that has nothing to do with the
engine. `--strict` makes drift and an unreachable upstream both exit 1, and that
is what the weekly `Engine drift` job runs. `--json` prints the same read as one
object; the job writes it to the run summary, because a drift report nobody
opens is the same as no report.

It is not part of `npm run verify` for the same reason: verify must be
reproducible offline.

## The ledger: a revision is not the artifact

`engine.lock.json` stopped being one string. It now carries the artifact's
`sha256` and byte count beside the revision, and each consumer's observed pin
with the digest that consumer stamps (null where its shape has none).

That is on purpose: a revision says where the *sources* came from, and nothing
about the bytes being served. A re-pin that moves the revision without a rebuild
passes every check that compares revision to revision and ships an engine that
is not the one it names. `check:avante` now refuses a lock whose `artifact.sha256`
or `artifact.bytes` disagrees with `public/avante/avante_engine.wasm`, and
`check:avante:drift` reports the three states separately:

| State | What it means |
| --- | --- |
| same revision | the consumer names the same upstream commit |
| same bytes | the committed module matches upstream's published digest |
| same contract | the consumer's adapter digest matches what it stamped |

A consumer that agrees on revision and disagrees on bytes is the dangerous one,
and it now has a name instead of being invisible.

## The engine is built from the pin, not from a copy

`engine.lock.json` names a commit of `shycodelix/avante`, and that commit is the
only place the engine's Rust comes from. `scripts/fetch-engine.sh` checks it out
under `.cache/avante-engine/<sha>` (gitignored), and `scripts/build-avante.sh`
builds the module there, inside the engine's own workspace so its release
profile applies. A pin bump changes the tree the module is built from, and so
the bytes a browser loads.

There is no `crates/avante-engine` here any more. The copy that used to live
there was a fork — its own `gates.rs`, an older `device.rs`, no `model.rs` — and
it was built instead of the pin. A bump moved the lock and left the module
byte-identical, which is how the site came to serve an engine sixty commits
behind the one it claimed.

The module is now the one the engine publishes for the pin. At `b323d3c` that is
88 971 bytes, `c2dc6ba8…`; `check:avante` recomputes the source digest from the
checkout and holds the module against the engine's own `avante.manifest.json`,
and `check:avante:drift` compares the committed digest with upstream's published
one instead of explaining a difference away.

### What this site takes from the engine

- The Rust core: the raw `av_*` ABI, the typed `Avante`/`Nav`/`Rig`/`Streamer`/
  `WheeledCar` bindings, `device_profile`, `sens_convert`, `yaw_degrees` and
  `look_gain_for`.
- Not the engine's CLI, runtime crate or SDK package. The browser runtime in
  `packages/avante-engine/src/engine.js` is the site's own, with a JavaScript
  mirror for browsers that refuse wasm.
- The boulevard hoops are site content (`packages/avante-engine/src/gates.js`),
  not engine code. The Rust mirror of them was deleted with the fork.

## Rebuilding: the toolchain is part of the recipe

`rust-toolchain.toml` pins `1.100.1` and the wasm target, because the bytes are
an artifact of one compiler. `npm run engine:rebuild` is `scripts/build-avante.sh`
behind a name; it fetches the pin first, so the rebuild is of the pinned commit.
The `Engine rebuild` CI job runs it on every push and fails when `public/avante`
or `engine.lock.json` differs from a fresh build — the only check that notices a
pin that moved without its artifact.

## `check:boot -- --install-deps`

Playwright will install its own Chromium but not the shared libraries that
Chromium links against, so a fresh Linux host can have a browser that refuses to
start. `npm run check:boot -- --install-deps` runs `playwright install-deps
chromium` once and re-runs the check in a child process; if the install fails it
exits non-zero rather than skipping.
