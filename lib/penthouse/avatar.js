import { sculptPortrait } from "./portrait.js";
import { AXIS_Z, CHIN, hemShirt, mountCollar, necklineAt, shirtPoint } from "./collar.js";
import { closeLoop, createGait } from "./gait.js";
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
    // LockBorder alone can straighten welded shoulder seams across
    // hand islands. Keep both bends on the bundled CC0 char1 atlas.
    const lock=new Uint8Array(pos.count);
    lock[5097]=lock[5268]=1;
    const [indices]=opt.simplifyWithAttributes(full.index.array,pos.array,pos.data?.stride??3,
      new Float32Array(0),0,[],lock,36000,.003,["LockBorder"]);
    if(!indices.length)return full;
    const reduced=new THREE.BufferGeometry();
    for(const [key,value] of Object.entries(full.attributes))reduced.setAttribute(key,value);
    return reduced.setIndex(new THREE.BufferAttribute(indices,1));
  }catch{
    return full;
  }
}

/** The PS2-era head is the game's own; `?avatar=original` keeps the denser one to compare. */
export const avatarStyle = (search = "") => new URLSearchParams(search).get("avatar") === "original" ? "original" : "retro";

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
  const geo=body.geometry, index=geo.index.array,keep=[],hem=new Set();
  const pos=new THREE.Vector3();
  const widths=[], cloth=[];
  const heights=Array.from({length:geo.attributes.position.count},(_,i)=>{
    body.getVertexPosition(i,pos).applyMatrix4(body.matrixWorld);
    // The shirt ends at its own neckline. Above it is the original neck.
    // The shoulders crest a little higher, outside that line.
    const turn=Math.atan2(pos.x,pos.z-AXIS_Z/1000), above=pos.y*1000-necklineAt(turn);
    cloth.push(above<2||above<10&&Math.hypot(pos.x*1000,pos.z*1000-AXIS_Z)>shirtPoint(turn,0)[0]);
    widths.push(Math.abs(pos.x));return pos.y;
  });
  for(let i=0;i<index.length;i+=3){
    const a=index[i],b=index[i+1],c=index[i+2];
    const ceiling=Math.max(heights[a],heights[b],heights[c]);
    // Keep every face that touches the shirt, over the crest of the shoulders
    // too. The neck and original head above the neckline stay removed.
    if(ceiling>1.525||!(cloth[a]||cloth[b]||cloth[c]))continue;
    keep.push(a,b,c);
    for(const corner of [a,b,c])if(!cloth[corner])hem.add(corner);
  }
  // Faces that cross the neckline stay, with their neck corners drawn down to it.
  hemShirt(body,hem);
  geo.setIndex(keep);
  const colors=[];
  for(const [i,y] of heights.entries()){
    const dark=THREE.MathUtils.smoothstep(y,.84,.98)*(1-THREE.MathUtils.smoothstep(widths[i],.215,.31));
    // Corners drawn down from the neck carry skin in the texture. Keep them dark.
    const under=hem.has(i)?.12:1;
    colors.push((1-.71*dark)*under,(1-.64*dark)*under,(1-.61*dark)*under);
  }
  geo.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));body.material.vertexColors=true;
  mountCollar(body);
  const portrait=new THREE.Group();
  const chase=sculptPortrait(true,retro);
  const reduced=await chaseBody(THREE,geo);
  let close;
  portrait.add(chase);
  portrait.position.set(0,CHIN[1]/1000,CHIN[2]/1000);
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
        // The clip has 24 poses a second. Ease the bounce between them, not in straight lines.
        track.setInterpolation(THREE.InterpolateSmooth);
      }
    }
    closeLoop(THREE, clip);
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
      // The idle shoulders are asymmetric. Tune each seated elbow so
      // the hands clear the trousers on the shared 1.79 m rig.
      const relaxed=name==="Arm"?(side==="Left"?-.286:-.328):radians;
      bend.push({node,radians,relaxed,axis,arm:name.endsWith("Arm"),base:node.quaternion.clone()});
    }
  }
  // At a desk the forearms turn in, so both hands meet over the keyboard.
  const inward=[];
  for(const [side,radians] of [["Left",-.62],["Right",.62]]){
    const node=model.getObjectByName(side+"ForeArm");
    if(node)inward.push({node,radians,axis:new THREE.Vector3(0,1,0)});
  }
  const q=new THREE.Quaternion(),up=new THREE.Vector3();
  let grip=0, heading=null, breath=0;
  // Read the clips before anything plays. Null on a rig without named legs: the clips then run as supplied.
  const gait = createGait(THREE, root, mixer, actions);
  let active = actions.idle.play();
  let disposed = false;

  return {
    root,
    update({ x, y, z, yaw, moving, running, velocity, pace, portraitView, lie=0, sit=0, lounging=false, typing=0, carrying=false, visible = true }, dt) {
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
      if (!visible) { gait?.release(); return; }
      const next = (moving ? (running ? actions.run ?? actions.walk : actions.walk ?? actions.run) : null) ?? actions.idle;
      if (next !== active) {
        active.fadeOut(0.30);
        const phase = active.time / active.getClip().duration, [from, to] = [active, next].map((a) => a.getClip().name.toLowerCase());
        next.reset().fadeIn(0.30).play();
        if (gait?.cycles[to]) next.time = gait.join(from, to, phase);
        active = next;
      }
      for(const b of bend)b.node.quaternion.copy(b.base);
      const style=active.getClip().name.toLowerCase();
      active.timeScale=!moving?1:gait?gait.tempo(style,pace):pace;
      mixer.update(step);
      gait?.update({name:style,phase:active.time/active.getClip().duration,pace,moving:moving&&!sit&&!lie,yaw:heading},step);
      // Release the carrying pose on the sofa. Lower the elbows and
      // turn the wrists over the thighs as the seated pose settles.
      const lap=lounging&&!carrying?sit:0;
      for(const b of bend){
        b.base.copy(b.node.quaternion);
        const weight=b.arm?Math.max(grip,sit):sit;
        const angle=lap?b.relaxed:b.radians;
        if(weight)b.node.quaternion.premultiply(q.setFromAxisAngle(b.axis,angle*weight));
      }
      const turn=typing||lap*1.22;
      if(turn)for(const {node,radians,axis} of inward){
        node.parent.updateWorldMatrix(true,false);
        up.copy(axis).applyQuaternion(node.parent.getWorldQuaternion(q).invert());
        node.quaternion.premultiply(q.setFromAxisAngle(up,radians*turn));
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
