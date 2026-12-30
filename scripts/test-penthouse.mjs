import { BoxGeometry, Group, Mesh } from "three";
import { buildLiftFront } from "../lib/penthouse/lift-front.js";
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PLAYER, ROOM_STEP, resolvePlayer } from "../packages/avante-engine/src/room.js";
import { PENTHOUSE, ROOMS, PROPS, DOORS, TARGETS, AVATAR } from "../lib/penthouse/layout.js";
import { createPenthouse, movePenthouse, currentRoom, interact, nearestTarget } from "../lib/penthouse/runtime.js";

test("the penthouse uses Avante's step and never allows outdoor walking", () => {
  const state = createPenthouse();
  assert.equal(state.room.steps, 0);
  assert.equal(currentRoom(state), "entry");
  const original = state.room.player.z;
  for (let i = 0; i < 25; i++) movePenthouse(state, { forward: 1 });
  assert.ok(state.room.player.z < original, "W moves forward in view, toward -z");
  for (let i = 0; i < 1800; i++) movePenthouse(state, { forward: 1, right: -1 });
  const { x, z } = state.room.player;
  assert.ok(x >= -PENTHOUSE.halfWidth + PLAYER.radius - 1e-8);
  assert.ok(z >= -PENTHOUSE.halfDepth + PLAYER.radius - 1e-8);
  assert.equal(state.room.steps, 1825);
  assert.ok(Math.abs(state.room.elapsed - 1825 * ROOM_STEP) < 1e-7);
});

test("all six defined zones have fixtures and practicable use points", () => {
  const state = createPenthouse();
  assert.deepEqual(ROOMS.map((x) => x.id), ["entry","kitchen","lounge","bedroom","bath","studio"]);
  for (const room of ROOMS) {
    assert.ok(PROPS.some((x) => x.room === room.id), room.id);
    assert.ok(TARGETS.some((x) => x.room === room.id), room.id);
  }
  for (const target of TARGETS) {
    if (target.action.startsWith("door:")) continue;
    const before = { x: target.at[0], y: 0, z: target.at[1] };
    const resolved = resolvePlayer({ ...before }, state.room.boxes);
    assert.ok(Math.hypot(resolved.x - before.x, resolved.z - before.z) < 0.04, target.id);
    assert.equal(currentRoom({room:{player:before}}), target.room, target.id);
  }
});

test("bedroom, bath and studio doors block then actually open in the engine", () => {
  for (const door of DOORS) {
    const s = createPenthouse();
    Object.assign(s.room.player, { x: 1.0, z: door.z, yaw: Math.PI / 2 });
    for (let i = 0; i < 45; i++) movePenthouse(s, { forward: 1 });
    assert.ok(s.room.player.x <= door.x - PLAYER.radius + 0.03, `${door.id} must block`);
    assert.equal(nearestTarget(s)?.id, door.id);
    assert.ok(interact(s, door.id).ok);
    for (let i = 0; i < 90; i++) movePenthouse(s, { forward: i > 32 ? 1 : 0 });
    assert.ok(s.room.player.x > door.x + PLAYER.radius, `${door.id} must be passable`);
    assert.equal(currentRoom(s), door.room);
  }
});

test("fixture actions change state, Room 07 preserves its handoff and the elevator remains locked", () => {
  const state = createPenthouse();
  for (const [id, name] of [["lights","lights"],["espresso","coffee"],["television","tv"],["receiver","radio"],["lamp","bedLamp"],["shower","shower"],["stream","onAir"]]) {
    const target = TARGETS.find((t) => t.id === id);
    Object.assign(state.room.player, { x: target.at[0], z: target.at[1] });
    assert.ok(interact(state, id).ok, id);
    assert.equal(state.flags[name], true, id);
  }
  const enter = TARGETS.find((t) => t.id === "room07");
  Object.assign(state.room.player, { x: enter.at[0], z: enter.at[1] });
  assert.equal(interact(state, "room07").handoff, "room07");
  assert.equal(interact(state, "elevator").ok, false, "cannot operate through walls");
  Object.assign(state.room.player, { x: -6.7, z: 6.2 });
  assert.equal(interact(state, "elevator").handoff, "street");
});


