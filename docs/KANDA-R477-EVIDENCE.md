# R-477 evidence

What changed in the PS2 pass, how it was checked, and what is still open. The
look itself is set by the [art bible](KANDA-ART-BIBLE.md). Baseline: Shy PR 124
head `cf33e2ea`.

## Changes

| Area | Change | Main files |
| --- | --- | --- |
| Home | All rooms rebuilt as baked sets on the same footprints | `scripts/asset-authoring/home*`, `public/assets/skyhouse/*.glb` |
| Windows | A day and night Seoul replaces empty water, plain towers and palms | `seoul-panorama.js`, `seoul-vista.js`, `world-dressing.js` |
| Walking | Feet plant, knees bend, clips loop, elbows fold at a jog | `gait.js`, `avatar.js` |
| Lobby and street | New storefronts, signs, cables, paving, wet road and hill tower | `street-set.js`, `street-surfaces.js`, `street-scene.js` |
| Shops | Shelves, chiller, till, cafe tiles and lamps | `service-scene.js` |
| Harbor | New yard and coupe; the driving physics are untouched | `practice-set.js`, `practice-scene.js` |
| Rain lane | Korean-first signs, one lantern a bar, bare bulbs | `rain-scene.js` |

Unchanged: Engine physics, speeds, hitboxes, room and target IDs, saved state,
prompts and the HUD. No new dependency and no new outside asset.

## Faults found, with a test that failed first

| Fault | Before | After | Test |
| --- | --- | --- | --- |
| Feet slid | 0.97 to 1.05 m/s | under 0.12 m/s | `test-kanda-gait` |
| Jogging knee folded too far | 139 degrees | under 135 | `test-kanda-gait` |
| A toe jumped at the clip seam | 13.8 m/s | under 4.2 times his speed | `test-kanda-gait` |
| The tower sign was cut off by its canopy | hidden from 7 m | clear at 7, 10 and 16 m | `test-street-set` |
| Cushions open along the top, so wood streaked through the headboard | 36 gaps | none | `test-home-sets` |
| Street props on a seventh-floor terrace | hydrant, mailbox, vending machine, car | a bench | `test-kanda-dressing` |

## Independent review

A separate reviewer compared 35 frames with the brief and did no building. Five
of six areas needed work. Fixed since: speckled windows, English-only signs,
terrace props, jogging arms, the island's grey box, hair from behind, hidden
signs, the mart, lobby light, the dark bedroom, and a tower that looked like a
real one.

A second look passed the street, shops, harbor drive and rain lane. It found the
torn headboard, now fixed, and read the jogging arm as straight. That joint
measures at least 55 degrees from the first steps and 62 once settled; the upper
arm is hidden behind his chest in those frames. Left as they are:

- The island's tea cupboard stands forward. It slides and has cups behind it.
- His hands stay open. The licensed rig has no finger bones.
- An arm can brush a wall rail when he jogs right beside it. Fixing that needs a
  wider hitbox, which this pass may not change.

## Performance

Same PC (RTX 5070 Ti), same route, old and new builds in turn. Emulated phone,
not a real one.

| | Old | New |
| --- | --- | --- |
| Downloaded to start | 21.5 MB | 16.8 MB |
| Draw calls at home, desktop / phone | 92 / 65 | 73 / 54 |
| Triangles at home, desktop / phone | 133,557 / 107,385 | 115,521 / 107,565 |
| Rain lane draw calls / triangles at 390 | 49 / 49,890 | 48 / 43,674 |
| Frame interval at home, uncapped, desktop | 0.44 ms | 0.37 ms |
| Frame interval at home, software rendering, 390 | 94 ms | 95 ms |
| Frame interval at home, software rendering, 1440 | 220 ms | 201 ms |

Uncapped intervals are medians of three runs and measure the browser's main
thread. Software figures are medians of three; one old run was disturbed by
other work on the PC. No claim is made for real phones.

## Checks on the final build

- Full suite: 1,092 pass, 31 fail, 1 skipped. The same 31 fail on `cf33e2ea` on
  this Windows PC, mostly from file path handling. None is new.
- Types, licences and design checks pass. Changed files lint clean.
- The rain walk check was out of date. It waited for a greeting the Engine no
  longer uses and failed on the old build too. It now passes at 390 and 1440.
- `workbench-browser` fails the same way on both builds (`/links/`, 404s).

One thing to check on a real phone: after a very fast flick to look around,
Chromium's touch emulation ignores the next tap. A second tap works. It happens
on an empty page as well, so it was left alone.
