/* ---------------------------------------------------------------------------
   Avante Engine — prefabs and archetypes.

   Roblox keeps `ReplicatedStorage` full of templates a script clones at
   runtime; Unity keeps prefabs with component overrides. This is the same idea
   in data: a prefab is a validated bag of components, a spawn is a prefab plus
   a few overrides, and anything that does not validate is refused rather than
   spawned half-built.

   `zod` is a site dependency, not an engine one, so this module is imported by
   the site's runtime and by the DataModel — but the geometry-free part (the
   registries and the appearance picker) has no imports at all and can be used
   by anything.

   The appearance picker is the procedural-character requirement: no external
   `.glb` is needed for a person to look like a person, and the same seed always
   assembles the same wardrobe. A dropped-in rig can replace the mesh later; it
   cannot change who the character is.
   --------------------------------------------------------------------------- */

import { z } from "zod";
import { mulberry32 } from "./procgen.js";

/* ---------- the slots a character is assembled from ---------- */

export const BODY_TYPES = ["slim", "athletic", "broad", "petite"];

/** Six skin tones, as PBR base colours rather than a "skin" texture nobody has. */
export const SKIN_TONES = ["#f4d6c0", "#e3b795", "#c99a72", "#a8734f", "#7d5033", "#523420"];

export const HAIR_STYLES = ["fade", "buzz", "curls", "bob", "ponytail", "bun", "locs", "shaved"];

/** Tops are the loudest slot: this is the one a district's zoning shows up in. */
export const TOP_WEAR = ["hoodie", "tee", "tank", "jacket", "workvest", "blouse", "jersey"];

export const BOTTOM_WEAR = ["jeans", "cargo", "shorts", "skirt", "slacks"];

export const FOOTWEAR = ["sneakers", "boots", "sandals", "dress", "skates"];

export const ACCESSORIES = ["none", "cap", "shades", "bag", "headphones", "chain"];

/** Gaits change the walk cycle, not the mesh: a jog is a stride and a lean. */
export const GAITS = ["idle", "walk", "jog", "sprint", "stride", "drift"];