test("R476 Room 03 labels leave the Primary suite and stable studio actions intact", () => {
  assert.deepEqual(ROOMS.map(({id,label}) => [id,label]), [
    ["entry","Elevator foyer"],["kitchen","Kitchen & bar"],["lounge","Panorama lounge"],
    ["bedroom","Primary suite"],["bath","Spa bath"],["studio","Room 03 studio"],
  ]);
  const door = DOORS.find(d => d.id === "studio-door");
  assert.deepEqual(door, {id:"studio-door",room:"studio",label:"Room 03 studio door",x:2,z:3.8,width:1.65});
  const world = createPenthouse("studio");
  assert.equal(currentRoom(world), "studio");
  const enter = TARGETS.find(t => t.id === "room07");
  assert.equal(enter.label, "Enter Room 03");
  assert.equal(enter.action, "room07");
  Object.assign(world.room.player,{x:enter.at[0],z:enter.at[1]});
  const before = {...world.room.player};
  assert.deepEqual(interact(world,"room07"),{ok:true,handoff:"room07",message:"Room 03 studio"});
  assert.deepEqual(world.room.player,before);
  const stream = TARGETS.find(t => t.id === "stream");
  Object.assign(world.room.player,{x:stream.at[0],z:stream.at[1]});
  assert.equal(interact(world,"stream").message,"Room 03 · on air");
  assert.equal(world.flags.onAir,true);
  const pc = TARGETS.find(t => t.id === "studio-pc");
  Object.assign(world.room.player,{x:pc.at[0],z:pc.at[1]});
  assert.equal(interact(world,"studio-pc").handoff,"studio-pc");
});

test("the actor is a licensed, real rig with walk and run clips", () => {
  const manifest = JSON.parse(readFileSync(new URL("../public/assets/open-world/manifest.json", import.meta.url)));
  const row = manifest.assets.find((a) => a.path === AVATAR.url);
  assert.equal(row.license, "CC0-1.0");
  assert.equal(row.skinned, true);
  const bytes = readFileSync(new URL("../public" + AVATAR.url, import.meta.url));
  const data = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)));
  assert.ok(data.skins.length);
  assert.ok(data.animations.some((a) => /walk/i.test(a.name)));
  assert.ok(data.animations.some((a) => /run/i.test(a.name)));
});

function walkTo(state, id) {
  const { at:[x,z] } = TARGETS.find(t => t.id === id);
  Object.assign(state.room.player, {x,z,yaw:-Math.PI/2});
  assert.equal(nearestTarget(state)?.id, id);
}
function steps(state, count, input) {
  for (let i=0;i<count;i++) movePenthouse(state,input);
}
test("the studio door stops on a dropped camera, then closes once retrieved", async () => {
  const { grab, handAction } = await import("../lib/penthouse/runtime.js");
  const s = createPenthouse();
  const p = s.room.player;
  const door = s.doors.find(({id}) => id === "studio-door");
  const camera = s.room.bodies.find(({id}) => id === "camera");
  Object.assign(p, {x:4.98,z:5.95,yaw:Math.PI/2});
  assert.equal(handAction(s)?.id, "camera");
  assert.ok(grab(s).ok);
  Object.assign(p, {x:1.52,z:door.z});
  assert.ok(interact(s,door.id).ok);
  steps(s,90);
  assert.match(grab(s).message, /Released/);
  steps(s,100);
  assert.ok(camera.sleeping, "camera has really settled in the doorway");
  const [x] = camera.position;
  assert.ok(x + camera.size[0]/2 > door.blocker.min[0] && x - camera.size[0]/2 < door.blocker.max[0]);

  assert.match(interact(s,door.id).message, /closing/);
  steps(s,100);
  assert.equal(door.opened,false,"the close request remains active without toggling the door");
  assert.equal(door.blocker.solid,false,"a camera in the gap must not be walled in");
  assert.equal(nearestTarget(s)?.label, "Door blocked");
  const stopped = door.angle;
  steps(s,20);
  assert.equal(door.angle, stopped, "the blocked hinge stays put rather than chattering");
  assert.equal(handAction(s)?.id,"camera");
  assert.ok(grab(s).ok);
  assert.equal(s.held,"camera");

  steps(s,25,{forward:-1});
  steps(s,100);
  assert.equal(door.angle,0,"the hinge finishes closing without another interaction");
  assert.equal(door.blocker.solid,true);
});

test("a nearby resting prop does not block a closing or already closed studio door", () => {
  const s = createPenthouse();
  const door = s.doors.find(({id}) => id === "studio-door");
  const camera = s.room.bodies.find(({id}) => id === "camera");
  Object.assign(s.room.player, {x:1.03,z:door.z});
  assert.ok(interact(s,door.id).ok);
  steps(s,90);

  camera.position = [door.blocker.min[0] - camera.size[0]/2 - .015,camera.size[1]/2,door.z];
  camera.sleeping = true;
  assert.ok(interact(s,door.id).ok);
  steps(s,100);
  assert.equal(door.angle,0);
  assert.equal(door.blocker.solid,true);

  // A fully shut leaf cannot open itself even if a prop is injected into its volume.
  camera.position[0] = door.x;
  steps(s,100);
  assert.equal(door.angle,0);
  assert.equal(door.blocker.solid,true);
});

