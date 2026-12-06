/* ---------------------------------------------------------------------------
   Avante Engine — deterministic procedural districts.

   A chunk is a pure function of (seed, cx, cz). No `Math.random`, no clock, no
   iteration order that depends on how the object was built: two machines that
   ask for chunk (3, -2) of seed 0x8a17c0de get the same streets, the same tower
   heights and the same parked cars. That property is what makes a procedural
   world testable, shareable by URL, and safe to stream in around the player.

   The generator is deliberately small. It emits data, not meshes: blocks with a
   footprint and a height, palm scatter, traffic lanes and pedestrians. The
   renderer decides how to draw them, the runtime decides how far to stream.
   --------------------------------------------------------------------------- */

/** Cells per chunk side. A chunk is 16×16 world cells, at 1 unit per cell. */
export const CHUNK_SIZE = 16;

/**
 * The zoning archetypes the city draws from: the neon core, the bayshore ring,
 * the dockyards, the causeway keys, and the switchbacks that climb out of town.
 * A drive out of downtown is a drive through all five.
 */
export const ZONE_IDS = ["beach", "downtown", "port", "keys", "hills"];

/** A short, readable name per zone, used by the HUD and the pause menu. */
export const ZONE_LABELS = Object.freeze({
  beach: "Bayshore Beachfront",
  downtown: "Downtown Neon",
  port: "Industrial Docks",
  keys: "Causeway Keys",
  hills: "Hillside Switchbacks",
});

/** Palette and density per zone. The renderer reads `accent`, the sim reads `density`. */
export const ZONE_STYLE = Object.freeze({
  beach: Object.freeze({ accent: "#ff8fb1", ground: "#d9c2a8", baseHeight: 2, heightSpread: 4, kinds: ["artdeco", "hotel", "cabana"], palms: 5, traffic: 2, peds: 4 }),
  downtown: Object.freeze({ accent: "#38e1ff", ground: "#141821", baseHeight: 6, heightSpread: 14, kinds: ["tower", "storefront", "skybridge"], palms: 1, traffic: 3, peds: 6 }),
  port: Object.freeze({ accent: "#ffb347", ground: "#2a2b30", baseHeight: 3, heightSpread: 5, kinds: ["warehouse", "container", "crane"], palms: 0, traffic: 2, peds: 2 }),
  keys: Object.freeze({ accent: "#7cf0c0", ground: "#1c2c2a", baseHeight: 1, heightSpread: 3, kinds: ["stilt", "jetty", "marina"], palms: 3, traffic: 1, peds: 2 }),
  // The hills are the quiet end of the map on purpose: chalets and vineyards
  // instead of towers, almost no traffic, and the road doing the talking.
  hills: Object.freeze({ accent: "#c48bff", ground: "#2b2f24", baseHeight: 1, heightSpread: 2, kinds: ["chalet", "switchback", "vineyard"], palms: 2, traffic: 1, peds: 1 }),
});

/** The three shipped seeds, plus whatever a visitor types. */
export const WORLD_PRESETS = Object.freeze({
  bayshore: { id: "bayshore", label: "Bayshore Default", seed: 0x8a17c0de },
  neon: { id: "neon", label: "Neon Midnight", seed: 0x1e0fbeef },
  keys: { id: "keys", label: "Leonida Keys", seed: 0x1e0f5eed },
});

/** A preset id, a decimal string or a number all become a 32-bit seed. */
export function worldSeed(value) {
  if (typeof value === "number" && Number.isFinite(value)) return value >>> 0;
  const key = String(value ?? "").trim().toLowerCase();
  if (WORLD_PRESETS[key]) return WORLD_PRESETS[key].seed;
  if (/^\d{1,10}$/.test(key)) return Number(key) >>> 0;
  // Any other label is a stable hash of itself, so "my-city" is a world.
  let hash = 2166136261;
  for (let index = 0; index < key.length; index += 1) {
    hash = Math.imul(hash ^ key.charCodeAt(index), 16777619);
  }
  return hash >>> 0;
}

/**
 * The chunks around a world position, for streaming. `radius` is world units, so
 * a caller can ask for "what is within 40 units of the car" without knowing the
 * chunk grid; the result is deterministic for a given position and radius.
 */
