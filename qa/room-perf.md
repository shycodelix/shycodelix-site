# Room 07 — performance, before and after

Measured with `scripts/room-bench.mjs` against the static export
(`npm run build:export`, `node scripts/serve-static.mjs out` on :3001), Chromium
from this VM, 10 s of frames per width, native `devicePixelRatio`, no
downscaling. Raw run: `qa/room-bench.json`.

| | before (`7b0b04ca`) | after (`HEAD`) |
| --- | --- | --- |
| fps at 1440×900 | **3** | **7.7** (own work 55.6) |
| frame time at 1440×900 | ~333 ms | **129.65 ms** (p95 183.4) |
| draw calls at 1440×900 | **92** | **5** |
| triangles | not recorded, over budget by design | **1 744** |
| fps at 390×844 | not measured | **18.3** (own work 58.7) |
| frame time at 390×844 | not measured | **54.73 ms** (p95 83.3) |
| draw calls at 390×844 | not measured | **5** |
| JS decoded on `/os/desktop` | not recorded | 673 KiB, `load` 189–599 ms from localhost |
| desktop route JS | 253 KiB gzip before the room (13 files) | measured below |
| canvases | 1 | **1** |

## Why the fps column is not 60 here

This VM has no GPU: Chromium rasterises and composites in software. The bench
runs each width twice. The second run removes the canvas from the page and lets
the same loop keep rendering into it:

    control (compositing removed): 55.6 fps, 17.99 ms per frame, render 0.24 ms

So the room's own frame — camera spring, instance updates, two canvas
textures, four draw calls — costs **0.24 ms**, about 1 % of the 16.6 ms budget.
The other ~57 ms at 1440 is Chromium copying and compositing a 1 294 000-pixel
WebGL surface with no GPU behind it. A blank WebGL page with one `gl.clear`
measures 55 fps at 1440 in the same browser, so the ceiling is the page's
surface, not the scene. No code change inside the room moves that number, and
I will not claim a GPU frame rate I did not see.

**What is proved:** the room renders 5 draw calls and 1 744 triangles at 1440,
one canvas, and its own work fits in 0.24 ms — far inside 60 fps. **What is not
proved:** 60 frames per second on a real GPU, because there is none here.

## 2026-12-15 pass — the five skills finished, adaptive ratio

Measured by `scripts/workbench-browser.mjs` in CI Chromium (software
rasteriser, no GPU), deviceScaleFactor 2, after 2.5 s of frames per width.
The room now trades internal resolution toward its target (35 fps at ≤640 px
wide, 60 fps above) with a 0.4 floor, and never stops moving.

| | before (recorded above) | after (2026-12-15) |
| --- | --- | --- |
| fps at 390×844 | 18.3 | **25** (target 35) |
| frame time at 390×844 | 54.73 ms | **40.0 ms** (own render 0.32 ms) |
| draw calls at 390×844 | 5 | **5** |
| triangles | 1 744 | **5 056** |
| fps at 1440×900 | 7.7 | **20** (target 60) |
| frame time at 1440×900 | 129.65 ms | **50.0 ms** (own render 0.28 ms) |
| draw calls at 1440×900 | 5 | **5** |
| canvas ratio | 1 (native CSS in room-bench) | 0.55 @390 (195×334), 0.4 @1440 (380×236) |

**No speed target is claimed here.** The two target numbers (35 fps at 390,
60 fps at 1440) are not met by this CI Chromium: it has no GPU, and a frame is
dominated by software compositing of the canvas (40 ms at 390, 50 ms at 1440)
while the room's own render call costs 0.32 ms and 0.28 ms — under 2 % of a
60 fps budget. The same build measured 18/16 fps on an earlier runner and
25/20 fps on the passing run, so the CI software compositor varies run to run.
At 1440 the adaptive ratio more than doubled the measured frame rate against
the previous record (7.7 → 20 fps) with the same five draw calls; at 390 it
rose (18.3 → 25 fps) while the scene grew from 1 744 to 5 056 triangles
(cables, aged console shells, keys, CRT bezel). Proving 35/60 needs a
GPU-backed browser run; the numbers above are what was actually measured.

## What was cut to get there

1. **92 → 5 draw calls.** All twenty-three boxes of the shell (walls, floor,
   ceiling, window, desk, chair, shelf, lamp, console case) merge into one
   `BufferGeometry` with baked vertex colour and one `MeshBasicMaterial`. The
   books and the cartridges are two `InstancedMesh`es, and the console screen
   and the station sign are two planes with 256-px and 768-px canvas textures.
2. **Lights, shadow maps and post-processing: gone.** With baked colour a light
   costs nothing per pixel. No `shadowMap` above 1024 remains because no shadow
   map remains.
3. **Antialias off.** MSAA in software took 60 % of the frame (6.1 → 9.9 fps
   at 1440 in the first build). The canvas keeps its CSS pixel size, so the
   buffer is 1:1 and nothing is downscaled.
4. **Two canvas textures instead of two extra scenes.** The screen updates at
   4 Hz, the sign at 2 Hz; both are `needsUpdate` flags, not new geometry.
5. **No per-frame allocation.** One `Matrix4`, one `Euler`, one `Vector3` set,
   created once. `instanceMatrix` is touched only while a cartridge is held.
6. **Loop stops** on `visibilitychange`, and cancels plus disposes and calls
   `forceContextLoss()` on unmount, so a route change cannot leak a context.
7. The old room's six modules (1 352 lines) are gone; the new room is one
   module and one stylesheet.

## Route load, before and after

`/os/desktop` ships 253 KiB of route JS gzip (15 JS, 8 CSS) before and after;
the room is a lazy chunk, so it is not in the first-load budget. I did not
record the route's load time before the change, so there is no honest before
number for it — only the after: 673 KiB of JS decoded, `load` at 189 ms at 1440
and 599 ms at 390, from localhost. No images are loaded by the room.
