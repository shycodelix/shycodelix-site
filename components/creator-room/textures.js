/* ---------------------------------------------------------------------------
   The room's surfaces, made here rather than downloaded.

   A flat colour with one roughness value is what reads as plastic, so every
   surface in this room ships a set: albedo, roughness and a normal map baked
   from the same height field. The sets are procedural because the room is ours
   — no licence to track, no file to fetch, and the resolution is whatever the
   device can hold. `SIZE` is never reduced for a phone: the brief's rule is
   native resolution and the normal map is the reason to keep it.

   The noise is seeded and integer-hashed, not `Math.random`, so two loads of the
   room are the same room and a screenshot is repeatable.
   --------------------------------------------------------------------------- */

/** Texture edge, in pixels. 2048 is a wall you can stand a nose away from. */
export const SIZE = 2048;

/** mulberry32: small, seeded, and identical in every browser. */
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Value noise with smooth interpolation, tileable by wrapping the lattice. */
function makeNoise(seed, cells) {
  const random = rng(seed);
  const grid = new Float32Array(cells * cells);
  for (let i = 0; i < grid.length; i += 1) grid[i] = random();
  const at = (x, y) => grid[((y % cells) + cells) % cells * cells + (((x % cells) + cells) % cells)];
  const smooth = (t) => t * t * (3 - 2 * t);
  return (u, v) => {
    const x = u * cells;
    const y = v * cells;
    const x0 = Math.floor(x);
    const y0 = Math.floor(y);
    const fx = smooth(x - x0);
    const fy = smooth(y - y0);
    const a = at(x0, y0) * (1 - fx) + at(x0 + 1, y0) * fx;
    const b = at(x0, y0 + 1) * (1 - fx) + at(x0 + 1, y0 + 1) * fx;
    return a * (1 - fy) + b * fy;
  };
}

/** Four octaves: grain at three scales plus a fine tooth. */
function fbm(seed, base) {
  const layers = [makeNoise(seed, base), makeNoise(seed + 7, base * 3), makeNoise(seed + 13, base * 9), makeNoise(seed + 29, base * 27)];
  return (u, v) => layers[0](u, v) * 0.5 + layers[1](u, v) * 0.26 + layers[2](u, v) * 0.16 + layers[3](u, v) * 0.08;
}

function canvas(size = SIZE) {
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  return c;
}

/**
 * Turn a height field into a normal map. Sobel on a wrapped grid, with `strength`
 * in texels per metre — a plank's grain is much shallower than plaster's pits.
 */
function normalFromHeight(height, size, strength) {
  const out = canvas(size);
  const ctx = out.getContext("2d");
  const image = ctx.createImageData(size, size);
  const at = (x, y) => height[((y + size) % size) * size + ((x + size) % size)];
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const dx = (at(x + 1, y) - at(x - 1, y)) * strength;
      const dy = (at(x, y + 1) - at(x, y - 1)) * strength;
      const length = Math.hypot(dx, dy, 1);
      const i = (y * size + x) * 4;
      image.data[i] = ((-dx / length) * 0.5 + 0.5) * 255;
      image.data[i + 1] = ((-dy / length) * 0.5 + 0.5) * 255;
      image.data[i + 2] = (1 / length) * 0.5 * 255 + 127;
      image.data[i + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  return out;
}

function toTexture(source, { srgb = false, repeat = [1, 1] } = {}) {
  // The module runs in the browser only; the gate imports the layout, not this.
  const THREE = globalThis.__THREE_ROOM__;
  const texture = new THREE.CanvasTexture(source);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeat[0], repeat[1]);
  texture.anisotropy = 8;
  if (srgb) texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

/** Painted plaster: a warm wash with a faint tooth, and a little sheen. */
function plaster(THREE) {
  const size = SIZE;
  const height = new Float32Array(size * size);
  const albedo = canvas(size);
  const rough = canvas(size);
  const a = albedo.getContext("2d");
  const r = rough.getContext("2d");
  const aImage = a.createImageData(size, size);
  const rImage = r.createImageData(size, size);
  const grain = fbm(11, 8);
  const blotch = fbm(3, 3);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const u = x / size;
      const v = y / size;
      const g = grain(u, v);
      const b = blotch(u, v);
      // Roller texture at two scales: the fine tooth, and the slow mottling a
      // wall gets from a brush that is never quite the same twice.
      const paint = 0.9 + g * 0.14 + (b - 0.5) * 0.07;
      const i = (y * size + x) * 4;
      // Warm bone, the penthouse's wall colour, not the reference's stripes.
      aImage.data[i] = Math.min(255, 176 * paint);
      aImage.data[i + 1] = Math.min(255, 168 * paint);
      aImage.data[i + 2] = Math.min(255, 158 * paint);
      aImage.data[i + 3] = 255;
      // Eggshell: mostly matte, with the roller's tooth catching the light.
      const roughValue = 0.72 + g * 0.16;
      rImage.data[i] = rImage.data[i + 1] = rImage.data[i + 2] = roughValue * 255;
      rImage.data[i + 3] = 255;
      height[y * size + x] = g * 0.6 + b * 0.4;
    }
  }
  a.putImageData(aImage, 0, 0);
  r.putImageData(rImage, 0, 0);
  return {
    map: toTexture(albedo, { srgb: true, repeat: [3, 2] }),
    roughnessMap: toTexture(rough, { repeat: [3, 2] }),
    normalMap: toTexture(normalFromHeight(height, size, 1.2), { repeat: [3, 2] }),
  };
}

