#!/usr/bin/env node
/* R-192: Home parity publishes only from the current measured source. */
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync, mkdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { planHomeParityPublish, classifyPublishPush } from "./publish-home-parity.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SCRIPT = join(ROOT, "scripts/publish-home-parity.mjs");
const CI = readFileSync(join(ROOT, ".github/workflows/ci.yml"), "utf8");

function git(cwd, args, input) {
  return execFileSync("git", args, { cwd, encoding: "utf8", input, env: { ...process.env, GIT_AUTHOR_NAME: "t", GIT_AUTHOR_EMAIL: "t@e", GIT_COMMITTER_NAME: "t", GIT_COMMITTER_EMAIL: "t@e" } }).trim();
}

function fixture() {
  const root = mkdtempSync(join(tmpdir(), "parity-"));
  const origin = join(root, "origin.git");
  const work = join(root, "work");
  mkdirSync(origin);
  git(origin, ["init", "--bare", "-b", "main"]);
  git(root, ["clone", origin, work]);
  git(work, ["checkout", "-b", "main"]);
  mkdirSync(join(work, "refs"), { recursive: true });
  mkdirSync(join(work, "qa"), { recursive: true });
  writeFileSync(join(work, "refs/shy-measured.json"), '{"v":1}\n');
  writeFileSync(join(work, "qa/home-1440.png"), "png1");
  writeFileSync(join(work, "qa/home-390.png"), "png390");
  git(work, ["add", "."]);
  git(work, ["commit", "-m", "base"]);
  git(work, ["push", "origin", "HEAD:refs/heads/main"]);
  return { root, origin, work, base: git(work, ["rev-parse", "HEAD"]) };
}

function publish(work, base, extra = {}) {
  return spawnSync(process.execPath, [SCRIPT], {
    cwd: work, encoding: "utf8",
    env: { ...process.env, PARITY_REPO: work, BRANCH: "main", EVENT_NAME: "push", SOURCE_SHA: base, MEASURE_OK: "true", ...extra },
  });
}

test("R-192: publish succeeds as a normal fast-forward from the current measured source", () => {
  const { root, work, origin, base } = fixture();
  try {
    writeFileSync(join(work, "refs/shy-measured.json"), '{"v":2}\n');
    const run = publish(work, base);
    assert.equal(run.status, 0, run.stderr);
    assert.match(run.stdout, /published main/);
    assert.equal(git(origin, ["rev-parse", "refs/heads/main"]), git(work, ["rev-parse", "HEAD"]));
    assert.notEqual(git(work, ["rev-parse", "HEAD"]), base);
    assert.match(git(work, ["log", "-1", "--pretty=%s"]), /record the measured home/);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test("R-192: failed measurement keeps the artifacts and skips publishing even when files changed", () => {
  assert.match(CI, /name: Keep the measurement and the two shots[\s\S]*?if: always\(\)[\s\S]*?name: home-parity/);
  const { root, work, origin, base } = fixture();
  try {
    writeFileSync(join(work, "refs/shy-measured.json"), '{"v":"partial"}\n');
    const run = publish(work, base, { MEASURE_OK: "false" });
    assert.equal(run.status, 0, run.stderr);
    assert.match(run.stdout, /measurement failed; artifacts kept/);
    assert.equal(git(origin, ["rev-parse", "refs/heads/main"]), base, "remote untouched");
    assert.equal(git(work, ["rev-parse", "HEAD"]), base, "no commit made");
    assert.equal(JSON.parse(readFileSync(join(work, "refs/shy-measured.json"), "utf8")).v, "partial", "partial artifact retained on disk");
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test("R-192: stale source skips instead of rebasing a report onto newer code", () => {
  const plan = planHomeParityPublish({ eventName: "push", measureOk: true, dirty: true, sourceSha: "aaa", checkedOutSha: "bbb", remoteHead: "bbb" });
  assert.deepEqual(plan.publish, false);
  assert.match(plan.reason, /stale source/);
  const { root, work, origin, base } = fixture();
  try {
    writeFileSync(join(work, "refs/shy-measured.json"), '{"v":2}\n');
    writeFileSync(join(work, "newer.txt"), "newer source\n");
    git(work, ["add", "newer.txt"]);
    git(work, ["commit", "-m", "newer"]);
    const head = git(work, ["rev-parse", "HEAD"]);
    const run = publish(work, base); // measurement came from the older commit
    assert.equal(run.status, 0, run.stderr);
    assert.match(run.stdout, /stale source/);
    assert.equal(git(work, ["rev-parse", "HEAD"]), head, "no report commit on newer source");
    assert.equal(git(origin, ["rev-parse", "refs/heads/main"]), base, "remote untouched");
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test("R-192: two-writer race skips without rebase or force and keeps the other writer", () => {
  const { root, work, origin, base } = fixture();
  try {
    const other = join(root, "other");
    git(root, ["clone", origin, other]);
    writeFileSync(join(other, "other.txt"), "other writer\n");
    git(other, ["add", "other.txt"]);
    git(other, ["commit", "-m", "other writer"]);
    git(other, ["push", "origin", "HEAD:refs/heads/main"]);
    const otherHead = git(origin, ["rev-parse", "refs/heads/main"]);
    assert.notEqual(otherHead, base);
    writeFileSync(join(work, "refs/shy-measured.json"), '{"v":2}\n');
    const run = publish(work, base);
    assert.equal(run.status, 0, run.stderr);
    assert.match(run.stdout, /two-writer race/);
    assert.equal(git(origin, ["rev-parse", "refs/heads/main"]), otherHead, "other writer's commit is kept");
    assert.equal(git(work, ["rev-parse", "HEAD"]), base, "local report not committed");
    assert.doesNotMatch(CI.match(/name: Record it on the branch[\s\S]*?(?=\n  #|\n  \w+:)/)[0], /rebase|force/);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test("R-192: a non-race push failure is reported as a failure", () => {
  assert.equal(classifyPublishPush({ ok: false, remoteHeadAfter: "aaa", baseHead: "aaa" }), "failed");
  assert.equal(classifyPublishPush({ ok: false, remoteHeadAfter: "bbb", baseHead: "aaa" }), "race-skip");
  const { root, origin, work, base } = fixture();
  try {
    writeFileSync(join(origin, "hooks/pre-receive"), "#!/bin/sh\nexit 1\n", { mode: 0o755 });
    writeFileSync(join(work, "refs/shy-measured.json"), '{"v":2}\n');
    const run = publish(work, base);
    assert.notEqual(run.status, 0, "push rejection fails the job");
    assert.match(run.stderr, /push failed/);
    assert.equal(git(origin, ["rev-parse", "refs/heads/main"]), base, "remote unchanged");
  } finally { rmSync(root, { recursive: true, force: true }); }
});
