#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   check:avante:drift — `engine.lock.json` is a promise, and a promise nobody
   reads rots. The engine is vendored, so nothing fails when upstream moves on
   or when a second consumer pins an older commit than this one: the site keeps
   building against a snapshot while the SDK contract it was extracted from
   drifts underneath it.

   This reads all four sides and prints them side by side:

     - this repo's pin            (engine.lock.json)
     - upstream's own manifest    (avante.manifest.json → upstream.commit)
     - upstream's branch head     (git ls-remote, which needs no token)
     - every consumer's pin       (raw.githubusercontent.com, so it reads the
                                   repositories this chat cannot push to)

   It also hashes the committed WASM and compares it with the digest in
   upstream's manifest, which is the one check that can tell "the pin is old"
   from "the bytes are not what the pin claims".

   Network is optional on purpose. A build runner with no egress must not go
   red because GitHub was unreachable, so an unreachable upstream is reported
   and exits 0; `--strict` turns both drift and an unreachable upstream into a
   failure for the run that is deciding whether to sync.
   --------------------------------------------------------------------------- */

import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";

const UPSTREAM = "shycodelix/avante";
const BRANCH = "master";
const LOCK = "engine.lock.json";
const WASM = "public/avante/avante_engine.wasm";
const CONSUMERS = [
  { repo: "shycodelix/avanteesports", branches: ["main", "master"] },
  { repo: "shycodelix/clipfarm", branches: ["main", "master"] },
];

const strict = process.argv.includes("--strict");
const short = (sha) => (typeof sha === "string" ? sha.slice(0, 8) : "—");
const column = Math.max(...CONSUMERS.map((consumer) => consumer.repo.length), 20) + 2;
const raw = (repo, branch, path) => `https://raw.githubusercontent.com/${repo}/${branch}/${path}`;

async function getJson(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(15000) });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`${response.status} on ${url}`);
  return response.json();
}

function headCommit() {
  const out = execFileSync("git", ["ls-remote", `https://github.com/${UPSTREAM}`, `refs/heads/${BRANCH}`], {
    encoding: "utf8",
    timeout: 20000,
  });
  return out.split(/\s+/)[0] || null;
}

const local = JSON.parse(readFileSync(LOCK, "utf8"));
let wasmDigest = null;
try {
  wasmDigest = createHash("sha256").update(readFileSync(WASM)).digest("hex");
} catch {
  wasmDigest = null;
}

const lines = [];
const problems = [];
const note = (message) => problems.push(message);

let manifest = null;
let head = null;
let unreachable = null;
try {
  manifest = await getJson(raw(UPSTREAM, BRANCH, "avante.manifest.json"));
  head = headCommit();
} catch (error) {
  unreachable = error.message;
}

lines.push(`  this repo          ${short(local.revision)}  (${LOCK})`);

if (unreachable) {
  lines.push(`  upstream           unreachable — ${unreachable}`);
  note("upstream could not be read; drift is unknown, not clear");
} else {
  const upstreamCommit = manifest?.upstream?.commit ?? null;
  lines.push(`  upstream manifest  ${short(upstreamCommit)}  (${UPSTREAM}@${BRANCH})`);
  lines.push(`  upstream head      ${short(head)}`);

  if (upstreamCommit && upstreamCommit !== local.revision) {
    const same = head === upstreamCommit;
    note(`engine pin is ${same ? "behind upstream" : "not upstream's manifest commit"}: ${short(local.revision)} → ${short(upstreamCommit)}`);
  }

  const upstreamDigest = manifest?.artifacts?.raw?.sha256 ?? null;
  if (!wasmDigest) {
    note(`${WASM} is missing`);
  } else if (upstreamDigest && upstreamDigest !== wasmDigest) {
    note(`WASM digest differs from upstream's manifest: ${short(wasmDigest)} vs ${short(upstreamDigest)}`);
  } else if (upstreamDigest) {
    lines.push(`  WASM digest        matches upstream (${short(wasmDigest)})`);
  }
}

for (const consumer of CONSUMERS) {
  let found = null;
  let branchUsed = null;
  try {
    for (const branch of consumer.branches) {
      found = await getJson(raw(consumer.repo, branch, LOCK));
      if (found) {
        branchUsed = branch;
        break;
      }
    }
  } catch (error) {
    lines.push(`  ${consumer.repo.padEnd(column)}unreadable — ${error.message}`);
    continue;
  }

  if (!found) {
    lines.push(`  ${consumer.repo.padEnd(column)}no ${LOCK} tracked`);
    note(`${consumer.repo} does not pin the engine`);
    continue;
  }

  const state = found.revision === local.revision ? "in sync with this repo" : "different pin";
  lines.push(`  ${consumer.repo.padEnd(column)}${short(found.revision)}  (${branchUsed}, ${state})`);
  if (found.revision !== local.revision) {
    note(`${consumer.repo} pins ${short(found.revision)}, this repo pins ${short(local.revision)}`);
  }
}

console.log("check:avante:drift — the engine pin, read from every side\n");
for (const line of lines) console.log(line);

if (!problems.length) {
  console.log("\n  no drift.");
  process.exit(0);
}

console.log("");
for (const problem of problems) console.log(`  · ${problem}`);

if (strict) {
  console.error("\ncheck:avante:drift — drift is a failure under --strict.");
  process.exit(1);
}
console.log("\n  (informational; pass --strict to fail on drift.)");
