import test from "node:test";
import assert from "node:assert/strict";
import { Box3, Vector3, Raycaster } from "three";
import {readFileSync} from "node:fs";
import {AVATAR} from "../lib/penthouse/layout.js";
import {mountAvatar} from "../lib/penthouse/avatar.js";
import { sculptPortrait } from "../lib/penthouse/portrait.js";
import { sampleRenderedFrames } from "./lib/rendered-frames.mjs";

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

test("R482 real shoulder cut has a continuous surface in both art profiles and LODs",async()=>{
  const T=await import("three");
  globalThis.self=globalThis;
  globalThis.ProgressEvent??=Event;
  globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}});
  const glb=readFileSync(new URL("../public"+AVATAR.url,import.meta.url));
  const path="data:model/gltf-binary;base64,"+glb.toString("base64");
  const {GLTFLoader}=await import("three/addons/loaders/GLTFLoader.js");
  const source=(await new GLTFLoader().loadAsync(path)).scene;
  source.updateMatrixWorld(true);
  const original=source.getObjectByName("char1"),bind=[];
  const vertex=new Vector3();
  for(let i=0;i<original.geometry.attributes.position.count;i++){
    original.getVertexPosition(i,vertex).applyMatrix4(original.matrixWorld);
    bind.push([vertex.y,Math.hypot(vertex.x,vertex.z+.043),Math.abs(vertex.x)]);
  }
  const originalFaces=new Set();
  const sourceIndices=original.geometry.index.array;
  for(let i=0;i<sourceIndices.length;i+=3)originalFaces.add(sourceIndices.slice(i,i+3).join(","));
  for(const retro of [false,true]){
    const avatar=await mountAvatar(T,path,AVATAR.height,{retro});
    try{
      const body=avatar.root.getObjectByName("char1"),rig=body.skeleton;
      for(const portraitView of [false,true]){
        avatar.update({x:0,y:0,z:0,yaw:Math.PI,moving:false,velocity:[0,0],pace:1,portraitView},0);
        avatar.root.updateMatrixWorld(true);
        assert.equal(body.skeleton,rig);
        assert.deepEqual(rig.bones.map(b=>b.name),original.skeleton.bones.map(b=>b.name));
        for(const name of ["normal","uv","skinIndex","skinWeight"]){
          const actual=body.geometry.attributes[name], expected=original.geometry.attributes[name];
          assert.equal(actual.count,expected.count,name);
          assert.equal(actual.itemSize,expected.itemSize,name);
          for(let j=0;j<actual.count;j++)for(let k=0;k<actual.itemSize;k++){
            assert.equal(actual.getComponent(j,k),expected.getComponent(j,k),name);
          }
        }
        // Every referenced body vertex must stay below the upper shoulder
        // cut in the original bind pose, in either LOD. The higher head
        // cannot leak underneath the replacement portrait.
        const indices=body.geometry.index.array;
        for(const i of indices)assert.ok(bind[i][0]<1.525);
        if(portraitView){
          for(let i=0;i<indices.length;i+=3){
            const face=indices.slice(i,i+3);
            assert.ok(originalFaces.has(face.join(",")),"close triangle is from the licensed source mesh");
            const points=[...face].map(j=>bind[j]);
            if(Math.max(...points.map(point=>point[0]))>=1.495){
              assert.ok(Math.min(...points.map(point=>point[0]))<1.495 && Math.max(...points.map(point=>point[1]))>.08);
              assert.ok(Math.min(...points.map(point=>point[2]))>.06,"added shoulder face stays clear of the front neck");
            }
          }
        }
        const heads=[];
        avatar.root.traverseVisible(o=>{if(o.name==="Skyhouse portrait")heads.push(o);});
        assert.equal(heads.length,1);
        assert.equal(heads[0].userData.profile,retro?"retro":"original");
        assert.equal(heads[0].children.length,4);
        // The added shoulder triangles must never protrude through the visible
        // replacement neck. Probe the centre and both front-quarter angles;
        // a dark original body hit here was visible in the matched captures.
        for(const angle of [0,Math.PI/6,-Math.PI/6])for(const x of [-.015,0,.015])for(const y of [1.47,1.48,1.49,1.50]){
          const direction=new Vector3(-Math.sin(angle),0,-Math.cos(angle));
          const origin=new Vector3(.65*Math.sin(angle)+x*Math.cos(angle),y,.65*Math.cos(angle)-x*Math.sin(angle));
          const hit=new Raycaster(origin,direction).intersectObjects([body,heads[0]],true)[0];
          assert.equal(hit?.object.name,"Skin and collar",`front neck retro=${retro} portrait=${portraitView} angle=${angle} x=${x} y=${y}`);
        }
        console.log("R482 body triangles",retro,portraitView,indices.length/3);
        for(const [x,z] of [[-.1,-.06],[-.09,-.08],[.09,-.08],[-.08,-.1],[.08,-.1]]){
          const hit=new Raycaster(new Vector3(x,1.535,z),new Vector3(0,-1,0)).intersectObject(body)[0];
          assert.ok(hit?.point.y>1.46 && hit.point.y<1.535,
            `shoulder surface retro=${retro} portrait=${portraitView} x=${x} z=${z} hit=${hit?.point.y}`);
        }
      }
    }finally{avatar.dispose();}
  }
});

