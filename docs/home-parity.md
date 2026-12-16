# Home parity — 2026-12-15

Patch set `home-parity/0001` applies to `shycodelix-site` main at `f9bd9724`.
It fixes the home reveal/wheel fault and rebuilds `/` against Andy's
2026-12-15 measurements. Content uses only Andy's 13 works, 21 clients and
existing photos/videos. No reference links are loaded.

## What changed

- `Reveal` settles `in` once and restores it on `pageshow`/`popstate`; it no
  longer removes the class when a section leaves the viewport.
- Home renders `<HomeView />` directly: no Lenis, ScrollTrigger or GSAP scroll
  wrapper. `Cursor` no longer keeps the GSAP ticker alive; it self-stops at rest.
- Hero, intro statement, play band, 13 work rows, orange what-i-do band,
  black clients band with 21-logo wall, closing CTA and footer match the
  measured boxes at 1440. Heads are 129px Outfit 600.
- Corner labels are `shy*` tl, `work` tr, `about` bl, `play` br, with white
  inversion over orange/black bands.
- Two pre-existing room07 failures on main are fixed so the apply-set gate runs:
  shooter wave starts with side margins (it lost in <0.5s from edge bouncing),
  and the doorway/desk camera route is restored in `Room07.js`.

## Measured result (local Chromium, 1440×900 and 390×844)

| Check | Before (live main) | After (local patch) |
|---|---:|---:|
| page height | 10434 | 8572 |
| heading size | 118px h1 | 129px Outfit 600 |
| images / videos | 16 / 0 | 65 / 12 (reference 34 / 6) |
| featured work* box | — | y 1819 h 2072, white |
| what i do* box | — | y 3891 h 1217, rgb(255, 98, 0) |
| clients* box | — | y 5108 h 2471, black |
| reveal opacities | sections could hide | all 7 = 1 at load/jump/wheel/reload/back |
| horizontal overflow | — | 0px at 1440 and 390 |

Screenshot proof for the local build:
`qa/home-1440.png`, `qa/home-390.png`, `qa/home-1440-fold.png`,
`qa/home-390-fold.png`, and `qa/reveal-{1440,390}-*.png`.

## Standing rules

1. **Speed.** This is not a primitive-speed section; the fault was a blocked
   main thread. CDP probe, live old vs local new: idle 3s ScriptDuration
   21ms -> 3ms, TaskDuration 119ms -> 80ms; 5 wheel events 962ms -> 887ms
   reaching y 5974 -> 6000; long tasks `[63,145]` -> `[51,52,94]`.
   The comparisons are live-vs-local, not apples-to-apples, and Andy's live
   10s wheel timeout was not reproduced locally or on the live page in headless
   Chromium. The change removes the always-on Lenis/ScrollTrigger/GSAP loops.
2. **Lines.** Whole set: 2673 added / 757 deleted across 21 files (15 existing
   files: 2401 added / 757 deleted; 6 new files: 272 lines). Cannot halve the
   removed lines honestly: 356 removed lines are the old `app/home.css`
   replaced by the 1427-line measured stylesheet, plus updated tests/measure
   scripts and the measured JSON.
3. **Bug fixes as property tests.** `scripts/test-home-reveal.mjs` was written
   first and failed before the fix (`revealState.js` missing). It now checks
   reveal monotonicity over 500 arbitrary event sequences, plus source claims:
   no class toggle/remove, no `isIntersecting`, `pageshow`/`popstate` present,
   seven Reveal sections, no reduced-motion branch, no Lenis/GSAP on home.
   Added to `scripts/test.mjs`.
4. **Invariants and proof.**
   - Reveal visibility is monotone: once `in`, never hidden. Counterexample
     before: an intersection leave toggled `in` off -> opacity 0. Proved by
     property test `nextReveal` in `scripts/test-home-reveal.mjs`.
   - All 7 reveal sections (`ho-intro`, `ho-play-sec`, `ho-featured`,
     `ho-what`, `ho-clients`, `ho-close`, `ho-foot`) are opacity 1 at 390/1440
     after load, jumps, wheel to y 6200, reload and back. Proved by real
     browser `scripts/measure-home-sections.mjs` (no forced CSS opacity).
   - Box stack and page height: hero 0/900, intro 900/620, play 1520/299,
     featured 1819/2072, what 3891/1217, clients 5108/2471, close 7579/420,
     foot 7999/573; total 8572. Proved by measure script; CSS values guarded by
     `scripts/test-home-sections.mjs`.
   - Corner mapping and inversion: `shy*`/`work`/`about`/`play` in tl/tr/bl/br;
     pure point test gives invert over orange/black, ink over white. Proved by
     `scripts/test-corner-labels.mjs` and measured at runtime.
   - 21 clients are the 10 brand-wall marks plus 11 wordmarks, with real files;
     the wall renders 21 logos. Proved by `scripts/test-home-sections.mjs`.
   - Statement keeps every word and wraps at 390 without clipping or overflow:
     unit spans are inline-block; measured statement fits, docOverflow 0.
   - Motion never reduced; no reduced-motion branch anywhere on home. Proved by
     source tests and `node scripts/check-motion.mjs app components lib`.

## Gates run

- `npm test`: 519 pass, 1 skipped, 0 fail (520 tests).
- `npm run typecheck`: 0.
- `npm run check:avante`: 0 (25 exports, 87 kB of 96 kB, smoke ok).
- `node scripts/check-motion.mjs app components lib`: clean.
- `npm run build:export`: 0.
- `node scripts/measure-home-sections.mjs`: all boxes, colours, counts, labels
  and reveal opacities pass at 1440 and 390.
