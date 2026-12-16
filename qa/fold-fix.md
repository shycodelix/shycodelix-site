# Fold fix — home at 1440 × 900 and 390 × 844

Date: 2026-12-13. Capture: `refs/live-home/index.html`, served at :3010.
Live build: `npm run dev`, :3000. Both measured in headless Chromium, JS off so
the CSS boxes are compared, not an animation frame.

## Cause

`app/live-home/measured.css` loaded after the capture's `home.css` and pinned
pixel sizes at `min-width: 1000px`:

    #live-home#live-home .rd-hero-plate:nth-child(1) { width: 327.7px; height: 306.6px; }
    #live-home#live-home .rd-hero-plate:nth-child(2) { width: 199.5px; height: 275.4px; }
    #live-home#live-home .rd-hero-plate:nth-child(3) { width: 213.7px; height: 209px; }
    #live-home#live-home .rd-cta { width: 260.4px; height: 54px; }

Those numbers are bigger than the capture's plates (208 × 150.7) and its pill
(110.6 × 44.2), so the plates reached into the centre column and the pill pushed
the intro. The capture's own CSS was right; a second stylesheet overrode it.

## Fix

`measured.css` is deleted. `app/live-home/skin.css` keeps only colour (accent
`#FE3C01`, page field) and the corner-bar hide. It sets no width, height, inset
or offset. The capture's `home.css` owns every box again.

## Bounding boxes against the capture

Δ = live − capture, in px, (x, y, width, height). Every row is 0.

| element | live (1440) | capture (1440) | Δ |
| --- | --- | --- | --- |
| h1 (`.rh`) | 360, 112.4, 660, 558.1 | 360, 112.4, 660, 558.1 | 0,0,0,0 |
| intro (`.rh-sub`) | 360, 526.4, 504, 114.1 | 360, 526.4, 504, 114.1 | 0,0,0,0 |
| plates row (`.rd-hero-ident`) | 360, 670.5, 660, 117.2 | same | 0,0,0,0 |
| actions | 360, 706.9, 296.3, 44.2 | same | 0,0,0,0 |
| plate 1 | 28.8, 63, 208, 150.7 | same | 0,0,0,0 |
| plate 2 | 1158.4, 63, 224, 162.3 | same | 0,0,0,0 |
| plate 3 | 28.8, 686.3, 208, 150.7 | same | 0,0,0,0 |
| plate 4 | 1174.4, 686.3, 208, 150.7 | same | 0,0,0,0 |
| CEBU plate | 690.2, 694.5, 72, 72 | same | 0,0,0,0 |
| accent pill (`.rd-cta`) | 360, 706.9, 110.6, 44.2 | same | 0,0,0,0 |
| Résumé link | 360, 706.9, 110.6, 44.2 | same | 0,0,0,0 |
| "selected work" | 1304.6, 21.1, 119.4, 11.2 | same | 0,0,0,0 |
| "open to work" | 1199, 854.4, 113, 16.8 | same | 0,0,0,0 |

At 390 × 844 the same fourteen rows also differ by 0.0 in every field.

## Overlaps

No two sibling elements overlap at 390 or 1440. The pairs a raw box check
reports are containment or the same node matched twice:

- h1 contains intro (`.rh-sub` is inside `.rh`);
- `.rd-hero-ident` contains actions, pill, Résumé and the CEBU plate;
- `.rd-hero-bar` contains `.rd-status`;
- the pill and the Résumé link resolve to the same element.

Shots: [fold-1440.png](fold-1440.png), [fold-390.png](fold-390.png).

Repro:

    node /tmp/fold2.js    # prints the Δ rows for 1440 and 390
