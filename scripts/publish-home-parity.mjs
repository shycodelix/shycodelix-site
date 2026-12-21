#!/usr/bin/env node
/* R-192: publish the home parity record only from the current measured source.
   No rebase and no force push: a stale measurement or a moved remote head is a
   clean skip; any other push failure is a failure. Artifacts stay uploaded by
   the CI workflow whether or not the measurement passed. */
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const REPORT_FILES = ["refs/shy-measured.json", "qa/home-1440.png", "qa/home-390.png"];

export function planHomeParityPublish({ eventName, measureOk, dirty, sourceSha, checkedOutSha, remoteHead }) {
  if (eventName !== "push") return { publish: false, reason: "not a push run" };
  if (!measureOk) return { publish: false, reason: "measurement failed; artifacts kept, report not published" };
  if (!dirty) return { publish: false, reason: "measurement already matches this render" };
  if (!sourceSha || !checkedOutSha || sourceSha !== checkedOutSha)
    return { publish: false, reason: `stale source: measured ${sourceSha || "unknown"}, checked out ${checkedOutSha || "unknown"}` };
  if (!remoteHead || remoteHead !== checkedOutSha)
    return { publish: false, reason: `two-writer race: remote head ${remoteHead || "unknown"} is not checked-out source ${checkedOutSha}` };
  return { publish: true, reason: "current measured source; fast-forward publish" };
}

export function classifyPublishPush({ ok, remoteHeadAfter, baseHead }) {
  if (ok) return "published";
  if (remoteHeadAfter && remoteHeadAfter !== baseHead) return "race-skip";
  return "failed";
}

function git(cwd, args) {
  const result = spawnSync("git", args, { cwd, encoding: "utf8" });
  return { status: result.status, out: (result.stdout || "").trim(), err: (result.stderr || "").trim() };
}

function main() {
  const cwd = process.env.PARITY_REPO || process.cwd();
  const branch = process.env.BRANCH || "main";
  const checkedOutSha = git(cwd, ["rev-parse", "HEAD"]).out;
  const remoteHead = git(cwd, ["ls-remote", "origin", `refs/heads/${branch}`]).out.split(/\s+/)[0] || "";
  const sourceSha = process.env.SOURCE_SHA || "";
  const eventName = process.env.EVENT_NAME || "push";
  const measureOk = process.env.MEASURE_OK === "true";

  // Stage first only to ask whether the measurement differs from the tree.
  git(cwd, ["add", ...REPORT_FILES]);
  const dirty = git(cwd, ["diff", "--cached", "--quiet"]).status !== 0;
  const plan = planHomeParityPublish({ eventName, measureOk, dirty, sourceSha, checkedOutSha, remoteHead });
  if (!plan.publish) {
    if (dirty) git(cwd, ["reset", "-q", ...REPORT_FILES]);
    console.log(`home parity: skip — ${plan.reason}`);
    process.exit(0);
  }

  const commit = git(cwd, ["-c", "user.name=home parity", "-c", "user.email=actions@users.noreply.github.com",
    "commit", "-m", "docs(home): record the measured home [skip ci]"]);
  if (commit.status !== 0) {
    console.error(`home parity: commit failed — ${commit.err}`);
    process.exit(1);
  }
  const push = git(cwd, ["push", "origin", `HEAD:refs/heads/${branch}`]);
  const after = git(cwd, ["ls-remote", "origin", `refs/heads/${branch}`]).out.split(/\s+/)[0] || "";
  const outcome = classifyPublishPush({ ok: push.status === 0, remoteHeadAfter: after, baseHead: checkedOutSha });
  if (outcome === "published") {
    console.log(`home parity: published ${branch} from ${checkedOutSha}`);
    process.exit(0);
  }
  if (outcome === "race-skip") {
    console.log(`home parity: skip — two-writer race during push; remote head ${after} kept, local report not published`);
    process.exit(0);
  }
  console.error(`home parity: push failed — ${push.err || "unknown error"}`);
  process.exit(1);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
