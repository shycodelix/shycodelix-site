import test from "node:test";
import assert from "node:assert/strict";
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
