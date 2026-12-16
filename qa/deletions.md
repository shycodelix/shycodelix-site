# Room 07 — what was deleted

| commit | what | lines out | lines in | lines left in the room |
| --- | --- | --- | --- | --- |
| `5f910ff1` remove broken room | `components/room07/` (6 modules + CSS), `scripts/test-room07.mjs`, the `ROOM_07.EXE` registry row, the dock item, the desk icon, two menu entries, the old test's three assertions | 1 352 (room) / 4 423 (commit, all files) | 2 974 (commit) | 0 |
| `b6f31080` rebuild Room 07 | the room comes back as one module and one stylesheet, plus `scripts/room-bench.mjs`, `scripts/test-room07.mjs`, `qa/room-perf.md`, `qa/room-invariants.md` | — | — | 450 (JS 279, CSS 100, qa 71) |

The old room was six modules (`Room07.js`, `scene.js`, `geometry.js`, `books.js`,
`cartridges.js`, `consoles.js`, `sign.js`, 1 254 lines) plus 98 lines of CSS.
The new room is one scene module and one stylesheet: **450 lines against 1 352,
so two thirds of the code is gone** while the five objects, the interface frame
and the accessible list remain.

Deleted with it: the `dynamic` import comment that promised a 175 KiB three.js
chunk with the dock; `app/room-07/` (a bench-only route that pushed its own
route over the 360 KiB JS budget); `lib/openworld/` for the old walkable world
stays because the desk still reads its settings.

Gates after the deletion: lint, typecheck, `npm test` (139 tests), `check:export`
and the Workbench browser flow all pass; the numbers are in the final message.
