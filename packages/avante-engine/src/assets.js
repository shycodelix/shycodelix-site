/* ---------------------------------------------------------------------------
   Avante Engine — the asset registry.

   One table for every street asset the engine knows: what it looks like, which
   zones it belongs in, how much floor it occupies, and what `[E]` does to it.
   The renderer builds a mesh from `kind`, the runtime collides it from
   `collider`, and the prompt reads `label` and `action` — so a prop cannot exist
   in the scene without an interaction or a reason.

   Kept data-only and dependency-free: a standalone engine ships this file, a
   zone places props from it, and the tests check that every kind has a builder.
   --------------------------------------------------------------------------- */

/** @typedef {"beach" | "downtown" | "port" | "keys" | "any"} AssetZone */

/**
 * @typedef {{
 *   id: string, label: string, kind: string, category: string,
 *   zones: AssetZone[], collider: number, action?: string,
 *   lines?: string[], note: string
 * }} Asset
 */

/** @type {Asset[]} */
export const ASSETS = [
  // Beachfront
  { id: "palm", label: "PALM TREE", kind: "palm", category: "foliage", zones: ["beach", "keys", "any"], collider: 0.22, action: "talk", lines: ["Planted the year the pier reopened. Nobody remembers which year that was.", "The wind is doing all the work. I am doing the standing."], note: "Palm scatter along the promenade." },
  { id: "planter", label: "TROPICAL PLANTER", kind: "planter", category: "foliage", zones: ["beach", "downtown"], collider: 0.3, note: "Concrete planter with a palm heart." },
  { id: "cabana", label: "BEACH CABANA", kind: "cabana", category: "structure", zones: ["beach"], collider: 0.55, action: "talk", lines: ["Rented by the hour to people who never swim.", "The canvas is replaced every season. The sand underneath is not."], note: "Striped cabana on the sand." },
  { id: "lifeguard", label: "LIFEGUARD TOWER", kind: "lifeguard", category: "landmark", zones: ["beach"], collider: 0.4, note: "Painted timber tower over the shoreline." },
  { id: "jetty", label: "MARINA PIER", kind: "jetty", category: "structure", zones: ["beach", "keys"], collider: 0.5, note: "Timber pier with mooring posts." },
  { id: "boat", label: "MOORED SPEEDBOAT", kind: "boat", category: "vehicle", zones: ["beach", "keys"], collider: 0.6, action: "talk", lines: ["Twin outboards, one owner, zero regrets.", "The tide rocks it. The owner does not notice."], note: "Static moored hull; the driveable one is a vehicle." },

  // Downtown
  { id: "awning", label: "NEON AWNING", kind: "awning", category: "structure", zones: ["downtown", "beach"], collider: 0.28, note: "Striped awning with an emissive edge." },
  { id: "billboard", label: "BILLBOARD", kind: "billboard", category: "structure", zones: ["downtown", "beach"], collider: 0.5, action: "talk", lines: ["Ten seconds of my life, sold eight times an hour.", "The ad changes. The pole is original."], note: "Steel frame with an emissive panel." },
  { id: "atm", label: "CREATOR PAYOUT ATM", kind: "atm", category: "station", zones: ["downtown", "beach", "any"], collider: 0.3, action: "atm", note: "Cash out creator credits." },
  { id: "vending", label: "ESPRESSO BAR", kind: "vending", category: "station", zones: ["downtown", "beach", "port", "any"], collider: 0.28, action: "vending", note: "Restores hype." },
  { id: "payphone", label: "BURNER CONTRACT PHONE", kind: "payphone", category: "station", zones: ["port", "downtown"], collider: 0.24, action: "payphone", note: "Starts the next street contract." },
  { id: "modbay", label: "RIDEout MOD BAY", kind: "modbay", category: "station", zones: ["downtown", "port"], collider: 0.55, action: "modbay", note: "Respray, underglow and grip tune; clears heat." },
  { id: "helipad", label: "ROOFTOP HELIPAD", kind: "helipad", category: "landmark", zones: ["downtown"], collider: 0.6, note: "Painted pad with perimeter lights." },
  { id: "skybridge", label: "SKYBRIDGE", kind: "skybridge", category: "structure", zones: ["downtown"], collider: 0.6, note: "Glass link between two towers." },
  { id: "storefront", label: "STOREFRONT", kind: "storefront", category: "structure", zones: ["downtown", "beach"], collider: 0.55, note: "Lit shopfront with a sign band." },

  // Street furniture
  { id: "streetlamp", label: "STREET LAMP", kind: "streetlamp", category: "furniture", zones: ["any"], collider: 0.2, action: "talk", lines: ["Sodium, then LED, then whatever the city could afford this year.", "I am on a timer. The timer is a rumour."], note: "Pole with a warm light pool." },
  { id: "trafficlight", label: "TRAFFIC SIGNAL", kind: "trafficlight", category: "furniture", zones: ["downtown", "any"], collider: 0.22, note: "Three-lamp signal on a mast." },
  { id: "bench", label: "BENCH", kind: "bench", category: "furniture", zones: ["beach", "downtown", "keys", "any"], collider: 0.35, action: "talk", lines: ["Somebody carved a name into me in 2011. It is still the best thing about me.", "Sitting is free. Staying is free. Leaving is the hard part."], note: "Slatted bench with a steel frame." },
  { id: "hydrant", label: "FIRE HYDRANT", kind: "hydrant", category: "furniture", zones: ["any"], collider: 0.2, action: "hydrant", destructible: true, note: "Knockable; sprays when hit." },
  { id: "bollard", label: "BOLLARD", kind: "bollard", category: "furniture", zones: ["any"], collider: 0.18, destructible: true, note: "Knockable steel post." },
  { id: "cone", label: "TRAFFIC CONE", kind: "cone", category: "furniture", zones: ["port", "any"], collider: 0.14, destructible: true, note: "Knockable cone." },
  { id: "dumpster", label: "DUMPSTER", kind: "dumpster", category: "furniture", zones: ["port", "downtown", "any"], collider: 0.45, action: "talk", lines: ["The city's most honest archive.", "Everything you threw away is in here, alphabetised by regret."], note: "Lidded steel skip." },
  { id: "busstop", label: "BUS STOP", kind: "busstop", category: "furniture", zones: ["downtown", "beach", "any"], collider: 0.4, note: "Shelter with a lit timetable." },
  { id: "parkingmeter", label: "PARKING METER", kind: "parkingmeter", category: "furniture", zones: ["downtown", "beach", "any"], collider: 0.16, note: "Small pole with a lit head." },
  { id: "fountain", label: "PLAZA FOUNTAIN", kind: "fountain", category: "landmark", zones: ["downtown"], collider: 0.6, note: "Animated water ring." },

  // Port & highway
  { id: "container", label: "SHIPPING CONTAINER", kind: "container", category: "structure", zones: ["port"], collider: 0.7, action: "talk", lines: ["Manila to Mandaue, then someone drove me here and forgot.", "I have been to eleven countries. I remember none of them."], note: "Stackable steel box." },
  { id: "crane", label: "DOCK CRANE", kind: "crane", category: "landmark", zones: ["port"], collider: 0.65, note: "Gantry crane silhouette." },
  { id: "barrier", label: "CONCRETE BARRIER", kind: "barrier", category: "furniture", zones: ["port", "downtown", "any"], collider: 0.4, destructible: true, note: "Jersey barrier, knockable." },
  { id: "charging", label: "EV CHARGE POST", kind: "charging", category: "station", zones: ["downtown", "port", "any"], collider: 0.26, action: "charging", note: "Tops up boost charge." },
];