function fakeCanvas(){
  const canvas=new globalThis.EventTarget();
  canvas.dataset={};
  canvas.ownerDocument={hidden:false};
  canvas.isConnected=true;
  const root={isConnected:true,dataset:{ready:"ready",avatar:"ready",gait:"idle"}};
  canvas.closest=()=>root;
  return canvas;
}
function emit(canvas,serial,at,overrides={}){
  canvas.dispatchEvent(new CustomEvent("kanda-rendered-frame",{detail:{
    serial,at,mode:"third",pose:[0,0,0,0,0,0],calls:24,triangles:1234,
    source:{avatarVisible:true,dressingReady:true,contextLost:false,moving:false,running:false,rest:null},...overrides
  }}));
}
const opts={warmup:2,samples:3,deadline:100,mode:"third"};
test("R482 takes only consecutive real render events after warmup",async()=>{
  const c=fakeCanvas(),p=sampleRenderedFrames(c,opts);
  assert.equal(c.dataset.measureFrames,"true");
  const timestamps=[0,3,10,25,45,70];
  timestamps.forEach((at,i)=>emit(c,100+i,at));
  const result=await p;
  assert.deepEqual(result.intervals,[15,20,25]);assert.equal(result.frames,6);
  assert.equal(result.firstFrame,102);assert.equal(result.lastFrame,105);
  assert.equal(c.dataset.measureFrames,undefined);
});
test("R482 rejects a render counter reset, skip or duplicate",async()=>{
  for(const next of [10,8,12]){
    const c=fakeCanvas(),p=sampleRenderedFrames(c,opts);
    const checked=assert.rejects(p,/non-consecutive/);
    emit(c,10,10);emit(c,next,20);await checked;
    assert.equal(c.dataset.measureFrames,undefined);
  }
});
test("R482 rejects stationary pose changes and hidden drawing",async()=>{
  for(const change of ["pose","hidden","mode"]){
    const c=fakeCanvas(),p=sampleRenderedFrames(c,{...opts,warmup:0});
    const checked=assert.rejects(p,/pose|inactive|mode/);
    emit(c,1,1);if(change==="hidden")c.ownerDocument.hidden=true;
    emit(c,2,2,change==="pose"?{pose:[1,0,0,0,0,0]}:change==="mode"?{mode:"portrait"}:{});
    await checked;assert.equal(c.dataset.measureFrames,undefined);
  }
});
test("R482 without real draws fails with a bounded deadline",async()=>{
  const c=fakeCanvas(),p=sampleRenderedFrames(c,{...opts,deadline:15});
  await assert.rejects(p,/deadline.*0\/6/);assert.equal(c.dataset.measureFrames,undefined);
});

test("R482 reports a transient HUD mismatch without losing authoritative stationary draws",async()=>{
  const c=fakeCanvas(),p=sampleRenderedFrames(c,opts),root=c.closest();
  const timestamps=[0,3,10,25,45,70];
  for(let i=0;i<timestamps.length;i++){
    root.dataset.gait=i===3?"walk":"idle";
    emit(c,100+i,timestamps[i]);
  }
  const result=await p;
  assert.deepEqual(result.intervals,[15,20,25]);
  assert.equal(result.hudMismatchCount,1);
  assert.equal(result.firstHudMismatch.serial,103);
  assert.equal(result.firstHudMismatch.gait,"walk");
  assert.equal(result.hudBefore.gait,"idle");assert.equal(result.hudAfter.gait,"idle");
  assert.equal(c.dataset.measureFrames,undefined);
});
test("R482 rejects each invalid engine-state field even with a ready idle HUD",async()=>{
  const valid={avatarVisible:true,dressingReady:true,contextLost:false,moving:false,running:false,rest:null};
  for(const [key,value] of [["avatarVisible",false],["dressingReady",false],["contextLost",true],
    ["moving",true],["running",true],["rest","bed"]]){
    const c=fakeCanvas(),p=sampleRenderedFrames(c,opts);
    const checked=assert.rejects(p,error=>{
      assert.match(error.message,/inactive game while measuring/);
      assert.ok(error.message.includes(JSON.stringify(key)+":"+JSON.stringify(value)));
      return true;
    });
    emit(c,100,1,{source:{...valid,[key]:value}});
    await checked;assert.equal(c.dataset.measureFrames,undefined);
  }
});
test("R482 requires an exact ready idle connected HUD at start",async()=>{
  for(const key of ["ready","avatar","gait"]){
    const c=fakeCanvas();c.closest().dataset[key]="loading";
    await assert.rejects(sampleRenderedFrames(c,opts),/inactive HUD at sample start/);
  }
  const c=fakeCanvas();c.isConnected=false;
  await assert.rejects(sampleRenderedFrames(c,opts),/inactive HUD at sample start/);
});
test("R482 rejects a detached canvas during otherwise valid draws",async()=>{
  const c=fakeCanvas(),p=sampleRenderedFrames(c,opts);
  const checked=assert.rejects(p,/connected":false/);
  emit(c,100,1);c.isConnected=false;emit(c,101,2);
  await checked;assert.equal(c.dataset.measureFrames,undefined);
});
