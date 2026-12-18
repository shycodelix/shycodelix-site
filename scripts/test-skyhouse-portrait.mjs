import test from "node:test";
import assert from "node:assert/strict";
import { Box3, Vector3 } from "three";
import { sculptPortrait } from "../lib/penthouse/portrait.js";

test("the sculpt keeps its original rig scale and draw-call budget with eye and ear detail",()=>{
  const head=sculptPortrait();
  const box=new Box3().setFromObject(head);
  const size=box.getSize(new Vector3());
  assert.ok(size.x>.16 && size.x<.22);
  assert.ok(size.y>.33 && size.y<.37);
  assert.equal(head.children.length,4);
  const eye=head.getObjectByName("Eye and iris");
  assert.ok(eye);
  const tint=eye.geometry.attributes.color;
  assert.ok(new Set(tint.array.slice(0,1791)).size>280);
  const count=head.children.reduce((sum,part)=>sum+part.geometry.index.count/3,0);
  assert.ok(count>75_000 && count<95_000);
  for(const part of head.children){
    assert.ok(part.geometry.attributes.normal.array.every(Number.isFinite));
    assert.equal(part.geometry.attributes.color.count,part.geometry.attributes.position.count);
  }
});

test("the chase mesh keeps the portrait silhouette and materials below 20k triangles",()=>{
  const full=sculptPortrait(), chase=sculptPortrait(true);
  const bounds=new Box3().setFromObject(full), reduced=new Box3().setFromObject(chase);
  for(const end of ["min","max"])assert.ok(bounds[end].distanceTo(reduced[end])<.012);
  assert.deepEqual(chase.children.map(p=>p.name),full.children.map(p=>p.name));
  assert.ok(chase.children.every(p=>p.geometry.attributes.normal.array.every(Number.isFinite)));
  assert.ok(chase.children.reduce((n,p)=>n+p.geometry.index.count/3,0)<20000);
});
