# Avante Open World

The `/os` surface is the shy district, walked in first person on Avante Engine.
It is one raycaster at 320×200 upscaled nearest-neighbour, so it runs on a phone
without a 3D dependency, and it is lit and dressed like a modern open world.

## Addresses

| Address | What you get |
| --- | --- |
| `/os` | The flat creator room: desk, monitor, chat rail, aim trainer. |
| `/os?mode=room` | The walked district. The original address, unchanged. |
| `/os?mode=world` | The same walk, under the name it answers to now. |
| `/os?mode=open-world` | The same walk again. Old links never break. |

## Controls

| Key | Action |
| --- | --- |
| `W A S D` / arrows | Walk (throttle and steer in the coupe) |
| mouse | Look (pointer lock), or drag on a phone |
| `E` | Use what is in front of you; advance dialogue; get out of the car |
| `Space` | Jump on foot, handbrake in the car |
| `C` | Crouch |
| `F` | Swap protagonist (SHY ↔ CREW) |
| `Q` / `Tab` | Quick-action wheel; `1`–`5` picks |
| `V` | Camera: chase, hood, bumper (in the car) |
| `H` | Horn |
| `L` | Headlights |
| `R` | Next radio station |
| `G` | Photo mode (the sim holds still) |
| `P` / `Esc` | Pause menu |
| `Esc` (in a menu) | Settings → pause menu, in that order |

On a touch device the two sticks, **Use**, **Jump**, **Crouch**, **Cam**,
**Persona** and **Pause** are always on, and the pause menu's *Force touch
controls* setting turns them on for a desktop too.

## The pause menu and its settings window

`P` or `Esc` opens the pause menu: resume, photo mode, fast travel (penthouse,
coastal boulevard, neon block, stunt ramp), the world's status (district, street,
vehicle, top speed, drift score, look, engine backend, frame rate) and **Settings**.

Settings opens as a window inside the pause menu, with four tabs:

- **Graphics & Low-Poly** — Modern vs **PSX low-poly**, three presets, quality
  tier, wet reflections, horizon fog, bloom, frame cap.
- **Camera & Controls** — chase/hood/bumper, look sensitivity, head bob, force
  touch controls.
- **Audio & Radio** — sound, volume, station.
- **Avante Engine** — automatic quality (the governor may only demote), backend
  and artifact readout, HUD, radar, reset to defaults.

Every setting applies immediately, is written through the zod schema in
`lib/openworld/settings.js` to `shycodelix.openworld.settings.v1`, and a
malformed stored value falls back per field rather than losing the object.
Escape is layered through `components/escStack.js`: settings close first, then
the menu, and the world only resumes when the menu is gone.

## The world

- **Two protagonists** — SHY (lead, low camera) and CREW · SHYBOT (taller,
  faster, green HUD accent), each with its own remembered position and spawn
  line.
- **The coupe** — the Rust vehicle model owns the gearbox; the room integrates
  its speed into floor metres. Handbrake slides score drift, which pays out in
  hype when the car straightens. The ramp on the north end of the boulevard
  launches the camera if you hit it with speed.
- **Hype / heat** — five stars, persisted, raised by using props, driving,
  drifting and using the boost tool. Reading a prop pauses the decay: attention
  is not exploration.
- **Radio** — three procedural stations; the step and blip pitch follow the one
  that is on.
- **Kiosks** — the street kiosk, the arcade and the sign launch
  `AVANTE_ARENA.EXE`, `WMMTD_XYZ.EXE` and `LANE_CLASH.EXE` in the desktop.
- **Photo mode** — frames the district and freezes the sim without hiding the
  HUD.

## Graphics

The default is the modern pipeline: a four-phase sky (dawn, day, dusk, night)
picked from the district clock, a sun or moon wash near the vanishing point,
horizon haze, wet-asphalt neon reflection, bloom over the street, and headlight
spill. The PSX mode keeps the raycaster and adds quantised wall geometry,
affine texture slide, dither and a scanline, and is available from the HUD's
**Low-poly** switch, the settings window, or the **PSX low-poly** preset.

## Engine packaging

`packages/avante-engine/` is the engine package: `src/engine.js` (runtime),
`src/facade.js` (tier detection, governor, dispose) and the public barrel. The
Rust core is `crates/avante-engine/`. `packages/avante-engine/EXTRACTION.md`
lists exactly what moves to a standalone repository, what stays, and
`node packages/avante-engine/scripts/export.mjs --out ../avante-engine`
assembles it (`--check` lists without writing).
