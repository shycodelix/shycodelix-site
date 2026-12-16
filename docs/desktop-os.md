# The desktop OS: invariants

Both OS doors — `/os/desktop` and `/os/creator` — draw one component,
`components/desktop/DesktopShell.js`. The window manager is data in
`lib/desktop/windows.js` and `lib/desktop/layout.js`.

| Invariant | Proof | Counterexample risk |
|---|---|---|
| Exactly one window is focused at any time. | `scripts/test-desktop-wm.mjs`: "z is a strict total order after opening, focusing and closing" (fast-check over random open/focus/close/minimise/restore/cycle sequences; the highest live z is unique at every step). | Two windows with equal z after a saved session — fixed by `sanitizeWindows`, which the hydrate test drives with junk input. |
| z is a strict total order. | Same test: `new Set(zs).size === zs.length` after every step; close renumbers the stack. | A hole in z after a close; the old code left the hole. |
| A window never goes below its per-kind minimum. | `MIN_BY_KIND` in `lib/desktop/layout.js`; test "a resize never goes below the window kind's minimum" over all eight edges and ±2000 px. | The old code held one floor (300×190) for every kind. |
| Resizing the west or north edge never moves the opposite edge. | Test "resizing the west or north edge never moves the opposite edge". | The old code moved `x` and `w` independently. |
| A snapped window stays inside the work area. | Test "a snapped window is inside the work area" over random rects, then `clampWindow`. | — |
| A snap guide exists only while a window sits on the guide's line, within 8 px. | Test "snapping returns a guide only inside the threshold and lands on the line"; also idempotent. | Guide during a half-screen spill: the shell draws it on purpose while the window is out past the edge. |
| Tab stays inside the focused window; it wraps at both ends. | `nextTrapIndex` (pure) + test "Tab wraps inside the window and never leaves it"; measured in a browser: 6 of 6 Tab presses and one Shift+Tab stayed inside. | Escape inside a text field: the field keeps it, by design. |
| Escape closes the focused window, unless a text field has focus. | Browser measurement: 2 windows → 1 with focus on the body; 2 → 2 with focus in the terminal input. | — |
| Both OS pages share one shell. | `scripts/test-os-shell.mjs`: both pages import and render `DesktopShell`; no page carries its own `.mb`, `.desk-dock` or `desk-win`; exactly one file draws a window frame. | `/os/creator` used to render the room page and no desk. |
| The menu bar names the app that owns the focused window; the dock shows run state. | `test-os-shell.mjs` (structure) and the feature itself: `focused.title` in the first menu label, `data-running` on dock items. | A minimised window: `topWindow` skips it, so the bar names the next live window. |
| The creator window never frames the desk route. | `test-os-shell.mjs`: no `src="/os/creator` in `AppBody.js`; the frame loads `/`. | A frame of `/os/creator` is a desk inside a desk. |

Measured on 13 Dec 2026, headless Chromium at 1440×900:

- CLS `/os/desktop` load: 0. Window open: 0. Window close: 0. `/os/creator` load: 0.
- Desk ambient: dock icon floating, 35 fps in this software renderer, 57 fps without it.
  The ambient stays; the numbers are here so nobody has to guess.
- Focus ring on a window control: `2px solid rgb(254, 60, 1)`.

## What the sweep and the gates changed (13 Dec 2026)

Deleted, because nothing imported them:

| file | lines removed |
|---|---|
| `components/Desktop.js` (the desk before the re-shell) | 1583 |
| `components/Nav.js` | 311 |
| `components/MotionSprites.js` | 120 |
| `components/pointerDrift.js` | 77 |
| `components/WordRows.js` | 59 |
| `components/Parallax.js` | 27 |
| `components/RoomGate.js` | 18 |

Also removed: `DESK_SHORTCUTS` from `packages/desktop/index.js` (114 → 104 lines, no
caller) and `hitTest` from `lib/desktop/layout.js` (151 → 142, no caller). Total
removed this turn: 2 195 component lines plus 19 export lines.

CSS was not cut. A scan finds 2 537 class references with no literal match, but
most sit in generated sheets (`app/live-home/home.css`, 1 636) and are built from
template strings at runtime. Deleting by regex would remove classes that only
appear as `${name}` in a component, so the count is reported and the cut is not
made.

New invariants from this turn:

| Invariant | Proof |
|---|---|
| The OS chrome owns the top and bottom edges: no site corner label is drawn on an OS route. | `scripts/test-os-chrome.mjs` (box measurement in a real page, both routes). Measured after: 0 `.cb` boxes; bar 1440×30 at y 0; dock 429×60 at y 832. |
| The frame-rate readout prints a measured number or a dash, never `0 fps`. | Same test; measured after: `34 fps` on `/os/desktop`, `—` on `/os/creator` before the counter has 30 frames. |
| Nothing on the home page ships a polyfill for a browser the site does not support. | `browserslist` in `package.json`; live gzip of the home page's scripts measured before and after. |

## Gates, run on the whole repo (13 Dec 2026, head `e844ea24` + sweep)

`check:design`, `check:components`, `check:desktop`, `check:craft`, `check:props`,
`check:licences`, `check:export`, `check-motion`, `test` (396 tests),
`check:contrast` (contrast-audit `--desk`, zone light, zone dark, caption),
`check:a11y` — all pass. `check:a11y` reports 71 surfaces, 2 593 rules, 0 failing
violations, 0 console errors.

## The home page's JavaScript budget

Measured by `scripts/measure-home-js.mjs`: a real page load, then
`performance.getEntriesByType("resource")` filtered to scripts, summed by
`transferSize`. That is the bytes a browser really fetched. On 13 Dec 2026,
live (`shycodelix.vercel.app`, deployment `dpl_2SHnDYozHPYHRHcwZjDQ3mrPQatX`):

| width | scripts | transfer | budget |
|---|---|---|---|
| 1440×900 | 13 | 181.7 KiB | 209.1 KiB |
| 390×844 | 13 | 181.7 KiB | 209.1 KiB |

Two corrections to what an earlier note said:

1. **The polyfill chunk is `nomodule`.** The live HTML still carries
   `<script src="/_next/static/chunks/polyfills-….js" noModule="">`. A modern
   browser never requests it, so it never costs a visitor a byte. `browserslist`
   sets the code target (which built-ins the code may use); it does not remove
   that tag. The commit message of `e844ea24` called the 39.8 KiB a cut. It was
   not a cut a visitor can see, and this page is the correction.
2. **Summing script tags is the wrong way to measure the budget.** That sum was
   215.2 KiB because it counted the nomodule fallback. The browser number is
   181.7 KiB. `scripts/check-export.mjs` now skips `noModule` tags for the same
   reason, and `scripts/test-home-budget.mjs` holds both rules: the number comes
   from a resource list, and a nomodule tag contributes zero.
