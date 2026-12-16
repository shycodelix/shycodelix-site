# mengto.com capture — 2026-12-13

The Room 07 page as it was published, saved the way `refs/live-home/` saves the
shy home: the HTML, every stylesheet, every font, and the scene assets the page
fetches. Nothing here is edited; it is evidence for the frame the room has to
sit in.

| what | files | bytes |
| --- | --- | --- |
| `index.html` | 1 | 8.6 KB |
| `assets/` (13 JS chunks, index CSS, woff2 fonts) | 41 | 2.9 MB |
| `objects/` (10 gzip-compressed scene objects) | 10 | 3.1 MB |
| `arrival/` (57 webp stills used by the arrival sequence) | 57 | 2.2 MB |
| `materials/`, `api/` (one JSON stub) | 2 | 0.1 MB |
| **total** | **87** | **8.24 MB** |

## How it was taken

    curl -sSL https://mengto.com/ -o refs/mengto/index.html
    # then, for each href/src in the HTML: curl --create-dirs -o refs/mengto/<path> <url>
    # the CSS @font-face and every url() in the 13 chunks were followed the same way

## Offline check

    python3 -m http.server 3011 --directory refs/mengto

Served at `http://localhost:3011/`. The page boots, lays out and renders its
WebGL scene with no network. The only 404s in the console are
`/api/puzzle-progress` (the live site's own API, deliberately not captured) and
`assets/air-volume.worker-DGYBOpR6.js`, an optional audio worker the page only
fetches after a microphone is granted.

## What the frame gave the room

- A single full-bleed canvas, not a panel with a border.
- The interface floats over it in two corners only: an eyebrow + title + chip
  row top-left, a hint + readout bottom-left/bottom-right.
- A 16:10-ish scene window: the camera sits at eye height, wide (≈56°), with
  the room's back wall in the middle third.
- Nothing is letterboxed; the scene is cropped by the window, never scaled down.
