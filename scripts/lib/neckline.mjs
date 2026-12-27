// Measures the shirt around the neck of the licensed avatar, at rest, in
// millimetres. `node scripts/lib/neckline.mjs` prints the table that
// lib/penthouse/collar.js carries, and the collar test compares the two.
import * as THREE from "three";
import {readFileSync} from "node:fs";
import {pathToFileURL} from "node:url";
import {GLTFLoader} from "three/addons/loaders/GLTFLoader.js";
import {AVATAR} from "../../lib/penthouse/layout.js";
import {AXIS_Z,REACH,necklineAt} from "../../lib/penthouse/collar.js";

export function avatarSource(){
  // Browser loading APIs for Node. Geometry and weights are real; pixels are not needed.
  globalThis.self=globalThis;
  globalThis.ProgressEvent??=Event;
  globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}});
  const glb=readFileSync(new URL("../../public"+AVATAR.url,import.meta.url));
  return "data:model/gltf-binary;base64,"+glb.toString("base64");
}

export async function restBody(){
  const {scene}=await new GLTFLoader().loadAsync(avatarSource());
  scene.updateMatrixWorld(true);
  const body=scene.getObjectByName("char1"),points=[],p=new THREE.Vector3();
  for(let i=0;i<body.geometry.attributes.position.count;i++)points.push(...body.getVertexPosition(i,p).applyMatrix4(body.matrixWorld).toArray());
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute("position",new THREE.Float32BufferAttribute(points,3));
  geometry.setIndex([...body.geometry.index.array]);
  return new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));
}

/** The shirt's [radius, height] at each REACH distance down from the neckline. */
export function shirtProfile(mesh,degrees){
  const a=degrees*Math.PI/180,out=new THREE.Vector3(Math.sin(a),0,Math.cos(a)),ray=new THREE.Raycaster();
  const radius=y=>{
    ray.set(new THREE.Vector3(0,y/1000,AXIS_Z/1000).addScaledVector(out,.4),out.clone().negate());
    const hit=ray.intersectObject(mesh)[0];return hit?(.4-hit.distance)*1000:NaN;
  };
  let y=necklineAt(a),r=radius(y),run=0;const found=[[r,y]];
  while(found.length<REACH.length){
    const next=radius(y-=.5),step=Math.hypot(next-r,.5);
    const want=REACH[found.length];
    if(run+step>=want){const k=(want-run)/step;found.push([r+(next-r)*k,y+.5*(1-k)]);}
    run+=step;r=next;
  }
  return found;
}

if(import.meta.url===pathToFileURL(process.argv[1]).href){
  const mesh=await restBody();
  for(let d=0;d<360;d+=15)console.log("  "+JSON.stringify(shirtProfile(mesh,d).flat().map(Math.round))+",");
  process.exit();
}