/** Oak floor: planks with grain along the length, staggered ends, real gaps. */
function oak(THREE) {
  const size = SIZE;
  const height = new Float32Array(size * size);
  const albedo = canvas(size);
  const a = albedo.getContext("2d");
  const image = a.createImageData(size, size);
  const grain = fbm(101, 5);
  const fine = fbm(211, 64);
  const PLANKS = 8;
  const plankWidth = size / PLANKS;
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const plank = Math.floor(y / plankWidth);
      // Each plank starts at its own offset so the ends do not line up.
      const shift = (plank * 0.37) % 1;
      const u = (x / size + shift) % 1;
      const v = (y % plankWidth) / plankWidth;
      // Grain runs along x: stretch the noise hard in that direction.
      const g = grain(u * 0.35, v * 6 + plank * 0.13);
      const f = fine(u * 3, v * 40);
      const gap = v < 0.02 || v > 0.98 ? 0.45 : 1;
      const tone = (0.78 + plank * 0.012) * gap;
      const i = (y * size + x) * 4;
      image.data[i] = Math.min(255, (126 + g * 46 + f * 12) * tone);
      image.data[i + 1] = Math.min(255, (84 + g * 34 + f * 9) * tone);
      image.data[i + 2] = Math.min(255, (52 + g * 22 + f * 6) * tone);
      image.data[i + 3] = 255;
      height[y * size + x] = gap === 1 ? g * 0.7 + f * 0.3 : 0;
    }
  }
  a.putImageData(image, 0, 0);
  return {
    map: toTexture(albedo, { srgb: true, repeat: [2.4, 2.4] }),
    // Oiled oak: a soft sheen that varies with the grain, never a mirror.
    roughnessMap: toTexture(albedo, { repeat: [2.4, 2.4] }),
    normalMap: toTexture(normalFromHeight(height, size, 2.4), { repeat: [2.4, 2.4] }),
  };
}

/** Woven cotton for the bed and the chair: a thread grid with a soft nap. */
function fabric(THREE) {
  const size = SIZE;
  const height = new Float32Array(size * size);
  const albedo = canvas(size);
  const a = albedo.getContext("2d");
  const image = a.createImageData(size, size);
  const nap = fbm(57, 12);
  const THREADS = 220;
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const warp = Math.sin((x / size) * THREADS * Math.PI * 2);
      const weft = Math.sin((y / size) * THREADS * Math.PI * 2);
      const weave = (warp * weft + 1) / 2;
      const n = nap(x / size, y / size);
      const i = (y * size + x) * 4;
      // The penthouse bed is deep teal, so the wall's warmth has a cool partner.
      image.data[i] = 32 + weave * 26 + n * 14;
      image.data[i + 1] = 74 + weave * 30 + n * 16;
      image.data[i + 2] = 82 + weave * 28 + n * 18;
      image.data[i + 3] = 255;
      height[y * size + x] = weave * 0.5 + n * 0.5;
    }
  }
  a.putImageData(image, 0, 0);
  return {
    map: toTexture(albedo, { srgb: true, repeat: [4, 4] }),
    roughnessMap: toTexture(albedo, { repeat: [4, 4] }),
    normalMap: toTexture(normalFromHeight(height, size, 3.2), { repeat: [4, 4] }),
  };
}

const cache = new Map();

/**
 * The material for a surface name. Built once and shared by every mesh that uses
 * it; `THREE` is passed in so this module never imports the renderer itself.
 */
export function surfaceMaterial(THREE, name) {
  if (cache.has(name)) return cache.get(name);
  const sets = { plaster, oak, fabric };
  const build = sets[name] || plaster;
  const maps = build(THREE);
  const material = new THREE.MeshStandardMaterial({
    ...maps,
    metalness: name === "oak" ? 0.02 : 0,
    roughness: 1,
    envMapIntensity: 0.85,
  });
  // The roughness map rides the albedo, so a dark knot is also a rougher knot.
  if (name === "oak") {
    material.roughnessMap = maps.map;
    material.roughness = 1.0;
  }
  if (name === "fabric") {
    material.roughnessMap = maps.map;
    material.roughness = 0.95;
  }
  material.needsUpdate = true;
  cache.set(name, material);
  return material;
}

export function disposeSurfaces() {
  for (const material of cache.values()) {
    material.map?.dispose();
    material.roughnessMap?.dispose();
    material.normalMap?.dispose();
    material.dispose();
  }
  cache.clear();
}
