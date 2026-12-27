#!/usr/bin/env node
/* R-192: publish the home parity record only from the current measured source.
   The measurement gate and artifact upload live in the CI workflow. This is the
   publication half: a push run publishes only when the measurement succeeded,
   the report differs from the checked-out tree, and origin's main still points
   at the exact commit that was measured. The push is a normal fast-forward:
   never a rebase, never a force. A pre-advanced branch or a writer that wins
   during the push is a clean skip that keeps the artifact; a permission or
   network failure is an error. */
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

export const REPORT_FILES = ["refs/shy-measured.json", "qa/home-1440.png", "qa/home-390.png"];

export function planHomeParityPublish({ eventName, measureOk, dirty, sourceSha, checkedOutSha, remoteHead }) {
  if (eventName !== "push") return { publish: false, reason: "not a push run" };
  if (!measureOk) return { publish: false, reason: "measurement failed; artifacts kept, report not published" };
  if (!dirty) return { publish: false, reason: "measurement already matches this render" };
  if (!sourceSha || !checkedOutSha || sourceSha !== checkedOutSha)
    return { publish: false, reason: `stale source: measured ${sourceSha || "unknown"}, checked out ${checkedOutSha || "unknown"}` };
  if (!remoteHead) return { publish: false, reason: `remote main has no head for checked-out source ${checkedOutSha}` };
  if (remoteHead !== checkedOutSha)
    return { publish: false, reason: `remote main ${remoteHead} is not checked-out source ${checkedOutSha}; report not published` };
  return { publish: true, reason: "current measured source; fast-forward publish" };
}

export function classifyPublishPush({ ok, remoteHeadAfter, baseHead, remoteReadOk = true }) {
  if (ok) return "published";
  if (!remoteReadOk) return "failed";
  if (remoteHeadAfter && remoteHeadAfter !== baseHead) return "race-skip";
  return "failed";
}

function git(cwd, args) {
  const result = spawnSync("git", args, { cwd, encoding: "utf8" });
  return {
    status: result.status,
    out: (result.stdout || "").trim(),
    err: (result.stderr || "").trim(),
  };
}

function fail(message) {
  console.error(`home parity: ${message}`);
  process.exit(1);
}

function main() {
  const cwd = process.env.PARITY_REPO || process.cwd();
  const branch = process.env.BRANCH || "main";
  const sourceSha = process.env.SOURCE_SHA || "";
  const eventName = process.env.EVENT_NAME || "push";
  const measureOk = process.env.MEASURE_OK === "true";

  const head = git(cwd, ["rev-parse", "HEAD"]);
  if (head.status !== 0) fail(`cannot read the checked-out commit — ${head.err || "git rev-parse failed"}`);
  const checkedOutSha = head.out;

  const remote = git(cwd, ["ls-remote", "origin", `refs/heads/${branch}`]);
  if (remote.status !== 0) fail(`cannot read remote ${branch} — ${remote.err || "git ls-remote failed"}`);
  const remoteHead = remote.out.split(/\s+/)[0] || "";

  // Stage only report files that exist: a failed measurement can stop before
  // every shot is written, and a missing shot is a kept artifact, not an error.
  const files = REPORT_FILES.filter((file) => existsSync(join(cwd, file)));
  let dirty = false;
  if (files.length) {
    const add = git(cwd, ["add", "--", ...files]);
    if (add.status !== 0) fail(`cannot stage the report — ${add.err || add.out || "git add failed"}`);
    const diff = git(cwd, ["diff", "--cached", "--quiet", "--", ...files]);
    if (diff.status > 1) fail(`cannot read the staged report — ${diff.err || "git diff failed"}`);
    dirty = diff.status === 1;
  }

  const plan = planHomeParityPublish({ eventName, measureOk, dirty, sourceSha, checkedOutSha, remoteHead });
  if (!plan.publish) {
    if (dirty) {
      const reset = git(cwd, ["reset", "-q", "--", ...files]);
      if (reset.status !== 0) fail(`cannot unstage the report — ${reset.err || "git reset failed"}`);
    }
    console.log(`home parity: skip — ${plan.reason}`);
    process.exit(0);
  }

  const commit = git(cwd, [
    "-c", "user.name=home parity",
    "-c", "user.email=actions@users.noreply.github.com",
    "commit", "-m", "docs(home): record the measured home [skip ci]", "--", ...files,
  ]);
  if (commit.status !== 0) fail(`commit failed — ${commit.err || commit.out || "git commit failed"}`);
  const newHead = git(cwd, ["rev-parse", "HEAD"]).out;

  const push = git(cwd, ["push", "origin", `HEAD:refs/heads/${branch}`]);
  if (push.status === 0) {
    console.log(`home parity: published ${branch} from ${checkedOutSha} at ${newHead}`);
    process.exit(0);
  }

  const after = git(cwd, ["ls-remote", "origin", `refs/heads/${branch}`]);
  if (after.status !== 0) {
    console.error(`home parity: push failed — ${push.err || push.out || "unknown error"}`);
    console.error(`home parity: cannot read remote ${branch} after the push — ${after.err || "git ls-remote failed"}`);
    process.exit(1);
  }
  const afterHead = after.out.split(/\s+/)[0] || "";
  const outcome = classifyPublishPush({ ok: false, remoteHeadAfter: afterHead, baseHead: checkedOutSha, remoteReadOk: true });
  if (outcome === "race-skip") {
    console.log(`home parity: skip — two-writer race during push; remote ${branch} is ${afterHead}, local report ${newHead} kept and not published`);
    process.exit(0);
  }
  console.error(`home parity: push failed — ${push.err || push.out || "unknown error"}`);
  process.exit(1);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
