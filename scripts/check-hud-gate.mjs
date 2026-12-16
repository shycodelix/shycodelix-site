#!/usr/bin/env node
/* check:hud as a gate.
 *
 * `check-hud.mjs` needs a Chromium it can launch. Exit 2 means this machine
 * cannot provide one, which is an environment fact and must not read as a code
 * failure — but never as a pass either. Exit 0 and 1 pass straight through. */
import { spawnSync } from "node:child_process";

const run = spawnSync(process.execPath, ["scripts/check-hud.mjs"], { stdio: "inherit" });
const status = run.status ?? 1;

if (status === 2) {
  console.log("check:hud SKIPPED — no launchable Chromium in this environment (exit 2). This is NOT a pass; run `npx playwright install-deps chromium` on a host with root to enable it.");
  process.exit(0);
}

process.exit(status);
