/**
 * Check `deploy.json` against the tree before a publish, not during one.
 *
 * The publisher resolves the manifest's paths itself, and a path that is not
 * there comes back as a refused publish request — "Invalid publish request" —
 * with no file named. This runs first and names it: which module is missing,
 * whether the entrypoint is in the list, whether `out/` was built, and whether
 * anything in it should not be uploaded.
 *
 * Usage:  node scripts/check-deploy-manifest.mjs [manifest.json]
 */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { checkManifest } from "../lib/deploy-manifest.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const MANIFEST = process.argv[2] || "deploy.json";

const fs = {
  exists: (path) => existsSync(join(ROOT, path)),
  size: (path) => {
    try {
      return statSync(join(ROOT, path)).size;
    } catch {
      return 0;
    }
  },
  readdir: (path) => {
    try {
      return readdirSync(join(ROOT, path));
    } catch {
      return [];
    }
  },
};

let manifest;
try {
  manifest = JSON.parse(readFileSync(join(ROOT, MANIFEST), "utf8"));
} catch (error) {
  console.error(`✗ ${MANIFEST} could not be read: ${error.message}`);
  process.exit(1);
}

const { problems, notes } = checkManifest(manifest, fs);

if (problems.length) {
  console.error(`${MANIFEST} would not deploy:`);
  for (const problem of problems) console.error(`  ✗ ${problem}`);
  console.error("A manifest the publisher cannot resolve is a refused publish request with no detail; fixing it here costs a CI run instead of a release.");
  process.exit(1);
}

console.log(`${MANIFEST} resolves: ${notes.join(", ")}`);
console.log(`  entrypoint ${manifest.entrypoint} → ${manifest.assetsDirectory}`);
