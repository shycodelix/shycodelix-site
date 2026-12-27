// The authored suite is one unlit mesh, so real lights cannot reach it. Its
// vertex colours carry the two bedside lamps instead: a neutral copy is kept
// and each lamp adds its own bounded, warm share. Nothing runs between switches.
export const BEDSIDE_LAMPS = Object.freeze([
  Object.freeze({ flag: "bedLamp", x: 4.58 }),
  Object.freeze({ flag: "rightLamp", x: 8.05 }),
]);
export const LAMP_COLOR = 0xffb362;
export const LAMP_Y = 1.14, LAMP_Z = -6.83;
/** Metres. Vertices past this are never written with anything but neutral. */
export const LAMP_REACH = 2.6;
// LAMP_COLOR in linear light, brightest channel first.
const WARMTH = [1, .451, .122];
// BOUNCE stands in for light off the walls and shade; LIMIT is the most one lamp may add.
const STRENGTH = 2.3, SOFT = 1.05, BOUNCE = .4, LIMIT = .9;

/** Added share per vertex: soft inverse square times facing, 0 at the reach, eased under LIMIT. */
export function lampWeights(position, normals, lampX) {
  const weights = new Float32Array(position.count);
  for (let i = 0; i < position.count; i++) {
    const x = lampX - position.getX(i), y = LAMP_Y - position.getY(i), z = LAMP_Z - position.getZ(i);
    const d = Math.hypot(x, y, z);
    if (d >= LAMP_REACH) continue;
    const facing = d ? Math.max(0, (x * normals[i * 3] + y * normals[i * 3 + 1] + z * normals[i * 3 + 2]) / d) : 1;
    const fade = (1 - (d / LAMP_REACH) ** 2) ** 2;
    const light = STRENGTH * fade / (1 + (d / SOFT) ** 2) * (BOUNCE + (1 - BOUNCE) * facing);
    weights[i] = LIMIT * (1 - Math.exp(-light / LIMIT));
  }
  return weights;
}

/** Area-weighted normals. The GLB ships without them and must not gain an attribute. */
export function vertexNormals(position, index) {
  const out = new Float32Array(position.count * 3), a = [0, 0, 0], b = [0, 0, 0];
  const at = (i) => [position.getX(i), position.getY(i), position.getZ(i)];
  for (let t = 0; t < index.count; t += 3) {
    const corners = [index.getX(t), index.getX(t + 1), index.getX(t + 2)], [p, q, r] = corners.map(at);
    for (let c = 0; c < 3; c++) { a[c] = q[c] - p[c]; b[c] = r[c] - p[c]; }
    const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    for (const i of corners) for (let c = 0; c < 3; c++) out[i * 3 + c] += n[c];
  }
  for (let i = 0; i < out.length; i += 3) {
    const length = Math.hypot(out[i], out[i + 1], out[i + 2]) || 1;
    for (let c = 0; c < 3; c++) out[i + c] /= length;
  }
  return out;
}

export function createBedsideLight() {
  let root = null, shown = "", parts = [];
  function adopt(next) {
    root = next; shown = ""; parts = [];
    root?.traverse(({ geometry }) => {
      const color = geometry?.attributes.color;
      if (!color || !geometry.index) return;
      const { position } = geometry.attributes, size = color.itemSize;
      const neutral = new Float32Array(color.count * size);
      for (let i = 0; i < neutral.length; i++) neutral[i] = color.getComponent(Math.floor(i / size), i % size);
      // Float, so lit linen keeps its hue above 1 and the tone mapper rolls it off.
      const live = new color.constructor(neutral.slice(), size);
      const normals = vertexNormals(position, geometry.index);
      parts.push({ live, neutral, size, weights: BEDSIDE_LAMPS.map(({ x }) => lampWeights(position, normals, x)) });
      // Replaced before the first draw, so the authored buffer is never uploaded.
      geometry.setAttribute("color", live);
    });
  }
  return {
    /** Call each frame with the loaded suite, or nothing while the fallback bed stands in. */
    update(next, flags) {
      if ((next || null) !== root) adopt(next || null);
      if (!root) return;
      const on = BEDSIDE_LAMPS.map(({ flag }) => !!flags[flag]), key = on.join();
      if (key === shown) return;
      const first = !shown;
      shown = key;
      if (first && !on.includes(true)) return;
      for (const { live, neutral, size, weights } of parts) {
        const { array } = live;
        array.set(neutral);
        for (let i = 0; i < live.count; i++) {
          const w = (on[0] ? weights[0][i] : 0) + (on[1] ? weights[1][i] : 0);
          if (w) for (let c = 0; c < 3; c++) array[i * size + c] = neutral[i * size + c] * (1 + w * WARMTH[c]);
        }
        live.needsUpdate = true;
      }
    },
  };
}
