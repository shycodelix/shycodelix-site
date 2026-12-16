/* Writes app/rune-tokens.css from lib/runeTokens.js.
   `node scripts/gen-rune-css.mjs --check` fails instead of writing, so CI can
   assert the stylesheet and the token source agree. */
import { readFileSync, writeFileSync } from "node:fs";
import { tokensCss } from "../lib/runeTokens.js";

const target = new URL("../app/rune-tokens.css", import.meta.url);
const css = tokensCss();

if (process.argv.includes("--check")) {
  let current = "";
  try {
    current = readFileSync(target, "utf8");
  } catch {}
  if (current !== css) {
    console.error("app/rune-tokens.css is out of date: run node scripts/gen-rune-css.mjs");
    process.exit(1);
  }
  console.log(`rune tokens in date (${css.length} bytes)`);
} else {
  writeFileSync(target, css);
  console.log(`wrote app/rune-tokens.css (${css.length} bytes)`);
}
