// Light the open-plan bake leaves for things drawn live: the oak floor, and the air at
// chest height for the player. Two small grids, written by scripts/asset-authoring/home.mjs.
import data from "./home-light.json" with { type: "json" };

function sampler({ x: [x0, x1], z: [z0, z1], cols, rows, scale, light }) {
  const values = Float32Array.from({ length: cols * rows * 3 }, (_, i) => (parseInt(light.slice(i * 2, i * 2 + 2), 16) / 255) * scale);
  const clamp = (n, top) => Math.max(0, Math.min(top, n));
  return (x, z, out = [0, 0, 0]) => {
    const u = clamp(((x - x0) / (x1 - x0)) * (cols - 1), cols - 1), v = clamp(((z - z0) / (z1 - z0)) * (rows - 1), rows - 1);
    const i = Math.min(cols - 2, Math.floor(u)), j = Math.min(rows - 2, Math.floor(v)), s = u - i, t = v - j;
    for (let c = 0; c < 3; c++) {
      const at = (a, b) => values[((j + b) * cols + i + a) * 3 + c];
      out[c] = (at(0, 0) * (1 - s) + at(1, 0) * s) * (1 - t) + (at(0, 1) * (1 - s) + at(1, 1) * s) * t;
    }
    return out;
  };
}
// Oak in the evening: the maps were authored for a paler, cooler room.
const OAK = [0.9, 0.76, 0.6];
// The rooms behind doors have one even level each.
const PRIVATE = [[-2.2, [0.36, 0.28, 0.23]], [Infinity, [0.4, 0.37, 0.32]]];
const floor = sampler(data.floor), air = sampler(data.air), here = [0, 0, 0];
/** Vertex colour for the lounge floor, which the scene's own lights still shade. */
export const oakLight = (x, z) => floor(x, z).map((n, c) => (0.1 + n) * OAK[c]);
/** Average light at chest height. The same array comes back each call. */
export function airLight(x, z) {
  air(x, z, here);
  const inside = Math.max(0, Math.min(1, (x - 1.7) / 0.9));
  if (inside) { const [, room] = PRIVATE.find(([south]) => z < south); for (let c = 0; c < 3; c++) here[c] += (room[c] - here[c]) * inside; }
  return here;
}