test("a closing studio door still waits for a player in the gap", () => {
  const s = createPenthouse();
  const p = s.room.player;
  const door = s.doors.find(({id}) => id === "studio-door");
  Object.assign(p, {x:1.15,z:door.z,yaw:Math.PI/2});
  assert.ok(interact(s,door.id).ok);
  steps(s,90);
  p.x = door.x;
  assert.ok(interact(s,door.id).ok);
  steps(s,100);
  assert.ok(Math.abs(p.x - door.x) < .001,"the blocker cannot displace the player");
  assert.equal(door.blocker.solid,false);
  steps(s,38,{forward:-1});
  steps(s,80);
  assert.equal(door.angle,0);
  assert.equal(door.blocker.solid,true);
});

test("lying down blends onto the mattress, locks locomotion and returns to the same clear spot", () => {
  const s=createPenthouse();
  walkTo(s,"bed");
  const {x,z}=s.room.player;
  interact(s);
  steps(s,18,{forward:1});
  assert.ok(s.pose>0 && s.pose<1);
  steps(s,60,{right:1});
  assert.equal(s.pose,1);
  assert.equal(s.rest,"bed");
  assert.equal(interact(s,"room07").ok,false);
  assert.match(nearestTarget(s).label,/Get up/);
  interact(s);
  steps(s,70);
  assert.equal(s.pose,0);
  assert.equal(s.rest,null);
  assert.deepEqual([s.room.player.x,s.room.player.z],[x,z]);
});
test("a single meal goes from the lit fridge into a closed timed oven and comes back hot", async () => {
  const {grab, handAction, COOK_STEPS}=await import("../lib/penthouse/runtime.js");
  const s=createPenthouse();
  walkTo(s,"fridge");
  assert.equal(handAction(s),null);
  assert.equal(interact(s).on,true);
  steps(s,50);
  assert.equal(s.panels.fridge.angle,s.panels.fridge.open);
  assert.match(handAction(s).label,/meal/);
  grab(s);
  assert.equal(s.held,"meal");
  interact(s);
  walkTo(s,"microwave");
  interact(s);
  steps(s,50);
  interact(s);
  assert.equal(s.held,null);
  assert.equal(s.meal,"oven");
  interact(s);
  steps(s,50);
  assert.ok(s.timer>0 && s.timer<=COOK_STEPS);
  assert.equal(s.panels.microwave.angle,0);
  assert.equal(interact(s).ok,false);
  steps(s,s.timer-1);
  assert.equal(s.hot,false);
  steps(s,1);
  assert.equal(s.hot,true);
  assert.equal(s.timer,0);
  interact(s);
  steps(s,50);
  assert.match(interact(s).message,/hot/i);
  assert.equal(nearestTarget(s).label,"Close microwave");
  interact(s);steps(s,55);
  assert.equal(s.panels.microwave.angle,0);
  assert.equal(s.timer,0);
  assert.equal(s.held,"meal");
  assert.equal(s.room.bodies.filter(b=>b.id==="meal").length,1);
});

test("all switches reverse, hinged doors clear the player and seat controls work in place",async()=>{
  const {grab}=await import("../lib/penthouse/runtime.js");
  for(const t of TARGETS.filter(target=>target.action.startsWith("toggle:"))){
    const s=createPenthouse();
    walkTo(s,t.id);
    assert.equal(interact(s).on,true,t.id);
    steps(s,130);
    const key=t.action.slice(7);
    const slide=s.room.slides.find(v=>v.id===key);
    if(slide)assert.equal(slide.offset,1);
    assert.equal(nearestTarget(s).id,t.id);
    assert.equal(interact(s).on,false);
    steps(s,130);
    if(slide)assert.equal(slide.offset,0);
  }
  const s=createPenthouse();
  walkTo(s,"sofa");
  interact(s);steps(s,42);
  assert.equal(s.pose,1);
  assert.equal(grab(s).effect,"tv");
  assert.equal(s.flags.tv,true);
  interact(s);steps(s,42);
  walkTo(s,"flush");interact(s);
  assert.equal(s.flush,120);steps(s,120);assert.equal(s.flush,0);
});