const HEX = z.string().regex(/^#[0-9a-fA-F]{6}$/, "a colour is #rrggbb");

export const AppearanceSchema = z.object({
  bodyType: z.enum(BODY_TYPES),
  skinTone: HEX,
  hairStyle: z.enum(HAIR_STYLES),
  hairTone: HEX,
  topWear: z.enum(TOP_WEAR),
  topTone: HEX,
  bottomWear: z.enum(BOTTOM_WEAR),
  bottomTone: HEX,
  footwear: z.enum(FOOTWEAR),
  accessory: z.enum(ACCESSORIES),
  /** 0.92–1.08: two people in the same tee are not the same size. */
  scale: z.number().min(0.88).max(1.12),
});

/** @typedef {z.infer<typeof AppearanceSchema>} Appearance */

const TOP_TONES = ["#ff8fb1", "#38e1ff", "#ffd76a", "#7cf0c0", "#c48bff", "#e8e2d4", "#ff6a4d", "#2b3448"];
const BOTTOM_TONES = ["#1b2230", "#2a3344", "#5a4330", "#e6e2d8", "#3b4a5c", "#15181f"];
const HAIR_TONES = ["#14100d", "#2b1c12", "#5a3a20", "#a86b34", "#e0c9a6", "#8a8a92", "#3d1f3a"];

/** Pick one item from a list with a 0..1 sample — the one place indices live. */
function pick(list, sample) {
  return list[Math.min(list.length - 1, Math.floor(sample * list.length))];
}

/**
 * Assemble a character appearance from a seed. Deterministic: the same seed
 * always dresses the same person, which is what makes a crowd screenshot
 * reproducible and a saved NPC recognisable after a reload.
 * @param {number} seed
 * @returns {Appearance}
 */
export function appearanceFromSeed(seed) {
  const random = mulberry32((seed >>> 0) ^ 0x5bd1e995);
  // A gentle bias keeps the crowd mostly human: four body types evenly, but
  // hair and accessories are not uniform noise.
  const hairRoll = random();
  return {
    bodyType: pick(BODY_TYPES, random()),
    skinTone: pick(SKIN_TONES, random()),
    hairStyle: hairRoll < 0.08 ? "shaved" : pick(HAIR_STYLES, hairRoll),
    hairTone: pick(HAIR_TONES, random()),
    topWear: pick(TOP_WEAR, random()),
    topTone: pick(TOP_TONES, random()),
    bottomWear: pick(BOTTOM_WEAR, random()),
    bottomTone: pick(BOTTOM_TONES, random()),
    footwear: pick(FOOTWEAR, random()),
    // Roughly one in four carries or wears something extra.
    accessory: random() < 0.26 ? pick(ACCESSORIES.slice(1), random()) : "none",
    scale: Math.round((0.92 + random() * 0.16) * 1000) / 1000,
  };
}

/* ---------- components ---------- */

export const TransformSchema = z.object({
  x: z.number(),
  y: z.number(),
  z: z.number(),
  yaw: z.number(),
});

export const RigidBodySchema = z.object({
  mass: z.number().positive(),
  damping: z.number().min(0).max(1),
  gravity: z.boolean(),
  /** Collision radius the sim resolves against, in world units. */
  radius: z.number().positive(),
});

export const CharacterMotorSchema = z.object({
  walkSpeed: z.number().positive(),
  runSpeed: z.number().positive(),
  jump: z.number().min(0),
  /** Metres per stride for the walk cycle, so feet do not skate. */
  stride: z.number().positive(),
  gait: z.enum(GAITS),
});

export const VehicleDynamicsSchema = z.object({
  maxSpeed: z.number().positive(),
  accel: z.number().positive(),
  grip: z.number().min(0).max(1),
  /** How much of the rear steps out under handbrake. */
  drift: z.number().min(0).max(1),
  gears: z.number().int().min(1).max(8),
});

export const SkeletalRigSchema = z.object({
  rig: z.enum(["biped-modular", "biped-simple", "none"]),
  bones: z.number().int().min(0),
  /** Two-bone foot IK on slopes and kerbs. */
  ik: z.boolean(),
});

export const AiBrainSchema = z.object({
  behaviour: z.enum(["idle", "stroll", "cross", "queue", "drive", "park", "work"]),
  /** How far the agent notices the player, in world units. */
  sight: z.number().min(0),
  /** How far it wanders from its anchor before turning back. */
  wander: z.number().min(0),
});

export const InteractableSchema = z.object({
  action: z.enum(["mount", "talk", "photo", "buy", "sit", "none"]),
  radius: z.number().positive(),
});

/**
 * Where a rider sits, in the prefab's own space. A car with no seat cannot hand
 * a driver to the world, and a driver placed by eye is a person floating a
 * hand's width above the roof on every model but the one it was tuned against.
 */
export const SeatSchema = z.object({
  x: z.number(),
  y: z.number(),
  z: z.number(),
  /** Facing inside the cabin; omitted means "the car's own yaw". */
  yaw: z.number().optional(),
});

export const PREFAB_KINDS = ["character", "vehicle", "prop"];

export const PrefabSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  kind: z.enum(PREFAB_KINDS),
  tags: z.array(z.string()).default([]),
  components: z.object({
    transform: TransformSchema.default({ x: 0, y: 0, z: 0, yaw: 0 }),
    rigidBody: RigidBodySchema.optional(),
    characterMotor: CharacterMotorSchema.optional(),
    vehicleDynamics: VehicleDynamicsSchema.optional(),
    skeletalRig: SkeletalRigSchema.optional(),
    appearance: AppearanceSchema.optional(),
    aiBrain: AiBrainSchema.optional(),
    interactable: InteractableSchema.optional(),
    seat: SeatSchema.optional(),
  }),
});

/** @typedef {z.infer<typeof PrefabSchema>} Prefab */

/* ---------- the registry ---------- */

const ORIGIN = { x: 0, y: 0, z: 0, yaw: 0 };

/* The vehicle and prop specs live above the built-in list because the list is
   built by spreading `vehiclePrefab`/`propPrefab` results: a `const` declared
   below its first read is uninitialised, not hoisted. */
