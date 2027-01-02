import test from "node:test";
import assert from "node:assert/strict";
import { Box3, Vector3, Raycaster } from "three";
import {readFileSync} from "node:fs";
import {AVATAR} from "../lib/penthouse/layout.js";
import {avatarStyle, mountAvatar} from "../lib/penthouse/avatar.js";
import { sculptPortrait } from "../lib/penthouse/portrait.js";
import { sampleRenderedFrames, holdForCapture } from "./lib/rendered-frames.mjs";

test("the sculpt keeps its original rig scale and draw-call budget with eye and ear detail",()=>{
  const head=sculptPortrait();
  const box=new Box3().setFromObject(head);
  const size=box.getSize(new Vector3());
  assert.ok(size.x>.16 && size.x<.22);
  assert.ok(size.y>.23 && size.y<.26,"chin to crown; the neck belongs to the shirt side");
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
  const {necklineAt,shirtPoint}=await import("../lib/penthouse/collar.js");
  const source=(await new GLTFLoader().loadAsync(path)).scene;
  source.updateMatrixWorld(true);
  const original=source.getObjectByName("char1"),bind=[];
  const vertex=new Vector3();
  for(let i=0;i<original.geometry.attributes.position.count;i++){
    original.getVertexPosition(i,vertex).applyMatrix4(original.matrixWorld);
    bind.push([vertex.y,Math.hypot(vertex.x,vertex.z+.043),Math.abs(vertex.x),Math.atan2(vertex.x,vertex.z+.038),Math.hypot(vertex.x,vertex.z+.038)*1000]);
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
            // Each face touches the shirt: below the neckline, or on the
            // shoulder crest just outside it. Pure neck and head faces are gone.
            assert.ok(points.some(([y,,,turn,radius])=>y*1000<necklineAt(turn)+2||y*1000<necklineAt(turn)+10&&radius>shirtPoint(turn,0)[0]),"face belongs to the shirt");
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
          const neck=avatar.root.getObjectByName("Neck, collar and chain");
          const hit=new Raycaster(origin,direction).intersectObjects([body,neck,heads[0]],true)[0];
          assert.ok(hit&&hit.object!==body,`front neck retro=${retro} portrait=${portraitView} angle=${angle} x=${x} y=${y}`);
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

test("R482 the collar table is the licensed shirt, measured again",async()=>{
  const {restBody,shirtProfile}=await import("./lib/neckline.mjs");
  const {REACH,shirtPoint}=await import("../lib/penthouse/collar.js");
  const mesh=await restBody();
  for(let d=0;d<360;d+=15)shirtProfile(mesh,d).forEach(([r,y],i)=>{
    const [tr,ty]=shirtPoint(d*Math.PI/180,REACH[i]);
    assert.ok(Math.hypot(tr-r,ty-y)<1.5,`${d} degrees, ${REACH[i]} mm down`);
  });
});

test("R482 the band closes the neck on every side, at rest and in motion",async()=>{
  const T=await import("three");
  const {avatarSource}=await import("./lib/neckline.mjs");
  const avatar=await mountAvatar(T,avatarSource(),AVATAR.height);
  try{
    const body=avatar.root.getObjectByName("char1"),band=avatar.root.getObjectByName("Neck, collar and chain");
    assert.ok(band?.isSkinnedMesh,"the collar moves with the shirt");
    assert.equal(band.skeleton,body.skeleton);
    const base={x:0,y:0,z:0,yaw:Math.PI,velocity:[0,2],pace:1};
    const pose=(state,steps=1)=>{for(let i=0;i<steps;i++)avatar.update({...base,moving:false,portraitView:false,...state},1/30);avatar.root.updateMatrixWorld(true);body.skeleton.update();for(const o of [body,band])o.boundingSphere=o.boundingBox=null;};
    const ray=new Raycaster(),p=new Vector3(),neck=new Vector3(),near=new Vector3();
    const check=(name,limit)=>{
      // Row 2 of each 9-point column is the rib on the cloth: the cloth may not
      // cover it. Row 6 is inside the rim: the neck has to be right behind it.
      const head=avatar.root.getObjectByName("Skyhouse portrait");
      let gap=0,sunk=0;
      for(let i=0;i<96;i+=4){
        band.getVertexPosition(i*9+2,p).applyMatrix4(band.matrixWorld);
        neck.set(0,0,0);for(let j=0;j<96;j+=8)neck.add(band.getVertexPosition(j*9+8,near).applyMatrix4(band.matrixWorld));neck.multiplyScalar(1/12);
        const out=p.clone().sub(neck).normalize();
        ray.set(p.clone().addScaledVector(out,.12),out.clone().negate());ray.far=.3;
        const hits=ray.intersectObjects([body,band,head],true);
        const cloth=hits.find(h=>h.object===body),knit=hits.find(h=>h.object===band);
        assert.ok(knit,`${name}: band is missing at column ${i}`);
        if(cloth&&cloth.distance<knit.distance)sunk=Math.max(sunk,knit.distance-cloth.distance);
        band.getVertexPosition(i*9+6,p).applyMatrix4(band.matrixWorld);
        ray.set(p,neck.clone().setY(p.y).sub(p).normalize());
        gap=Math.max(gap,ray.intersectObjects([head,band],true).find(h=>h.object!==band||h.face.a>=96*9)?.distance??1);
      }
      assert.ok(sunk<limit,`${name}: cloth covers the band by ${sunk}`);
      assert.ok(gap<.03,`${name}: the neck is ${gap} away from the rim`);
      // Seen from above and outside, every part of the rib is the outermost layer.
      const bare=[];
      for(let i=0;i<96;i++)for(const [row,next] of [[1,2],[2,3],[3,4],[4,5]]){
        band.getVertexPosition(i*9+row,p);band.getVertexPosition(i*9+next,near);
        p.add(near).multiplyScalar(.5).applyMatrix4(band.matrixWorld);
        const away=p.clone().sub(neck).setY(0).normalize().setY(.9).normalize();
        ray.set(p.clone().addScaledVector(away,.06),away.negate());
        const hit=ray.intersectObjects([body,band],true)[0];
        if(hit?.object!==band&&hit?.distance<.0595)bare.push(`${i}/${row}:${((.06-hit.distance)*1000).toFixed(1)}`);
      }
      assert.ok(bare.length<=(limit>.003?4:0),`${name}: shirt over the rib at ${bare.join(" ")}`);
      // The top ring of the neck stays inside the jaw.
      let open=0;
      for(let i=0;i<40;i+=4){
        band.getVertexPosition(96*9+i*15+14,p).applyMatrix4(band.matrixWorld);
        near.copy(p).applyMatrix4(head.matrixWorld.clone().invert());
        open=Math.max(open,Math.abs(near.y-59));
      }
      assert.ok(open<4,`${name}: the neck leaves the head by ${open} mm`);
      return [name,Math.round(sunk*1e4)/10,Math.round(gap*1e3)];
    };
    const seen=[];
    for(const portraitView of [false,true]){
      pose({portraitView});seen.push(check(`rest portrait=${portraitView}`,.0025));
    }
    for(const running of [false,true])for(let i=0;i<6;i++){pose({moving:true,running},4);seen.push(check(`${running?"run":"walk"} ${i}`,.006));}
    pose({sit:1},12);seen.push(check("sit",.006));
    console.log("R482 band: cloth over band mm, rim to neck mm",JSON.stringify(seen));
  }finally{avatar.dispose();}
});

test("R482 no torn shirt edge or open hole shows around the neck",async()=>{
  const T=await import("three");
  const {avatarSource}=await import("./lib/neckline.mjs");
  const avatar=await mountAvatar(T,avatarSource(),AVATAR.height);
  try{
    const body=avatar.root.getObjectByName("char1");
    avatar.update({x:0,y:0,z:0,yaw:Math.PI,moving:false,velocity:[0,0],pace:1,portraitView:true},0);
    avatar.root.updateMatrixWorld(true);body.skeleton.update();
    // Open edges of the close shirt mesh near the neck are the cut. Welded by
    // position, because the source splits vertices along its texture seams.
    const at=new Map(),edges=new Map(),v=new Vector3();
    const key=i=>{body.getVertexPosition(i,v).applyMatrix4(body.matrixWorld);const k=v.toArray().map(n=>Math.round(n*2e4)).join();at.set(k,v.clone());return k;};
    const full=body.geometry.index.array;
    const name=new Map();for(const i of new Set(full))name.set(i,key(i));
    for(let i=0;i<full.length;i+=3)for(const [a,b] of [[0,1],[1,2],[2,0]]){
      const e=[name.get(full[i+a]),name.get(full[i+b])].sort().join("|");edges.set(e,(edges.get(e)??0)+1);
    }
    const cut=new Set();for(const [e,n] of edges)if(n===1)for(const k of e.split("|")){const q=at.get(k);if(q.y>1.38&&Math.hypot(q.x,q.z+.038)<.16)cut.add(q);}
    assert.ok(cut.size>40,`found the cut (${cut.size})`);
    let shown=0;const ray=new Raycaster(),parts=[body,avatar.root.getObjectByName("Neck, collar and chain"),avatar.root.getObjectByName("Skyhouse portrait")].filter(Boolean);
    for(const q of cut)for(const [height,far] of [[.12,.9],[.45,.9]])for(let k=-1;k<=1;k++){
      const turn=Math.atan2(q.x,q.z+.038)+k*.5,eye=new Vector3(Math.sin(turn)*far,q.y+height,Math.cos(turn)*far-.038);
      const direction=q.clone().sub(eye),reach=direction.length();ray.set(eye,direction.normalize());ray.far=reach+.01;
      const hit=ray.intersectObjects(parts,true)[0];
      if(!hit||hit.distance>reach-.0008)shown++;
    }
    console.log("R482 cut points",cut.size,"visible sightings",shown);
    assert.equal(shown,0,"the cut edge stays under the band");
  }finally{avatar.dispose();}
});

test("R482 the default chase head has no skin showing through the hair",()=>{
  const head=sculptPortrait(true);head.updateMatrixWorld();
  try{
    for(const y of [.09,.105,.13,.16,.19,.21,.223])for(const turn of [-.6,-.4,-.2,0,.2,.4,.6]){
      const from=new Vector3(.4*Math.sin(turn),y,-.4*Math.cos(turn)-.01),to=new Vector3(0,y,-.01);
      const hit=new Raycaster(from,to.sub(from).normalize()).intersectObject(head,true)[0];
      if(hit)assert.equal(hit.object.name,"Hair",`turn=${turn} y=${y}`);
    }
  }finally{for(const part of head.children){part.geometry.dispose();part.material.dispose();}}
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

test("R571 a screenshot holds exactly one real draw and releases the next tick even on error", async () => {
  const queue = [];
  const view = {
    requestAnimationFrame(fn) { return queue.push(fn); },
    cancelAnimationFrame(id) { queue[id - 1] = null; },
  };
  const request = view.requestAnimationFrame, cancel = view.cancelAnimationFrame;
  const canvas = Object.assign(new globalThis.EventTarget(), {
    dataset: {}, ownerDocument: { defaultView: view, fonts: { ready: Promise.resolve() } },
  });
  let ticks = 0;
  for (const fault of ["none", "lost", "readback"]) {
    const reads = [];
    canvas.getContext = type => type === "webgl2" && {
      RGBA: 6408, UNSIGNED_BYTE: 5121, NO_ERROR: 0,
      readPixels(...args) { reads.push(args); },
      getError() { return fault === "readback" ? 1282 : 0; },
    };
    const held = holdForCapture(canvas);
    await Promise.resolve();
    const cancelled = view.requestAnimationFrame(() => assert.fail("cancelled frame"));
    view.cancelAnimationFrame(cancelled);
    view.requestAnimationFrame(() => ticks++);
    const detail = { calls: 25, source: { contextLost: fault === "lost", avatarVisible: true } };
    canvas.dispatchEvent(Object.assign(new globalThis.Event("kanda-rendered-frame"), { detail }));
    if (fault === "lost") {
      await assert.rejects(held, /No visible avatar/);
      assert.equal(reads.length, 0);
    } else if (fault === "readback") {
      await assert.rejects(held, /readback/);
    } else {
      assert.deepEqual(reads, [[0, 0, 1, 1, 6408, 5121, new Uint8Array(4)]]);
      assert.equal(queue.length, 1, "wait for presentation with the native scheduler");
      queue.shift()();
      queue.shift()();
      const draw = await held;
      assert.ok(draw.readbackMs >= 0);
      assert.equal(draw.calls, detail.calls);
      assert.equal(queue.length, 0, "a second draw cannot race the screenshot");
      view.releaseKandaFrame();
    }
    assert.equal(view.requestAnimationFrame, request);
    assert.equal(view.cancelAnimationFrame, cancel);
    assert.equal(view.releaseKandaFrame, undefined);
    assert.equal(canvas.dataset.measureFrames, undefined);
    assert.equal(queue.length, 1);
    queue.shift()();
  }
  assert.equal(ticks, 3);
});

test("R477 the thin chain reads as gold even on shaded links",async()=>{
  const {collarGeometry}=await import("../lib/penthouse/collar.js");
  const {geometry}=collarGeometry();
  try{
    const colors=geometry.attributes.color;
    for(let i=colors.count-180*5;i<colors.count;i++){
      assert.ok(colors.getX(i)>1.25*colors.getY(i) && colors.getY(i)>1.5*colors.getZ(i),"warm gold link "+i);
    }
  }finally{geometry.dispose();}
});

for(const compact of [false,true])test("R477 retro hair clears the eyes and breaks up the nape, compact="+compact,()=>{
  const head=sculptPortrait(compact,true);
  head.updateMatrixWorld();
  try{
    const at=(x,y,z)=>new Raycaster(new Vector3(x/1000,y/1000,z),new Vector3(0,0,-Math.sign(z))).intersectObject(head,true)[0];
    const rear=[];
    let fringe=0;
    for(let x=-50;x<=50;x+=2){
      if(at(x,115,.3)?.object.name==="Hair")fringe++;
      const hit=at(x,135,-.3);
      assert.equal(hit.object.name,"Hair");
      rear.push(hit.point.z*1000);
    }
    // Count local ridges in the rear silhouette, independent of mesh indices.
    const ridges=rear.filter((z,i)=>z<rear[i-1] && z<rear[i+1] && Math.max(rear[i-2],rear[i+2])-z>.6).length;
    console.log({compact,fringe,ridges});
    assert.ok(fringe<=1,"tips occlude the brow line");
    assert.ok(ridges>=3,"locks disappear beneath smooth backing");
  }finally{for(const part of head.children){part.geometry.dispose();part.material.dispose();}}
});

for(const compact of [false,true])test("R477 the retro crop follows the skull at the nape, compact="+compact,()=>{
  const head=sculptPortrait(compact,true);
  head.updateMatrixWorld();
  try{
    for(const y of [72,76,80,84])for(const x of [-24,-12,1,12,24]){
      const ray=new Raycaster(new Vector3(x/1000,y/1000,-.3),new Vector3(0,0,1));
      const hits=ray.intersectObject(head,true);
      const scalp=hits.find(h=>h.object.name==="Skin and collar");
      assert.equal(hits[0].object.name,"Hair");
      const gap=(scalp.distance-hits[0].distance)*1000;
      assert.ok(gap>0 && gap<6,"nape at "+[x,y]+" stands "+gap.toFixed(2)+" mm off the skull");
    }
  }finally{for(const part of head.children){part.geometry.dispose();part.material.dispose();}}
});

test("R477 first person measures the scene with the avatar hidden and fixed render work", async()=>{
  const source={avatarVisible:false,dressingReady:true,contextLost:false,moving:false,running:false,rest:null};
  for(const change of ["none","avatar","buffer","calls","triangles"]){
    const c=fakeCanvas();
    c.width=1440;c.height=780;
    const result=sampleRenderedFrames(c,{...opts,mode:"first",warmup:0,samples:1});
    emit(c,1,12,{mode:"first",source});
    if(change==="buffer")c.width=720;
    emit(c,2,32,{mode:"first",source:{...source,avatarVisible:change==="avatar"},
      calls:change==="calls"?23:24,triangles:change==="triangles"?1235:1234});
    if(change==="none")assert.deepEqual((await result).intervals,[20]);
    else await assert.rejects(result,change==="avatar"?/inactive game/:/render work changed/);
    assert.equal(c.dataset.measureFrames,undefined);
  }
});

test("R477 nose hoop is closed with continuous shading in both styles and camera distances", () => {
  for (const retro of [false, true]) for (const compact of [false, true]) {
    const head = sculptPortrait(compact, retro);
    try {
      const geometry = head.getObjectByName("Jewelry").geometry;
      const {position, normal} = geometry.attributes;
      const index = geometry.index.array;
      const edges = new Map(), points = new Map(), vertices = [];
      for (let i = 0; i < position.count; i++) {
        const key = new Vector3().fromBufferAttribute(position, i).toArray().map(x => Math.round(x * 1000)).join();
        const n = new Vector3().fromBufferAttribute(normal, i);
        if (!points.has(key)) points.set(key, {id: points.size, n});
        const point = points.get(key);
        vertices.push(point.id);
        assert.ok(n.dot(point.n) > .999, "split highlight at hoop seam");
      }
      for (let i = 0; i < index.length; i += 3) for (let j = 0; j < 3; j++) {
        const a = vertices[index[i+j]], b = vertices[index[i+(j+1)%3]];
        assert.notEqual(a, b);
        const key = Math.min(a,b) + ":" + Math.max(a,b);
        edges.set(key, (edges.get(key) ?? 0) + 1);
      }
      assert.ok(edges.size && [...edges.values()].every(count => count === 2), "open or non-manifold hoop");
      assert.equal(points.size - edges.size + index.length / 3, 0, "one through-hole");
      assert.equal(index.length / 3, compact ? 32 : retro ? 64 : 192);
    } finally {
      for (const part of head.children) { part.geometry.dispose(); part.material.dispose(); }
    }
  }
});

test("R477 portrait startup accepts slow progress but never a stalled, missing or failed rig", async () => {
  const {portraitStartup} = await import("./lib/rendered-frames.mjs");
  assert.equal(portraitStartup(null), false, "Playwright needs synchronous false until the shell mounts");
  async function replay(frames) {
    let now = 0;
    const canvas = Object.assign(new globalThis.EventTarget(),{dataset:{}});
    const root = {isConnected:true, querySelector:()=>canvas};
    root.ownerDocument = {defaultView:{
      performance:{now:()=>now},
      requestAnimationFrame:next=>{
        const [time,steps,avatar="loading",ready="ready",tick=steps,phase="step"] = frames.shift();
        now=time;
        root.dataset={steps:String(steps),avatar,ready};
        canvas.dispatchEvent(new CustomEvent("kanda-lifecycle-sample",{detail:{phase,steps:tick}}));
        next();
      }
    }};
    root.dataset={steps:"0",avatar:"loading",ready:"ready"};
    try { return await portraitStartup(root); }
    finally { assert.deepEqual(canvas.dataset,{}); }
  }
  // HUD step 50 stayed stale for 14.65s while simulation advanced to 93.
  assert.equal(await replay([[1000,50],[6000,50,"loading","ready",64],
    [12000,50,"loading","ready",82],[15650,93,"ready"]]),true);
  const slow = Array.from({length:10},(_,i)=>[5000*(i+1),i+1]);
  assert.equal(await replay([...slow,[55000,11,"ready"]]),true);
  for(const steps of [0,1,8,119]){
    await assert.rejects(replay([[1000,steps],[11001,steps,"ready"]]),/stalled/);
  }
  await assert.rejects(replay([[1000,2],[7000,4,"loading","ready",4,"focus"],[11001,4]]),/stalled/);
  await assert.rejects(replay([[100,3],[200,1]]),/reset/);
  await assert.rejects(replay([[100,1,"unavailable"]]),/unavailable/);
  await assert.rejects(replay([[100,1,"loading","map"]]),/map/);
});

test("R477 sofa wrists rest over the thighs without changing desk or carry poses", async()=>{
  const T=await import("three");
  globalThis.self=globalThis;
  globalThis.ProgressEvent??=Event;
  globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}});
  const glb=readFileSync(new URL("../public"+AVATAR.url,import.meta.url));
  for(const retro of [false,true]){
    const avatar=await mountAvatar(T,"data:model/gltf-binary;base64,"+glb.toString("base64"),AVATAR.height,{retro});
    const bone=name=>avatar.root.getObjectByName(name).getWorldPosition(new Vector3());
    const pose=(extra={})=>{
      avatar.update({x:0,y:-.26,z:0,yaw:0,velocity:[0,0],pace:0,sit:1,...extra},1/60);
      avatar.root.updateMatrixWorld();
      return ["Left","Right"].map(side=>bone(side+"Hand"));
    };
    try{
      const desk=pose({typing:1}),carry=pose({carrying:true});
      const seated=pose({lounging:true});
      const body=avatar.root.getObjectByName("char1");
      const {index,attributes}=body.geometry;
      const joint=i=>body.skeleton.bones[attributes.skinIndex.getX(i)].name;
      const point=i=>body.getVertexPosition(i,new Vector3()).applyMatrix4(body.matrixWorld);
      for(const [i,side] of ["Left","Right"].entries()){
        const offset=seated[i].clone().sub(bone(side+"Leg"));
        assert.ok(Math.abs(offset.x)<.06 && Math.abs(offset.z)<.10,
          `${side} wrist misses knee by ${offset.toArray()} m`);
        assert.ok(offset.y>.065 && offset.y<.15,"clear the knee without hovering");
        // Joint centers alone miss fingers cutting into the trousers. Cast
        // down from above the lap through the visible hand vertices.
        const hand=new Set(),lap=[];
        for(let j=0;j<index.count;j+=3){
          const triangle=[index.getX(j),index.getX(j+1),index.getX(j+2)];
          for(const k of triangle)if(joint(k)===side+"Hand")hand.add(k);
          if([side+"UpLeg",side+"Leg"].includes(joint(triangle[0])))lap.push(triangle.map(point));
        }
        const ray=new T.Ray(new Vector3(),new Vector3(0,-1,0)),hit=new Vector3();
        let gap=Infinity;
        for(const k of hand){
          const p=point(k);
          ray.origin.set(p.x,1,p.z);
          for(const [a,b,c] of lap)if(ray.intersectTriangle(a,b,c,true,hit))gap=Math.min(gap,p.y-hit.y);
        }
        assert.ok(gap>=0 && gap<.012,`${side} hand clearance ${gap} m`);
      }
      assert.deepEqual(pose({typing:1}),desk);
      assert.deepEqual(pose({lounging:true,carrying:true}),carry);
      assert.deepEqual(pose({lounging:true}),seated);
    }finally{avatar.dispose()}
  }
});

test("R477 both shirt LODs keep a two-texel gutter from the hand UV islands", async()=>{
  const T=await import("three");
  globalThis.self=globalThis;
  globalThis.ProgressEvent??=Event;
  globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}});
  const glb=readFileSync(new URL("../public"+AVATAR.url,import.meta.url));
  const avatar=await mountAvatar(T,"data:model/gltf-binary;base64,"+glb.toString("base64"),AVATAR.height);
  try{
    const body=avatar.root.getObjectByName("char1");
    for(const portraitView of [true,false]){
      avatar.update({x:0,y:0,z:0,yaw:0,pace:0,velocity:[0,0],portraitView},0);
      const {index,attributes:{uv,skinIndex}}=body.geometry;
      const joint=i=>body.skeleton.bones[skinIndex.getX(i)].name;
      // The bundled CC0 albedo is 2048 square. Include the filtering footprint,
      // not just direct overlap at the hand vertices beside each shoulder.
      const points=Array.from({length:uv.count},(_,i)=>new Vector3(uv.getX(i)*2048,uv.getY(i)*2048,0));
      const hands=points.filter((_,i)=>joint(i).includes("Hand"));
      const nearest=new Vector3();
      let checked=0;
      for(let i=0;i<index.count;i+=3){
        const ids=[index.getX(i),index.getX(i+1),index.getX(i+2)];
        if(!ids.some(id=>joint(id).endsWith("Shoulder")))continue;
        const tri=new T.Triangle(...ids.map(id=>points[id]));
        const lo=Math.min(tri.a.x,tri.b.x,tri.c.x)-2,hi=Math.max(tri.a.x,tri.b.x,tri.c.x)+2;
        for(const hand of hands){
          if(hand.x<lo||hand.x>hi)continue;
          checked++;
          assert.ok(tri.closestPointToPoint(hand,nearest).distanceToSquared(hand)>=4,
            `shirt triangle ${ids} reaches hand texels, portrait=${portraitView}`);
        }
      }
      assert.ok(checked>0);
      if(!portraitView)assert.ok(index.count<=36000,"chase mesh budget");
    }
  }finally{avatar.dispose()}
});

test("the PS2-era head is the default and the denser one stays reachable", () => {
  for (const search of ["", "?avatar=retro", "?avatar=", "?avatar=nope", "?seed=4"]) assert.equal(avatarStyle(search), "retro", search);
  assert.equal(avatarStyle("?avatar=original"), "original");
  assert.equal(avatarStyle("?seed=4&avatar=original"), "original");
});
