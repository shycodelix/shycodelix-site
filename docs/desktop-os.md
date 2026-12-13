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