const BY_ID = new Map(ASSETS.map((asset) => [asset.id, asset]));

/** @param {unknown} id */
export function assetById(id) {
  return typeof id === "string" ? BY_ID.get(id) || null : null;
}

/** Every asset that belongs in a zone (or anywhere). */
export function assetsInZone(zone) {
  return ASSETS.filter((asset) => asset.zones.includes(zone) || asset.zones.includes("any"));
}

/** Assets `[E]` does something to — the interactive half of the table. */
export function interactiveAssets() {
  return ASSETS.filter((asset) => Boolean(asset.action));
}

/** Station assets, the ones a player walks to on purpose. */
export function stations() {
  return ASSETS.filter((asset) => asset.category === "station");
}

/**
 * Place a few assets from a chunk's zone, deterministically.
 * Positions are inside the chunk and outside its building footprints, so a prop
 * never spawns inside a tower.
 * @param {{ seed: number, chunk: ReturnType<typeof import("./procgen.js").generateChunk> }} input
 */
/**
 * The placement list for one chunk: scattered street props, in world
 * coordinates, deterministic for `(seed, chunk)`. The renderer builds flora from
 * it and the sim can reason about the same list, so a bench the sim knows about
 * is a bench that is actually drawn.
 */
export function chunkProps({ seed, chunk }) {
  return scatterProps({ seed, chunk }).map((prop, index) => ({
    ...prop,
    key: `${chunk.cx}:${chunk.cz}:${index}`,
    cx: chunk.cx,
    cz: chunk.cz,
  }));
}

export function scatterProps({ seed, chunk }) {
  const pool = assetsInZone(chunk.zone).filter((asset) => asset.category !== "landmark" || asset.zones.length > 1);
  if (!pool.length) return [];
  // A local RNG, seeded by the chunk, not by `Math.random`.
  let state = (seed ^ (chunk.cx * 73856093) ^ (chunk.cz * 19349663)) >>> 0;
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const inside = (x, z) => chunk.blocks.some((block) => x >= block.x - 1 && x <= block.x + block.w && z >= block.z - 1 && z <= block.z + block.d);
  const props = [];
  const wanted = 4 + Math.floor(next() * 3);
  for (let attempt = 0; attempt < wanted * 6 && props.length < wanted; attempt += 1) {
    const asset = pool[Math.floor(next() * pool.length) % pool.length];
    const x = chunk.originX + Math.floor(next() * 16);
    const z = chunk.originZ + Math.floor(next() * 16);
    if (inside(x, z)) continue;
    if (props.some((prop) => Math.abs(prop.x - x) < 1 && Math.abs(prop.z - z) < 1)) continue;
    props.push({ id: asset.id, x, z, label: asset.label, action: asset.action || null, kind: asset.kind });
  }
  return props;
}
