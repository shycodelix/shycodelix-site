/**
 * The test job, with its failures said again at the end.
 *
 * `node --test` prints a failing test's name where it happened, which in a CI
 * log is above the tail — the one place the runner actually reads. This runs the
 * same suites and repeats every failure after the summary, so a red build says
 * what broke instead of only how many did.
 *
 * Usage:  npm test   (or `node scripts/test.mjs` on a computer)
 */
import { spawn } from "node:child_process";

const SUITES = ["test-worker", "test-ask", "test-work", "test-tools", "test-nerd", "test-cards", "test-feed", "test-wasm", "test-storage"].map((name) => `scripts/${name}.mjs`);

const child = spawn(process.execPath, ["--test", ...SUITES], { stdio: ["ignore", "pipe", "pipe"] });
let seen = "";

child.stdout.on("data", (chunk) => {
  seen += chunk;
  process.stdout.write(chunk);
});
child.stderr.on("data", (chunk) => {
  seen += chunk;
  process.stderr.write(chunk);
});

child.on("close", (code) => {
  const failed = seen
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.startsWith("not ok "))
    .map((line) => line.replace(/^not ok \d+ - /, ""));

  if (code) {
    console.log("\nFailed, said again at the end so the tail of the log carries them:");
    if (failed.length) for (const name of failed) console.log(`  ${name}`);
    else console.log(`  exit ${code} — the runner said nothing about which test, see above`);
  }

  process.exit(code || 0);
});