const VEHICLE_SPECS = {
  sedan: { label: "Sedan", maxSpeed: 42, accel: 7.4, grip: 0.82, drift: 0.3, gears: 5, tags: ["street"] },
  van: { label: "Panel Van", maxSpeed: 34, accel: 5.2, grip: 0.74, drift: 0.22, gears: 5, tags: ["work"] },
  tuner: { label: "JDM Tuner", maxSpeed: 58, accel: 10.8, grip: 0.78, drift: 0.72, gears: 6, tags: ["drift"] },
  exotic: { label: "Exotic", maxSpeed: 72, accel: 14.2, grip: 0.94, drift: 0.38, gears: 7, tags: ["fast"] },
  convertible: { label: "Convertible", maxSpeed: 54, accel: 9.6, grip: 0.86, drift: 0.44, gears: 6, tags: ["beach"] },
  utility: { label: "Utility Truck", maxSpeed: 30, accel: 4.6, grip: 0.7, drift: 0.18, gears: 4, tags: ["work"] },
};

/** Props are scenery: no motor, no brain, but they still collide and read. */
const PROP_SPECS = {
  palm: { label: "Palm", radius: 0.22, action: "talk" },
  bench: { label: "Bench", radius: 0.35, action: "sit" },
  streetlamp: { label: "Street Lamp", radius: 0.2, action: "none" },
  busstop: { label: "Bus Stop", radius: 0.4, action: "none" },
  trafficlight: { label: "Traffic Signal", radius: 0.22, action: "none" },
  container: { label: "Shipping Container", radius: 0.7, action: "talk" },
  cone: { label: "Traffic Cone", radius: 0.14, action: "none" },
  barrier: { label: "Concrete Barrier", radius: 0.4, action: "none" },
  dumpster: { label: "Dumpster", radius: 0.45, action: "talk" },
  vending: { label: "Espresso Bar", radius: 0.28, action: "buy" },
  parkingmeter: { label: "Parking Meter", radius: 0.16, action: "none" },
  hydrant: { label: "Fire Hydrant", radius: 0.2, action: "none" },
  bollard: { label: "Bollard", radius: 0.18, action: "none" },
  planter: { label: "Planter", radius: 0.3, action: "none" },
};

/** @type {Prefab[]} */
const BUILT_IN = [
  {
    id: "pedestrian",
    label: "Civilian",
    kind: "character",
    tags: ["crowd", "street"],
    components: {
      transform: ORIGIN,
      rigidBody: { mass: 72, damping: 0.9, gravity: true, radius: 0.24 },
      characterMotor: { walkSpeed: 1.4, runSpeed: 4.2, jump: 0.5, stride: 0.72, gait: "walk" },
      skeletalRig: { rig: "biped-modular", bones: 14, ik: true },
      aiBrain: { behaviour: "stroll", sight: 8, wander: 6 },
      interactable: { action: "talk", radius: 1.6 },
    },
  },
  {
    id: "worker",
    label: "Dockside Worker",
    kind: "character",
    tags: ["crowd", "port"],
    components: {
      transform: ORIGIN,
      rigidBody: { mass: 82, damping: 0.92, gravity: true, radius: 0.26 },
      characterMotor: { walkSpeed: 1.2, runSpeed: 3.4, jump: 0.35, stride: 0.7, gait: "stride" },
      skeletalRig: { rig: "biped-modular", bones: 14, ik: true },
      aiBrain: { behaviour: "work", sight: 6, wander: 3 },
      interactable: { action: "talk", radius: 1.8 },
    },
  },
  {
    id: "courier",
    label: "Courier",
    kind: "character",
    tags: ["crowd", "fast"],
    components: {
      transform: ORIGIN,
      rigidBody: { mass: 68, damping: 0.88, gravity: true, radius: 0.22 },
      characterMotor: { walkSpeed: 1.8, runSpeed: 5.6, jump: 0.6, stride: 0.78, gait: "jog" },
      skeletalRig: { rig: "biped-modular", bones: 14, ik: true },
      aiBrain: { behaviour: "cross", sight: 10, wander: 9 },
      interactable: { action: "talk", radius: 1.4 },
    },
  },
  {
    id: "driver",
    label: "Driver",
    kind: "character",
    tags: ["crowd", "traffic"],
    components: {
      transform: ORIGIN,
      rigidBody: { mass: 74, damping: 0.9, gravity: true, radius: 0.24 },
      characterMotor: { walkSpeed: 1.3, runSpeed: 3.8, jump: 0.45, stride: 0.72, gait: "walk" },
      skeletalRig: { rig: "biped-modular", bones: 14, ik: true },
      aiBrain: { behaviour: "drive", sight: 12, wander: 0 },
      interactable: { action: "mount", radius: 2.2 },
    },
  },
  ...["sedan", "van", "tuner", "exotic", "convertible", "utility"].map((id) => vehiclePrefab(id)),
  ...["palm", "bench", "streetlamp", "busstop", "trafficlight", "container", "cone", "barrier", "dumpster", "vending", "parkingmeter", "hydrant", "bollard", "planter"].map((id) => propPrefab(id)),
];

