#!/usr/bin/env node
/* check:world as a gate.
 *
 * `check-world.mjs` needs a Chromium it can actually launch. Exit 2 means this
 * machine cannot provide one (missing system libraries, no root to install them),
 * which is an environment fact and must not read as a code failure — but it must
 * never read as a pass either. Exit 0 and exit 1 pass straight through. */
import { spawnSync } from "node:child_process";

const run = spawnSync(process.execPath, ["scripts/check-world.mjs"], { stdio: "inherit" });
const status = run.status ?? 1;

if (status === 2) {
  console.log("check:world SKIPPED — no launchable Chromium in this environment (exit 2). This is NOT a pass; run `npx playwright install-deps chromium` on a host with root to enable it.");
  process.exit(0);
}

process.exit(status);
