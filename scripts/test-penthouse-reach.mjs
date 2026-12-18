import assert from "node:assert/strict";
import { test } from "node:test";
import { createPenthouse, grab, handAction, interact, movePenthouse } from "../lib/penthouse/runtime.js";

function byDoor(playerZ=-4.8, propZ=-4.8){
  const s=createPenthouse();
  const cup=s.room.bodies.find(b=>b.id==="cup");
  Object.assign(s.room.player,{x:1.58,z:playerZ});
  cup.position=[2.65,.085,propZ];
  return s;
}

function openSuite(s){
  assert.equal(interact(s,"bed-door").ok,true);
  for(let i=0;i<180;i++)movePenthouse(s);
  assert.equal(s.doors.find(d=>d.id==="bed-door").blocker.solid,false);
}

test("portable items behind a closed swing door cannot be grabbed",()=>{
  const s=byDoor();
  assert.equal(handAction(s),null);
  assert.equal(grab(s).ok,false);
  openSuite(s);
  assert.equal(handAction(s)?.id,"cup");
  assert.equal(grab(s).ok,true);
});

test("a diagonal reach that clears the open doorway is allowed, but not one through the wall",()=>{
  const clear=byDoor(-5.82,-5.16);
  openSuite(clear);
  assert.equal(handAction(clear)?.id,"cup");
  const hit=byDoor(-5.93,-5.30);
  openSuite(hit);
  assert.equal(handAction(hit),null);
});
