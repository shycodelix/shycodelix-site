#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   Copy Avante Engine into a directory shaped like its own repository.

   The layout is the *same* layout as this repo, on purpose. The build, stamp,
   guard and smoke scripts are path-relative to the repository root
   (`engine.lock.json`, `public/avante`, `lib/avante`, `scripts/…`), so an
   export that flattened them into `crate/` and `artifacts/` produced a tree
   whose own scripts could not find the pin they were supposed to build. A
   copied script has to run unchanged in the copy, or the copy is not an export.

   So: preserve the paths, write a root `package.json` that wires the scripts up,
   and prove it by building the exported tree — which is exactly what
   `--verify` does.

   Usage:
     node packages/avante-engine/scripts/export.mjs --check
     node packages/avante-engine/scripts/export.mjs --out ../avante-engine
     node packages/avante-engine/scripts/export.mjs --out ../avante-engine --verify
   --------------------------------------------------------------------------- */

import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join, relative, resolve } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "..", "..", "..");
const argv = process.argv.slice(2);
const check = argv.includes("--check");
const force = argv.includes("--force");
const verify = argv.includes("--verify");
const at = argv.indexOf("--out");
const out = resolve(root, at >= 0 ? argv[at + 1] || "" : "engine-export");

/* Every path keeps the name it has in this repository. Nothing is renamed. */
const LAYOUT = [
  "packages/avante-engine/src",
  "packages/avante-engine/package.json",
  "packages/avante-engine/README.md",
  "packages/avante-engine/EXTRACTION.md",
  // The vendored media half is pinned by these two files: the digests it must
  // match, and the script that refreshes it. An export without them keeps the
  // copy but loses the only record of which engine revision it came from.
  "packages/avante-engine/VENDOR.md",
  "packages/avante-engine/scripts/vendor-media.mjs",
  // The engine's Rust is not copied: the export carries the pin and the two
  // scripts that turn it into a checkout, so the copy builds the same commit.
  "engine.lock.json",
  "scripts/fetch-engine.sh",
  "scripts/engine-cache.mjs",
  "public/avante/avante_engine.wasm",
  "public/avante/build.json",
  "public/avante/pkg",
  "scripts/build-avante.sh",
  "scripts/stamp-avante.mjs",
  "scripts/check-avante.mjs",
  "scripts/smoke-avante.mjs",
  "scripts/verify-avante.sh",
  // The guard checks the site's re-export shim, and it is portable (two lines
  // pointing inside packages/avante-engine), so the export carries it too
  // rather than teaching the guard a special case for "extracted".
  "lib/avante/engine.js",
  "lib/avante/facade.js",
];

const missing = LAYOUT.filter((path) => !existsSync(join(root, path)));
if (missing.length) {
  console.error("export-engine: missing source paths:");
  for (const path of missing) console.error(`  ${path}`);
  process.exit(1);
}

const target = out === root ? null : out;
if (!target) {
  console.error("export-engine: refusing to extract the engine into the repository it already lives in.");
  process.exit(1);
}

const busy = existsSync(target) && readdirSync(target).length > 0;
if (busy && !force && !check) {
  console.error(`export-engine: ${relative(process.cwd(), target)} is not empty — pass --force to write into it.`);
  process.exit(1);
}

console.log(`${check ? "would copy" : "copying"} Avante Engine → ${relative(process.cwd(), target) || "."}`);
for (const path of LAYOUT) {
  console.log(`  ${path}`);
  if (check) continue;
  const destination = join(target, path);
  mkdirSync(dirname(destination), { recursive: true });
  cpSync(join(root, path), destination, { recursive: true });
}

if (!check) {
  // The exported tree's own commands. No dependencies, so no install step.
  writeFileSync(join(target, "package.json"), `${JSON.stringify({
    name: "avante-engine",
    version: JSON.parse(readFileSync(join(root, "packages/avante-engine/package.json"), "utf8")).version,
    private: true,
    type: "module",
    description: "Avante Engine — standalone build of the Rust core, its WebAssembly artifacts and the JavaScript SDK.",
    scripts: {
      build: "bash scripts/build-avante.sh",
      check: "node scripts/check-avante.mjs",
      smoke: "node scripts/smoke-avante.mjs",
      test: "bash scripts/verify-avante.sh",
    },
  }, null, 2)}\n`);

  writeFileSync(join(target, "README.md"), `# Avante Engine

Extracted from \`shycodelix-site\`. The layout is the site's layout, so the
scripts in \`scripts/\` run here unchanged.

| Path | What it is |
| --- | --- |
| \`packages/avante-engine/src/\` | The JavaScript runtime (\`engine.js\`), the device/tier facade (\`facade.js\`), the sensitivity catalogue (\`sensitivity.js\`), the adaptive device profiler and frame governor (\`device.js\`), the procedural districts (\`procgen.js\`), the asset registry (\`assets.js\`), the vehicle catalogue (\`vehicles.js\`), contracts and heat (\`contracts.js\`), the spec-sheet recompiler (\`asakura.js\`) and the barrel. |
| \`engine.lock.json\` | The pin: the \`shycodelix/avante\` commit the module is built from, fetched by \`scripts/fetch-engine.sh\`. |
| \`public/avante/\` | The committed artifacts: the import-free raw module, the wasm-bindgen pair, and \`build.json\`. |
| \`lib/avante/\` | Two-line re-export shims kept so the site's imports stayed unchanged. |
| \`scripts/\` | \`build-avante.sh\` (raw → copy → bindings → stamp → check), \`smoke-avante.mjs\`. |

\`\`\`sh
npm run build   # cargo build ×2 + wasm-bindgen + stamp + check
npm test        # cargo test + check + smoke
\`\`\`

Read \`EXTRACTION.md\` for the boundary: what is engine, what stayed with the site.
`);

  writeFileSync(join(target, ".gitignore"), ".cache/avante-engine/\nnode_modules/\n");
  console.log("wrote package.json, README.md and .gitignore");
}

if (check) {
  console.log("check only — nothing written");
  process.exit(0);
}

if (verify) {
  // The point of the export is that it builds. Anything else is a copy that
  // looks right and fails on the next machine, so this runs the real commands
  // in the real output directory and reports their own output.
  const steps = [
    ["bash scripts/build-avante.sh", "bash", ["scripts/build-avante.sh"]],
    ["bash scripts/verify-avante.sh", "bash", ["scripts/verify-avante.sh"]],
  ];
  let failed = 0;
  for (const [label, command, args] of steps) {
    console.log(`\n$ ${label}`);
    const result = spawnSync(command, args, {
      cwd: target,
      stdio: "inherit",
      env: { ...process.env, PATH: `${process.env.HOME}/.cargo/bin:${process.env.PATH}` },
    });
    if (result.status !== 0) {
      console.error(`export-engine: ${label} exited ${result.status ?? result.signal}`);
      failed += 1;
      break;
    }
  }
  if (failed) process.exit(1);
  console.log("\nexport-engine: the extracted tree builds, checks and smokes clean");
}

console.log("done");
