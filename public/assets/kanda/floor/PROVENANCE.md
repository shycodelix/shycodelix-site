# Lounge satin-oak floor maps (R-165)

Source: https://polyhaven.com/a/wood_floor
Asset: Wood Floor (1k), Poly Haven
Author: Dimitrios Savva
Licence: CC0-1.0 (https://creativecommons.org/publicdomain/zero/1.0/)
Attribution: Wood Floor by Dimitrios Savva, Poly Haven, CC0 1.0
Downloaded: 2026-12-21
Tile size: 1.7 m x 1.7 m (Poly Haven reports 1699.9997 mm)

Final compressed textures in git (1k JPG, unmodified from Poly Haven):

| Role | File | Source file | Bytes | SHA-256 |
|---|---|---|---|---|
| Albedo (sRGB) | `lounge-oak-albedo.jpg` | `wood_floor_diff_1k.jpg` | 734493 | `2a1c07687b6dbb214c4b9213739c6d92d425f1f0fc8ab3ac157f105d78240789` |
| Normal (OpenGL, linear) | `lounge-oak-normal.jpg` | `wood_floor_nor_gl_1k.jpg` | 423303 | `452247f0d0d1b7fc7f8324ff3b6ed60bcc6de1405f4284eeb8d9bce90d4939c2` |
| Roughness (linear) | `lounge-oak-roughness.jpg` | `wood_floor_rough_1k.jpg` | 527754 | `061f1e1293251b2d28c76e3fac1ea9452b0e8648bb8f9b3728e09db386166e5c` |

The three maps are independent: no map is reused for another role.
Source .blend (authored offline in Blender 4.5.0, packed maps, no runtime use):
`assets/source/kanda-lounge-floor.blend`.

Runtime: `lib/penthouse/lounge-floor.js` and `lib/penthouse/scene.js` apply these
maps to the lounge floor mesh only. The bedroom floor, floor height, room
bounds, coffee-table collision box, lighting, camera and viewport are unchanged.
No Blender runs at runtime.
