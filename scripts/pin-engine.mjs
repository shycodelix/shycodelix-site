#!/usr/bin/env node
// Pin the site to the newest green engine revision in one run:
// resolve with engine-revision.mjs, update engine.lock.json, fetch the
// engine sources, stamp public/avante/build.json, then run check-avante.mjs.
// An explicit sha is accepted only when it matches the newest green revision.
import { readFileSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const lockPath = path.join(root, "engine.lock.json");
const stampPath = path.join(root, "public/avante/build.json");

function fail(message) {
  console.error(message);
  process.exit(1);
}

function run(command, args, { capture = false } = {}) {
  const result = spawnSync(command, args, {
    cwd: root,
    encoding: "utf8",
    stdio: capture ? ["ignore", "pipe", "inherit"] : "inherit",
  });
  if (result.error) fail(result.error.message);
  if (result.status !== 0) process.exit(result.status ?? 1);
  return result.stdout;
}

const arg = process.argv[2] ?? "--latest";
if (arg !== "--latest" && !/^[a-f0-9]{40}$/.test(arg)) {
  fail("engine:pin needs --latest or a full 40-character lowercase sha");
}

const newest = run(process.execPath, ["scripts/engine-revision.mjs"], { capture: true }).trim();
if (!/^[a-f0-9]{40}$/.test(newest)) fail(`engine-revision.mjs printed an invalid revision: ${JSON.stringify(newest)}`);

if (arg !== "--latest" && arg !== newest) {
  fail(`Engine pin refused: ${arg} is not the newest green revision on master (${newest}).`);
}
const revision = arg === "--latest" ? newest : arg;

const lock = JSON.parse(readFileSync(lockPath, "utf8"));
if (lock?.repository !== "shycodelix/avante" || typeof lock.revision !== "string" || !/^[a-f0-9]{40}$/.test(lock.revision)) {
  fail("engine.lock.json must name shycodelix/avante and pin a full commit SHA");
}
const previous = lock.revision;
if (previous !== revision) {
  lock.revision = revision;
  writeFileSync(lockPath, `${JSON.stringify(lock, null, 2)}\n`);
  console.log(`engine.lock.json: ${previous} -> ${revision}`);
} else {
  console.log(`engine.lock.json already pins ${revision}`);
}

run("bash", ["scripts/fetch-engine.sh"]);
run(process.execPath, ["scripts/stamp-avante.mjs"]);
run(process.execPath, ["scripts/check-avante.mjs"]);

const writtenLock = JSON.parse(readFileSync(lockPath, "utf8"));
const stamp = JSON.parse(readFileSync(stampPath, "utf8"));
const agree =
  writtenLock.revision === revision &&
  stamp.upstream?.repository === writtenLock.repository &&
  stamp.upstream?.revision === writtenLock.revision &&
  writtenLock.artifact?.sha256 === stamp.sha256 &&
  writtenLock.artifact?.sources === stamp.sources;
if (!agree) fail("Engine pin failed: the lock, the stamp and the check do not agree.");

console.log(`pin-engine ok: lock ${writtenLock.revision}, stamp ${stamp.upstream.revision}`);
