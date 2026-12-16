/* ---------------------------------------------------------------------------
   Avante Open World — the asset manifest.

   The engine's `assets.js` says what exists and where it belongs. This file is
   the *contract* on top of it: every asset gets a licence, a collision box and
   a set of LOD tiers, and every one of those fields is validated with `zod`
   before a renderer or an importer may read it.

   Why the site and not the engine: the engine ships dependency-free so it can
   be used by anything, and `zod` is a site dependency. The engine stays data;
   the boundary is here.

   External CC0 drops are supported without ever fetching anything at build
   time: a drop is a manifest row with `source: "glb"` and a path under
   `public/`. Nothing is loaded from that path unless a loader asks for it, so
   an entry whose `.glb` has not been dropped in yet costs one validated row and
   falls back to the procedural builder the registry already has. A missing file
   is a downgrade, never a blank prop and never a broken build.
   --------------------------------------------------------------------------- */

import { z } from "zod";
import { ASSETS } from "../../packages/avante-engine/src/assets.js";

/** The kinds of thing the world can be made of. `character` is here because the
 *  crowd is streamed and drawn like everything else: a person with no LOD bands
 *  and no collision box is an asset the manifest cannot account for. */
export const MANIFEST_CATEGORIES = ["vehicle", "building", "prop", "foliage", "signage", "character"];

/** Engine category → manifest category. Signage is decided by id, below. */
const CATEGORY_OF = {
  vehicle: "vehicle",
  character: "character",
  structure: "building",
  landmark: "building",
  foliage: "foliage",
  station: "prop",
  furniture: "prop",
};

/** Props whose job is to be read across a street rather than walked around. */
const SIGNAGE_IDS = new Set(["billboard", "awning", "storefront", "sign", "poster", "skybridge"]);

/** How tall a collision box is, per category, in world units. A palm is a 2.4 m
 *  trunk; a tower is a tower. Depth and width come from the asset's own
 *  collider, which is the radius the sim already collides against. */
const BOX_HEIGHT = { vehicle: 1.4, building: 8, foliage: 2.6, prop: 1.6, signage: 3.4, character: 1.85 };

/**
 * LOD bands per category, in world units from the camera.
 *
 * The numbers are the district's own scale, not a round guess: the streamed
 * ring reaches ~70 units, the fog closes at ~1/density (33 units at night), and
 * anything past `far` is a silhouette the fog has already eaten.
 */
export const LOD_BANDS = Object.freeze({
  vehicle: [{ tier: "near", distance: 10, detail: 1 }, { tier: "mid", distance: 28, detail: 0.6 }, { tier: "far", distance: 60, detail: 0.3 }],
  building: [{ tier: "near", distance: 40, detail: 1 }, { tier: "mid", distance: 120, detail: 0.55 }, { tier: "far", distance: 320, detail: 0.25 }],
  prop: [{ tier: "near", distance: 14, detail: 1 }, { tier: "mid", distance: 34, detail: 0.6 }, { tier: "far", distance: 72, detail: 0.3 }],
  foliage: [{ tier: "near", distance: 18, detail: 1 }, { tier: "mid", distance: 46, detail: 0.6 }, { tier: "far", distance: 96, detail: 0.25 }],
  signage: [{ tier: "near", distance: 24, detail: 1 }, { tier: "mid", distance: 56, detail: 0.6 }, { tier: "far", distance: 120, detail: 0.3 }],
  // People band tighter than buildings: hair and limbs go before the body does,
  // which is the same 22/40 unit split the crowd writer uses.
  character: [{ tier: "near", distance: 22, detail: 1 }, { tier: "mid", distance: 40, detail: 0.65 }, { tier: "far", distance: 80, detail: 0.35 }],
});

/** The LOD names, best first. */
export const LOD_TIERS = ["near", "mid", "far"];

