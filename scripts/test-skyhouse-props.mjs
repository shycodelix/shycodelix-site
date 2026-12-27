import test from "node:test";
import assert from "node:assert/strict";
import { mountInteriors, mountPrep } from "../lib/penthouse/prep.js";
import * as THREE from "three";
import { Box3, Vector3 } from "three";
import { groundAt, resolvePlayer } from "../packages/avante-engine/src/room.js";
import { PORTABLES, PROPS } from "../lib/penthouse/layout.js";
import { buildFurnishing } from "../lib/penthouse/furnishings.js";
import { loungeSurface } from "../lib/penthouse/surfaces.js";
import { createPenthouse, currentRoom, interact, grab, handAction, movePenthouse } from "../lib/penthouse/runtime.js";

const props = [
  ["camera", "compact camera", { x: 5.93, z: 5.49 }, "studio-desk"],
  ["key-fob", "valet key", { x: -7.48, z: 5.59 }, "threshold-table"],
];

test("the new props start on real surfaces and can be carried and dropped", () => {
  for (const [id, label, pickup, fixture] of props) {
    const s = createPenthouse();
    const body = s.room.bodies.find(b => b.id === id);
    assert.ok(body, id + " is registered in physics");
    const [x,y,z] = body.position;
    const support = s.room.boxes.find(b => b.name === fixture);
    assert.ok(support);
    assert.ok(x > support.min[0] && x < support.max[0] && z > support.min[2] && z < support.max[2]);
    assert.ok(Math.abs(groundAt(s.room.boxes, x, z) + body.size[1]/2 - y) < 1e-7);
    assert.deepEqual(resolvePlayer({...pickup,y:0},s.room.boxes),{...pickup,y:0});
    Object.assign(s.room.player, pickup);
    assert.equal(handAction(s)?.label, "Grab " + label);
    assert.equal(grab(s).message, "Carrying " + label);
    Object.assign(s.room.player, {x:.41,z:4.65,yaw:0});
    movePenthouse(s,{});
    assert.equal(s.held, id);
    assert.equal(handAction(s)?.label, "Drop " + label);
    assert.equal(grab(s).ok,true);
    for (let i=0;i<120;i++) movePenthouse(s,{});
    assert.equal(body.position[1], body.size[1]/2);
    assert.equal(s.held, null);
    assert.equal(body.sleeping, true);
  }
});

test("the authored prop geometry fits the physics body and small screen budget", async () => {
  const { buildDetailProp } = await import("../lib/penthouse/detail-props.js");
  for (const [id] of props) {
    const spec=PORTABLES.find(p=>p.id===id);
    const mesh=buildDetailProp(id);
    const bounds=new Box3().setFromObject(mesh);
    const dimensions=bounds.getSize(new Vector3()).toArray();
    const half=spec.size.map(n=>n/2);
    assert.ok(Math.abs(bounds.min.y+half[1]) < .002, "does not sink into or float above its support");
    assert.ok(dimensions.every((length,axis)=>length > spec.size[axis]*.49));
    assert.ok(bounds.min.toArray().every((min,axis)=>min>=-half[axis]-.001));
    assert.ok(bounds.max.toArray().every((max,axis)=>max<=half[axis]+.001));
    let triangles=0,draws=0;
    mesh.traverse(({geometry})=>{
      if(!geometry)return;
      const p=geometry.getAttribute("position");
      assert.ok(p.array.every(Number.isFinite));
      triangles+=(geometry.index?.count??p.count)/3;
      draws++;
    });
    assert.ok(draws<=18 && triangles<=2200, `${id}: ${draws} draws and ${triangles} triangles`);
  }
});