test("gravity and actual Avante surfaces support all three portable objects",async()=>{
  const {grab,handAction}=await import("../lib/penthouse/runtime.js");
  for(const id of ["book","cup","meal"]){
    const s=createPenthouse();
    const b=s.room.bodies.find(item=>item.id===id);
    if(id==="meal"){walkTo(s,"fridge");interact(s);steps(s,55);}
    else Object.assign(s.room.player,id==="book"?{x:-4.77,z:-5.55}:{x:-3.42,z:.24});
    assert.equal(handAction(s)?.id,id);
    grab(s);steps(s,3);
    assert.equal(s.held,id);
    Object.assign(s.room.player,{x:.31,z:1.26,yaw:0});
    grab(s);steps(s,5);
    assert.ok(b.velocity[1]<0&&b.position[1]>0);
    steps(s,100);
    assert.equal(b.position[1],b.size[1]/2);
    assert.ok(b.sleeping);
    grab(s);
    Object.assign(s.room.player,{x:-7.18,z:5.32});
    assert.match(handAction(s).label,/entry table/);
    grab(s);steps(s,100);
    assert.equal(b.position[1],.86+b.size[1]/2);
    assert.ok(b.sleeping);
  }
});

test("the custom face has finite indexed surfaces and a real profile, without photo maps",async()=>{
  const {sculptPortrait}=await import("../lib/penthouse/portrait.js");
  const head=sculptPortrait();
  assert.ok(head.children.length>=4);
  for(const mesh of head.children){
    const g=mesh.geometry;
    for(const key of ["position","normal","color"])assert.ok(g.attributes[key].array.every(Number.isFinite));
    assert.ok(g.index.array.every(i=>i<g.attributes.position.count));
    assert.equal(mesh.material.map,null);
  }
  const g=head.children[0].geometry;
  g.computeBoundingBox();
  assert.ok(g.boundingBox.max.z>97);
  assert.ok(g.boundingBox.min.z< -93);
});

test("an open fridge can take the same tray back for another heating cycle", async () => {
  const {grab,handAction}=await import("../lib/penthouse/runtime.js");
  const s=createPenthouse();
  walkTo(s,"fridge");
  interact(s);steps(s,50);
  grab(s);
  s.hot=true;
  assert.equal(handAction(s).label,"Store meal");
  grab(s);steps(s,1);
  assert.equal(s.held,null);
  assert.equal(s.meal,"fridge");
  assert.ok(s.hot,"storing does not instantly chill it");
  steps(s,480);
  assert.equal(s.hot,false);
  assert.equal(handAction(s).label,"Grab meal");
  assert.equal(s.room.bodies.filter(b=>b.id==="meal").length,1);
});

test("appliance close-ups yield to movement and looking without changing the player's heading",()=>{
  for(const id of ["fridge","microwave"]){
    for(const key of ["forward","turn","look","right"]){
      const s=createPenthouse();
      walkTo(s,id);
      const {yaw}=s.room.player;
      interact(s);steps(s,40);
      assert.equal(s.inspect,id);
      assert.equal(s.room.player.yaw,yaw);
      movePenthouse(s,{[key]:.15});
      assert.equal(s.inspect,null);
    }
  }
});

test("a short press cannot reopen the lid, claim to cook or grab through a closed fridge",async()=>{
  const {grab}=await import("../lib/penthouse/runtime.js");
  const s=createPenthouse();
  walkTo(s,"fridge");
  assert.equal(grab(s).ok,false);
  walkTo(s,"microwave");
  interact(s);
  assert.match(nearestTarget(s).label,/Opening/);
  assert.equal(interact(s).ok,false);
  steps(s,50);interact(s);
  assert.match(nearestTarget(s).label,/Closing/);
  assert.equal(s.timer,0);
});

test("an opening fridge cannot hand its use button to the neighboring microwave", async()=>{
  const {handAction}=await import("../lib/penthouse/runtime.js");
  for(const x of [-7.53,-7.46,-7.24,-7.03]){
    for(const z of [3.23,3.33,3.51,3.69,3.84,4.05,4.11,4.19,4.41]){
      const s=createPenthouse();
      Object.assign(s.room.player,{x,z});
      assert.equal(nearestTarget(s).id,"fridge");
      interact(s);steps(s,60);
      assert.equal(nearestTarget(s).id,"fridge");
      assert.equal(handAction(s)?.label,"Grab meal");
      interact(s);
      assert.equal(s.flags.fridge,false);
      assert.ok(!s.flags.microwave);
    }
  }
});

