#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   check:avante:drift — `engine.lock.json` is a promise, and a promise nobody
   reads rots. The engine is vendored, so nothing fails when upstream moves on
   or when a second consumer pins a different commit than this one: the site
   keeps building against a snapshot while the SDK contract it was extracted
   from drifts underneath it.

   This reads all four sides and prints them side by side:

     - this repo's pin            (engine.lock.json)
     - upstream's own manifest    (avante.manifest.json → upstream.commit)
     - upstream's branch head     (git ls-remote, which needs no token)
     - every consumer's pin       (raw.githubusercontent.com, so it reads the
                                   repositories this chat cannot push to)

   A consumer pins the engine in one of two shapes, and the audit has to know
   both or it invents drift that is not there: `engine.lock.json` (this repo,
   `avanteesports`) and `avante.manifest.json` (`clipfarm`, which stamps its
   adapter contract beside the revision). The second one is why a report that
   only knew the first called clipfarm unpinned.

   It also hashes the committed WASM and compares it with the digest in
   upstream's manifest, which is the one check that can tell "the pin is old"
   from "the bytes are not what the pin claims".

   Network is optional on purpose. A build runner with no egress must not go
   red because GitHub was unreachable, so an unreachable upstream is reported
   and exits 0; `--strict` turns both drift and an unreachable upstream into a
   failure for the run that is deciding whether to sync. `--json` prints the
   same read as one object, which is what a workflow step posts as a summary.
   --------------------------------------------------------------------------- */

import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";

const UPSTREAM = "shycodelix/avante";
const BRANCH = "master";
const LOCK = "engine.lock.json";
const MANIFEST = "avante.manifest.json";
const WASM = "public/avante/avante_engine.wasm";
// The ledger in the lock file is the list of consumers when it is there; this
// constant is only the fallback for a lock written before the ledger existed.
const FALLBACK_CONSUMERS = [
  { repository: "shycodelix/avanteesports", branches: ["main", "master"] },
  { repository: "shycodelix/clipfarm", branches: ["main", "master"] },
];

const strict = process.argv.includes("--strict");
const asJson = process.argv.includes("--json");
const short = (sha) => (typeof sha === "string" ? sha.slice(0, 8) : "—");
const raw = (repo, branch, path) => `https://raw.githubusercontent.com/${repo}/${branch}/${path}`;

const local = JSON.parse(readFileSync(LOCK, "utf8"));
const consumers = Array.isArray(local.consumers) && local.consumers.length
  ? local.consumers.map((entry) => ({
      repository: entry.repository,
      branches: entry.branch ? [entry.branch, ...["main", "master"].filter((b) => b !== entry.branch)] : ["main", "master"],
      pinned: entry.revision ?? null,
    }))
  : FALLBACK_CONSUMERS.map((entry) => ({ ...entry, pinned: null }));
const column = Math.max(...consumers.map((consumer) => consumer.repository.length), "this repo".length) + 2;

async function getJson(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(15000) });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`${response.status} on ${url}`);
  return response.json();
}

/** A consumer's pin, in whichever of the two shapes it keeps one. */
async function discoverPin(repository, branches) {
  for (const branch of branches) {
    const lock = await getJson(raw(repository, branch, LOCK));
    if (lock?.revision) {
      return { revision: lock.revision, source: LOCK, branch, digest: lock.artifact?.sha256 ?? null };
    }
    const manifest = await getJson(raw(repository, branch, MANIFEST));
    if (manifest?.engine?.revision) {
      // `clipfarm` stamps a digest of its adapter contract body beside the
      // revision, so the audit can report three states, not two: same revision,
      // same bytes, same contract.
      return { revision: manifest.engine.revision, source: MANIFEST, branch, digest: manifest.digest ?? null };
    }
  }
  return null;
}

function headCommit() {
  const out = execFileSync("git", ["ls-remote", `https://github.com/${UPSTREAM}`, `refs/heads/${BRANCH}`], {
    encoding: "utf8",
    timeout: 20000,
  });
  return out.split(/\s+/)[0] || null;
}

let wasmDigest = null;
try {
  wasmDigest = createHash("sha256").update(readFileSync(WASM)).digest("hex");
} catch {
  wasmDigest = null;
}

const lines = [];
const problems = [];
const note = (message) => problems.push(message);

const report = {
  repository: UPSTREAM,
  lock: { revision: local.revision ?? null },
  upstream: { manifest: null, head: null, artifactSha256: null, unreachable: null },
  artifact: { path: WASM, sha256: wasmDigest, matchesUpstream: null },
  consumers: [],
  problems,
  drifted: false,
};