test("original lounge finish maps are deterministic, bounded and describe different properties", () => {
  for (const kind of ["satin-stone", "oiled-walnut"]) {
    const material = loungeSurface(kind);
    const { resolution, albedo, normal, roughness } = material;
    assert.deepEqual(loungeSurface(kind), material);
    assert.ok(resolution <= 128);
    for (const map of [albedo, normal, roughness]) {
      assert.equal(map.length, resolution ** 2 * 4);
      assert.ok(map.every((v, i) => i % 4 !== 3 || v === 255), "all map texels opaque");
    }
    assert.ok(new Set(albedo).size > 24, "material has usable tonal contrast");
    assert.ok(roughness.some((v, i) => i % 4 === 1 && v !== roughness[1]), "roughness varies across the finish");
    for (let i = 0; i < normal.length; i += 4) {
      assert.ok(normal[i + 2] >= 240, "normal map faces outward and has only subtle relief");
    }
    assert.notDeepEqual(albedo, normal);
    assert.notDeepEqual(albedo, roughness);
  }
  assert.notDeepEqual(loungeSurface("satin-stone").albedo, loungeSurface("oiled-walnut").albedo);
});

test("lounge hero props have dimensional edges, independent finishes and still fit existing colliders", () => {
  const finish = {
    map: new THREE.Texture(), normalMap: new THREE.Texture(), roughnessMap: new THREE.Texture(),
  };
  for (const [id, key] of [["coffee-table", "satinStone"], ["receiver-cabinet", "walnutVeneer"]]) {
    const prop = PROPS.find(item => item.id === id);
    const [w, d, h] = prop.size;
    const group = buildFurnishing(THREE, id, [w, d], h, { [key]: finish });
    const bounds = new THREE.Box3().setFromObject(group);
    assert.ok(Math.abs(bounds.min.y) < .001, id + " has floor contact");
    assert.ok(bounds.max.y <= h + .001 && bounds.max.y >= h - .02, id + " reaches the original support surface");
    assert.ok(Math.abs(bounds.min.x) <= w / 2 + .001 && bounds.max.x <= w / 2 + .001);
    assert.ok(Math.abs(bounds.min.z) <= d / 2 + .001 && bounds.max.z <= d / 2 + .001);
    assert.ok(group.children.some(mesh =>
      mesh.geometry.type === "RoundedBoxGeometry" &&
      mesh.material.map === finish.map && mesh.material.normalMap === finish.normalMap &&
      mesh.material.roughnessMap === finish.roughnessMap), id + " is rounded and has all three finish maps");
  }
});

test("the tall lounge plant has detailed foliage within the original prop and rendering budgets", () => {
  const prop = PROPS.find(({id}) => id === "lounge-plant");
  const [width, depth, height] = prop.size;
  const plant = buildFurnishing(THREE, prop.kind, [width, depth], height);
  const foliage = plant.children.filter(mesh => mesh.material.vertexColors);
  assert.equal(foliage.length, 1, "leaf blades and branches are one opaque batch");
  assert.equal(foliage[0].material.transparent, false);
  const geometry = foliage[0].geometry;
  const points = geometry.getAttribute("position");
  const colors = geometry.getAttribute("color");
  assert.equal(colors.count, points.count);
  assert.ok(points.array.every(Number.isFinite));
  assert.ok(geometry.getAttribute("normal").array.every(Number.isFinite));
  assert.ok(new Set(colors.array).size > 20, "articulated veins and tint variation");
  const bounds = new Box3().setFromObject(plant);
  assert.ok(Math.abs(bounds.min.y) < .002 && bounds.max.y <= height + .002);
  assert.ok(bounds.max.y >= height * .94);
  assert.ok(-bounds.min.x <= width / 2 && bounds.max.x <= width / 2);
  assert.ok(-bounds.min.z <= depth / 2 && bounds.max.z <= depth / 2);
  const triangles = plant.children.reduce((n, mesh) => n + mesh.geometry.index.count / 3, 0);
  assert.ok(plant.children.length <= 4 && triangles < 1300, `${plant.children.length} parts, ${triangles} triangles`);

  for (const id of ["entry-plant", "studio-plant"]) {
    const small = PROPS.find(p => p.id === id);
    const [w,d,h] = small.size;
    assert.ok(buildFurnishing(THREE, small.kind, [w,d], h).children.every(mesh => !mesh.material.vertexColors), id);
  }
});

