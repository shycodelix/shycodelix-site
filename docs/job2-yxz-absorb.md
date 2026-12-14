# Job 2: absorbing yanxinzhang.com, what changed and what is open

Status: partial. Corner labels changed in code. Nothing here was run: this session
had no shell, no npm and no browser capture of the changed routes.

## Measured on the reference (1280 x 800, desktop)

Read with the browser on `https://yanxinzhang.com/`, the fixed elements only:

| element | box | text | colour | z |
| --- | --- | --- | --- | --- |
| top bar | 1280 x 64 at (0, 0) | `yx`, `work` | transparent | 3 |
| bottom bar | 1280 x 64 at (0, 736) | `about`, `lab` | transparent | 3 |

Both bars have no background. The four labels are the reference's own set:
top-left `yx` (ours `shy*`), top right `work`, bottom-left `about`, bottom-right
`lab`. `refs/yxz-measured-1440.json` already holds the type values (Outfit
166/166, letter-spacing -6.64, weight 600; statement 36/54; accent #FE3C01).

## Changed

- `lib/corners.js` (new): the four labels as data, `shy*` `/`, `work` `/work`,
  `about` `/about`, `lab` `/os`, and `isCurrent()` for the route.
- `components/CornerBars.js`: renders the four from that list on every route.
  The early returns for `/os` and for the reader are gone. Before, the desk
  and the reader had no corner labels, and the brief asks for them on every
  route. The bottom-right `mail` label is replaced by `about` to match the
  reference.
- `app/editorial.css`: `.cb` z-index 3 to 9700, so the labels sit above the desk
  layers (`desktop.css` tops out at 9600). The 44 px minimum tap target is kept.
- `app/shy.css`: the fixed `body::after` band and the `.cb-bl, .cb-br` override
  are removed. Both gave the bottom pair a bar background.
- `app/reader-mode/reader.css`: the reader's own `body:has(.rv)::after` band is
  removed for the same reason. The bottom padding that keeps text clear of the
  labels stays.
- `scripts/test-reader.mjs`: the old assertion (a fixed band and the
  `.cb-bl, .cb-br` rule) is replaced by the new invariant: no band behind the
  labels, and the reader keeps bottom clearance.
- `components/CornerBars.js`: the spin check keeps `pathname.startsWith("/os/")`,
  which `scripts/test-motion-all.mjs` matches as text.

  - the four labels, their order and hrefs;
  - no early return in the component, so every route draws four;
  - a fast-check property that `isCurrent` never matches `/workshop` for `/work`,
    and that at most one label is current per route;
  - `.cb` keeps 44 px and sits above every `z-index` in `desktop.css`;
  - no `body::after` band in any of the three sheets.

## Not verified

- No test run. `npm test`, typecheck, eslint and `build:export` were not run.
- No capture at 390 or 1440 of `/`, `/work`, `/work/acadarena`, `/os` or the
  room. The labels on the desk and reader now overlap their chrome, and that has
  not been looked at.
- `app/tokens.css` still defines `--cb-band` and `--cb-ground`. Nothing reads
  them now, so they are left in place as dead tokens. Remove them after the
  capture pass.

## Open (not started)

- Remaining section rhythm, spacing and type scale on every route.
- The statement block, inline media inside the type, the display headings.
- The lab grid, and every hover and route transition.
- Desktop OS:
  - Spotlight: Cmd+Shift+K already fires (`lib/desktop/windows.js`, the
    handler takes K with or without Shift), so that item is covered by the
    existing key map. It is not covered by a test.
  - Real fullscreen: no `requestFullscreen` anywhere in the repo. Not built.
  - Borderless and windowed modes: not found in the code. Not built.
  - Window state in one localStorage entry across reloads: not verified.
  - Tile file browser, drag, resize, z-order and close: not checked this pass.
- Motion on every section, window and route: not audited.

## Four rules, for this pass

1. Speed: not measured. No before and after numbers were taken.
2. Deletion: removed the `/os` and reader early returns, the fixed bottom band
   in two sheets, and the `mail` label. About 22 lines out, about 60 in
   (the new module and test).
3. Property tests: `test-corners.mjs` holds the route property and the
   z-index and band checks. Each fix above has a line in that file.
4. Invariants: the labels are assumed to sit clear of the OS menu bar and dock
   by z-index alone. That is written here as a limit, not proven: a window
   dragged under a label is not checked.
