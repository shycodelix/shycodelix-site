# Home page height, 390 and 1440 side by side

Measured 2026-12-25T21:00:33.596Z at site commit `d57733c04181f75133ab5edcb772ce5165da9dba` with Playwright Chromium on the fresh static export (`npm run build:export`). This is a headless measurement, not a human visual review.

## Reproduce

```bash
npm run build:export
node scripts/serve-static.mjs out &
npm run measure:home:height
node --test scripts/test-home-height.mjs
```

`measure:home:height` writes `qa/refs/home-heights.json` and prints the same table. `test-home-height.mjs` is the named deterministic check; it runs in `npm test`.

## Current numbers

| metric | 390x844 | 1440x900 |
| --- | --- | --- |
| page height | 8903 | 7771 |
| document overflow | 0 | 0 |
| ledger | x0 y709.23 390x306.5 | x160 y900 1120x178.5 |
| ledger head | x16 y725.23 358x26.5 | x184 y920 1072x26.5 |
| featured head | x20 y2619.14 350x42.31 | x72 y2057.5 1296x118.67 |

| section | 390 y / height | 1440 y / height |
| --- | --- | --- |
| ho-hero | y 0 / h 709.23 | y 0 / h 900 |
| ho-intro | y 1015.73 / h 1207.81 | y 1078.5 / h 620 |
| ho-play-sec | y 2223.55 / h 351.59 | y 1698.5 / h 299 |
| ho-featured | y 2575.14 / h 2832.95 | y 1997.5 / h 2072 |
| ho-what | y 5408.09 / h 1299.95 | y 4069.5 / h 1217 |
| ho-clients | y 6708.05 / h 1688.7 | y 5286.5 / h 1491 |
| ho-close | y 8396.75 / h 208.31 | y 6777.5 / h 420 |
| ho-foot | y 8605.06 / h 297.63 | y 7197.5 / h 573 |

## Why 6447 changed to 8779

- The 6447 figure came from a stale or partial pass-17 export before all home CSS was applied. Its recorded `.ho-ledger-head` was 11px high and the ledger was 291px high at y 677.64; the current CSS computes `.ho-ledger-head` as line-height 15.5 + padding-bottom 10 + border-bottom 1 = 26.5px, and the ledger is 306.5px high at y 709.23.
- No home height code change caused a 6447 regression. A fresh export of the current source measures 390 = 8903 and 1440 = 7771 with no horizontal overflow, and the ledger head is 26.5px at both widths. The 11px box in the old file cannot come from this CSS.
- The stated 8779 was the real 390 height before R-405. R-405 (`5f88f7e1`) added five creator credits and changed `.ho-clients-wall` from a fixed 252px height to `height: auto`. At 390 the wall is two columns of 62px rows: 21 credits made 11 rows (ceil(21/2)), 26 credits make 13 rows (ceil(26/2)), so two extra rows add 2 × 62 = 124px. 8779 + 124 = 8903. The 390 clients section is 1688.7px now; 1688.7 − 124 = 1564.7px before R-405.
- At 1440 the clients section keeps its fixed 1491px height, so the page height stays 7771.
- Invariants tested: every view's page height is the rounded bottom of its last section; each section stays inside the page; ledger head height is line-height + padding-bottom + border-bottom; the stale 11px head fails that box invariant; the 390 credit wall delta is exactly 124px.
