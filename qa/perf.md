# Home performance — 2026-12-13

Route `/` (the captured home), static export in `out/`, served by
`node scripts/serve-static.mjs out` on :3001. Numbers from
`node scripts/check-export.mjs out` (gzip, per route) and Chromium on this VM.

| measure | before this pass | after | command |
| --- | --- | --- | --- |
| home JS shipped (gzip) | 544.8 KiB (earlier pass) | **213 KiB** (12 files) | `node scripts/check-export.mjs out` |
| reference (yanxinzhang capture) | 209.1 KiB | — | same |
| home CSS (gzip) | — | 6 files, inside the 360 KiB per-route JS budget | same |
| `/lab` JS (gzip) | it was `/os/desktop`'s 253 KiB | **211 KiB** | same |
| `/os/desktop` JS (gzip) | 253 KiB | **253 KiB** | same |

The new motion code is 213 − 209.1 = **+3.9 KiB gzip over the reference**, and
331.8 KiB below the earlier pass. The WebGL field compiles after first paint, so
it is not on the critical path; the shader and its one draw call are in
`components/HomeMotion.js`.

## What could not be measured here

- **First byte, full load and Lighthouse are not reported.** This VM has no
  GPU; the home page crashes Chromium in software rasterisation on about
  one run in three (82 s of 22,000 px of images, two WebGL contexts). The
  numbers would be noise, not evidence. `npx lighthouse` is not installed and
  there is no Chrome channel to point it at here.
- Frame rate of the WebGL field: same reason.

## Repro

    npm run build:export
    node scripts/serve-static.mjs out &
    node scripts/check-export.mjs out