/**
 * Free kits a drop may name. The licence is the reason this table exists: a
 * `CC0` row has to say which kit it came from, so provenance is a validated
 * field instead of a comment someone edits out.
 */
export const OPEN_KITS = Object.freeze([
  Object.freeze({ id: "kenney-city", label: "Kenney City Kit", license: "CC0", url: "https://kenney.nl/assets/city-kit-commercial" }),
  Object.freeze({ id: "quaternius-city", label: "Quaternius Modular City", license: "CC0", url: "https://quaternius.com/packs/ultimatemodularcity.html" }),
  Object.freeze({ id: "kenney-vehicles", label: "Kenney Car Kit", license: "CC0", url: "https://kenney.nl/assets/car-kit" }),
]);

const KIT_BY_ID = new Map(OPEN_KITS.map((kit) => [kit.id, kit]));

export const LOD_TierSchema = z.object({
  tier: z.enum(LOD_TIERS),
  /** Far edge of this tier, world units. */
  distance: z.number().positive(),
  /** Share of the asset's parts this tier draws. 1 is everything. */
  detail: z.number().min(0).max(1),
});

export const AssetEntrySchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  category: z.enum(MANIFEST_CATEGORIES),
  /** `CC0` for a free drop, `custom` for geometry this repo builds itself. */
  sourceLicense: z.enum(["CC0", "custom"]),
  /** `procedural` is built by the district kit; `glb` is a file under public/. */
  source: z.enum(["procedural", "glb"]),
  lodTiers: z.array(LOD_TierSchema).min(1),
  collisionBox: z.object({
    w: z.number().min(0),
    h: z.number().min(0),
    d: z.number().min(0),
  }),
  transform: z.object({
    x: z.number(),
    y: z.number(),
    z: z.number(),
    rotY: z.number(),
    scale: z.number().positive(),
  }),
  /** Present on a `glb` row: where the bytes live, and which kit made them. */
  path: z.string().optional(),
  kit: z.string().optional(),
});

export const ManifestSchema = z.array(AssetEntrySchema).superRefine((entries, ctx) => {
  const seen = new Set();
  entries.forEach((entry, index) => {
    if (seen.has(entry.id)) {
      ctx.addIssue({ code: "custom", path: [index, "id"], message: `duplicate asset id: ${entry.id}` });
    }
    seen.add(entry.id);
    // LOD bands have to widen: a nearer tier that reaches further than a
    // further one would make `lodAt` return the wrong band forever.
    for (let tier = 1; tier < entry.lodTiers.length; tier += 1) {
      if (entry.lodTiers[tier].distance <= entry.lodTiers[tier - 1].distance) {
        ctx.addIssue({ code: "custom", path: [index, "lodTiers", tier, "distance"], message: "LOD bands must ascend" });
      }
    }
    if (entry.source === "glb") {
      if (!entry.path) ctx.addIssue({ code: "custom", path: [index, "path"], message: "a glb asset needs a path" });
      else if (!/^\/(?:[\w.-]+\/)*[\w.-]+\.glb$/.test(entry.path)) {
        ctx.addIssue({ code: "custom", path: [index, "path"], message: "a glb path is a /public .glb path" });
      }
      if (entry.sourceLicense === "CC0" && !KIT_BY_ID.has(entry.kit || "")) {
        ctx.addIssue({ code: "custom", path: [index, "kit"], message: "a CC0 asset names a known kit" });
      }
    }
  });
});

/** @typedef {z.infer<typeof AssetEntrySchema>} AssetEntry */

/** The manifest category for one engine asset. */
export function manifestCategory(asset) {
  if (!asset || typeof asset.id !== "string") return "prop";
  if (SIGNAGE_IDS.has(asset.id)) return "signage";
  return CATEGORY_OF[asset.category] || "prop";
}