test("room-specific floor materials are deterministic and differ in texture and roughness", async () => {
  const { floorSurface } = await import("../lib/penthouse/surfaces.js");
  const foyer = floorSurface("entry"), bath = floorSurface("bath");
  assert.deepEqual(floorSurface("entry"), foyer);
  assert.equal(foyer.kind, "travertine");
  assert.equal(bath.kind, "tile");
  assert.equal(floorSurface("bedroom").kind, "walnut");
  assert.equal(floorSurface("studio").kind, "concrete");
  assert.equal(foyer.pixels.length, foyer.resolution ** 2 * 4);
  assert.ok(new Set(foyer.pixels).size > 8);
  assert.notDeepEqual(bath.pixels, foyer.pixels);
  assert.notEqual(bath.roughness, foyer.roughness);
});

test("floor texture UV repeats by metres, not by the size of the room", async () => {
  const { floorSurface, surfaceRepeat } = await import("../lib/penthouse/surfaces.js");
  const material = floorSurface("lounge");
  assert.deepEqual(surfaceRepeat(material, 4, 8), [2, 4]);
  assert.deepEqual(surfaceRepeat(material, 6, 3), [3, 1.5]);
});

test("the lounge ball rebounds off furniture without popping onto it", () => {
  const s = createPenthouse();
  const orb = s.room.bodies.find(b => b.id === "orb");
  const sofa = s.room.boxes.find(b => b.name === "sofa");
  orb.position = [-3.25, orb.radius, -2.35];
  orb.velocity = [0, 0, -2];
  let rebounded = false;
  for (let i = 0; i < 30; i++) {
    movePenthouse(s);
    assert.ok(orb.position[2] >= sofa.max[2] + orb.radius - 1e-6);
    assert.ok(orb.position[1] <= orb.radius + 1e-6, "side contact is not top support");
    if (orb.velocity[2] > 0) rebounded = true;
  }
  assert.ok(rebounded);
});

test("the lounge ball cannot roll through the penthouse facade", () => {
  const s = createPenthouse();
  const orb = s.room.bodies.find(b => b.id === "orb");
  orb.position = [-1.4, orb.radius, -7.55];
  orb.velocity = [.3, 0, -3];
  for (let i = 0; i < 48; i++) {
    movePenthouse(s);
    assert.ok(orb.position[2] >= -PENTHOUSE.halfDepth + orb.radius - 1e-6);
  }
  assert.ok(orb.velocity[0] > 0, "wall contact does not reverse tangential velocity");
});

