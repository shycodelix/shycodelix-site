# Room 03 — the PC, and the three games on it

The renamed studio retains the original `room07` identifiers, routes and saves.

The monitor in the Streamer Room is one object in the room. It runs three games,
and they run inside the room: no route, no new page, no second scene. The room's
own canvas keeps rendering behind the panel.

## Where it lives

| file | what it is |
| --- | --- |
| `lib/room07/arcade.js` | the three games as pure state machines, no DOM |
| `components/room07/Arcade.js` | the screen: one 240×160 canvas, the pad, the store |
| `components/room07/Room07.js` | opens it from the console; the PC is `mode === "console"` |
| `scripts/test-room07-arcade.mjs` | every rule below, driven in Node |

## The games

| game | machine | rules | loses when |
| --- | --- | --- | --- |
| NIGHT RUN | MEGA | three lanes, traffic advances as distance, speed rises with score | a car crosses the nose in your lane |
| BLOCK STACK | C-64 | ten columns, seven piece shapes, rotation, hard drop, line clears (1/2/3/4 rows = 100/300/600/1000), level every 8 lines | a new piece cannot enter at the top |
| LAST LIGHT | CRT | seven columns, three waves, a shot per press, one alien per hit, +50 a cleared wave | the wave reaches the floor, or three hits |

Each has start, pause, resume, restart, a score, and an end state. A run keeps
its seed, so a restart replays the same traffic, pieces and waves.

## Controls

| action | key | thumb |
| --- | --- | --- |
| left / right | ← → or A D | the two 44 px arrow buttons |
| fire (LAST LIGHT) | ↑, W or Space | Fire |
| rotate (BLOCK STACK) | X or ↑ | Rotate |
| drop (BLOCK STACK) | Space | Drop |
| start / resume | Enter | Start / Resume |
| pause | P | Pause |
| restart | R | Play again |
| back to the list | Esc | Games |
| back to the room | Esc from the list | Back to the room |

Held arrows and a held Fire repeat at 120 ms, so a thumb on the pad steers the
same way a held key does.

## Kept in the browser

`shycodelix.room07.arcade.v1` — one small map of `{ gameId: best }`. A browser
that refuses storage still plays; the best is a convenience, not the game.

## Cost

- The panel draws to its own 240×160 canvas, so it cannot compete with the room
  for the WebGL surface.
- The run lives in a ref and is published to React at most four times a second
  (immediately on a status change), not once per frame.
- The room's frame loop is untouched: `tick` has no early return on the mode and
  still calls `renderer.render(scene, camera)` behind the panel.
- Draw calls stay at six: the two consoles and the CRT are scenery in the merged
  shell, and each game names the machine it runs on instead of adding three ray
  targets.

## Invariants, and where each is proved

| invariant | proved by |
| --- | --- |
| a click on a book never opens the door behind it | `test-room07-skills.mjs`, `pick()` — 200 runs |
| a page turn never stretches the print | `test-room07-skills.mjs`, `leafAt()` — 200 runs |
| a cartridge always returns to its slot | `test-room07-skills.mjs`, `setBack()` — 200 runs |
| the sign never blanks | `test-room07-skills.mjs`, `signAt()` over 120 s at 50 ms |
| closing a game returns to the room at the same spot | `test-room07-arcade.mjs` — the exit is `close()`, which never touches `walkRef` |
| the room's frame rate holds while a game is open | `test-room07-arcade.mjs` — the loop has no mode guard, the panel publishes at 4 Hz |
| a run only moves while playing | `test-room07-arcade.mjs` — a paused run is the same object, 30 steps later |
| score never falls while playing | `test-room07-arcade.mjs` — 900 steps per game |
| the racer can lose | `test-room07-arcade.mjs` — no input ends in `lost` within 120 s |
| the stack is always 16 × 10 | `test-room07-arcade.mjs` — 600 drops |
| four quarter turns are the piece again | `test-room07-arcade.mjs` |
| a full row clears and scores | `test-room07-arcade.mjs` |
| the last wave, cleared, wins | `test-room07-arcade.mjs` |

## Limits

- **No frame time was measured.** This device has no shell and no browser
  timing, so the 35 fps at 390 and 60 fps at 1440 targets are unproven here. The
  cost argument above is structural, not a measurement.
- The two consoles are not separate ray targets. Clicking the shelf is one
  interaction — the monitor — and the machine is chosen per game. That is a
  deliberate trade to keep six draw calls, and it is the one place this room is
  not literal about "use both consoles".
- The games are drawn with canvas 2D at 240×160 and scaled by CSS, so they are
  pixel art by construction; there is no bitmap asset and no upscale of one.
