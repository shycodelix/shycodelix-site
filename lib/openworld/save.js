/* ---------------------------------------------------------------------------
   Avante Open World — the save.

   A persistent open world needs one durable object, and it needs to survive a
   visitor editing it by hand: cash is not allowed to be negative, a completed
   contract cannot repeat, a paint is a hex or nothing, and a seed is one of the
   presets or a decimal string. `zod` is the schema and the guard, and every bad
   field falls back alone so a typo cannot wipe a save.

   The engine's own modules stay dependency-free; this is the site's persistence
   layer and lives with the site's other zod schemas.
   --------------------------------------------------------------------------- */

import { z } from "zod";
// The garage, not just the stock five: a reference car is storable only if the
// schema knows its id, and the schema and the bay read the same list.
import { GARAGE_IDS } from "./garage.js";
import { CONTRACTS } from "../../packages/avante-engine/src/contracts.js";
import { ASSETS } from "../../packages/avante-engine/src/assets.js";
import { GATE_IDS, TRIAL_SEEDS, TRIAL_TIMES, sanitizeTrial, withTrial } from "../../packages/avante-engine/src/gates.js";

export const SAVE_KEY = "shycodelix.openworld.save.v1";

const VEHICLE_IDS = GARAGE_IDS;
const CONTRACT_IDS = CONTRACTS.map((contract) => contract.id);
const LANDMARK_IDS = ASSETS.filter((asset) => asset.category === "landmark").map((asset) => asset.id);

