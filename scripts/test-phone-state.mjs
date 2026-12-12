/**
 * The phone's state is a boolean, and the workbench reads it as one.
 *
 * This is a source check, not a browser flow: the flow needs a browser, and the
 * patch set says plainly that it is unproven here. What this proves is the part
 * that cannot depend on a viewport — the world publishes a boolean, and the
 * check consumes a boolean instead of a string read back from an attribute.
 */

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const room = readFileSync(new URL("../components/RoomWalk.js", import.meta.url), "utf8");
const workbench = readFileSync(new URL("./workbench-browser.mjs", import.meta.url), "utf8");
const hud = readFileSync(new URL("../components/openworld/MobileHud.js", import.meta.url), "utf8");

test("the world publishes the phone's state as a boolean", () => {
  assert.match(room, /phone: Boolean\(phone\)/, "the debug state carries a boolean, not an attribute");
  assert.match(room, /aria-pressed=\{phone\}/, "the rail button still carries the state for axe");
});

test("the workbench reads a boolean, and can tell 'open' from 'pressed'", () => {
  assert.match(workbench, /phonePressed: .*=== "true"/, "the attribute is compared, not passed through");
  assert.match(workbench, /phoneOpen:/, "the world's own state is read");
});

test("the touch HUD opens the phone, and the phone stops telling touch users about M", () => {
  assert.match(room, /onPhone=\{/, "RoomWalk does not hand the toggle to the touch HUD");
  assert.match(room, /phoneOpen=\{phone\}/, "the HUD is not told the phone's state");
  assert.match(hud, /onPhone\?\.\(\)/, "the wheel's phone row never calls the toggle");
  assert.match(hud, /aria-pressed=\{Boolean\(phoneOpen\)\}/, "the wheel's phone row does not carry its state");
  const phone = readFileSync(new URL("../components/openworld/Phone.js", import.meta.url), "utf8");
  assert.doesNotMatch(phone, /<kbd>M<\/kbd>/, "the phone's footer still names a key a touch visitor has not got");
});
