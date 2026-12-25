import { sculptPortrait } from "./portrait.js";
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// Reduce only the chase index buffer. Reuse every original vertex attribute,
// including UV seams, joint indices and weights. Never block the rig if a
// browser disallows WebAssembly.
async function chaseBody(THREE,full){
  try{
    const {MeshoptSimplifier:opt}=await import("three/addons/libs/meshopt_simplifier.module.js");
    if(!opt.supported)return full;
    await opt.ready;
    const pos=full.attributes.position;
    if(pos.offset)return full;
    const [indices]=opt.simplify(full.index.array,pos.array,pos.data?.stride??3,36000,.003,["LockBorder"]);
    if(!indices.length)return full;
    const reduced=new THREE.BufferGeometry();
    for(const [key,value] of Object.entries(full.attributes))reduced.setAttribute(key,value);
    return reduced.setIndex(new THREE.BufferAttribute(indices,1));
  }catch{
    return full;
  }
}

// Engine coordinates drive locomotion; baked tracks only pose the rig.
export async function mountAvatar(THREE, path, height = 1.76, {retro=false} = {}) {
  const { scene: model, animations } = await new GLTFLoader().loadAsync(path);
  const root = new THREE.Group();
  root.name = 'AvantePenthouseAvatar';
  root.add(model);
  model.updateMatrixWorld(true);

  // Cut the original mesh at the collar in bind space. The replacement
  // follows the head bone, including the supplied walking and running clips.
  const joint=model.getObjectByName("Head");
  const body=model.getObjectByName("char1");
  if(!joint||!body?.isSkinnedMesh)throw new Error("Unexpected avatar skeleton");
  const bounds=new THREE.Box3().setFromObject(model);
  const geo=body.geometry, index=geo.index.array,keep=[];
  const pos=new THREE.Vector3();
  const widths=[], neckline=[], radii=[];
  const heights=Array.from({length:geo.attributes.position.count},(_,i)=>{
    body.getVertexPosition(i,pos).applyMatrix4(body.matrixWorld);
    // Tuck the original neck inside the ribbing. Keep the shoulder
    // vertices and skin weights so the sleeve still follows the arm.
    const radius=Math.hypot(pos.x,pos.z+.043);
    radii.push(radius);
    const tuck=THREE.MathUtils.smoothstep(pos.y,1.415,1.495)*
      (1-THREE.MathUtils.smoothstep(radius,.063,.108));
    neckline.push((1-THREE.MathUtils.smoothstep(radius,.08,.115))*THREE.MathUtils.smoothstep(pos.y,1.413,1.46));
    const vertices=geo.attributes.position;
    vertices.setY(i,vertices.getY(i)-.063*tuck);
    widths.push(Math.abs(pos.x));return pos.y;
  });
  for(let i=0;i<index.length;i+=3){
    const a=index[i],b=index[i+1],c=index[i+2];
    const ceiling=Math.max(heights[a],heights[b],heights[c]);
    // Keep only the outer shoulder triangles crossing the collar cut. Cutting
    // all crossing faces opens a visible notch over the shoulders; the neck
    // and original head stay removed under the same bind-space cut. Every
    // added face stays outside the central neck, not just its widest vertex.
    const shoulder=ceiling<1.525 && Math.min(heights[a],heights[b],heights[c])<1.495 &&
      Math.max(radii[a],radii[b],radii[c])>.08 && Math.min(widths[a],widths[b],widths[c])>.06;
    if(ceiling<1.495||shoulder)keep.push(a,b,c);
  }
  geo.setIndex(keep);
  const colors=[];
  for(const [i,y] of heights.entries()){
    const dark=THREE.MathUtils.smoothstep(y,.84,.98)*(1-THREE.MathUtils.smoothstep(widths[i],.215,.31));
    const knit=1-.92*neckline[i];
    colors.push((1-.71*dark)*knit,(1-.64*dark)*knit,(1-.61*dark)*knit);
  }
  geo.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));body.material.vertexColors=true;
  const portrait=new THREE.Group();
  const chase=sculptPortrait(true,retro);
  const reduced=await chaseBody(THREE,geo);
  let close;
  portrait.add(chase);
  portrait.position.set(0,1.500,.007);
  model.add(portrait);joint.attach(portrait);
  const materials = new Set();
  const textures = new Set();
  const geometries = new Set([reduced]);
  const skeletons = new Set();
  function trackResources(node){
    if (!node.isMesh) return;
    node.castShadow = true;
    if (node.geometry) geometries.add(node.geometry);
    if (node.skeleton) skeletons.add(node.skeleton);
    for (const material of Array.isArray(node.material) ? node.material : [node.material]) {
      if (!material) continue;
      materials.add(material);
      for (const value of Object.values(material)) if (value?.isTexture) textures.add(value);
    }
  }
  model.traverse(trackResources);

  const modelHeight = bounds.max.y - bounds.min.y;
  if (Number.isFinite(modelHeight) && modelHeight > 0) {
    const scale = height / modelHeight;
    model.scale.multiplyScalar(scale);
    model.position.y = -bounds.min.y * scale;
  }

  const clips = {};
  // Stand in the original pose and blend every animated bone into and out of it.
  const idle = new Map();
  const hips = model.getObjectByName('Hips');
  for (const source of animations) {
    const name = source.name.toLowerCase();
    if (name !== 'walk' && name !== 'run') continue;
    const clip = source.clone();
    for (const track of clip.tracks) {
      const { nodeName, propertyName } = THREE.PropertyBinding.parseTrackName(track.name);
      const node = model.getObjectByName(nodeName);
      const property = node?.[propertyName];
      if (property?.toArray && !idle.has(track.name)) {
        const pose = propertyName === "quaternion" && /^(?:Left|Right)Arm$/.test(nodeName)
          ? relaxedArm(THREE, node) : property.toArray();
        idle.set(track.name, new track.constructor(track.name, [0], pose));
      }
      if (hips && node === hips && propertyName === 'position') {
        // Keep vertical bounce and all foot motion; remove only planar hips translation.
        for (let i = 0; i < track.values.length; i += 3) {
          track.values[i] = hips.position.x;
          track.values[i + 2] = hips.position.z;
        }
      }
    }
    clips[name] = clip;
  }

  const mixer = new THREE.AnimationMixer(model);
  const actions = { idle: mixer.clipAction(new THREE.AnimationClip('standing', 1, [...idle.values()])) };
  for (const name of ['walk', 'run']) if (clips[name]) actions[name] = mixer.clipAction(clips[name]);
  const bend=[];
  for(const side of ["Left","Right"]){
    for(const [name,radians] of [["UpLeg",-1.54],["Leg",1.54],["Arm",-.53],["ForeArm",-.83]]){
      const node=model.getObjectByName(side+name);
      if(!node)continue;
      const axis=new THREE.Vector3(1,0,0).applyQuaternion(node.parent.getWorldQuaternion(new THREE.Quaternion()).invert());
      bend.push({node,radians,axis,arm:name.endsWith("Arm"),base:node.quaternion.clone()});
    }
  }
  const q=new THREE.Quaternion();
  let grip=0, heading=null, breath=0;
  let active = actions.idle.play();
  let disposed = false;

  return {
    root,
    update({ x, y, z, yaw, moving, running, velocity, pace, portraitView, lie=0, sit=0, carrying=false, visible = true }, dt) {
      if (disposed) return;
      root.position.set(x, y, z);
      // The model faces +Z; Engine yaw expects (+sin(yaw), 0, -cos(yaw)).
      const step=Number.isFinite(dt)?THREE.MathUtils.clamp(dt,0,.1):0;
      const turning=moving&&!carrying&&!portraitView;
      const goal=turning?Math.atan2(velocity[0],-velocity[1]):yaw;
      heading??=yaw;
      const delta=goal-heading;
      heading=portraitView||lie||sit||!root.visible ? yaw :
        heading+Math.atan2(Math.sin(delta),Math.cos(delta))*(1-Math.exp(-14*step));
      grip=THREE.MathUtils.damp(grip,carrying?1:0,16,step);
      breath+=step*1.7;
      const lean=moving?(running?.082:.027)*pace:.006*Math.sin(breath);
      root.rotation.set(-lie*Math.PI/2+lean*(1-lie-sit),Math.PI-heading,0,"YXZ");
      if(portraitView&&!close){
        close=sculptPortrait(false,retro);
        close.traverse(trackResources);
        portrait.add(close);
      }
      if(close)close.visible=portraitView;
      body.geometry=portraitView?geo:reduced;
      chase.visible=!portraitView;
      root.visible = visible;
      if (!visible) return;
      const next = (moving ? (running ? actions.run ?? actions.walk : actions.walk ?? actions.run) : null) ?? actions.idle;
      if (next !== active) {
        active.fadeOut(0.18);
        next.reset().fadeIn(0.18).play();
        active = next;
      }
      for(const b of bend)b.node.quaternion.copy(b.base);
      active.timeScale=moving?pace:1;
      mixer.update(step);
      for(const b of bend){
        b.base.copy(b.node.quaternion);
        const weight=b.arm?Math.max(grip,sit):sit;
        if(weight)b.node.quaternion.premultiply(q.setFromAxisAngle(b.axis,b.radians*weight));
      }
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      root.removeFromParent();
      mixer.stopAllAction();
      mixer.uncacheRoot(model);
      for (const skeleton of skeletons) skeleton.dispose();
      for (const geometry of geometries) geometry.dispose();
      for (const material of materials) material.dispose();
      const images = new Set();
      for (const texture of textures) {
        if (texture.image?.close) images.add(texture.image);
        texture.dispose();
      }
      for (const image of images) image.close();
      root.clear();
    },
  };
}


// The licensed mesh binds in an A-pose. Lower only the shoulders for a
// natural rest stance, retaining the supplied skeleton and locomotion clips.
function relaxedArm(THREE, bone) {
  const forearm = bone?.children.find((child) => /ForeArm/i.test(child.name));
  if (!forearm || !bone.parent) return bone.quaternion.toArray();
  const vector = forearm.getWorldPosition(new THREE.Vector3()).sub(bone.getWorldPosition(new THREE.Vector3())).normalize();
  if (vector.lengthSq() < 0.01) return bone.quaternion.toArray();
  const rest = new THREE.Vector3(Math.sign(vector.x || 1) * 0.16, -0.98, 0.065).normalize();
  const delta = new THREE.Quaternion().setFromUnitVectors(vector, rest);
  const world = delta.multiply(bone.getWorldQuaternion(new THREE.Quaternion()));
  return bone.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(world).toArray();
}