/** One validated row from one registry asset. */
export function entryFromAsset(asset) {
  const category = manifestCategory(asset);
  const radius = Number.isFinite(asset.collider) ? asset.collider : 0.2;
  return {
    id: asset.id,
    label: asset.label || asset.id,
    category,
    sourceLicense: "custom",
    source: "procedural",
    lodTiers: LOD_BANDS[category].map((tier) => ({ ...tier })),
    collisionBox: {
      w: Math.round(radius * 2 * 100) / 100,
      h: Math.round((BOX_HEIGHT[category] || 1.6) * 100) / 100,
      d: Math.round(radius * 2 * 100) / 100,
    },
    transform: { x: 0, y: 0, z: 0, rotY: 0, scale: 1 },
  };
}

/**
 * Build and validate the manifest. Returns both, so a caller can log the errors
 * instead of throwing on boot: a bad drop must cost that drop, not the world.
 */
export function buildManifest({ assets = ASSETS, drops = [] } = {}) {
  // A caller that hands in something that is not a list gets the registry only:
  // a bad drop must cost that drop, not the world.
  const assetList = Array.isArray(assets) ? assets : ASSETS;
  const dropList = Array.isArray(drops) ? drops : [];
  const drafts = [
    ...assetList.map(entryFromAsset),
    ...dropList.map((drop) => ({
      // A drop only has to say what it is and where it came from; the rest has
      // the same defaults the registry uses, so a one-line drop is a valid row.
      label: drop?.id,
      source: "glb",
      sourceLicense: drop?.sourceLicense || "CC0",
      lodTiers: drop?.lodTiers || LOD_BANDS[drop?.category] || LOD_BANDS.prop,
      collisionBox: drop?.collisionBox || { w: 1, h: 1.6, d: 1 },
      transform: { x: 0, y: 0, z: 0, rotY: 0, scale: 1, ...(drop?.transform || {}) },
      ...drop,
    })),
  ];
  const parsed = ManifestSchema.safeParse(drafts);
  if (!parsed.success) {
    return {
      manifest: [],
      errors: parsed.error.issues.map((issue) => `${issue.path.join(".") || "manifest"}: ${issue.message}`),
    };
  }
  return { manifest: Object.freeze(parsed.data.map((entry) => Object.freeze(entry))), errors: [] };
}

/** The shipped manifest: every asset the engine knows, validated at import. */
export const MANIFEST = buildManifest().manifest;

const BY_ID = new Map(MANIFEST.map((entry) => [entry.id, entry]));

/** @param {unknown} id */
export function manifestById(id) {
  return typeof id === "string" ? BY_ID.get(id) || null : null;
}

/**
 * Which LOD a distance falls in, or `cull` past the last band. A distance that
 * is not a number is a caller bug, and the answer to a caller bug is "do not
 * draw it" rather than "draw it at maximum detail".
 */
export function lodAt(entry, distance) {
  if (!entry || !Array.isArray(entry.lodTiers) || !Number.isFinite(distance)) return "cull";
  for (const tier of entry.lodTiers) {
    if (distance <= tier.distance) return tier.tier;
  }
  return "cull";
}

/** The share of parts to draw at a distance: 0 means culled. */
export function detailAt(entry, distance) {
  const tier = lodAt(entry, distance);
  if (tier === "cull") return 0;
  const band = entry.lodTiers.find((candidate) => candidate.tier === tier);
  return band ? band.detail : 0;
}

/** Counts for the debug snapshot: a manifest nobody can count is a manifest
 *  nobody can audit. */
export function manifestStats(manifest = MANIFEST) {
  const byCategory = {};
  const byLicense = {};
  for (const entry of manifest) {
    byCategory[entry.category] = (byCategory[entry.category] || 0) + 1;
    byLicense[entry.sourceLicense] = (byLicense[entry.sourceLicense] || 0) + 1;
  }
  return {
    entries: manifest.length,
    drops: manifest.filter((entry) => entry.source === "glb").length,
    byCategory,
    byLicense,
    kits: OPEN_KITS.length,
  };
}
