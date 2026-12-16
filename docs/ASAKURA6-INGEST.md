# Recompiling a spec-sheet folder into Avante cars

This is what the engine does with a folder of car specification sheets — the
kind that ships inside a racing game's data directory. The short version: the
**numbers** are recompiled into this engine's own handling curves, and the
**assets** are left where they are.

## What the "Asakura 6" archive actually is

The 8.25 GiB zip shared for this pass is an arcade dump, not a source project:

| | |
|---|---|
| Contents | *Wangan Midnight Maximum Tune 6* (Namco ES3) + a TeknoParrot launcher |
| Files | 24,742 |
| Biggest | 233 MB `.wmv` movies, 60 MB `.nub` music, `[SYSTEM]` NTFS metadata |
| Media | 1,317 `.tex`, 593 `.mdl`, 371 `.nud`, 9,298 `.nut`, 4,777 `.lua` |
| Car data | 147 `data/car/specification/*_Specification.lua` sheets |

Three consequences, all of them the reason this document exists:

1. **The art, audio and code are not ours to redistribute.** Models, textures,
   music and the game's own scripts belong to the rights holders. Nothing from
   those extensions is copied into this repository, `public/`, or the deployed
   site — not one byte.
2. **8.25 GiB cannot live in this workspace.** The project is checkpointed, and
   a single chat's checkpoint is capped well below the archive. The dump stays
   outside the repo.
3. **The specification sheets are data.** Horsepower, displacement, gear count,
   drivetrain and tyre width are facts, and facts are what a handling model is
   built from. Those are read, numbers only.

The archive was inspected without downloading it: the zip's central directory
was fetched as a 4.8 MB byte range, which lists all 24,742 entries, and the 18
sheets used here were pulled as ~7 KB ranges and inflated in memory.

## The pipeline

```sh
# 1. Extract the sheets you have a right to read (never commit them).
#     e.g. data/car/specification/*_Specification.lua — 147 files, ~140 KB each

# 2. Recompile the numbers into the engine's roster.
node scripts/import-asakura.mjs path/to/specification --out data/asakura6.json
# import: 18 cars from 18 sheets -> data/asakura6.json
# import: drivetrains {"RWD":8,"AWD":7,"FWD":1,"MR":2}, 12 turbo / 6 NA
```

`data/asakura6.json` is 7 kB: per car the stated facts (`hp`, `cc`, `tires`,
`gears`, `turbo`, `drive`) and the five numbers this engine drives on (`top`,
`accel`, `grip`, `spool`, `drift`), plus `driveBy` recording whether the
drivetrain came from the sheet's comment or its code table.

`packages/avante-engine/src/asakura.js` is dependency-free and exported from the
engine barrel, so a standalone extraction gets it too.

## How a spec becomes feel

The parse is textual on purpose — `Key = value, -- comment` per line. A Lua
chunk is code; code from a file is parsed, never executed (there is a test for
exactly that, using an `os.execute` value).

The derivation is anchored to the shipped coupe — 280 hp, RWD, turbo, `top: 83`,
`accel: 9.4` — so a 280 hp car lands on the car the district was tuned around:

| output | formula | why |
|---|---|---|
| `top` | `83 · (hp/280)^0.28`, clamped 46–104 | power over drag is sub-linear |
| `accel` | `9.4 · (hp/280)^0.34 · drive · (1 + (gears−6)·0.012)` | power-to-weight is the first term; the drivetrain is the second |
| `grip` | `drive.grip + (tire−225)/1000`, clamped 0.55–0.95 | 100 mm of section width is worth ~0.1: a tune, not another car |
| `drift` | `drive.drift · (1 + (hp−280)/2200)`, clamped 0.6–1.6 | more power is looser, whatever is driving |
| `spool` | turbo: `0.5 + (cc−1600)/6000`; NA: `0.66 + (cc−1600)/9000` | a turbo arrives late; an engine with none arrives immediately |

Drivetrain terms: RWD `accel 1 / grip 0.78 / drift 1.2`, FWD `0.96 / 0.72 /
0.85`, MR `1.05 / 0.8 / 1.15`, AWD `1.08 / 0.86 / 0.9`.

The sheets' `DriveSystem` code skips values (0 FR, 2 MR, 3 4WD, 4 M4WD, 6 FF), so
the parser prefers the trailing comment — `DriveSystem = 6, --FF` — and only
falls back to the code table. `driveBy` in the output says which answered.

Sanity check on the 18-car sample: the AE86 lands at `top 66.95 / accel 7.15`,
the R34 GT-R at `83 / 10.15` (AWD: quick off the line, hard to slide), the FD3S
at `83 / 9.29`, the Lamborghini at the 104 ceiling with AWD grip, and the DC2
Integra is the only FWD car in the set — exactly the shape the drivetrain table
predicts.

## What is *not* included, and why

- No `.mdl`, `.nud`, `.tex`, `.nut`, `.nub`, `.wmv`, `.lua` or `.bin` file.
- No 3D geometry is converted: this engine's district is procedural and
  instanced, and importing a 200 MB mesh set is neither possible in a Worker nor
  licensed.
- No lap times, ghost data or course layouts.

If the goal is to *drive* cars that feel like that game, the extension point is
`data/asakura6.json` in the garage: `profileFromFields` already returns the five
numbers the vehicle model reads, so a future pass can add a reference class
alongside the five fictional machines without touching the physics.

## Driving them: the reference class

`lib/openworld/garage.js` is what makes the recompiled cars usable. It reads
`data/asakura6.json`, gives every row the three things the vehicle model and the
renderer actually ask for — an id (`ref:AE86`), a body (the district's coupe
mesh) and a paint (a deterministic colour per id, so the same car looks the same
after a reload) — and appends them to the stock five.

The garage is then one list for four consumers:

- `lib/openworld/save.js` builds its `vehicle`/`owned` enums from `GARAGE_IDS`,
  so a reference car survives a reload and an unknown id still costs only itself.
- `components/openworld/PauseMenu.js` renders the select in two groups,
  *District* and *Asakura 6 reference*, and prints the selected car's blurb.
- `components/RoomWalk.js` looks the car up through `garageById` for the paint,
  the underglow, the bodyscale and the HUD line.
- `?debug=1` reports `garage` and `garageReference` beside the rest of the state.

A reference car is a handling profile, not a model: the district has one
drivable body, and what changes between an AE86 and an R35 is the five numbers
`profileFromFields` derived. The blurb says so on the menu, so nobody has to
guess where the numbers came from.