export function generateNear({ seed = 0, x = 0, z = 0, radius = CHUNK_SIZE } = {}) {
  const key = worldSeed(seed);
  const cx = Math.floor(x / CHUNK_SIZE);
  const cz = Math.floor(z / CHUNK_SIZE);
  const reach = Math.max(1, Math.ceil(radius / CHUNK_SIZE));
  const out = [];
  for (let dz = -reach; dz <= reach; dz += 1) {
    for (let dx = -reach; dx <= reach; dx += 1) {
      const chunk = generateChunk({ seed: key, cx: cx + dx, cz: cz + dz });
      // Distance to the nearest point of the chunk, so a chunk clipped by the
      // circle is still included rather than dropped for its centre.
      const left = chunk.cx * CHUNK_SIZE;
      const top = chunk.cz * CHUNK_SIZE;
      const nx = Math.max(left, Math.min(x, left + CHUNK_SIZE));
      const nz = Math.max(top, Math.min(z, top + CHUNK_SIZE));
      if (Math.hypot(nx - x, nz - z) <= radius) out.push(chunk);
    }
  }
  return out;
}

/** The name a seed answers to in the UI: a preset label or the decimal number. */
export function seedLabel(value) {
  const key = String(value ?? "").trim().toLowerCase();
  if (WORLD_PRESETS[key]) return WORLD_PRESETS[key].label;
  return `Seed ${worldSeed(value)}`;
}

