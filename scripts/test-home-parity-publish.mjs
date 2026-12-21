#!/usr/bin/env node
/* R-192: Home parity publishes only from the current measured source.
   Each test that runs git builds a disposable bare remote in a temp folder:
   the old rebase flow is reproduced there, and the fixed publication proves
   success, a pre-advanced main, a simultaneous writer, a failed measurement
   and real permission and network errors. */
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync, mkdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { planHomeParityPublish, classifyPublishPush, REPORT_FILES } from "./publish-home-parity.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SCRIPT = join(ROOT, "scripts/publish-home-parity.mjs");
const CI = readFileSync(join(ROOT, ".github/workflows/ci.yml"), "utf8");

const GIT_ENV = {
  ...process.env,
  GIT_TERMINAL_PROMPT: "0",
  GIT_AUTHOR_NAME: "test",
  GIT_AUTHOR_EMAIL: "test@example.com",
  GIT_COMMITTER_NAME: "test",
  GIT_COMMITTER_EMAIL: "test@example.com",
};

function gitResult(cwd, args) {
  return spawnSync("git", args, { cwd, encoding: "utf8", env: GIT_ENV });
}

function git(cwd, args) {
  const result = gitResult(cwd, args);
  if (result.status !== 0) throw new Error(`git ${args.join(" ")} failed: ${result.stderr || result.stdout}`);
  return (result.stdout || "").trim();
}

function writeReports(work, label) {
  writeFileSync(join(work, "refs/shy-measured.json"), `${JSON.stringify({ label })}\n`);
  writeFileSync(join(work, "qa/home-1440.png"), `png-1440-${label}`);
  writeFileSync(join(work, "qa/home-390.png"), `png-390-${label}`);
}

function fixture() {
  const root = mkdtempSync(join(tmpdir(), "home-parity-"));
  const origin = join(root, "origin.git");
  const work = join(root, "work");
  mkdirSync(origin);
  git(origin, ["init", "--bare", "-b", "main"]);
  git(root, ["clone", origin, work]);
  mkdirSync(join(work, "refs"), { recursive: true });
  mkdirSync(join(work, "qa"), { recursive: true });
  writeReports(work, "base");
  git(work, ["add", "."]);
  git(work, ["commit", "-m", "base"]);
  git(work, ["push", "origin", "HEAD:refs/heads/main"]);
  return { root, origin, work, base: git(work, ["rev-parse", "HEAD"]) };
}

function clone(root, origin, name) {
  const dir = join(root, name);
  git(root, ["clone", origin, dir]);
  return dir;
}

function advance(work, name = "other.txt") {
  writeFileSync(join(work, name), "another writer\n");
  git(work, ["add", name]);
  git(work, ["commit", "-m", "another writer"]);
  git(work, ["push", "origin", "HEAD:refs/heads/main"]);
  return git(work, ["rev-parse", "HEAD"]);
}

function publish(work, sourceSha, extra = {}) {
  return spawnSync(process.execPath, [SCRIPT], {
    cwd: work,
    encoding: "utf8",
    env: {
      ...process.env,
      PARITY_REPO: work,
      BRANCH: "main",
      EVENT_NAME: "push",
      SOURCE_SHA: sourceSha,
      MEASURE_OK: "true",
      ...extra,
    },
  });
}

function oldFlow(cwd) {
  git(cwd, ["add", ...REPORT_FILES]);
  if (gitResult(cwd, ["diff", "--cached", "--quiet"]).status === 0) return { status: 0, stdout: "already matches", stderr: "" };
  git(cwd, ["commit", "-m", "docs(home): record the measured home [skip ci]"]);
  const pull = gitResult(cwd, ["pull", "--rebase", "--autostash", "origin", "main"]);
  if (pull.status !== 0) return pull;
  return gitResult(cwd, ["push", "origin", "HEAD:refs/heads/main"]);
}

function hook(dir, name, body) {
  writeFileSync(join(dir, "hooks", name), body, { mode: 0o755 });
}

