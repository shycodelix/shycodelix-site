# Performance

All numbers were taken on 2026-12-13 in this workspace, one run each.

## Build

```
rm -rf .next && /usr/bin/time -f "%e s" npm run build:export     # cold
npm run build:export                                             # warm
```

| run | wall time | result |
| --- | --- | --- |
| cold (no `.next`) | 8 s | `BUILD_EXIT=0`, `✓ Compiled successfully in 4.3s` |
| warm | 4 s | `WARM_EXIT=0` |

## Home route

Ours: `node scripts/serve-static.mjs out` on 3001, then Playwright at
1440x900, one navigation, `waitUntil: "load"`:

```
node -e "…performance.getEntriesByType('navigation')[0], resource encodedBodySize…"
```

Live target: the same probe against `https://shy-jble.freemilk.app/`.

| metric | repo build (local static) | live target (network) |
| --- | --- | --- |
| TTFB | 5 ms | 360 ms |
| DOMContentLoaded | 79 ms | — |
| full load | 394 ms | 854 ms |
| HTML transfer | 174 KB | — |
| JS gzip | 544.8 KB | 209.1 KB |
| CSS gzip | 324.6 KB | 49 KB |
| images loaded at fold | 1762 KB | — |

## What this says

- Build and first paint are not the problem.
- The home ships **2.6x more JavaScript and 6.6x more CSS than the live target**.
  Cause: `/` mounts inside the site layout, which hydrates the whole shell, and
  `app/live-home/home.css` is the union of all 7 stylesheets the live page
  links. The live page loads only the chunks and sheets its route needs.
- No "100x" claim is made. This build is not faster than the live page; it is
  heavier. Splitting the shell out of `/` and shipping only the reader sheets is
  the fix, and it is not in this pass.

## Not measured

- Lighthouse: not run (no local Lighthouse binary, and the page's field canvas
  crashes headless Chromium here at full-page capture size).
- A "before" build of the previous `/` from this repo: not built. The live
  target above is the honest network comparison, not a like-for-like rebuild.
