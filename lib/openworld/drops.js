/* ---------------------------------------------------------------------------
   Avante Open World — the free-asset catalog, as a contract.

   `lib/openworld/manifest.js` says what the world can be made of and validates
   it. This file says where a *free* asset would come from: which kit, which
   licence, which file, which checksum. The two are separate on purpose — the
   manifest is about geometry the engine draws, the catalog is about bytes a
   build never has to fetch.

   The rule this file enforces, and the reason it is not a comment: an asset may
   only enter the world through a kit whose licence is `CC0`, `MIT` or
   `Apache-2.0`, and it must name its authors. Everything else is refused here,
   before a downloader, a renderer or a notices generator can see it.
   --------------------------------------------------------------------------- */

import { z } from "zod";

/** The licences a drop may carry. Anything else is not free enough to ship. */
export const ASSET_LICENSES = Object.freeze(["CC0", "MIT", "Apache-2.0"]);

/** Thrown when a catalog names a licence or a kit the world may not use. */
export class AssetLicenseError extends Error {
  constructor(problems) {
    super(`asset catalogue refused: ${problems.join("; ")}`);
    this.name = "AssetLicenseError";
    this.problems = problems;
  }
}

export const KitSchema = z.object({
  id: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "a kit id is lowercase-kebab"),
  label: z.string().min(1),
  license: z.string().min(1),
  url: z.string().url(),
  authors: z.array(z.string().min(1)).min(1, "a kit names its authors, so attribution is a field"),
  /** `api` can be fetched file-by-file; `manual` is a zip a human extracts. */
  dropMethod: z.enum(["api", "manual"]),
  note: z.string().optional(),
});

export const DropSchema = z.object({
  id: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "a drop id is lowercase-kebab"),
  kit: z.string().min(1),
  /** The name the kit uses for the source asset. */
  asset: z.string().regex(/^[a-z0-9_]+$/),
  /** The map within that asset: `Diffuse`, `Rough`, `nor_gl`, `AO`. */
  slot: z.string().regex(/^[A-Za-z_]+$/),
  resolution: z.enum(["1k", "2k", "4k", "8k"]),
  format: z.enum(["jpg", "png", "glb", "gltf"]),
  /** What in the world this is for — a road, a plaza, a crate. */
  category: z.enum(["surface", "model", "audio"]),
  /** Where the bytes go under `public/`, which is what a loader asks for. */
  target: z
    .string()
    .regex(/^\/assets\/open-world\/[\w.-]+\.(?:jpg|png|glb|gltf)$/, "a drop lands in /assets/open-world/ with a known extension"),
  url: z.string().url().nullable(),
  md5: z.string().regex(/^[a-f0-9]{32}$/, "an md5 is 32 lowercase hex characters").nullable(),
  bytes: z.number().int().positive().nullable(),
});

export const CatalogSchema = z
  .object({
    version: z.literal(1),
    note: z.string().optional(),
    kits: z.array(KitSchema).min(1),
    drops: z.array(DropSchema),
  })
  .superRefine((catalog, ctx) => {
    const kitIds = new Set();
    catalog.kits.forEach((kit, index) => {
      if (kitIds.has(kit.id)) ctx.addIssue({ code: "custom", path: ["kits", index, "id"], message: `duplicate kit: ${kit.id}` });
      kitIds.add(kit.id);
      if (!licenseAllowed(kit.license)) {
        ctx.addIssue({
          code: "custom",
          path: ["kits", index, "license"],
          message: `${kit.id} is ${kit.license}; only ${ASSET_LICENSES.join(", ")} may ship`,
        });
      }
    });

    const dropIds = new Set();
    const targets = new Set();
    catalog.drops.forEach((drop, index) => {
      if (dropIds.has(drop.id)) ctx.addIssue({ code: "custom", path: ["drops", index, "id"], message: `duplicate drop: ${drop.id}` });
      dropIds.add(drop.id);
      // Two drops writing one file would make the second silently win, and the
      // checksum of whichever landed last would pass for both.
      if (targets.has(drop.target)) {
        ctx.addIssue({ code: "custom", path: ["drops", index, "target"], message: `two drops write ${drop.target}` });
      }
      targets.add(drop.target);
      if (!kitIds.has(drop.kit)) {
        ctx.addIssue({ code: "custom", path: ["drops", index, "kit"], message: `${drop.id} names an unknown kit: ${drop.kit}` });
      }
      // A pinned checksum and a pinned size travel together: one without the
      // other is a half-finished pin, and the next fetch would not notice.
      if ((drop.md5 === null) !== (drop.bytes === null)) {
        ctx.addIssue({ code: "custom", path: ["drops", index, "md5"], message: `${drop.id} pins md5 and bytes together, or neither` });
      }
    });
  });

/** @typedef {z.infer<typeof DropSchema>} Drop */
/** @typedef {z.infer<typeof KitSchema>} Kit */

/** Is this licence free enough to ship? */
export function licenseAllowed(license) {
  if (typeof license !== "string") return false;
  const normal = license.trim().toLowerCase();
  return ASSET_LICENSES.some((allowed) => allowed.toLowerCase() === normal);
}

/**
 * Validate a catalog without throwing, the same way `buildManifest` does: a bad
 * catalogue is reported, not fatal, so a single stale row cannot stop a build
 * that does not need the row at all.
 */
export function validateCatalog(source) {
  const parsed = CatalogSchema.safeParse(source);
  if (!parsed.success) {
    return { catalog: null, errors: parsed.error.issues.map((issue) => `${issue.path.join(".") || "catalogue"}: ${issue.message}`) };
  }
  return { catalog: parsed.data, errors: [] };
}

