/* ---------------------------------------------------------------------------
   The shipped asset catalogue, read from `data/open-world-drops.json`.

   Separate from `drops.js` on purpose: the contract there is importable by a
   bundle, and a bundle has no filesystem. This file is the Node/side boundary —
   it reads the JSON once, validates it, and hands back the frozen shapes a
   script or a test wants.

   A broken catalogue is not fatal here either: it comes back empty with the
   errors attached, so `--check` can print them and a build that never needed the
   catalogue is unaffected.
   --------------------------------------------------------------------------- */

import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { freezeCatalog, validateCatalog } from "./drops.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");

/** Where the catalogue lives, so a script and a test read the same file. */
export const CATALOG_PATH = join(ROOT, "data", "open-world-drops.json");

/** The catalogue exactly as it is on disk. */
export function readCatalogSource(path = CATALOG_PATH) {
  return JSON.parse(readFileSync(path, "utf8"));
}

const validated = validateCatalog(readCatalogSource());

/** Validation problems in the shipped catalogue; empty when it is sound. */
export const CATALOG_ERRORS = Object.freeze(validated.errors);

const frozen = freezeCatalog(validated.catalog || { version: 1, kits: [], drops: [] });

/** The shipped catalogue, frozen. */
export const CATALOG = frozen.catalog;

/** Every kit a drop may name, frozen. */
export const KITS = frozen.kits;

/** Every shipped drop, frozen, sorted by id. */
export const DROPS = frozen.drops;
