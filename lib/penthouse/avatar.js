import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// Engine coordinates drive locomotion; baked tracks only pose the rig.
export async function mountAvatar(THREE, path, height = 1.76) {
  const { scene: model, animations } = await new GLTFLoader().loadAsync(path);
  const root = new THREE.Group();
  root.name = 'AvantePenthouseAvatar';
  root.add(model);
  model.updateMatrixWorld(true);

  const materials = new Set();
  const textures = new Set();
  const geometries = new Set();
  const skeletons = new Set();
  model.traverse((node) => {
    if (!node.isMesh) return;
    node.castShadow = true;
    if (node.geometry) geometries.add(node.geometry);
    if (node.skeleton) skeletons.add(node.skeleton);
    for (const material of Array.isArray(node.material) ? node.material : [node.material]) {
      if (!material) continue;
      materials.add(material);
      for (const value of Object.values(material)) if (value?.isTexture) textures.add(value);
    }
  });

  const bounds = new THREE.Box3().setFromObject(model);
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
  let active = actions.idle.play();
  let disposed = false;

  return {
    root,
    update({ x, y, z, yaw, moving, running, visible = true }, dt) {
      if (disposed) return;
      root.position.set(x, y, z);
      // The model faces +Z; Engine yaw expects (+sin(yaw), 0, -cos(yaw)).
      root.rotation.y = Math.PI - yaw;
      root.visible = visible;
      if (!visible) return;
      const next = (moving ? (running ? actions.run ?? actions.walk : actions.walk ?? actions.run) : null) ?? actions.idle;
      if (next !== active) {
        active.fadeOut(0.18);
        next.reset().fadeIn(0.18).play();
        active = next;
      }
      mixer.update(Number.isFinite(dt) ? Math.min(Math.max(0, dt), 0.1) : 0);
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
