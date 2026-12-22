import test from "node:test";
import assert from "node:assert/strict";
import { mountInteriors, mountPrep } from "../lib/penthouse/prep.js";
import * as THREE from "three";
import { Box3, Vector3 } from "three";
import { groundAt, resolvePlayer } from "../packages/avante-engine/src/room.js";
import { PORTABLES, PROPS } from "../lib/penthouse/layout.js";
import { buildFurnishing } from "../lib/penthouse/furnishings.js";
import { loungeSurface } from "../lib/penthouse/surfaces.js";
import { createPenthouse, grab, handAction, movePenthouse } from "../lib/penthouse/runtime.js";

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

test("room sets preserve the playable bed on failure, respect doors and release late arrivals", () => {
  for (const missing of [false,true]) {
    const {doors,room} = createPenthouse();
    const scene = new THREE.Scene(), bed = new THREE.Group(), dynamic = new Set();
    const requests = [], models = new Map(), original = JSON.stringify(room.boxes);
    const sets = mountInteriors(scene,dynamic,doors,bed,{load(url,ok,progress,error){
      requests.push({url,ok,error});
      assert.ok(requests.length<=2);
    }});
    sets.update({x:0,z:6});
    let arrivals=0;
    while(requests.length){
      const {url,ok,error}=requests.shift();
      const name=url.split("/").pop().split(".")[0];
      arrivals++;
      if(missing && name==="bedroom")error();
      else {
        const root=new THREE.Group();
        models.set(name,root);
        ok({scene:root});
      }
    }
    assert.equal(arrivals,6);
    sets.update({x:5,z:-6});
    assert.equal(bed.visible,missing);
    assert.equal(models.get("bath").visible,false);
    assert.equal(models.get("studio").visible,false);
    if(!missing)assert.equal(models.get("bedroom").visible,true);
    sets.update({x:1,z:-4.8});
    assert.equal((models.get("bedroom")||bed).visible,false);
    doors.find(d=>d.room==="bedroom").angle=.28;
    sets.update({x:1,z:-4.8});
    assert.equal((models.get("bedroom")||bed).visible,true);
    sets.dispose();
    assert.equal(scene.children.length,0);
    assert.equal(dynamic.size,0);
    assert.equal(JSON.stringify(room.boxes),original);
  }
  const scene=new THREE.Scene(), dynamic=new Set(), pending=[];
  const sets=mountInteriors(scene,dynamic,[],new THREE.Group(),{load(url,ok){pending.push(ok);}});
  sets.update({x:0,z:6});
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

test("a Studio PC launch only streams its visible room until the door moves", () => {
  const {doors} = createPenthouse();
  const requests = [], scene = new THREE.Scene(), models = new Map();
  const interiors = mountInteriors(scene,new Set(),doors,new THREE.Group(),{
    load(url,ok){requests.push({url,ok});},
  });
  const camera = {x:3.8,z:4.1};
  const finish = () => {
    const {url,ok}=requests.shift();
    const root = new THREE.Group();
    models.set(url.split("/").pop(),root);
    ok({scene:root});
  };
  assert.equal(interiors.update(camera),false);
  assert.deepEqual(requests.map(r=>r.url),["/assets/skyhouse/studio.glb"]);
  finish();
  interiors.update(camera);
  assert.equal(requests.length,0);
  doors.find(d=>d.room==="studio").angle=.01;
  assert.equal(interiors.update(camera),true);
  assert.equal(requests.length,2);
  while(requests.length)finish();
  assert.equal(models.size,6);
  doors.find(d=>d.room==="studio").angle=0;
  interiors.update(camera);
  assert.equal(models.get("entry.glb").visible,false);
  interiors.update({x:1,z:3.8});
  assert.equal(models.get("entry.glb").visible,true);
  assert.equal(requests.length,0);
  interiors.dispose();
  assert.equal(scene.children.length,0);
});
