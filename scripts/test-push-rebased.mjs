import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const ROOT = resolve(import.meta.dirname, "..");
const SCRIPT = join(ROOT, "scripts/push-rebased.sh");
const WORKFLOW = join(ROOT, ".github/workflows/build-engine.yml");

function git(cwd, args, { allowFail = false } = {}) {
  try {
    return execFileSync("git", ["-c", "user.name=Test", "-c", "user.email=test@example.com", ...args], {
      cwd,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    });
  } catch (error) {
    if (allowFail) return { failed: true, status: error.status, stderr: String(error.stderr || ""), stdout: String(error.stdout || "") };
    throw error;
  }
}

function setupRace() {
  const dir = mkdtempSync(join(tmpdir(), "push-rebased-"));
  const origin = join(dir, "origin.git");
  const seed = join(dir, "seed");
  const builder = join(dir, "builder");
  const lander = join(dir, "lander");
  git(dir, ["init", "--bare", "-b", "main", origin]);
  git(dir, ["clone", origin, seed]);
  writeFileSync(join(seed, "base.txt"), "base\n");
  git(seed, ["add", "base.txt"]);
  git(seed, ["commit", "-m", "base"]);
  git(seed, ["push", "-u", "origin", "main"]);
  git(dir, ["clone", origin, builder]);
  git(dir, ["clone", origin, lander]);
  for (const repo of [seed, builder, lander]) {
    git(repo, ["config", "user.name", "Test"]);
    git(repo, ["config", "user.email", "test@example.com"]);
  }
  return { dir, origin, builder, lander };
}

test("plain git push is rejected when main moves during a build", () => {
  const { builder, lander } = setupRace();
  writeFileSync(join(builder, "engine.lock.json"), '{"revision":"old"}\n');
  git(builder, ["add", "engine.lock.json"]);
  git(builder, ["commit", "-m", "build(engine): rebuild the artifact"]);
  writeFileSync(join(lander, "home.txt"), "docs landed\n");
  git(lander, ["add", "home.txt"]);
  git(lander, ["commit", "-m", "docs(home): record the measured home"]);
  git(lander, ["push", "origin", "main"]);
  const pushed = git(builder, ["push", "origin", "HEAD:refs/heads/main"], { allowFail: true });
  assert.equal(pushed.failed, true, "the old plain push must be rejected in the race fixture");
});

test("push-rebased retries: fetches, rebases onto moved main and pushes a linear commit", () => {
  assert.equal(existsSync(SCRIPT), true, "scripts/push-rebased.sh must exist");
  const { origin, builder, lander } = setupRace();
  writeFileSync(join(builder, "engine.lock.json"), '{"revision":"new"}\n');
  git(builder, ["add", "engine.lock.json"]);
  git(builder, ["commit", "-m", "build(engine): rebuild the artifact against new"]);
  writeFileSync(join(lander, "home.txt"), "docs landed\n");
  git(lander, ["add", "home.txt"]);
  git(lander, ["commit", "-m", "docs(home): record the measured home"]);
  git(lander, ["push", "origin", "main"]);

  const before = git(builder, ["rev-parse", "HEAD"]).trim();
  const out = execFileSync("bash", [SCRIPT], {
    cwd: builder,
    encoding: "utf8",
    env: { ...process.env, PUSH_REBASED_REMOTE: "origin", PUSH_REBASED_BRANCH: "main", PUSH_REBASED_ATTEMPTS: "3", PUSH_REBASED_DELAY: "0" },
    stdio: ["ignore", "pipe", "pipe"],
  });
  assert.match(out + "", /rebase|rejected|pushed|retry/i);
  assert.notEqual(git(builder, ["rev-parse", "HEAD"]).trim(), before, "builder head was rebased");
  const remoteHead = git(origin, ["rev-parse", "refs/heads/main"]).trim();
  assert.equal(remoteHead, git(builder, ["rev-parse", "HEAD"]).trim());
  const log = git(origin, ["log", "--format=%s", "-3", "refs/heads/main"]);
  assert.match(log, /docs\(home\): record the measured home/);
  assert.match(log, /build\(engine\): rebuild the artifact against new/);
  const parent = git(origin, ["rev-parse", "refs/heads/main^"]).trim();
  const landerHead = git(lander, ["rev-parse", "HEAD"]).trim();
  assert.equal(parent, landerHead, "history stays linear on top of landed main");
  assert.equal(git(builder, ["status", "--porcelain"]).trim(), "");
});

test("push-rebased refuses a real conflict without force pushing or losing remote work", () => {
  assert.equal(existsSync(SCRIPT), true, "scripts/push-rebased.sh must exist");
  const { origin, builder, lander } = setupRace();
  writeFileSync(join(builder, "engine.lock.json"), '{"revision":"builder"}\n');
  git(builder, ["add", "engine.lock.json"]);
  git(builder, ["commit", "-m", "builder change"]);
  writeFileSync(join(lander, "engine.lock.json"), '{"revision":"lander"}\n');
  git(lander, ["add", "engine.lock.json"]);
  git(lander, ["commit", "-m", "lander change"]);
  git(lander, ["push", "origin", "main"]);
  const remoteBefore = git(origin, ["rev-parse", "refs/heads/main"]).trim();
  const run = (() => {
    try {
      execFileSync("bash", [SCRIPT], {
        cwd: builder,
        encoding: "utf8",
        env: { ...process.env, PUSH_REBASED_REMOTE: "origin", PUSH_REBASED_BRANCH: "main", PUSH_REBASED_ATTEMPTS: "2", PUSH_REBASED_DELAY: "0" },
        stdio: ["ignore", "pipe", "pipe"],
      });
      return { failed: false };
    } catch (error) {
      return { failed: true, stdout: String(error.stdout || ""), stderr: String(error.stderr || "") };
    }
  })();
  assert.equal(run.failed, true, "conflict must fail the job");
  assert.match(run.stdout + run.stderr, /conflict|refus/i);
  assert.equal(git(origin, ["rev-parse", "refs/heads/main"]).trim(), remoteBefore, "remote work is untouched");
  assert.equal(git(origin, ["show", "refs/heads/main:engine.lock.json"]), '{"revision":"lander"}\n');
  assert.equal(git(builder, ["status", "--porcelain"]).trim(), "", "failed rebase is aborted cleanly");
});

test("build-engine workflow uses the bounded retry script and full history for rebase", () => {
  const yml = readFileSync(WORKFLOW, "utf8");
  assert.match(yml, /scripts\/push-rebased\.sh/, "workflow calls the retry helper");
  assert.match(yml, /fetch-depth:\s*0/, "workflow has history to rebase onto moved main");
  assert.doesNotMatch(yml, /git push --force|git push -f|--force-with-lease/, "never force push");
});