function vehiclePrefab(id) {
  const spec = VEHICLE_SPECS[id];
  return {
    id,
    label: spec.label,
    kind: "vehicle",
    tags: ["vehicle", ...spec.tags],
    components: {
      transform: ORIGIN,
      rigidBody: { mass: id === "utility" ? 2400 : id === "exotic" ? 1380 : 1500, damping: 0.96, gravity: true, radius: 0.9 },
      vehicleDynamics: { maxSpeed: spec.maxSpeed, accel: spec.accel, grip: spec.grip, drift: spec.drift, gears: spec.gears },
      interactable: { action: "mount", radius: 2.4 },
      // Left-hand drive, seated at dashboard height: the one offset every car in
      // the garage shares, so a driver reads as sitting in whatever they drive.
      seat: { x: -0.34, y: 1.02, z: 0.08 },
    },
  };
}

function propPrefab(id) {
  const spec = PROP_SPECS[id];
  return {
    id,
    label: spec.label,
    kind: "prop",
    tags: ["prop", ...(spec.action === "talk" ? ["readable"] : [])],
    components: {
      transform: ORIGIN,
      rigidBody: { mass: 120, damping: 0.98, gravity: true, radius: spec.radius },
      interactable: { action: spec.action, radius: Math.max(1.1, spec.radius * 2.6) },
    },
  };
}

/** @type {Map<string, Prefab>} */
const REGISTRY = new Map();

/** Validate and install a prefab. A bad template is refused, never half-added. */
export function registerPrefab(prefab) {
  const parsed = PrefabSchema.safeParse(prefab);
  if (!parsed.success) {
    return { ok: false, errors: parsed.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`) };
  }
  REGISTRY.set(parsed.data.id, parsed.data);
  return { ok: true, prefab: REGISTRY.get(parsed.data.id), errors: [] };
}

for (const prefab of BUILT_IN) registerPrefab(prefab);

/** Every built-in prefab, validated at import. */
export const PREFABS = Object.freeze(BUILT_IN.map((prefab) => PrefabSchema.parse(prefab)));

/** @param {unknown} id */
export function prefabById(id) {
  return typeof id === "string" ? REGISTRY.get(id) || null : null;
}

/** @param {string} [kind] */
export function prefabList(kind) {
  const all = [...REGISTRY.values()];
  return kind ? all.filter((prefab) => prefab.kind === kind) : all;
}

/**
 * A prefab plus overrides, merged per component and validated again. Deep
 * merging matters for the same reason it does in Unity: an override of
 * `appearance.topWear` must not drop `appearance.skinTone`.
 * @param {string} id
 * @param {Record<string, unknown>} [overrides]
 */
export function clonePrefab(id, overrides = {}) {
  const base = prefabById(id);
  if (!base) return null;
  const merged = { ...base, components: { ...base.components } };
  const incoming = overrides && typeof overrides === "object" ? overrides : {};
  for (const [key, value] of Object.entries(incoming)) {
    if (key === "components" && value && typeof value === "object") {
      for (const [component, fields] of Object.entries(value)) {
        const current = merged.components[component];
        if (fields && typeof fields === "object" && !Array.isArray(fields)) {
          merged.components[component] = { ...(current || {}), ...fields };
        } else {
          merged.components[component] = fields;
        }
      }
      continue;
    }
    merged[key] = value;
  }
  const parsed = PrefabSchema.safeParse(merged);
  return parsed.success ? parsed.data : null;
}

/**
 * The prefab ids a district's tables name, for a test that wants to prove every
 * spawn table can actually be spawned.
 */
export function prefabIds() {
  return [...REGISTRY.keys()];
}

/** How many templates exist per kind — the ReplicatedStorage summary. */
export function prefabStats() {
  const byKind = { character: 0, vehicle: 0, prop: 0 };
  for (const prefab of REGISTRY.values()) byKind[prefab.kind] += 1;
  return { total: REGISTRY.size, byKind, tags: [...new Set([...REGISTRY.values()].flatMap((prefab) => prefab.tags))].length };
}
