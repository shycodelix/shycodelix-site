import test from "node:test";
import assert from "node:assert/strict";
import { LIBRARY, playTarget } from "../lib/desktop/library.js";
import { STUDIO_GAMES, studioGame } from "../lib/penthouse/studio-games.js";
import { createPenthouse, interact, nearestTarget } from "../lib/penthouse/runtime.js";

test("studio PC launches every Shy game but no recursive world or retired tool",()=>{
  const expected=LIBRARY.filter(row=>!row.world&&row.id!=="clipfarm");
  assert.deepEqual(STUDIO_GAMES,expected);
  for(const row of expected)assert.deepEqual(playTarget(studioGame(row.id)),playTarget(row));
  for(const id of ["sbox","clipfarm","../play","",null,["snake","wangan"]])assert.equal(studioGame(id),null);
});

test("studio PC is an independent reach-limited fixture",()=>{
  const world=createPenthouse("studio");
  assert.notEqual(nearestTarget(world)?.id,"studio-pc");
  Object.assign(world.room.player,{x:7.78,z:5.32});
  const before={...world.room.player};
  assert.equal(nearestTarget(world)?.id,"studio-pc");
  assert.equal(interact(world).handoff,"studio-pc");
  assert.deepEqual(world.room.player,before);
  Object.assign(world.room.player,{x:7.67,z:3.43});
  assert.equal(interact(world).handoff,"room07");
});
