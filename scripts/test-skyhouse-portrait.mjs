import test from "node:test";
import assert from "node:assert/strict";
import { Box3, Vector3, Raycaster } from "three";
import {readFileSync} from "node:fs";
import {AVATAR} from "../lib/penthouse/layout.js";
import {mountAvatar} from "../lib/penthouse/avatar.js";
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

test("chase reduces the real skinned rig and portrait restores its full mesh without swapping bones",async()=>{
  const T=await import("three");
  // Provide browser loading APIs in Node. The GLB, weights and both
  // triangle buffers are real. No image decoding is needed for this check.
  globalThis.self=globalThis;
  globalThis.ProgressEvent??=Event;
  globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}});
  const glb=readFileSync(new URL("../public"+AVATAR.url,import.meta.url));
  const avatar=await mountAvatar(T,"data:model/gltf-binary;base64,"+glb.toString("base64"));
  try{
    const body=avatar.root.getObjectByName("char1"),rig=body.skeleton;
    const pose={x:0,y:0,z:0,yaw:0,velocity:[0,-2],pace:.8};
    const show=portraitView=>{
      avatar.update({...pose,moving:!portraitView,portraitView},1/60);
      avatar.root.updateMatrixWorld();
      let heads=0;
      avatar.root.traverseVisible(o=>{if(o.name==="Skyhouse portrait")heads++;});
      assert.equal(heads,1);
      assert.equal(body.skeleton,rig);
      const indices=body.geometry.index.array;
      const v=new Vector3();
      for(let i=0;i<indices.length;i+=71){
        body.getVertexPosition(indices[i],v).applyMatrix4(body.matrixWorld);
        assert.ok(v.toArray().every(Number.isFinite));
      }
      return indices;
    };
    const chase=show(false),full=show(true);
    assert.ok(chase.length<full.length*.6, "reduce body triangles by at least 40%");
    assert.ok(full.length>90000);
    assert.equal(show(false),chase);
    assert.equal(show(true),full);
  }finally{avatar.dispose();}
});


test("R478 retro avatar preserves silhouette and distinct original profile with fewer triangles",()=>{
  const sum=head=>head.children.reduce((n,p)=>n+p.geometry.index.count/3,0);
  const original=sculptPortrait(), retro=sculptPortrait(false,true), repeat=sculptPortrait(false,true), chase=sculptPortrait(true,true);
  try{
    assert.equal(retro.userData.profile,"retro");
    assert.equal(original.userData.profile,"original");
    assert.ok(sum(retro)<sum(original)*.4);
    assert.ok(sum(chase)<sum(retro));
    assert.deepEqual(retro.children.map(p=>p.name),original.children.map(p=>p.name));
    const originalBox=new Box3().setFromObject(original), retroBox=new Box3().setFromObject(retro);
    for(const end of ["min","max"])assert.ok(originalBox[end].distanceTo(retroBox[end])<.025);
    for(let i=0;i<retro.children.length;i++){
      const a=retro.children[i].geometry,b=repeat.children[i].geometry;
      assert.deepEqual(a.attributes.position.array,b.attributes.position.array);
      assert.ok(a.attributes.normal.array.every(Number.isFinite));
      assert.equal(a.attributes.color.count,a.attributes.position.count);
    }
    console.log("R478 head triangles",sum(original),sum(retro),sum(chase));
  }finally{for(const head of [original,retro,repeat,chase])for(const part of head.children){part.geometry.dispose();part.material.dispose();}}
});

test("R478 retro is carried through the real rig and reversible view and rest transitions",async()=>{
  const T=await import("three");
  globalThis.self=globalThis;
  globalThis.ProgressEvent??=Event;
  globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}});
  const glb=readFileSync(new URL("../public"+AVATAR.url,import.meta.url));
  const a=await mountAvatar(T,"data:model/gltf-binary;base64,"+glb.toString("base64"),AVATAR.height,{retro:true});
  try{
    const body=a.root.getObjectByName("char1"),rig=body.skeleton;
    const pose={x:1.5,y:.1,z:-2,yaw:.8,velocity:[0,-2],pace:.8};
    for(const state of [{moving:true},{moving:true,running:true},{moving:true,carrying:true},{sit:1},{lie:1},{portraitView:true},{moving:true}]){
      a.update({...pose,portraitView:false,moving:false,...state},1/60);
      a.root.updateMatrixWorld();
      assert.deepEqual(a.root.position.toArray(),[1.5,.1,-2]);
      assert.equal(body.skeleton,rig);
      const heads=[];a.root.traverseVisible(o=>{if(o.name==="Skyhouse portrait")heads.push(o);});
      assert.equal(heads.length,1);
      assert.equal(heads[0].userData.profile,"retro");
      for(const bone of rig.bones)assert.ok(bone.matrixWorld.elements.every(Number.isFinite));
    }
  }finally{a.dispose();}
});

test("R478 retro backing hides scalp across rear nape and crown in both LODs",()=>{
  for(const compact of [false,true]){
    const head=sculptPortrait(compact,true);head.updateMatrixWorld();
    try{
      const first=(origin,direction)=>new Raycaster(new Vector3(...origin),new Vector3(...direction)).intersectObject(head,true)[0]?.object.name;
      for(const y of [.075,.08,.09,.105,.13,.16,.19,.21,.223])for(const x of [-.04,-.02,-.001,.001,.02,.04]){
        const hit=first([x,y,-.3],[0,0,1]);
        if(hit!==undefined)assert.equal(hit,"Hair",`rear ${compact} x=${x} y=${y}`);
      }
      for(const z of [-.05,-.03,-.01,.01,.03])assert.equal(first([0,.35,z],[0,-1,0]),"Hair",`crown ${compact} z=${z}`);
    }finally{for(const part of head.children){part.geometry.dispose();part.material.dispose();}}
  }
});