test("kitchen finish is optional, skips rebaking and releases late loads exactly once", () => {
  for (const order of ["ready", "late", "missing"]) {
    const scene = new THREE.Scene(), dynamic = new Set(), original = new THREE.Group();
    scene.add(original);
    let finish, fail;
    const dispose = mountPrep(scene, dynamic, {load(url, ok, progress, error) {
      assert.equal(url, "/assets/skyhouse/prep.glb");
      finish = ok;
      fail = error;
    }});
    const events = [];
    if (order === "missing") fail();
    else {
      const root = new THREE.Group();
      const texture = new THREE.Texture({close: () => events.push("bitmap")});
      const material = new THREE.MeshStandardMaterial({metalnessMap: texture, roughnessMap: texture});
      const geometry = new THREE.BoxGeometry();
      root.add(new THREE.Mesh(geometry, material));
      for (const [name, resource] of Object.entries({texture, material, geometry}))
        resource.addEventListener("dispose", () => events.push(name));
      if (order === "late") dispose();
      finish({scene: root});
      assert.equal(dynamic.has(root), order === "ready");
      assert.equal(root.parent, order === "ready" ? scene : null);
    }
    dispose();
    dispose();
    assert.deepEqual(scene.children, [original]);
    assert.equal(dynamic.size, 0);
    assert.deepEqual(events.sort(), order === "missing" ? [] : ["bitmap","geometry","material","texture"]);
  }
});

function interiorFixture(start = "entry") {
  const state = createPenthouse(start);
  const scene = new THREE.Scene(), dynamic = new Set(), bed = new THREE.Group();
  const requests = [], started = [], models = new Map();
  let peak = 0;
  const sets = mountInteriors(scene,dynamic,state.doors,bed,{load(url,ok,progress,error){
    const name = url.split("/").pop().split(".")[0];
    requests.push({name,ok,error});
    started.push(name);
    peak = Math.max(peak,requests.length);
    assert.ok(peak <= 2);
  }});
  return {
    state, scene, dynamic, bed, requests, started, models, sets,
    peak: () => peak,
    update: (camera=state.room.player) => sets.update(camera,currentRoom(state)),
    finish(name=requests[0].name, missing=false) {
      const index=requests.findIndex(r=>r.name===name);
      assert.ok(index>=0,name+" must be pending");
      const {ok,error}=requests.splice(index,1)[0];
      if(missing) return error();
      const root = new THREE.Group();
      models.set(name,root);
      ok({scene:root});
      return root;
    },
    drain() { while(requests.length) this.finish(); },
  };
}

test("idle foyer drains just three public models through the two slots", () => {
  const f=interiorFixture();
  assert.equal(f.update(),true);
  f.drain();
  assert.deepEqual(f.started,["entry","kitchen","lounge"]);
  assert.equal(f.peak(),2);
  f.update();
  assert.equal(f.requests.length,0);
  f.sets.dispose();
});

test("idle foyer streams only public rooms even if the camera is in a sealed private room", () => {
  const f=interiorFixture();
  assert.equal(f.update({x:3.8,z:4.1}),false);
  f.drain();
  assert.deepEqual(f.started,["entry","kitchen","lounge"]);
  assert.equal(f.peak(),2);
  assert.equal(f.models.get("entry").visible,false);
  assert.equal(f.update(),true);
  assert.equal(f.models.get("entry").visible,true);
  assert.deepEqual(f.started,["entry","kitchen","lounge"]);
  f.sets.dispose();
});

test("actual private door intent gets the next free slot and late success respects the closed door", () => {
  const f=interiorFixture(), s=f.state;
  f.update();
  Object.assign(s.room.player,{x:1,z:3.8});
  assert.ok(interact(s,"studio-door").ok);
  const door=s.doors.find(d=>d.room==="studio");
  assert.equal(door.angle,0,"intent precedes hinge movement");
  f.update();
  assert.deepEqual(f.started,["entry","kitchen"]);
  f.finish("entry");
  assert.deepEqual(f.started,["entry","kitchen","studio"]);
  assert.ok(interact(s,"studio-door").ok);
  f.update();
  assert.equal(f.finish("studio").visible,false,"late success must not expose closed room");
  f.drain();
  assert.deepEqual(f.started,["entry","kitchen","studio","lounge"]);
  assert.ok(interact(s,"studio-door").ok);
  f.update();
  assert.equal(f.requests.length,0,"no repeat after loaded");
  f.sets.dispose();
});

