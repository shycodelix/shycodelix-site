import { ROOMS } from "./layout.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

// One original Blender mesh. Never a simulation object or a use target.
export function mountPrep(scene, dynamic, loader = new GLTFLoader()) {
  return mountSet("prep", scene, dynamic, loader);
}

function mountSet(name, scene, dynamic, loader, attached, settled) {
  let closed = false, model;
  function release(root) {
    root.removeFromParent();
    dynamic.delete(root);
    const textures = new Set();
    root.traverse(({ geometry, material }) => {
      geometry?.dispose();
      if (!material) return;
      for (const value of Object.values(material)) if (value?.isTexture) textures.add(value);
      material.dispose();
    });
    for (const texture of textures) {
      texture.image?.close?.();
      texture.dispose();
    }
  }
  loader.load(`/assets/skyhouse/${name}.glb`, ({ scene: root }) => {
    if (closed) return release(root);
    // Keep the offline strip lighting through the async static bake.
    model = root;
    dynamic.add(root);
    scene.add(root);
    attached?.(root);
    settled?.();
  }, undefined, () => { if (!closed) settled?.(); });
  return () => {
    closed = true;
    if (model) release(model);
    model = null;
  };
}

// Two independent load slots. Closed partitions hide their sets, including
// the fallback bed. Nothing here owns a collider, prompt or input handler.
export function mountInteriors(scene, dynamic, doors, bed, loader = new GLTFLoader()) {
  const sets = new Map(), disposers = [];
  const pending = ["entry", "kitchen", "lounge", "bedroom", "bath", "studio"];
  const privateRooms = doors.map(door => ({
    door, bounds: ROOMS.find(r => r.id === door.room).bounds,
  }));
  const next = () => {
    const name = pending.shift();
    if (!name) return;
    disposers.push(mountSet(name, scene, dynamic, loader, root => {
      sets.set(name, root);
      if (name === "bedroom") bed.visible = false;
    }, next));
  };
  next();
  next();
  return {
    update({x,z}) {
      for (const {door, bounds: [left, right, near, far]} of privateRooms) {
        const inside = x >= left && x <= right && z >= near && z <= far;
        const visible = inside || door.angle !== 0;
        const set = sets.get(door.room);
        if (set) set.visible = visible;
        else if (door.room === "bedroom") bed.visible = visible;
      }
    },
    dispose() {
      for (const release of disposers) release();
      sets.clear();
      bed.visible = true;
    },
  };
}
