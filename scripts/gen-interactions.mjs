/* Writes app/ui-motion.css from the engine's interaction presets.
   `--check` fails instead of writing, so CI can assert the two agree. */
import { readFileSync, writeFileSync } from "node:fs";
import { interactionsCss } from "../packages/avante-engine/src/interactions.js";

const target = new URL("../app/ui-motion.css", import.meta.url);
const css = interactionsCss();

if (process.argv.includes("--check")) {
  let current = "";
  try {
    current = readFileSync(target, "utf8");
  } catch {}
  if (current !== css) {
    console.error("app/ui-motion.css is out of date: run node scripts/gen-interactions.mjs");
    process.exit(1);
  }
  console.log(`micro-interactions in date (${css.length} bytes)`);
} else {
  writeFileSync(target, css);
  console.log(`wrote app/ui-motion.css (${css.length} bytes)`);
}
