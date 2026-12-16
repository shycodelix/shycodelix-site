# Kanda Skyhouse — penthouse first

Kanda Skyhouse is an original interior-first chapter of Avante Open World.
Launch **AVANTE OPEN WORLD** from the desktop Library or visit `/penthouse/`.
The **Streamer Room** tile launches the same runtime, spawning in the studio.
The old 2D district remains available to old callers that pass the
`district-archive` app path; the existing standalone Room 07 and its CRT games
are not deleted. A studio interaction in the new penthouse opens that same
Room 07 module and returns the player to the preserved interior position.

## Interior and actions

- Elevator foyer: sealed lift, whole-home dusk/sunrise controls and entry bench.
- Kitchen/bar: slatted island, stools, dining furniture and a working in-world espresso prop.
- Panorama lounge: TV, radio that plays original synthesized notes, movable ball, and skyline.
- Primary suite: bed, bedside lamp and opening wardrobe.
- Spa bath: shower activation and glass, vanity, and bath fixtures.
- Room 07 studio: on-air desk and the preserved book, cartridge, and arcade experience through the studio archive.
- Every room boundary and player movement runs through Avante Engine’s public
  JavaScript room solver at fixed 60Hz. The published engine has no Rust room solver
  yet; the renderer is Three.js, not a replacement physics engine.

The deck glimpsed from the glass remains scenery. The elevator is sealed and no
outdoor gameplay was added. In-world controls are simulations; going on air is not a real livestream.
Content is not a replication of a Rockstar property or its art.

## Controls

- WASD/arrows or the touch pad to walk; Shift to jog.
- Drag the scene or use Q/R to turn. E or the onscreen Use button operates the nearest fixture.
- V cycles Chase, Eye, and Portrait. Portrait lets you inspect the character without moving.
- Select “Open the original Room 07” in the studio and use “Return to penthouse” to go back.

## Assets and verification

- The character is the existing Grab3D clothed male `/assets/open-world/characters/q-toonshooter-runner-casual-male.glb` in the checked-in Open World manifest (CC0 1.0, skin and real walk/run animation clips). [Original source](https://grab3d.com/models/characters/man-in-t-shirt/).
- The interior structure, furnishing mesh designs, skyline and effects are new original geometry; no third-party game textures, models or audio are imported.
- Run `node scripts/verify-3d-assets.mjs` and `node --test scripts/test-penthouse.mjs scripts/test-room07*.mjs scripts/test-sandbox.mjs`.
- Verify the actual rendered rig, movement, controls and layouts at desktop and phone sizes with `node scripts/penthouse-browser.mjs https://<preview>`. A missing model is reported; it is not silently replaced with a box.
- Shader/WebGL-unavailable hosts retain the real simulation and a floor-plan view rather than claiming to render 3D.