test("CAD skyline roof is a closed, indexed metre-space mesh within the mobile triangle budget", () => {
  const asset = JSON.parse(readFileSync(new URL("../lib/penthouse/skyline-roof.json", import.meta.url)));
  const { positions, indices } = asset;
  assert.equal(asset.schema, 1);
  assert.ok(positions.every(Number.isFinite));
  assert.equal(positions.length % 3, 0);
  assert.ok(indices.length >= 36 && indices.length <= 384 && indices.length % 3 === 0);
  assert.ok(indices.every(i => Number.isInteger(i) && i >= 0 && i < positions.length / 3));
  const edges = new Map();
  for (let k = 0; k < indices.length; k += 3) {
    const [a,b,c] = indices.slice(k,k+3);
    assert.equal(new Set([a,b,c]).size, 3);
    for (const [u,v] of [[a,b],[b,c],[c,a]]) {
      const edge = u < v ? `${u}:${v}` : `${v}:${u}`;
      edges.set(edge, (edges.get(edge) || 0) + 1);
    }
  }
  assert.ok([...edges.values()].every(n=>n===2), "watertight roof casing");
  const y = positions.filter((_,i)=>i%3===1);
  assert.ok(Math.min(...y) >= -.001 && Math.max(...y) <= 1);
  const scene = readFileSync(new URL("../lib/penthouse/scene.js", import.meta.url), "utf8");
  assert.match(scene, /InstancedMesh\(roofGeometry,/);
});

test("espresso starts empty, fills on simulation ticks, finishes and resets", async () => {
  const { espressoState, ESPRESSO_BREW_STEPS } = await import("../lib/penthouse/runtime.js");
  const s = createPenthouse();
  assert.deepEqual(espressoState(s), {phase:"idle",fill:0});
  assert.equal(interact(s,"espresso").ok,false, "can’t run it from the foyer");
  walkTo(s,"espresso");
  assert.equal(interact(s).effect,"coffee");
  assert.deepEqual(espressoState(s), {phase:"brewing",fill:0});
  assert.equal(nearestTarget(s).label,"Cancel espresso");
  steps(s,ESPRESSO_BREW_STEPS/2);
  assert.deepEqual(espressoState(s), {phase:"brewing",fill:.5});
  steps(s,ESPRESSO_BREW_STEPS/2);
  assert.deepEqual(espressoState(s), {phase:"ready",fill:1});
  assert.equal(nearestTarget(s).label,"Clear espresso");
  interact(s);
  assert.deepEqual(espressoState(s), {phase:"idle",fill:0});
  interact(s); steps(s,7);
  assert.equal(interact(s).message,"Espresso canceled");
  assert.deepEqual(espressoState(s), {phase:"idle",fill:0});
  assert.equal(s.inspect,"espresso");
  movePenthouse(s,{forward:-1});
  assert.equal(s.inspect,null,"movement releases the close-up");
});

test("the CAD espresso shell is small and anchored to its island collider", () => {
  const data = JSON.parse(readFileSync(new URL("../lib/penthouse/espresso-shell.json", import.meta.url)));
  assert.ok(data.indices.length > 36 && data.indices.length <= 576);
  assert.ok(data.indices.every(i=>Number.isInteger(i) && i>=0 && i<data.positions.length/3));
  const s=createPenthouse();
  const machine=s.room.boxes.find(b=>b.name==="espresso-machine");
  const island=s.room.boxes.find(b=>b.name==="bar");
  assert.ok(machine.min[1]<=island.max[1]+.01 && machine.max[1]>1.5);
  assert.ok(machine.min[0]>island.min[0] && machine.max[0]<island.max[0]);
  assert.ok(machine.min[2]>island.min[2] && machine.max[2]<island.max[2]);
});

test("carried props stay inside the room and a walking drop keeps bounded momentum", async () => {
  const { grab } = await import("../lib/penthouse/runtime.js");
  const state = createPenthouse();
  const camera = state.room.bodies.find(({id}) => id === "camera");
  state.held = camera.id;
  Object.assign(state.room.player, {x:0,z:-PENTHOUSE.halfDepth+PLAYER.radius,yaw:0});
  movePenthouse(state);
  assert.ok(camera.position[2]-camera.size[2]/2 >= -PENTHOUSE.halfDepth-1e-8);
  Object.assign(state.room.player,{x:.3,z:1.25,yaw:0});
  movePenthouse(state,{forward:1,run:true});
  const dropped = grab(state);
  assert.match(dropped.message,/Released/);
  assert.ok(camera.velocity[2] < 0 && camera.velocity[2] >= -1.25);
  const z = camera.position[2];
  movePenthouse(state);
  assert.ok(camera.position[2] < z);
});

test("foot speed builds over a stride, respects carried weight and stops on release",()=>{
  const pace = (load, run) => {
    const s=createPenthouse();
    s.held=load;
    const start=s.room.player.z;
    movePenthouse(s,{forward:1,run});
    const first=start-s.room.player.z;
    steps(s,12,{forward:1,run});
    const before=s.room.player.z;
    movePenthouse(s,{forward:1,run});
    const last=before-s.room.player.z;
    assert.ok(first>0 && first<last);
    const stop=s.room.player.z;
    steps(s,5);
    assert.equal(s.room.player.z,stop);
    assert.equal(s.moving,false);
    assert.equal(s.room.player.bob,0);
    return last;
  };
  assert.ok(pace("cup",false)<pace(null,false));
  assert.ok(pace(null,false)<pace(null,true));
});

for (const [name, run, carry] of [["walking",false,false],["jogging",true,false],["carrying the camera",false,true]]) {
  test(`reversing while ${name} re-ramps without a stale or slippery step`, async () => {
    const s = createPenthouse();
    const p = s.room.player;
    if (carry) {
      const { grab } = await import("../lib/penthouse/runtime.js");
      Object.assign(p, {x:4.98,z:5.95,yaw:Math.PI/2});
      assert.ok(grab(s).ok);
      assert.equal(s.held,"camera");
    }
    // A straight clear stretch inside Skyhouse, away from doors and furniture.
    Object.assign(p, {x:0,z:3.8,yaw:0});
    const advance = forward => {
      const z = p.z;
      movePenthouse(s,{forward,run});
      return p.z-z;
    };
    const launch = advance(1);
    steps(s,12,{forward:1,run});
    const steady = advance(1);
    const reverse = advance(-1); // no neutral tick between inputs
    assert.ok(steady < launch && launch < 0);
    assert.ok(reverse > 0 && reverse < -steady,
      `full forward ${steady.toFixed(4)} m, first reverse ${reverse.toFixed(4)} m`);
    assert.ok(Math.abs(reverse + launch) < 1e-8, "the reversal starts like the original first stride");
    let previous = reverse;
    for (let tick=0;tick<8;tick++) {
      const next = advance(-1);
      assert.ok(next >= previous-1e-8 && next <= -steady+1e-8);
      previous = next;
    }
    assert.ok(Math.abs(previous + steady) < 1e-8, "both directions reach the same cap");
    const stopped = [p.x,p.z];
    movePenthouse(s);
    assert.deepEqual([p.x,p.z],stopped,"release still stops on the next tick");
    assert.equal(s.moving,false);
    assert.equal(s.room.steps,24);
  });
}

test("turning the camera or adding a diagonal input does not reset or boost a steady stride", () => {
  const s = createPenthouse();
  const p = s.room.player;
  Object.assign(p,{x:-.8,z:3.8,yaw:0});
  const travel = input => {
    const {x,z} = p;
    movePenthouse(s,input);
    return Math.hypot(p.x-x,p.z-z);
  };
  steps(s,13,{forward:1});
  const straight = travel({forward:1});
  assert.ok(Math.abs(travel({forward:1,turn:.21,look:.13})-straight) < 1e-8);
  assert.ok(Math.abs(travel({forward:1,right:1})-straight) < 1e-8);
  assert.ok(Math.abs(travel({right:1})-straight) < 1e-8);
});

test("a walking foot nudges the lounge ball and a dropped journal across the floor", () => {
  for (const id of ["orb", "book"]) {
    const s = createPenthouse();
    const b = s.room.bodies.find(item => item.id === id);
    Object.assign(s.room.player, { x: -3.76, z: -2.35, yaw: 0 });
    b.position = [-3.25, b.size[1] / 2, -2.35];
    b.sleeping = true;
    for (let i = 0; i < 10; i++) movePenthouse(s, { right: 1 });
    assert.ok(b.position[0] > -3.21, id + " moves away from the advancing foot");
    assert.equal(b.position[1], b.size[1] / 2, id + " remains on the floor");
    assert.ok(Math.abs(b.position[2] + 2.35) < .01, id + " travels along the shove");
    assert.equal(b.sleeping, false);
  }
});

test("floor contacts transfer less speed to a heavier prop and never speed up retreat", () => {
  function speed(mass, forward) {
    const s = createPenthouse();
    const b = s.room.bodies.find(item => item.id === "camera");
    Object.assign(s.room.player, { x: 0, z: 6.4, yaw: 0 });
    b.position = [0, b.size[1] / 2, 6.1];
    b.mass = mass;
    b.sleeping = true;
    movePenthouse(s, { forward, run: true });
    return -b.velocity[2];
  }
  assert.ok(speed(.15, 1) > speed(.8, 1) && speed(.8, 1) > 0);
  assert.equal(Math.abs(speed(.15, 0)), 0);
  assert.equal(Math.abs(speed(.15, -1)), 0);
});

test("foot contacts cannot move a prop above the floor or shove a journal through the facade", () => {
  const s = createPenthouse();
  const b = s.room.bodies.find(item => item.id === "book");
  const nearWall = -PENTHOUSE.halfDepth + b.size[2] / 2;
  b.position = [0, .55, nearWall + .12];
  b.sleeping = true;
  Object.assign(s.room.player, { x: 0, z: nearWall + .40, yaw: 0 });
  movePenthouse(s, { forward: 1 });
  assert.deepEqual(b.position, [0, .55, nearWall + .12]);
  assert.ok(b.sleeping, "walking past a supported or airborne prop does not wake it");

  b.position[1] = b.size[1] / 2;
  for (let i = 0; i < 60; i++) {
    movePenthouse(s, { forward: 1, run: true });
    assert.ok(b.position[2] >= nearWall - 1e-9, "journal remains inside the facade");
    assert.equal(b.position[1], b.size[1] / 2, "journal cannot climb the wall");
  }
  assert.ok(b.position[2] < nearWall + .10, "the journal was physically nudged");
});

test("loose props slide along walls and furniture without climbing their sides",()=>{
  for(const id of ["book","camera","cup","key-fob","meal"]){
    for(const obstacle of ["partition-bed-door","sofa","wall-east"]){
      const s=createPenthouse();
      s.meal="free";
      const item=s.room.bodies.find(b=>b.id===id);
      const wall=s.room.boxes.find(b=>b.name===obstacle);
      const edge=wall.min[0]-item.size[0]/2;
      const z=(wall.min[2]+wall.max[2])/2;
      item.position=[edge-.01,.35,z];item.velocity=[1.2,0,.3];item.sleeping=false;
      steps(s,18);
      assert.ok(item.position[0]<=edge+1e-6,id+" entered "+obstacle);
      assert.ok(item.position[1]<.35);
      assert.ok(item.position[2]>z);
    }
  }
});

test("the interior finish maps are opaque, reproducible and shared by the upholstered furniture",async()=>{
  const {finishSurface}=await import("../lib/penthouse/surfaces.js");
  const {buildFurnishing}=await import("../lib/penthouse/furnishings.js");
  const THREE=await import("three");
  const finishes={};
  for(const kind of ["oak","rug","cloth","plaster"]){
    const {pixels,resolution}=finishSurface(kind);
    assert.deepEqual(pixels,finishSurface(kind).pixels);
    assert.equal(pixels.length,resolution**2*4);
    assert.ok(pixels.every((v,i)=>i%4!==3||v===255));
    assert.ok(new Set(pixels).size>32);
    finishes[kind]=new THREE.DataTexture(pixels,resolution,resolution);
  }
  finishes.linen=finishes.cloth;
  for(const kind of ["bed","couch"]){
    const group=buildFurnishing(THREE,kind,[1,1],1,finishes);
    assert.ok(group.children.some(o=>o.material.map===finishes.oak));
    assert.ok(group.children.some(o=>o.material.map===finishes.cloth&&o.geometry.type==="RoundedBoxGeometry"));
  }
});

test("permanent walls shade the floor without darkening an open threshold",async()=>{
  const {floorLight,finishSurface}=await import("../lib/penthouse/surfaces.js");
  const {walls}=createPenthouse();
  for(const door of DOORS){
    const threshold=floorLight(door.x,door.z,walls);
    const wall=floorLight(door.x,door.z+door.width*.7,walls);
    assert.ok(threshold.every((n,i)=>n>wall[i]&&Number.isFinite(n)));
  }
  for(const kind of ["marble","dawn","dusk"]){
    const {pixels}=finishSurface(kind);
    assert.deepEqual(pixels,finishSurface(kind).pixels);
    assert.ok(new Set(pixels).size>30);
  }
  assert.notDeepEqual(finishSurface("dawn").pixels,finishSurface("dusk").pixels);
});

test("Rain walk uses the real 60 Hz room, never moving Skyhouse or reissuing the can", async()=>{
  const {createRainBlock}=await import("../packages/avante-engine/src/rain-block.js");
  const {fixedRoomClock}=await import("../packages/avante-engine/src/room-session.js");
  const physics=await import("../packages/avante-engine/src/room.js");
  const home=createPenthouse(), before=structuredClone(home.room);
  const inputs={1:"tea",195:"yuzu",197:"collect",240:"collect",244:"inspect",249:"open",253:"open"};
  function play(dt){
    const clock=fixedRoomClock(), block=createRainBlock(physics), accepted=[];
    for(let t=0;clock.tick<300;t+=dt){
      clock.frame(t,tick=>{
        if(tick<300&&block.step({forward:Number(tick<210),action:inputs[tick]}).accepted)accepted.push(tick);
      });
    }
    assert.deepEqual(accepted,[195,240,244,249]);
    assert.deepEqual(block.state.can,{drink:"Yuzu soda",open:true});
    assert(Math.abs(block.room.player.z+3.86)<.001);
    return [block.room,block.state];
  }
  assert.deepEqual(play(8),play(87));
  assert.deepEqual(home.room,before);
});

test("the visible lift button is usable from a clear standing approach", () => {
  const state = createPenthouse();
  const cube = new BoxGeometry();
  const box = (parent, x, y, z, w, h, d) => {
    const mesh = new Mesh(cube);
    mesh.scale.set(w,h,d);
    mesh.position.set(x,y,z);
    parent.add(mesh);
    return mesh;
  };
  const { x, z } = buildLiftFront(new Group(), box, {}).position;
  for (const dx of [-.1, 0, .1]) for (const distance of [.35, .5, .75]) {
    const p = {x:x+dx, y:0, z:z-distance};
    const resolved = resolvePlayer({...p}, state.room.boxes);
    assert.ok(Math.hypot(resolved.x-p.x, resolved.z-p.z) < .001, "standing space obstructed");
    Object.assign(state.room.player, p, {yaw:Math.PI});
    assert.equal(nearestTarget(state)?.id, "elevator", JSON.stringify(p));
    assert.equal(interact(state).handoff, "street");
  }
  Object.assign(state.room.player, {x, z:z-3.2});
  assert.equal(interact(state,"elevator").ok, false);
});