/** Mulberry32: the generator every deterministic test in this repo shares. */
export function mulberry32(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** FNV-style mix of a seed and two chunk coordinates. */
export function chunkHash(seed, cx, cz) {
  let hash = 2166136261 ^ (seed >>> 0);
  hash = Math.imul(hash ^ (cx | 0), 16777619);
  hash = Math.imul(hash ^ (cz | 0), 16777619);
  return hash >>> 0;
}

/** Integer in [min, max], from a 0..1 sample. */
function between(value, min, max) {
  return min + Math.floor(value * (max - min + 1));
}

/**
 * Which archetype a chunk belongs to. Distance rings keep the city legible:
 * neon downtown at the centre, beach on the ring around it, docks and keys out
 * past that, with a deterministic jitter so the boundary is not a circle.
 */
export function zoneAt(seed, cx, cz) {
  const jitter = mulberry32(chunkHash(seed, cx, cz))();
  const distance = Math.hypot(cx, cz);
  if (distance <= 1.4) return jitter < 0.82 ? "downtown" : "beach";
  if (distance <= 3.2) return jitter < 0.42 ? "beach" : jitter < 0.78 ? "downtown" : "port";
  // Past the ring the city breaks up: causeways on the water side, the hills
  // climbing inland, and the docks wherever the jitter puts them.
  if (jitter < 0.38) return "keys";
  if (jitter < 0.72) return "port";
  return "hills";
}

/**
 * Where a district starts, so a visitor can be sent to one.
 *
 * A zone is a property of a chunk, not a coordinate, so the spawn is found the
 * same way a driver would: walk the rings out from the middle and take the
 * first chunk that is that district. Ties break on the coordinates, which is
 * what makes this a function of the seed rather than of iteration order.
 *
 * @param {number} seed @param {string} district
 * @returns {{ district: string, zone: string, cx: number, cz: number, x: number, z: number } | null}
 */
export function districtSpawn(seed, district, { reach = 8 } = {}) {
  const id = String(district || "");
  if (!ZONE_IDS.includes(id)) return null;
  const key = worldSeed(seed);
  let best = null;
  for (let cz = -reach; cz <= reach; cz += 1) {
    for (let cx = -reach; cx <= reach; cx += 1) {
      if (zoneAt(key, cx, cz) !== id) continue;
      const distance = Math.hypot(cx, cz);
      if (!best || distance < best.distance || (distance === best.distance && (cx < best.cx || (cx === best.cx && cz < best.cz)))) {
        best = { cx, cz, distance };
      }
    }
  }
  if (!best) return null;
  return {
    district: id,
    zone: id,
    cx: best.cx,
    cz: best.cz,
    x: best.cx * CHUNK_SIZE + CHUNK_SIZE / 2,
    z: best.cz * CHUNK_SIZE + CHUNK_SIZE / 2,
  };
}

/**
 * One chunk, as data. Same inputs, same output — always.
 * @param {{ seed: number, cx?: number, cz?: number }} input
 */
export function generateChunk({ seed, cx = 0, cz = 0 }) {
  const zone = zoneAt(seed, cx, cz);
  const style = ZONE_STYLE[zone];
  const random = mulberry32(chunkHash(seed, cx, cz));
  const originX = cx * CHUNK_SIZE;
  const originZ = cz * CHUNK_SIZE;

  const blocks = [];
  const blockCount = between(random(), 4, 6);
  for (let index = 0; index < blockCount; index += 1) {
    const w = between(random(), 2, 4);
    const d = between(random(), 2, 4);
    blocks.push({
      x: originX + between(random(), 1, CHUNK_SIZE - 1 - w),
      z: originZ + between(random(), 1, CHUNK_SIZE - 1 - d),
      w,
      d,
      height: style.baseHeight + between(random(), 0, style.heightSpread),
      kind: style.kinds[between(random(), 0, style.kinds.length - 1)],
      lit: Math.round((0.35 + random() * 0.5) * 100) / 100,
    });
  }

  const palms = [];
  // The count is drawn once. A `between()` in a loop condition would consume a
  // sample per iteration and make the palm count depend on the loop itself.
  const palmCount = style.palms + between(random(), 0, 2);
  for (let index = 0; index < palmCount; index += 1) {
    palms.push({
      x: originX + between(random(), 0, CHUNK_SIZE - 1),
      z: originZ + between(random(), 0, CHUNK_SIZE - 1),
      scale: Math.round((0.8 + random() * 0.6) * 100) / 100,
    });
  }

  const traffic = [];
  const lanes = style.traffic;
  for (let index = 0; index < lanes; index += 1) {
    traffic.push({
      lane: index % 2 === 0 ? "east" : "west",
      x: originX + between(random(), 0, CHUNK_SIZE - 1),
      z: originZ + 2 + index * 4,
      speed: Math.round((6 + random() * 6) * 10) / 10,
      kind: random() < 0.22 ? "van" : "sedan",
      color: random() < 0.5 ? "#c8d2e0" : "#2b3448",
    });
  }

  const peds = [];
  for (let index = 0; index < style.peds; index += 1) {
    peds.push({
      x: originX + between(random(), 0, CHUNK_SIZE - 1),
      z: originZ + between(random(), 0, CHUNK_SIZE - 1),
      dir: Math.round(random() * 6) * (Math.PI / 3),
      shirt: ["#ff8fb1", "#38e1ff", "#ffd76a", "#7cf0c0", "#c48bff"][between(random(), 0, 4)],
    });
  }

  return { key: `${cx},${cz}`, cx, cz, zone, originX, originZ, blocks, palms, traffic, peds };
}

/**
 * A square ring of chunks around a centre, nearest first — the streaming order
 * a runtime wants when it can only afford a few this frame.
 * @param {{ seed: number, cx?: number, cz?: number, radius?: number }} input
 */
export function generateAround({ seed, cx = 0, cz = 0, radius = 1 } = {}) {
  const chunks = [];
  for (let dz = -radius; dz <= radius; dz += 1) {
    for (let dx = -radius; dx <= radius; dx += 1) {
      chunks.push(generateChunk({ seed, cx: cx + dx, cz: cz + dz }));
    }
  }
  return chunks
    .map((chunk) => ({ ...chunk, distance: Math.hypot(chunk.cx - cx, chunk.cz - cz) }))
    .sort((a, b) => a.distance - b.distance || a.zone.localeCompare(b.zone));
}

/** Headline numbers for the pause menu: how much city this seed contains. */
export function worldSummary(seed, radius = 1) {
  const chunks = generateAround({ seed, radius });
  return {
    chunks: chunks.length,
    blocks: chunks.reduce((sum, chunk) => sum + chunk.blocks.length, 0),
    palms: chunks.reduce((sum, chunk) => sum + chunk.palms.length, 0),
    traffic: chunks.reduce((sum, chunk) => sum + chunk.traffic.length, 0),
    peds: chunks.reduce((sum, chunk) => sum + chunk.peds.length, 0),
    zones: [...new Set(chunks.map((chunk) => chunk.zone))],
  };
}
