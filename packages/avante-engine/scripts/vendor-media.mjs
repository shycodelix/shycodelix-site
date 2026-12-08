#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   Copy the Avante SDK's media module into this package, at a named commit.

   A vendored file that can be edited by hand is a fork nobody knows about, so
   the copy is pinned twice: to a commit here, and to a digest in `VENDOR.md`.
   This script refuses a download whose digest is not the expected one, which is
   what makes the commit and the file the same statement.
   --------------------------------------------------------------------------- */

import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const packageRoot = resolve(here, "..");
const vendorFile = join(packageRoot, "VENDOR.md");

const REVISION = /^[0-9a-f]{7,40}$/;
const DIGEST = /\| (JS|Types) digest \| `sha256:([0-9a-f]{64})` \|/g;
const BASE = "https://raw.githubusercontent.com/shycodelix/avante";

const HEADER = `/* ---------------------------------------------------------------------------
   Vendored from the Avante SDK: \`@shy/avante-engine-sdk/media-compute\`.

   Do not edit here. The canonical source is \`avante\`
   (github.com/shycodelix/avante) at \`packages/avante-engine-sdk/src/media-compute.js\`;
   \`VENDOR.md\` beside this file records the commit to copy from and the digest
   to expect. \`scripts/test-avante-vendor.mjs\` fails when the two disagree.
   --------------------------------------------------------------------------- */

`;

export function recorded() {
  const text = readFileSync(vendorFile, "utf8");
  const digests = {};
  for (const match of text.matchAll(DIGEST)) digests[match[1].toLowerCase()] = match[2];
  const commit = text.match(/\| Commit \| `([0-9a-f]{7,40})`/);
  return { commit: commit ? commit[1] : null, js: digests.js ?? null, types: digests.types ?? null };
}

function digest(bytes) {
  return createHash("sha256").update(bytes).digest("hex");
}

async function fetchAt(revision, path) {
  const response = await fetch(`${BASE}/${revision}/${path}`);
  if (!response.ok) throw new Error(`${path} at ${revision}: HTTP ${response.status}`);
  return await response.text();
}

async function main() {
  const revision = process.argv[2];
  const expected = recorded();
  if (!REVISION.test(revision ?? "")) {
    console.error("usage: node packages/avante-engine/scripts/vendor-media.mjs <commit>");
    console.error(expected.commit ? `recorded commit: ${expected.commit}` : "no commit recorded yet");
    process.exit(2);
  }

  const js = await fetchAt(revision, "packages/avante-engine-sdk/src/media-compute.js");
  const types = await fetchAt(revision, "packages/avante-engine-sdk/types/media-compute.d.ts");
  const jsDigest = digest(js);
  const typesDigest = digest(types);

  // A refresh is allowed to move the digests; a refresh that *silently* moves
  // them is not. So `--accept` is required to change what VENDOR.md records.
  const accept = process.argv.includes("--accept");
  for (const [name, actual, recordedDigest] of [
    ["JS", jsDigest, expected.js],
    ["Types", typesDigest, expected.types],
  ]) {
    if (recordedDigest && recordedDigest !== actual && !accept) {
      console.error(`vendor-media: ${name} digest moved (${recordedDigest.slice(0, 12)} → ${actual.slice(0, 12)})`);
      console.error("  pass --accept to record the new revision, then commit VENDOR.md with it");
      process.exit(1);
    }
  }

  writeFileSync(join(packageRoot, "src/media-compute.js"), `${HEADER}${js}`);
  writeFileSync(
    join(packageRoot, "src/media-compute.d.ts"),
    `// Vendored from the Avante SDK \`types/media-compute.d.ts\`. See ../VENDOR.md.\n${types}`,
  );
  if (accept) {
    const updated = readFileSync(vendorFile, "utf8")
      .replace(/\| Commit \| `[0-9a-f]{7,40}`/, `| Commit | \`${revision.slice(0, 12)}\``)
      .replace(/\| JS digest \| `sha256:[0-9a-f]{64}`/, `| JS digest | \`sha256:${jsDigest}\``)
      .replace(/\| Types digest \| `sha256:[0-9a-f]{64}`/, `| Types digest | \`sha256:${typesDigest}\``);
    writeFileSync(vendorFile, updated);
  }
  console.log(`vendor-media: ${revision.slice(0, 12)} written (js ${jsDigest.slice(0, 12)}, types ${typesDigest.slice(0, 12)})`);
}

// Importable so `scripts/test-avante-vendor.mjs` can read the same record this
// writes, and runnable so the copy can be refreshed with one command.
if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) await main();
