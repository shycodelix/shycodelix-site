// R-194: two original low-cost diners inside the Night Owl counter footprint.
// Parts are plain boxes using only materials the lane already batches (walnut,
// rail, stone, shutter, paper), so the vignette adds zero draw calls, zero
// asset requests and zero lights. The counter collision box is unchanged.
export const DINER_MATERIALS = Object.freeze(["walnut", "rail", "stone", "shutter", "paper"]);
export const COUNTER_FOOTPRINT = Object.freeze({ minX: 2.38, maxX: 3.5, minZ: -2.5, maxZ: 0.9, top: 1.05 });

const part = (x, y, z, w, h, d, material) => Object.freeze({ x, y, z, w, h, d, material });

export const DINERS = Object.freeze([
  Object.freeze({
    id: "diner-owl-pour",
    label: "Night Owl counter diner, one arm on the counter, cup raised",
    parts: Object.freeze([
      part(3.08, 1.27, -1.35, 0.30, 0.44, 0.38, "walnut"), // torso
      part(3.08, 1.50, -1.35, 0.34, 0.09, 0.44, "walnut"), // shoulders
      part(2.91, 1.22, -1.35, 0.04, 0.32, 0.26, "rail"),   // apron
      part(3.08, 1.57, -1.35, 0.11, 0.08, 0.11, "stone"),  // neck
      part(3.08, 1.68, -1.35, 0.19, 0.20, 0.19, "stone"),  // head
      part(3.12, 1.79, -1.35, 0.21, 0.07, 0.21, "rail"),   // hair
      part(2.82, 1.15, -1.17, 0.42, 0.10, 0.11, "walnut"), // resting arm
      part(2.60, 1.11, -1.17, 0.10, 0.08, 0.10, "stone"),  // hand on counter
      part(2.97, 1.30, -1.55, 0.16, 0.10, 0.10, "walnut"), // raised upper arm
      part(2.86, 1.42, -1.55, 0.10, 0.16, 0.10, "walnut"), // forearm
      part(2.86, 1.52, -1.55, 0.09, 0.07, 0.09, "stone"),  // hand
      part(2.86, 1.59, -1.55, 0.08, 0.10, 0.08, "paper"),  // warm cup
    ]),
  }),
  Object.freeze({
    id: "diner-owl-scarf",
    label: "Night Owl counter diner, shorter coat and a scarf, head turned",
    parts: Object.freeze([
      part(3.02, 1.24, -0.35, 0.28, 0.38, 0.36, "stone"),
      part(3.02, 1.44, -0.35, 0.32, 0.08, 0.42, "stone"),
      part(2.87, 1.40, -0.35, 0.06, 0.10, 0.24, "paper"),  // scarf
      part(3.02, 1.50, -0.35, 0.10, 0.07, 0.10, "stone"),
      part(3.02, 1.61, -0.31, 0.18, 0.19, 0.18, "stone"),  // head turned a touch
      part(3.06, 1.71, -0.31, 0.19, 0.06, 0.19, "walnut"),
      part(3.18, 1.66, -0.30, 0.09, 0.09, 0.09, "walnut"), // bun
      part(2.79, 1.12, -0.18, 0.38, 0.09, 0.10, "stone"),  // arm on counter
      part(2.58, 1.09, -0.18, 0.09, 0.07, 0.09, "stone"),
      part(2.86, 1.18, -0.52, 0.24, 0.09, 0.09, "stone"),  // other forearm
      part(2.72, 1.15, -0.52, 0.08, 0.07, 0.08, "stone"),
      part(2.72, 1.21, -0.52, 0.07, 0.09, 0.07, "paper"),  // cup on the counter
    ]),
  }),
]);