test("R-192: the old rebase flow conflicts when two runs record the same report", () => {
  const { root, origin, work } = fixture();
  try {
    const second = clone(root, origin, "second");
    writeReports(work, "run-a");
    writeReports(second, "run-b");
    const first = oldFlow(work);
    assert.equal(first.status, 0, first.stderr || first.stdout);
    const firstHead = git(origin, ["rev-parse", "refs/heads/main"]);
    const rebased = oldFlow(second);
    assert.notEqual(rebased.status, 0, "the second rebase should conflict on the generated reports");
    assert.match(`${rebased.stdout}\n${rebased.stderr}`, /CONFLICT|conflict/);
    const unmerged = git(second, ["diff", "--name-only", "--diff-filter=U"]).split("\n").filter(Boolean);
    assert.ok(unmerged.length > 0, "the generated report files are left unmerged");
    assert.ok(unmerged.every((path) => REPORT_FILES.includes(path)), `only generated reports conflict: ${unmerged.join(", ")}`);
    assert.equal(git(origin, ["rev-parse", "refs/heads/main"]), firstHead, "the first writer's report stays");
    assert.equal(readFileSync(join(work, "refs/shy-measured.json"), "utf8"), `${JSON.stringify({ label: "run-a" })}\n`);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test("R-192: current-source publication succeeds as a normal fast-forward", () => {
  const { root, origin, work, base } = fixture();
  try {
    writeReports(work, "run-ok");
    const run = publish(work, base);
    assert.equal(run.status, 0, run.stderr);
    assert.match(run.stdout, /published main from /);
    const head = git(work, ["rev-parse", "HEAD"]);
    assert.notEqual(head, base);
    assert.equal(git(origin, ["rev-parse", "refs/heads/main"]), head, "main is the new report commit");
    assert.equal(git(work, ["rev-parse", "HEAD^"]), base, "one commit on the exact source, not a rebase");
    assert.equal(git(origin, ["show", "-s", "--pretty=%s", "refs/heads/main"]), "docs(home): record the measured home [skip ci]");
    const changed = git(work, ["diff", "--name-only", `${base}..${head}`]).split("\n").filter(Boolean).sort();
    assert.deepEqual(changed, [...REPORT_FILES].sort());
    assert.equal(readFileSync(join(work, "refs/shy-measured.json"), "utf8"), `${JSON.stringify({ label: "run-ok" })}\n`);
    assert.equal(git(work, ["status", "--porcelain"]), "", "the clean source tree is left clean");
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test("R-192: a pre-advanced main is left untouched and the report is only kept", () => {
  const { root, origin, work, base } = fixture();
  try {
    const other = clone(root, origin, "other");
    const otherHead = advance(other);
    assert.notEqual(otherHead, base);
    writeReports(work, "stale-on-disk");
    const run = publish(work, base);
    assert.equal(run.status, 0, run.stderr);
    assert.match(run.stdout, /skip — remote main .* is not checked-out source/);
    assert.equal(git(origin, ["rev-parse", "refs/heads/main"]), otherHead, "the advanced branch is untouched");
    assert.equal(git(work, ["rev-parse", "HEAD"]), base, "no report commit is made");
    assert.equal(readFileSync(join(work, "refs/shy-measured.json"), "utf8"), `${JSON.stringify({ label: "stale-on-disk" })}\n`, "the artifact stays on disk");
    assert.match(git(work, ["status", "--porcelain"]), /refs\/shy-measured\.json/, "the report is left uncommitted, not hidden");
    assert.equal(git(origin, ["show", "refs/heads/main:refs/shy-measured.json"]), `${JSON.stringify({ label: "base" })}`, "the pre-advanced tree keeps the old report");
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test("R-192: a measurement from an older source skips instead of rebasing", () => {
  const { root, origin, work, base } = fixture();
  try {
    writeReports(work, "older-source");
    const run = publish(work, "0000000000000000000000000000000000000000");
    assert.equal(run.status, 0, run.stderr);
    assert.match(run.stdout, /skip — stale source/);
    assert.equal(git(origin, ["rev-parse", "refs/heads/main"]), base);
    assert.equal(git(work, ["rev-parse", "HEAD"]), base);
    assert.equal(readFileSync(join(work, "refs/shy-measured.json"), "utf8"), `${JSON.stringify({ label: "older-source" })}\n`);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test("R-192: a writer that wins during the push prevents stale publication", () => {
  const { root, origin, work, base } = fixture();
  try {
    const other = clone(root, origin, "other");
    writeFileSync(join(other, "other.txt"), "simultaneous writer\n");
    git(other, ["add", "other.txt"]);
    git(other, ["commit", "-m", "simultaneous writer"]);
    const otherHead = git(other, ["rev-parse", "HEAD"]);
    hook(join(work, ".git"), "pre-push", `#!/bin/sh\ngit -C '${other}' push origin HEAD:refs/heads/main >/dev/null 2>&1\nexit 0\n`);
    writeReports(work, "measured-before-race");
    const run = publish(work, base);
    assert.equal(run.status, 0, run.stderr);
    assert.match(run.stdout, /skip — two-writer race during push/);
    assert.equal(git(origin, ["rev-parse", "refs/heads/main"]), otherHead, "the other writer's commit stays");
    assert.equal(git(origin, ["show", "refs/heads/main:refs/shy-measured.json"]), `${JSON.stringify({ label: "base" })}`, "no stale report reaches main");
    assert.equal(git(origin, ["show", "refs/heads/main:other.txt"]), "simultaneous writer");
    const localHead = git(work, ["rev-parse", "HEAD"]);
    assert.notEqual(localHead, base);
    assert.notEqual(localHead, otherHead);
    assert.ok(!git(origin, ["log", "--format=%H", "refs/heads/main"]).split("\n").includes(localHead), "the unpushed report is not on main");
    assert.equal(readFileSync(join(work, "refs/shy-measured.json"), "utf8"), `${JSON.stringify({ label: "measured-before-race" })}\n`);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test("R-192: a real push failure stays visible and is not hidden as a race", () => {
  const { root, origin, work, base } = fixture();
  try {
    hook(origin, "pre-receive", "#!/bin/sh\necho 'permission denied: no write access to main' >&2\nexit 1\n");
    writeReports(work, "push-denied");
    const run = publish(work, base);
    assert.notEqual(run.status, 0, "the job fails on a permission error");
    assert.match(`${run.stdout}\n${run.stderr}`, /push failed/);
    assert.match(`${run.stdout}\n${run.stderr}`, /permission denied/);
    assert.equal(git(origin, ["rev-parse", "refs/heads/main"]), base, "the remote is unchanged");
    assert.equal(git(work, ["rev-parse", "HEAD^"]), base, "the report commit exists locally");
    assert.equal(readFileSync(join(work, "refs/shy-measured.json"), "utf8"), `${JSON.stringify({ label: "push-denied" })}\n`);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test("R-192: a network error reading origin fails the step instead of skipping", () => {
  const { root, origin, work, base } = fixture();
  try {
    git(work, ["remote", "set-url", "origin", join(root, "missing.git")]);
    writeReports(work, "network-down");
    const run = publish(work, base);
    assert.notEqual(run.status, 0, "a network error is an error, not a clean skip");
    assert.match(`${run.stdout}\n${run.stderr}`, /cannot read remote main/);
    assert.doesNotMatch(run.stdout, /skip —/);
    assert.equal(git(origin, ["rev-parse", "refs/heads/main"]), base);
    assert.equal(git(work, ["rev-parse", "HEAD"]), base);
    assert.equal(readFileSync(join(work, "refs/shy-measured.json"), "utf8"), `${JSON.stringify({ label: "network-down" })}\n`);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test("R-192: a failed measurement keeps its artifacts and publishes nothing", () => {
  const { root, origin, work, base } = fixture();
  try {
    writeReports(work, "partial-from-failed-measure");
    const run = publish(work, base, { MEASURE_OK: "false" });
    assert.equal(run.status, 0, run.stderr);
    assert.match(run.stdout, /measurement failed; artifacts kept, report not published/);
    assert.equal(git(origin, ["rev-parse", "refs/heads/main"]), base);
    assert.equal(git(work, ["rev-parse", "HEAD"]), base);
    assert.equal(readFileSync(join(work, "refs/shy-measured.json"), "utf8"), `${JSON.stringify({ label: "partial-from-failed-measure" })}\n`);
    assert.equal(git(work, ["status", "--porcelain"]).split("\n").filter(Boolean).length, 3, "the partial report is kept in the workspace");
    const home = CI.slice(CI.indexOf("  home:"), CI.indexOf("\n  bench:"));
    const upload = home.slice(home.indexOf("- name: Keep the measurement and the two shots"), home.indexOf("- name: Record it on the branch"));
    assert.match(upload, /if: always\(\)/);
    assert.match(upload, /name: home-parity/);
    for (const path of REPORT_FILES) assert.ok(upload.includes(path), `${path} is uploaded after a failed measurement`);
    assert.match(upload, /if-no-files-found: warn/);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test("R-192: the workflow keeps the gate and always-upload, and publishes without rebase or force", () => {
  const home = CI.slice(CI.indexOf("  home:"), CI.indexOf("\n  bench:"));
  assert.match(home, /permissions:\s*\n\s*contents: write/);
  const measure = home.slice(home.indexOf("- name: Measure the home against its measured targets"), home.indexOf("- name: Summarise the delta"));
  assert.match(measure, /id: measure/);
  assert.match(measure, /set -o pipefail/);
  assert.match(measure, /node scripts\/measure-home-sections\.mjs \| tee home-parity\.txt/);
  assert.doesNotMatch(measure, /continue-on-error|if: always/);
  const record = home.slice(home.indexOf("- name: Record it on the branch"));
  assert.match(record, /if: always\(\) && github\.event_name == 'push'/);
  assert.match(record, /SOURCE_SHA: \$\{\{ github\.sha \}\}/);
  assert.match(record, /BRANCH: main/);
  assert.match(record, /EVENT_NAME: \$\{\{ github\.event_name \}\}/);
  assert.match(record, /MEASURE_OK: \$\{\{ steps\.measure\.outcome == 'success' \}\}/);
  assert.match(record, /run: node scripts\/publish-home-parity\.mjs/);
  assert.doesNotMatch(record, /git pull|rebase|force|git push/);
  assert.ok(home.indexOf("- name: Measure the home") < home.indexOf("- name: Keep the measurement") && home.indexOf("- name: Keep the measurement") < home.indexOf("- name: Record it on the branch"), "measure, upload, then record");
});

test("R-192: plan and push classification separate a race from a real failure", () => {
  assert.equal(planHomeParityPublish({ eventName: "push", measureOk: true, dirty: true, sourceSha: "a", checkedOutSha: "a", remoteHead: "a" }).publish, true);
  assert.equal(planHomeParityPublish({ eventName: "pull_request", measureOk: true, dirty: true, sourceSha: "a", checkedOutSha: "a", remoteHead: "a" }).publish, false);
  assert.equal(planHomeParityPublish({ eventName: "push", measureOk: false, dirty: true, sourceSha: "a", checkedOutSha: "a", remoteHead: "a" }).publish, false);
  assert.equal(planHomeParityPublish({ eventName: "push", measureOk: true, dirty: true, sourceSha: "a", checkedOutSha: "a", remoteHead: "b" }).publish, false);
  assert.equal(planHomeParityPublish({ eventName: "push", measureOk: true, dirty: true, sourceSha: "a", checkedOutSha: "a", remoteHead: "" }).publish, false);
  assert.equal(classifyPublishPush({ ok: true, remoteHeadAfter: "", baseHead: "a" }), "published");
  assert.equal(classifyPublishPush({ ok: false, remoteHeadAfter: "b", baseHead: "a" }), "race-skip");
  assert.equal(classifyPublishPush({ ok: false, remoteHeadAfter: "a", baseHead: "a" }), "failed");
  assert.equal(classifyPublishPush({ ok: false, remoteHeadAfter: "b", baseHead: "a", remoteReadOk: false }), "failed");
});
