// Lounge-only satin-oak plank floor (R-165). Authored offline in Blender from
// CC0 Poly Haven wood_floor maps; see public/assets/kanda/floor/PROVENANCE.md.
// The three maps are independent files: albedo, OpenGL normal, roughness.
export const LOUNGE_FLOOR = Object.freeze({
  room: "lounge",
  tileMetres: 1.7,
  roughness: 0.92,
  normalScale: 0.55,
  maps: Object.freeze({
    albedo: "/assets/kanda/floor/lounge-oak-albedo.jpg",
    normal: "/assets/kanda/floor/lounge-oak-normal.jpg",
    roughness: "/assets/kanda/floor/lounge-oak-roughness.jpg",
  }),
});

export function loungeFloorRepeat(width, depth) {
  return [width / LOUNGE_FLOOR.tileMetres, depth / LOUNGE_FLOOR.tileMetres];
}
