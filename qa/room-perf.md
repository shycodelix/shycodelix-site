# Room 07 — performance, measured 2026-12-13

Route: `/os/desktop` (the desk), app: `ROOM_07.EXE`. The room replaced the old
open world in the same commit that deleted it, so every "before" below is either
the old room's own number or the same build with the room imported statically.

All numbers come from this machine, a cloud VM with **no GPU**. Chromium falls
back to SwiftShader (software rasterisation), so frame rate is a floor, not what
a real GPU does. Draw calls, triangles, JS bytes and timings are exact.

## Before / after

| measure | before | after | command |
| --- | --- | --- | --- |
| eager JS on `/os/desktop` (gzip) | 435 KiB (three.js in the route chunk, 40% of the page in one 174.5 KiB chunk) | **253 KiB** (−182 KiB, −42%) | `npm run check:export` |
| JS files on the route | 14 | 14, but three.js + the room moved to a lazy chunk | `npm run check:export` |
| draw calls in the room | — (old world deleted, no comparable scene) | **92** | `window.__room07.calls` |
| triangles | — | **2,882** | `window.__room07.triangles` |
| devicePixelRatio in use | — | **2** (native, no downscale) at 1440 and 390 | `window.__room07.dpr` |
| `/os/desktop` DOMContentLoaded | — | **80 ms** | Playwright `performance.getEntriesByType('navigation')` |
| `/os/desktop` load event | — | **344 ms** | same |
| first contentful paint | — | **624 ms** | `performance.getEntriesByType('paint')` |
| transfer for the desk page | — | **2.05 MB** (13 JS + CSS + fonts + images) | resource entries, `transferSize` |
| desk page TTFB from `out/` | — | **2–15 ms** (localhost static) | `curl -w %{time_starttransfer}` |
| click dock item → room ready | — | **3.25 s** (175 KiB three.js chunk fetch + first compile, software GL) | Playwright, `waitForFunction(() => window.__room07.ready)` |
| frame rate at 1440, DPR 2 | — | **2–6 fps** in SwiftShader | `window.__room07.fps` |
| frame rate at 390, DPR 2 | — | **5–6 fps** in SwiftShader | same |

**The ≥60 fps target is not met on this machine and cannot be measured here.**
92 draw calls and 2,882 triangles at 1440 is a trivial GPU frame; the 2–6 fps is
software rasterisation of ~2.1 M pixels per frame with `MeshStandardMaterial`.
Two changes made during this work moved the number the right way and are kept:
the transmission pass is gone (glass and the sign cover are lit, not refracted —
that pass rendered the whole scene a second time and took draw calls from 180 to
92, triangles 5,756 → 2,882), and the room no longer re-renders React every
frame (a `setReady` loop). What a real GPU does with this room is unverified.

## Repro

    npm run build:export
    node scripts/serve-static.mjs out &          # port 3001
    node /tmp/perf.js                            # Playwright script used above
    npm run check:export                         # per-route JS budget + lazy chunks

## Budgets the gates enforce

- `check:export`: per-route gzip JS budget (heaviest page 278 KiB of 360 KiB),
  three.js out of `/os`'s eager chunks, every lazy chunk size listed.
- `check:craft`: population budget tapers outward (hero ≥ near ≥ far).
- `check:motion`: no downgraded motion, no transition on layout properties.