const Hex = z.string().regex(/^#[0-9a-f]{6}$/i);
const SeedField = z.string().trim().min(1).max(24).regex(/^(bayshore|neon|keys|\d{1,10}|[a-z0-9 _-]{1,24})$/i);

// One stored time-trial run: the hoops it cleared, the stopwatch it was holding
// and the best time this seed has seen.
const TrialSchema = z.object({
  gates: z.array(z.enum(GATE_IDS)).max(GATE_IDS.length),
  elapsed: z.number().min(0).max(3600),
  best: z.number().min(0).max(3600).nullable(),
  runs: z.number().int().min(0).max(9999),
  times: z.array(z.number().min(0).max(3600)).max(TRIAL_TIMES),
});

export const SaveSchema = z.object({
  // The shape a save was written with. A save without one is a v1 save, which
  // is what every visitor had before the field existed, and `sanitizeSave`
  // stamps it on read — so a later shape can migrate instead of resetting.
  version: z.literal(2),
  cash: z.number().int().min(0).max(999_999_999),
  rep: z.number().int().min(0).max(99),
  heat: z.number().min(0).max(5),
  seed: SeedField,
  vehicle: z.enum(VEHICLE_IDS),
  owned: z.array(z.enum(VEHICLE_IDS)).max(VEHICLE_IDS.length),
  paint: Hex.nullable(),
  underglow: Hex.nullable(),
  tune: z.enum(["street", "drift", "grip"]),
  contracts: z.object({
    index: z.number().int().min(0).max(CONTRACTS.length - 1),
    progress: z.number().min(0),
    done: z.array(z.enum(CONTRACT_IDS)).max(CONTRACTS.length),
  }),
  landmarks: z.array(z.enum(LANDMARK_IDS)).max(LANDMARK_IDS.length),
  // The time trial, per seed: two districts keep two half-cleared runs. A
  // reload mid-trial comes back to the same hoops and the same stopwatch.
  trials: z.record(SeedField, TrialSchema),
});

/** @typedef {z.infer<typeof SaveSchema>} WorldSave */

/** @type {Readonly<WorldSave>} */
export const DEFAULT_SAVE = Object.freeze({
  version: 2,
  cash: 750,
  rep: 1,
  heat: 0,
  seed: "bayshore",
  vehicle: "coupe",
  owned: ["coupe"],
  paint: null,
  underglow: null,
  tune: "street",
  contracts: { index: 0, progress: 0, done: [] },
  landmarks: [],
  trials: {},
});

/** Per-field fallback, for the same reason settings has one. */
export function sanitizeSave(value) {
  if (!value || typeof value !== "object") return { ...DEFAULT_SAVE, contracts: { ...DEFAULT_SAVE.contracts } };
  // The version the save was written with, before the field loop below can
  // overwrite it: migration reads it, not the merged default.
  const written = Number.isFinite(value.version) ? value.version : 1;
  const merged = { ...DEFAULT_SAVE, contracts: { ...DEFAULT_SAVE.contracts }, owned: [...DEFAULT_SAVE.owned], landmarks: [], trials: {} };
  for (const key of Object.keys(DEFAULT_SAVE)) {
    if (key === "trials") continue;
    if (!Object.hasOwn(value, key)) continue;
    const field = SaveSchema.shape[key];
    const parsed = field.safeParse(value[key]);
    if (parsed.success) merged[key] = parsed.data;
    else if (key === "contracts" && value[key] && typeof value[key] === "object") {
      const inner = value[key];
      const contracts = { ...DEFAULT_SAVE.contracts };
      for (const sub of ["index", "progress", "done"]) {
        const parsedSub = SaveSchema.shape.contracts.shape[sub].safeParse(inner[sub]);
        if (parsedSub.success) contracts[sub] = parsedSub.data;
      }
      merged.contracts = contracts;
    }
  }
  // Arrays are filtered, not dropped: one unknown landmark should not erase a
  // visitor's discovery list, and one unknown car should not empty the garage.
  if (Array.isArray(value.landmarks)) {
    merged.landmarks = [...new Set(value.landmarks.filter((id) => LANDMARK_IDS.includes(id)))].slice(0, LANDMARK_IDS.length);
  }
  if (Array.isArray(value.owned)) {
    const owned = [...new Set(value.owned.filter((id) => VEHICLE_IDS.includes(id)))];
    if (owned.length) merged.owned = owned;
  }
  if (value.contracts && Array.isArray(value.contracts.done)) {
    merged.contracts = {
      ...merged.contracts,
      done: [...new Set(value.contracts.done.filter((id) => CONTRACT_IDS.includes(id)))],
    };
  }
  if (!merged.owned.includes(merged.vehicle)) merged.owned = [...merged.owned, merged.vehicle];
  // Trials are filtered per entry, not dropped: one bad key costs that run only.
  if (value.trials && typeof value.trials === "object") {
    const trials = {};
    for (const [seed, run] of Object.entries(value.trials)) {
      if (!SeedField.safeParse(seed).success) continue;
      if (!run || typeof run !== "object") continue;
      const safe = sanitizeTrial(run, seed);
      trials[seed] = { gates: safe.gates, elapsed: safe.elapsed, best: safe.best, runs: safe.runs, times: safe.times };
    }
    const seeds = Object.keys(trials).slice(-TRIAL_SEEDS);
    merged.trials = Object.fromEntries(seeds.map((seed) => [seed, trials[seed]]));
  }
  // v2 moved a trial's history into the per-seed record and holds the clock's
  // best times. A v1 save with a stray top-level `gates` list still keeps its
  // hoops: they are folded into this seed's run rather than thrown away.
  if (written !== 2 && Array.isArray(value.gates) && value.gates.length) {
    merged.trials = withTrial(merged.trials, sanitizeTrial({ gates: value.gates }, merged.seed));
  }
  // Migration, not validation: anything readable becomes the current version.
  merged.version = 2;
  return merged;
}

function storeOrNull(store) {
  if (store) return store;
  try {
    return typeof globalThis.localStorage === "undefined" ? null : globalThis.localStorage;
  } catch {
    return null;
  }
}

/** @returns {WorldSave} */
export function readWorldSave(store) {
  const local = storeOrNull(store);
  if (!local) return sanitizeSave(null);
  try {
    const raw = local.getItem(SAVE_KEY);
    if (!raw) return sanitizeSave(null);
    return sanitizeSave(JSON.parse(raw));
  } catch {
    return sanitizeSave(null);
  }
}

/** Writes only when the whole object validates; returns what was written. */
export function writeWorldSave(save, store) {
  const safe = sanitizeSave(save);
  const local = storeOrNull(store);
  if (!local) return safe;
  try {
    if (SaveSchema.safeParse(safe).success) local.setItem(SAVE_KEY, JSON.stringify(safe));
  } catch {
    // A blocked store is not a reason to stop playing.
  }
  return safe;
}

export function resetWorldSave(store) {
  const local = storeOrNull(store);
  try {
    local?.removeItem?.(SAVE_KEY);
  } catch {}
  return sanitizeSave(null);
}

/** A short line the pause menu prints so a save is readable at a glance. */
export function saveSummary(save) {
  const safe = sanitizeSave(save);
  return `$${safe.cash.toLocaleString("en-US")} · rep ${safe.rep} · ${safe.contracts.done.length}/${CONTRACTS.length} contracts · seed ${safe.seed}`;
}
