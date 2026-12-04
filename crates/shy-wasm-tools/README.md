# shy-wasm-tools

The compute half of `TOOLS/`: the pixel, diff, audio and PDF work a browser tab
would otherwise do on its main thread.

## What it exports

| Function | Used by | Shape |
| --- | --- | --- |
| `abi_version()` | the bridge | `u32`, compared with `public/tools/protocol.js` |
| `pipeline(rgba, w, h, block, blind, dither)` | `RASTER.TXT`, `PIXELS.EXE` | RGBA in, RGBA out |
| `trim_box(rgba, w, h)` | `PIXELS.EXE` | `[x, y, w, h]` or empty |
| `palette(rgba, max)` | `COLOUR.TXT` | flat `[r, g, b, count, …]` |
| `diff_lines(before, after)` | `STUDIO.TXT`, `JSON.TXT` | one row a line: `+`/`-`/` ` then the text |
| `peaks(samples, buckets)` | `MEDIA.EXE` | `buckets + 1` floats, the overall peak last |
| `trim_wav(samples, rate, start, end, fadeIn, fadeOut)` | `MEDIA.EXE` | a mono 16-bit WAV |
| `srt_to_vtt(input)` | `MEDIA.EXE` | a WebVTT track |
| `pdf_pages(bytes)` / `pdf_looks_valid(bytes)` | `PAGES.PDF` | `u32` / `bool` |

## Building

```bash
rustup target add wasm32-unknown-unknown
cargo install wasm-pack
wasm-pack build crates/shy-wasm-tools --target web --release --out-dir ../../public/wasm
```

`.github/workflows/wasm.yml` runs exactly that on a runner and commits the two
files the page needs (`shy_wasm_tools.js`, `shy_wasm_tools_bg.wasm`), because
this repository is written on a phone with no Rust toolchain. The committed
artifact is what `public/tools/tools.worker.js` imports; when it is absent the
worker uses `public/tools/engines.js` instead and the badge in `TOOLS/` says so.

## Why this is safe to leave unbuilt

The crate is an accelerator, not a dependency. `public/tools/engines.js` is the
same operations in JavaScript, `lib/wasm/client.js` picks whichever is available,
and `scripts/test-wasm.mjs` holds the fallback to the same results. A failed
`wasm-pack` run costs speed, not a button.
