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

const SUITES = ["test-worker", "test-llm", "test-warm", "test-ask", "test-work", "test-tools", "test-nerd", "test-cards", "test-feed", "test-wasm", "test-storage", "test-palette", "test-physics", "test-city", "test-engine-sandbox", "test-engine-core", "test-engine-design", "test-engine-craft", "test-engine-revision", "test-motion", "test-contain-glb", "test-licences", "test-deploy-manifest", "test-colour-probe", "test-route-manifest", "test-desktop", "test-desktop-wm", "test-desk-filework", "test-desk-store-io", "test-desk-session", "test-desk-windowmenu", "test-desk-about", "test-desk-repair", "test-desk-fileindex", "test-desk-display", "test-room-sign", "test-home-sections", "test-home-reveal", "test-library", "test-wangan", "test-os-shell", "test-os-chrome", "test-home-budget", "test-room07", "test-room07-skills", "test-room07-arcade", "test-room07-phase1", "test-world-cells", "test-world-ecs", "test-world-physics", "test-world-clock", "test-world-controller", "test-world-save", "test-world-doors", "test-world-vehicles", "test-world-traffic", "test-world-phone", "test-world-missions", "test-world-sky", "test-world-audio", "test-world-progress", "test-world-minimap", "test-corner-labels", "test-lab", "test-canonical", "test-reader", "test-motion-all", "test-agent", "test-image", "test-photos", "test-photo-crops", "test-brand-marks"].map((name) => `scripts/${name}.mjs`);
const SUITES = ["test-worker", "test-llm", "test-warm", "test-ask", "test-work", "test-tools", "test-tools-sens", "test-nerd", "test-cards", "test-feed", "test-wasm", "test-storage", "test-palette", "test-physics", "test-city", "test-engine-sandbox", "test-engine-core", "test-engine-design", "test-engine-craft", "test-engine-revision", "test-motion", "test-contain-glb", "test-licences", "test-deploy-manifest", "test-colour-probe", "test-route-manifest", "test-desktop", "test-desktop-wm", "test-desk-filework", "test-desk-store-io", "test-desk-session", "test-desk-windowmenu", "test-desk-about", "test-desk-repair", "test-desk-fileindex", "test-desk-display", "test-room-sign", "test-home-sections", "test-home-reveal", "test-library", "test-wangan", "test-os-shell", "test-os-chrome", "test-home-budget", "test-room07", "test-room07-skills", "test-room07-arcade", "test-room07-phase1", "test-sandbox", "test-world-cells", "test-world-ecs", "test-world-physics", "test-world-clock", "test-world-controller", "test-world-save", "test-world-doors", "test-mobile-first", "test-arcade-games", "test-highscores", "test-one-cta", "test-changelog-page", "test-definition-of-done", "test-corner-labels", "test-lab", "test-canonical", "test-reader", "test-motion-all", "test-agent", "test-image", "test-photos", "test-photo-crops", "test-brand-marks", "test-r012-captures"].map((name) => `scripts/${name}.mjs`);
const SUITES = ["test-worker", "test-llm", "test-warm", "test-ask", "test-work", "test-tools", "test-nerd", "test-cards", "test-feed", "test-wasm", "test-storage", "test-palette", "test-physics", "test-city", "test-engine-sandbox", "test-engine-core", "test-engine-design", "test-engine-craft", "test-engine-revision", "test-motion", "test-contain-glb", "test-licences", "test-deploy-manifest", "test-colour-probe", "test-route-manifest", "test-desktop", "test-desktop-wm", "test-desk-filework", "test-desk-store-io", "test-desk-session", "test-desk-windowmenu", "test-desk-about", "test-desk-repair", "test-desk-fileindex", "test-desk-display", "test-room-sign", "test-home-sections", "test-home-reveal", "test-library", "test-wangan", "test-os-shell", "test-os-chrome", "test-home-budget", "test-room07", "test-room07-skills", "test-room07-arcade", "test-room07-phase1", "test-corner-labels", "test-lab", "test-canonical", "test-reader", "test-motion-all", "test-agent", "test-image", "test-self-review", "test-waves", "test-photos", "test-photo-crops", "test-brand-marks"].map((name) => `scripts/${name}.mjs`);
const SUITES = ["test-worker", "test-llm", "test-warm", "test-ask", "test-work", "test-tools", "test-tools-sens", "test-nerd", "test-cards", "test-feed", "test-wasm", "test-storage", "test-palette", "test-physics", "test-city", "test-engine-sandbox", "test-engine-core", "test-engine-design", "test-engine-craft", "test-engine-revision", "test-motion", "test-contain-glb", "test-licences", "test-deploy-manifest", "test-colour-probe", "test-route-manifest", "test-desktop", "test-desktop-wm", "test-desk-filework", "test-desk-store-io", "test-desk-session", "test-desk-windowmenu", "test-desk-about", "test-desk-repair", "test-desk-fileindex", "test-desk-display", "test-room-sign", "test-home-sections", "test-home-reveal", "test-library", "test-wangan", "test-os-shell", "test-os-chrome", "test-home-budget", "test-room07", "test-room07-skills", "test-room07-arcade", "test-room07-phase1", "test-sandbox", "test-mobile-first", "test-arcade-games", "test-highscores", "test-one-cta", "test-changelog-page", "test-definition-of-done", "test-corner-labels", "test-lab", "test-canonical", "test-reader", "test-motion-all", "test-agent", "test-image", "test-self-review", "test-photos", "test-photo-crops", "test-brand-marks", "test-r012-captures"].map((name) => `scripts/${name}.mjs`);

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
  // One block a failing test, diagnostics and all. `node --test` prints a
  // failure where it happened, which in a CI log is above the tail — and the
  // tail is the only part read from here. Repeating the name alone says a test
  // failed and not why, which is the problem this file exists to solve.
  const blocks = seen
    .split(/\n(?=not ok \d+ - )/)
    .filter((block) => block.startsWith("not ok "));

  if (code) {
    console.log("\nFailed, said again at the end so the tail of the log carries them:");
    if (!blocks.length) {
      console.log(`  exit ${code} — the runner said nothing about which test, see above`);
    }
    for (const block of blocks) {
      const lines = block.split("\n");
      console.log(`  ${lines[0].replace(/^not ok \d+ - /, "")}`);
      for (const line of lines.slice(1)) {
        if (/^\s{2,}(error|code|expected|actual|operator|location):/.test(line)) {
          console.log(`    ${line.trim()}`);
        }
      }
    }
  }

  process.exit(code || 0);
});
