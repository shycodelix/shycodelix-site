// The pause menu holds every preference: each field the world persists has a
// control in the menu, and the four items R-013 #16 names — quality profile, the
// PSX toggle (default off), sound and sensitivity — are each a real control, not
// a readout. A field that loses its control, or a default that flips PSX or sound
// on behind the visitor's back, fails here.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const menu = readFileSync(new URL("../components/openworld/PauseMenu.js", import.meta.url), "utf8");
const settingsSource = readFileSync(new URL("../lib/openworld/settings.js", import.meta.url), "utf8");

/** The keys DEFAULT_SETTINGS declares, read from the literal, not the schema. */
function defaultKeys() {
  const block = settingsSource.match(/DEFAULT_SETTINGS = Object\.freeze\(\{([\s\S]*?)\}\);/);
  assert.ok(block, "DEFAULT_SETTINGS is not a frozen literal any more");
  return [...block[1].matchAll(/^\s*([a-zA-Z]+):/gm)].map((match) => match[1]);
}

/** The keys the menu writes through `onChange({ key: … })`. */
function writtenKeys() {
  return new Set([...menu.matchAll(/onChange\(\{\s*([a-zA-Z]+):/g)].map((match) => match[1]));
}

test("every persisted field has a control that writes it", () => {
  const keys = defaultKeys();
  assert.ok(keys.length >= 20, `only ${keys.length} fields read from DEFAULT_SETTINGS`);
  const written = writtenKeys();
  const missing = keys.filter((key) => !written.has(key));
  assert.deepEqual(missing, [], `no control writes: ${missing.join(", ")}`);
});

test("every field is at least read by the menu", () => {
  const missing = defaultKeys().filter((key) => !new RegExp(`settings\\.${key}\\b`).test(menu));
  assert.deepEqual(missing, [], `the menu never reads: ${missing.join(", ")}`);
});

test("the four preferences #16 names are real controls", () => {
  // Quality profile: the tier select plus the governor switch.
  assert.match(menu, /value=\{settings\.quality\}/, "no quality-tier control");
  assert.match(menu, /checked=\{settings\.autoQuality\}/, "no automatic-quality control");
  // PSX: a look control, and the default is not PSX.
  assert.match(menu, /value=\{settings\.look\}/, "no look (PSX) control");
  assert.match(settingsSource, /look: "modern"/, "the default look is no longer Modern — PSX must stay opt-in");
  // Sound: the switch, off by default.
  assert.match(menu, /checked=\{settings\.sound\}/, "no sound switch");
  assert.match(settingsSource, /sound: false/, "sound no longer defaults to off");
  // Sensitivity: the multiplier, the DPI and the profile it is written in.
  assert.match(menu, /value=\{settings\.sensitivity\}/, "no look-sensitivity slider");
  assert.match(menu, /value=\{settings\.dpi\}/, "no DPI field");
  assert.match(menu, /value=\{settings\.sensGame\}/, "no sensitivity-profile select");
  assert.match(menu, /value=\{settings\.sensValue\}/, "no in-game sensitivity value");
  // The presets are the engine's own catalogue, so the menu cannot drift from it.
  assert.match(menu, /from "\.\.\/\.\.\/packages\/avante-engine\/src\/sensitivity\.js"/, "the presets are no longer the engine's");
});