/**
 * The gate a downloader must pass before it touches the network. Distinct from
 * `validateCatalog` because this one is the security boundary: it throws, it
 * names every offender, and it refuses a catalogue it could not validate at all
 * rather than fetching whatever survived parsing.
 */
export function assertLicenses(source) {
  const { catalog, errors } = validateCatalog(source);
  if (!catalog) throw new AssetLicenseError(errors);
  const problems = [];
  for (const kit of catalog.kits) {
    if (!licenseAllowed(kit.license)) problems.push(`${kit.id} is ${kit.license}`);
    if (!kit.authors.length) problems.push(`${kit.id} names no authors`);
  }
  for (const drop of catalog.drops) {
    const kit = catalog.kits.find((entry) => entry.id === drop.kit);
    if (!kit) problems.push(`${drop.id} has no kit`);
  }
  if (problems.length) throw new AssetLicenseError(problems);
  return catalog;
}

/**
 * Freeze a validated catalogue into the three shapes a consumer wants: the whole
 * thing, the kits by id, and the drops in a stable order so a report is stable.
 *
 * The shipped JSON is read by `drops-fs.js`, not here: this module is imported by
 * anything that wants the contract, including a bundle, and a bundle has no
 * filesystem. A catalog is always handed in, never assumed.
 */
export function freezeCatalog(catalog) {
  const kits = Object.freeze(catalog.kits.map((kit) => Object.freeze({ ...kit })));
  const drops = Object.freeze(
    [...catalog.drops].sort((a, b) => a.id.localeCompare(b.id)).map((drop) => Object.freeze({ ...drop })),
  );
  return {
    catalog: Object.freeze({ ...catalog, kits, drops }),
    kits,
    drops,
  };
}

/** The kit of a drop, or undefined. */
export function kitOf(drop, kits) {
  return kits.find((kit) => kit.id === drop?.kit);
}

/**
 * Split the catalog by whether the bytes are on disk.
 *
 * `exists` is injected rather than read from `fs` so this module stays usable in
 * a bundle and testable without a filesystem: the caller that has a filesystem
 * passes one, the worker that does not gets an empty list.
 */
export function splitDrops(drops, exists) {
  const present = [];
  const missing = [];
  for (const drop of drops) {
    (exists(drop.target) ? present : missing).push(drop);
  }
  return { present: Object.freeze(present), missing: Object.freeze(missing) };
}

/**
 * What a district should say when a drop is absent: a downgrade with a reason,
 * never a blank prop and never a thrown error.
 */
export function fallbackNotes(missing) {
  return Object.freeze(
    missing.map((drop) => `${drop.id}: ${drop.target} is not on disk, the procedural ${drop.category} stands in`),
  );
}

/**
 * The drops that are ready to become manifest rows: a `model` drop with a `.glb`
 * target is a file a loader can open, which is exactly what `AssetEntrySchema`
 * asks of a `glb` entry. Surfaces and audio are not geometry and stay out.
 */
export function manifestDrops(drops, kits) {
  return Object.freeze(
    drops
      .filter((drop) => drop.target.endsWith(".glb") || drop.target.endsWith(".gltf"))
      .map((drop) =>
        Object.freeze({
          id: drop.id,
          label: drop.id,
          category: "prop",
          sourceLicense: kitOf(drop, kits)?.license || "CC0",
          source: "glb",
          path: drop.target,
          kit: drop.kit,
          bytes: drop.bytes,
        }),
      ),
  );
}

/**
 * `THIRD_PARTY_NOTICES.md`, generated from the catalogue so attribution cannot
 * drift from what is actually shipping.
 */
export function noticesMarkdown(catalog) {
  const lines = [
    "# Third-party notices",
    "",
    "Avante Open World ships free assets only: `CC0`, `MIT` or `Apache-2.0`, each with its",
    "source recorded here and validated by `lib/openworld/drops.js`. Nothing in this file is",
    "proprietary, and nothing in it came from a commercial game.",
    "",
    "The bytes themselves are fetched on demand by `scripts/sync-openworld-assets.mjs` and are",
    "not committed: a build never needs the network, and every drop has a deterministic",
    "procedural fallback inside `packages/avante-engine`, so an absent file is a downgrade",
    "rather than a hole in the world.",
    "",
    "| Kit | Licence | Authors | Source |",
    "| --- | --- | --- | --- |",
  ];
  for (const kit of catalog.kits) {
    lines.push(`| ${kit.label} | ${kit.license} | ${kit.authors.join(", ")} | ${kit.url} |`);
  }
  lines.push("", "## Dropped assets", "", "| Drop | Kit | Asset | Slot | Resolution | Target |", "| --- | --- | --- | --- | --- | --- |");
  for (const drop of catalog.drops) {
    lines.push(`| \`${drop.id}\` | ${drop.kit} | \`${drop.asset}\` | ${drop.slot} | ${drop.resolution} | \`${drop.target}\` |`);
  }
  lines.push(
    "",
    "## Design rules",
    "",
    "The anti-slop rules in `packages/avante-engine/src/craft.js` and the hairline token in",
    "`lib/runeTokens.js` are informed by these open projects. No source file from any of them",
    "is copied into this repository; the rules are re-expressed as patterns over this source.",
    "",
    "| Reference | Licence | Authors | Source |",
    "| --- | --- | --- | --- |",
    "| Hallmark | MIT | Together AI | https://github.com/nutlope/hallmark |",
    "| unslop | CC-BY-4.0 | Damir Sokolovsky | https://github.com/heydamir/unslop |",
    "| hairline | MIT | Lucas Markes | https://github.com/lucasmarkes/hairline |",
    ""
  );
  lines.push("", "Generated by `node scripts/sync-openworld-assets.mjs --notices`. Edit the catalogue, not this file.", "");
  return lines.join("\n");
}