let manifest = null;
let head = null;
let unreachable = null;
try {
  manifest = await getJson(raw(UPSTREAM, BRANCH, MANIFEST));
  head = headCommit();
} catch (error) {
  unreachable = error.message;
}

lines.push(`  this repo          ${short(local.revision)}  (${LOCK})`);
report.lock.revision = local.revision ?? null;

if (unreachable) {
  report.upstream.unreachable = unreachable;
  lines.push(`  upstream           unreachable — ${unreachable}`);
  note("upstream could not be read; drift is unknown, not clear");
} else {
  const upstreamCommit = manifest?.upstream?.commit ?? null;
  const upstreamDigest = manifest?.artifacts?.raw?.sha256 ?? null;
  report.upstream = { manifest: upstreamCommit, head, artifactSha256: upstreamDigest, unreachable: null };
  lines.push(`  upstream manifest  ${short(upstreamCommit)}  (${UPSTREAM}@${BRANCH})`);
  lines.push(`  upstream head      ${short(head)}`);

  if (upstreamCommit && upstreamCommit !== local.revision) {
    const same = head === upstreamCommit;
    note(`engine pin is ${same ? "behind upstream" : "not upstream's manifest commit"}: ${short(local.revision)} → ${short(upstreamCommit)}`);
  }

  if (!wasmDigest) {
    note(`${WASM} is missing`);
  } else if (upstreamDigest && upstreamDigest !== wasmDigest) {
    // A fork that adds modules and a size-oriented release profile cannot emit
    // upstream's bytes. When the committed wasm is the stamped output of this
    // tree, the difference is the fork, not drift: say so on one line and move on.
    const origin = local.artifact?.origin || "";
    const fork = origin === "site-fork";
    const stamped = (() => {
      try {
        return JSON.parse(readFileSync("public/avante/build.json", "utf8"));
      } catch {
        return null;
      }
    })();
    const ownBuild = stamped?.sha256 || null;
    if (fork && ownBuild === wasmDigest) {
      report.artifact.matchesUpstream = "fork";
      lines.push(
        `  WASM digest        fork build (${short(wasmDigest)}) — expected: this fork adds src/gates.rs + src/sens.rs and a [profile.release] for size, so it cannot equal upstream's ${short(upstreamDigest)}`,
      );
    } else {
      report.artifact.matchesUpstream = false;
      note(`WASM digest differs from upstream's manifest: ${short(wasmDigest)} vs ${short(upstreamDigest)} and is not this tree's stamped build (${ownBuild || "no build.json"})`);
    }
  } else if (upstreamDigest) {
    report.artifact.matchesUpstream = true;
    lines.push(`  WASM digest        matches upstream (${short(wasmDigest)})`);
  }
}

for (const consumer of consumers) {
  let found = null;
  try {
    found = await discoverPin(consumer.repository, consumer.branches);
  } catch (error) {
    lines.push(`  ${consumer.repository.padEnd(column)}unreadable — ${error.message}`);
    report.consumers.push({ repository: consumer.repository, revision: null, source: null, branch: null, error: error.message });
    continue;
  }

  if (!found) {
    lines.push(`  ${consumer.repository.padEnd(column)}pins nothing (no ${LOCK} or ${MANIFEST})`);
    note(`${consumer.repository} does not pin the engine`);
    report.consumers.push({ repository: consumer.repository, revision: null, source: null, branch: null, error: null });
    continue;
  }

  const state = found.revision === local.revision ? "in sync with this repo" : "different pin";
  const contract = found.digest ? `, contract ${String(found.digest).slice(7, 15)}` : "";
  lines.push(`  ${consumer.repository.padEnd(column)}${short(found.revision)}  (${found.branch} ${found.source}, ${state}${contract})`);
  report.consumers.push({
    repository: consumer.repository,
    revision: found.revision,
    source: found.source,
    branch: found.branch,
    digest: found.digest,
    error: null,
  });
  if (found.revision !== local.revision) {
    note(`${consumer.repository} pins ${short(found.revision)}, this repo pins ${short(local.revision)}`);
  }
}

report.drifted = problems.length > 0;

if (asJson) {
  console.log(JSON.stringify(report, null, 2));
} else {
  console.log("check:avante:drift — the engine pin, read from every side\n");
  for (const line of lines) console.log(line);

  if (!problems.length) {
    console.log("\n  no drift.");
  } else {
    console.log("");
    for (const problem of problems) console.log(`  · ${problem}`);
    console.log("\n  (informational; pass --strict to fail on drift.)");
  }
}

if (problems.length && strict) {
  console.error("\ncheck:avante:drift — drift is a failure under --strict.");
  process.exit(1);
}
process.exit(0);
