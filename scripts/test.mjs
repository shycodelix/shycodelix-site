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

const SUITES = [
  "test-about-index", "test-agent", "test-arcade-games", "test-ask", "test-brand-marks", "test-canonical",
  "test-cards", "test-case-chapters", "test-changelog-page", "test-ci-inputs", "test-city", "test-clip-pipeline", "test-colour-probe", "test-contact-email",
  "test-contain-glb", "test-corner-labels", "test-definition-of-done", "test-deploy-manifest", "test-desk-about",
  "test-desk-display", "test-desk-fileindex", "test-desk-filework", "test-desk-repair", "test-desk-session",
  "test-desk-store-io", "test-desk-windowmenu", "test-desktop", "test-desktop-wm", "test-engine-core",
  "test-engine-craft", "test-engine-design", "test-engine-revision", "test-engine-sandbox", "test-feed",
  "test-highscores", "test-home-budget", "test-home-cards", "test-home-height", "test-home-parity-publish", "test-home-reveal", "test-home-folio", "test-home-ledger", "test-home-sections", "test-home-scan", "test-home-trace", "test-home-what-motion", "test-home-clients-motion", "test-home-intro-motion", "test-home-close-motion", "test-home-close-focus", "test-image",
  "test-ascii-look", "test-cu-tokens", "test-kanda-dressing", "test-kanda-lounge-floor", "test-fetch-engine-fallback", "test-kanda-merge", "test-rain-look", "test-storefront-diners", "test-yxz-pages", "test-editorial-index", "test-editorial-wiring", "test-kanda-seeds", "test-freebuff-nudge", "test-lab", "test-library", "test-licences", "test-llm", "test-ava-haiku", "test-ava-local-lesson", "test-ava-receipt-safety", "test-ava-dispatch-hold", "test-mobile-first", "test-push-rebased", "test-pin-skip-ci", "test-pin-honesty",
  "test-motion", "test-motion-all", "test-nerd", "test-one-cta", "test-os-chrome",
  "test-os-shell", "test-palette", "test-pause-prefs", "test-photo-crops", "test-photos", "test-physics",
  "test-r012-captures", "test-reader", "test-room-overlap", "test-room-perf", "test-room-corner", "test-first-street", "test-cafe-counter", "test-kanda-services", "test-room07-walk-budget", "test-penthouse", "test-room03", "test-home-sets", "test-kanda-gait", "test-street-set", "test-seoul-panorama", "test-practice-set", "test-kanda-practice-drive", "test-bedside-light", "test-kanda-background", "test-kanda-input-ownership", "test-kanda-stick", "test-kanda-practice-audio", "test-penthouse-window-light", "test-penthouse-audio", "test-penthouse-radio", "test-skyhouse-props", "test-skyhouse-shading", "test-skyhouse-pc", "test-skyhouse-portrait", "test-penthouse-reach", "test-room-sign", "test-room07", "test-room07-arcade",
  "test-room07-phase1", "test-room07-skills", "test-route-manifest", "test-sandbox", "test-self-review",
  "test-storage", "test-tools", "test-tools-sens", "test-wangan", "test-warm",
  "test-wasm", "test-waves", "test-work", "test-worker", "test-world-audio",
  "test-world-cells", "test-world-clock", "test-world-controller", "test-world-doors", "test-world-ecs",
  "test-world-minimap", "test-world-missions", "test-world-phone", "test-world-physics", "test-world-progress",
  "test-world-save", "test-world-sky", "test-world-traffic", "test-world-vehicles", "test-vendor-gate",
].map((name) => `scripts/${name}.mjs`);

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
