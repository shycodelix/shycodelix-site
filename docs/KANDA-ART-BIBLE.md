# Kanda Afterlight art bible

R-477. One page to hold every Kanda scene to. Room 03 is the flagship: when a
new piece and Room 03 disagree, Room 03 is right.

**The aim.** A late-PS2 game with an excellent art director, set in a fictional
central Seoul at night. Simple shapes, painted surfaces, strong light. The mood
references are GTA IV's grounded city, PS2-era framing and Travelbug's stylised
places. We take mood from them, never assets, layouts, logos or exact geometry.

## Colour and light

| Where | Shadow | Body | Accent |
| --- | --- | --- | --- |
| Inside | near-black brown `#3a302e` | walnut `#a06b44`, cream `#e2d3ba` | brass `#e0aa62`, rust red, bottle green |
| Outside | night blue `rgb(.25 .28 .44)` | haze mauve `#4a3a55` | sodium lamp `rgb(1.25 .8 .44)`, one cool sign per view |

- Inside is warm, outside is cool, and a window always shows both.
- Light is baked into vertex colour. Add no live lamp to a static scene.
- Every object darkens where it touches the ground. Walls darken over the lowest 90 cm.
- About three windows in ten are lit. More reads as noise.
- Street furniture stays on the street. The seventh-floor terrace has pines and a bench.
- No bloom, grain, colour fringe or depth blur. Wet ground is the one effect,
  made by drawing the scene upside down below a road that is partly clear.

## Surfaces

- Tiles are 256 px, near white, and carry only joints, grain and wear. Colour
  comes from the vertices. They live in `lib/penthouse/street-surfaces.js`.
- Use a real size: 1.6 m paving, 1.52 m brick, 1.2 m slats. No stretched tiles.
- No bare box. A large face gets a surface and one real detail: a skirting, a
  batten, a pipe or a coping.

## Shape and budget

| Piece | Triangles | Draw calls |
| --- | --- | --- |
| A furnished room | 8k to 16k | joins the home's batches |
| Home, widest view | under 150k | under 90 |
| Street, all of it with its reflection | under 140k | under 30 |
| Harbor and coupe | under 60k | under 40 |
| A hand prop | under 600 | 0 extra |

Silhouette first. Bevel what the camera passes within a metre. Curves need only
enough sides to look round from where the player can stand.

## Kanda

About 1.79 m. Near-black, irregular wavy fringe, cropped temples, dark eyes,
rounded jaw, cheek marks, a nose hoop and a thin **gold** chain. Dark, plain
clothes. He is made readable by outline, not by skin detail.

He walks at 2.4 m/s and jogs at 3.6 m/s; the Engine owns both. `gait.js` fits
the clips to those speeds: 150 steps a minute walking and 164 jogging, with the
bearing foot held in place. A foot may not slide faster than 0.12 m/s. A knee
may not pass 135 degrees. No joint turns more than 22 degrees in one 60 Hz frame.

## Camera and interface

- Frame at eye height, 1.62 m. Put something near, something lit and something
  far in each view. Leave the middle clear for the player's path.
- Keep the HUD as it is: small, dark panels, one orange line, Korean first with
  English beneath. New icons come from Spotkit. Motion uses the shared tokens.

## Seoul

Brick villas with air conditioners, slab apartments, blade signs, shuttered
shops, poles with sagging cables, red pines, yellow guide paving, a river, a
hill and our own tower: two leaning legs under square amber lantern rooms. No palms, no invented harbor neon, no rows of paper lanterns. Signs are Korean first and no shop repeats.
A closed shop shows a shutter and a 영업 종료 notice.

## Rules a test holds

- Nothing is drawn where a walker or the car can go (`test-street-set`, `test-practice-set`).
- Every street sign is readable and every cable meets a pole (`test-street-set`).
- Feet plant, knees bend and loops close (`test-kanda-gait`).
- Water meets its fixture, and bedding does not pass through the mattress (`test-home-sets`, `test-skyhouse-shading`).
- The night sky is dark (`kanda-visual-tour.mjs`, which also captures each area at player height).

To change the look: change this page, then Room 03, then the rest.
