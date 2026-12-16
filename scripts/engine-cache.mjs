/* ---------------------------------------------------------------------------
   engine-cache — where the pinned engine's sources live, and what they hash to.

   The site keeps a pin, not a copy. `scripts/fetch-engine.sh` checks the engine
   out at that pin under `.cache/avante-engine/<sha>`; the stamp and the guard
   both read the same tree through this file, so they cannot disagree about
   which sources produced the module.
   --------------------------------------------------------------------------- */

import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

export const CACHE = ".cache/avante-engine";
export const CRATE = "crates/avante-engine";

/** The checkout for `revision`, and whether it is on disk. */
export function engineCheckout(revision) {
  const dir = join(CACHE, String(revision ?? ""));
  return { dir, present: existsSync(join(dir, CRATE, "Cargo.toml")) };
}

/** The files the module is built from, named relative to the engine checkout. */
export function engineSources(dir) {
  return [
    `${CRATE}/Cargo.toml`,
    ...readdirSync(join(dir, CRATE, "src"))
      .filter((file) => file.endsWith(".rs"))
      .sort()
      .map((file) => `${CRATE}/src/${file}`),
  ];
}

/** A short digest of the sources, so the stamp names the tree it was built from. */
export function engineSourceDigest(dir) {
  const hash = createHash("sha256");
  for (const file of engineSources(dir)) {
    hash.update(file);
    hash.update(readFileSync(join(dir, file)));
  }
  return hash.digest("hex").slice(0, 16);
}

/** The engine's own manifest at the pin, which records the module it publishes. */
export function engineManifest(dir) {
  try {
    return JSON.parse(readFileSync(join(dir, "avante.manifest.json"), "utf8"));
  } catch {
    return null;
  }
}
