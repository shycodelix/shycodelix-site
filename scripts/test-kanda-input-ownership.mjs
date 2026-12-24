#!/usr/bin/env node
/* R-462: every physical Kanda input source owns its own activation until release. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { createInputOwnership } from "../lib/penthouse/input-ownership.js";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (name) => readFileSync(join(root, "components", "penthouse", name), "utf8");

test("R-462 property: alias keys keep an action active until its last physical source releases", () => {
  const held = createInputOwnership();
  held.press("keyboard:KeyW", "up");
  held.press("keyboard:ArrowUp", "up");
  assert.equal(held.active("up"), true);
  assert.equal(held.release("keyboard:KeyW"), true);
  assert.equal(held.active("up"), true, "ArrowUp still holds forward after W releases");
  assert.equal(held.release("keyboard:ArrowUp"), true);
  assert.equal(held.active("up"), false, "last release stops forward");
  assert.equal(held.release("keyboard:ArrowUp"), false);
});

test("R-462 property: both Shifts own run and pad pointer cancel only releases that pointer", () => {
  const held = createInputOwnership();
  held.press("keyboard:ShiftLeft", "run");
  held.press("keyboard:ShiftRight", "run");
  held.release("keyboard:ShiftLeft");
  assert.equal(held.active("run"), true, "right Shift still holds run");
  held.release("keyboard:ShiftRight");
  assert.equal(held.active("run"), false);
  held.press("keyboard:KeyW", "up");
  held.press("pointer:7", "up");
  held.release("pointer:7");
  assert.equal(held.active("up"), true, "W still holds forward after pad pointer cancels");
  held.clear();
  assert.equal(held.size(), 0);
  assert.equal(held.active("up"), false);
  assert.equal(held.active("run"), false);
});

test("R-462 property: opposite axes stay independent and blur/hidden clear every source", () => {
  const held = createInputOwnership();
  held.press("keyboard:KeyW", "up");
  held.press("keyboard:KeyS", "down");
  const axis = () => Number(held.active("up")) - Number(held.active("down"));
  assert.equal(axis(), 0);
  held.release("keyboard:KeyS");
  assert.equal(axis(), 1);
  held.press("pointer:3", "up");
  held.press("control:up", "up");
  held.clear();
  assert.equal(axis(), 0);
  assert.deepEqual([...held.actions()], []);
  assert.equal(held.press("", "up"), false);
  assert.equal(held.press("keyboard:KeyW", ""), false);
  assert.equal(held.release(""), false);
});

test("R-462 wiring: Penthouse, RainWalk and PracticeDrive use namespaced ownership, not per-action booleans or action sets", () => {
  const penthouse = read("Penthouse.js");
  assert.match(penthouse, /createInputOwnership/);
  assert.equal(penthouse.includes("held.current={}"), false);
  assert.equal(penthouse.includes("held.current[key]="), false);
  assert.equal(penthouse.includes("!!input."), false);
  assert.match(penthouse, /press\("keyboard:"\+event\.code,key\)/);
  assert.match(penthouse, /release\("keyboard:"\+event\.code\)/);
  assert.match(penthouse, /press\("pointer:"\+e\.pointerId,key\)/);
  assert.match(penthouse, /release\("pointer:"\+e\.pointerId\)/);
  assert.ok((penthouse.match(/held\.current\.clear\(\)/g) || []).length >= 5, "blur/visibility/modal/handoff clear ownership");
  const rain = read("RainWalk.js");
  assert.match(rain, /createInputOwnership/);
  assert.equal(rain.includes("const held=new Set()"), false);
  assert.equal(rain.includes(".held.add("), false);
  assert.equal(rain.includes(".held.delete("), false);
  assert.equal(rain.includes(".held.has("), false);
  assert.match(rain, /press\("keyboard:"\+e\.code,keys\[e\.code\]\)/);
  assert.match(rain, /release\("keyboard:"\+e\.code\)/);
  assert.match(rain, /active\(a\)/);
  assert.match(rain, /held\.press\("pointer:"\+e\.pointerId,id\)/);
  assert.match(rain, /held\.release\("pointer:"\+e\.pointerId\)/);
  const practice = read("PracticeDrive.js");
  assert.match(practice, /createInputOwnership/);
  assert.equal(practice.includes("const held=useRef(new Map())"), false);
  assert.equal(practice.includes("new Set(held.current.values())"), false);
  assert.equal(practice.includes("held.current.set("), false);
  assert.equal(practice.includes("held.current.delete("), false);
  assert.match(practice, /press\("keyboard:"\+event\.code,input\)/);
  assert.match(practice, /release\("keyboard:"\+event\.code\)/);
  assert.match(practice, /pressed\("throttle"\)/);
});
