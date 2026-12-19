import test from "node:test";
import assert from "node:assert/strict";
import { windowLight } from "../lib/penthouse/window-light.js";

const panePitch = 1.8;
const sample = (distanceFromMullion, depth) => windowLight(
  -9 + 2 * panePitch + distanceFromMullion + .47 * depth,
  -8 + depth,
);

test("glazing bars interrupt the projected lounge light instead of making paint-like strips", () => {
  assert.ok(sample(.55, 2) > .7, "clear pane");
  assert.ok(sample(0, 2) < .1, "vertical mullion");
  assert.ok(sample(.55, 1.37 / .47) < .3, "horizontal glazing rail");
  assert.ok(sample(.55, 3.8) > .5, "clear pane beyond the rail");
});

test("window spill softens as it crosses the room and never leaks into other rooms", () => {
  assert.ok(sample(.08, 4) < sample(.08, 1.2), "the far mullion edge has more penumbra");
  assert.ok(sample(.55, 5.9) < sample(.55, 4), "light fades at the far edge");
  for (const [x, z] of [[-9.2,-5], [2.2,-5], [-4, .3], [-4,-8.1], [-2,-1.1]]) {
    assert.equal(windowLight(x, z), 0, "no spill outside its floor footprint");
  }
});