test("room sets preserve the playable bed on failure and do not request it again", () => {
  for (const missing of [false,true]) {
    const f=interiorFixture(), s=f.state, original=JSON.stringify(s.room.boxes);
    Object.assign(s.room.player,{x:5,z:-6});
    f.update();
    assert.equal(f.started[0],"bedroom");
    assert.equal(f.bed.visible,true,"fallback persists before arrival");
    f.finish("bedroom",missing);
    f.drain();
    assert.equal(f.bed.visible,missing);
    assert.ok(!f.models.has("bath") && !f.models.has("studio"));
    if(!missing)assert.equal(f.models.get("bedroom").visible,true);
    Object.assign(s.room.player,{x:1,z:-4.8});
    f.update();
    assert.equal((f.models.get("bedroom")||f.bed).visible,false);
    s.doors.find(d=>d.room==="bedroom").angle=.28;
    f.update();
    assert.equal((f.models.get("bedroom")||f.bed).visible,true);
    assert.equal(f.started.filter(name=>name==="bedroom").length,1);
    f.sets.dispose();
    assert.equal(f.scene.children.length,0);
    assert.equal(f.dynamic.size,0);
    assert.equal(JSON.stringify(s.room.boxes),original);
  }
});

test("disposal releases pending arrivals without attaching or advancing the queue", () => {
  const scene=new THREE.Scene(), dynamic=new Set(), pending=[];
  const sets=mountInteriors(scene,dynamic,[],new THREE.Group(),{load(url,ok){pending.push(ok);}});
  sets.update({x:0,z:6},"entry");
  sets.dispose();
  let releases=0;
  for(const ok of pending){
    const mesh=new THREE.Mesh();
    mesh.material.addEventListener("dispose",()=>releases++);
    ok({scene:mesh});
  }
  assert.equal(releases,2);
  assert.equal(dynamic.size,0);
  assert.equal(scene.children.length,0);
});

test("a direct sealed Studio launch streams Studio alone even with an offset camera", () => {
  const f=interiorFixture("studio"), s=f.state;
  assert.equal(f.update({x:1.9,z:4.1}),true);
  assert.deepEqual(f.started,["studio"]);
  f.finish();
  assert.equal(f.update(),false);
  assert.equal(f.requests.length,0);
  Object.assign(s.room.player,{x:3,z:3.8});
  assert.ok(interact(s,"studio-door").ok);
  const door=s.doors.find(d=>d.room==="studio");
  assert.equal(door.angle,0);
  assert.equal(f.update(),false,"visibility waits for actual hinge motion");
  assert.equal(f.requests.length,2);
  f.drain();
  assert.deepEqual(f.started,["studio","entry","kitchen","lounge"]);
  assert.equal(f.models.get("entry").visible,false);
  movePenthouse(s,{});
  assert.ok(door.angle>0);
  assert.equal(f.update(),true);
  assert.equal(f.models.get("entry").visible,true);
  f.sets.dispose();
  assert.equal(f.scene.children.length,0);
});

test("a failed sealed Studio does not retry or strand the public queue after opening", () => {
  const f=interiorFixture("studio"), s=f.state;
  assert.equal(f.update(),false);
  assert.deepEqual(f.started,["studio"]);
  f.finish("studio",true);
  f.update();
  assert.equal(f.requests.length,0);
  Object.assign(s.room.player,{x:3,z:3.8});
  assert.ok(interact(s,"studio-door").ok);
  f.update();
  f.drain();
  assert.deepEqual(f.started,["studio","entry","kitchen","lounge"]);
  f.sets.dispose();
});

test("bath is deferred until its real door opens", () => {
  const f=interiorFixture(), s=f.state;
  f.update();
  f.drain();
  Object.assign(s.room.player,{x:1,z:-.45});
  assert.ok(interact(s,"bath-door").ok);
  f.update();
  assert.deepEqual(f.requests.map(r=>r.name),["bath"]);
  f.finish();
  assert.equal(f.started.filter(n=>n==="bath").length,1);
  f.sets.dispose();
});
