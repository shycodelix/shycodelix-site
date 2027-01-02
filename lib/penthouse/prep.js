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
  loader.load(`/assets/skyhouse/${name}.glb`, ({ scene: root, asset }) => {
    if (closed) return release(root);
    // A baked set stores its light divided by the brightest value it can hold.
    const range = asset?.extras?.range;
    if (range) root.traverse(({ material }) => material?.color?.setScalar(range));
    // The west kitchen was lit for a brighter room. Bring it down to the same evening.
    if (name === "prep") root.traverse(({ material }) => material?.color?.setRGB(0.47, 0.41, 0.38));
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

// Two independent load slots. Camera visibility never grants model downloads:
// private sets become eligible through actual player occupancy or door intent.
// `studio` is optional: { fallback, attached }. Its simple furniture stands in
// until the baked set arrives and stays if that download fails. `stands` does the
// same for the other rooms: a list of plain objects for each room id.
export function mountInteriors(scene, dynamic, doors, bed, loader = new GLTFLoader(), studio, stands = {}) {
  const stand = (name, visible) => { for (const object of stands[name] ?? []) object.visible = visible; };
  const sets = new Map(), disposers = [];
  const remaining = new Set(ROOMS.map(r => r.id));
  const publicRooms = ["entry", "kitchen", "lounge"];
  const requested = new Set(), shown = new Map();
  let loading = 0, occupied, sealed;

  const privateRooms = doors.map(door => ({
    door, bounds: ROOMS.find(r => r.id === door.room).bounds,
  }));
  function nextRoom() {
    if (requested.has(occupied)) return occupied;
    if (sealed) return;
    return requested.values().next().value || publicRooms.find(name => remaining.has(name));
  }
  function stream() {
    while (loading < 2 && remaining.size) {
      const name = nextRoom();
      if (!remaining.delete(name)) break;
      requested.delete(name);
      loading++;
      disposers.push(mountSet(name, scene, dynamic, loader, root => {
        root.visible = shown.get(name);
        sets.set(name, root);
        stand(name, false);
        if (name === "bedroom") {
          bed.visible = false;
          // The bedside switches live in home.js and light this mesh.
          scene.userData.suite = root;
        }
        if (name === "studio" && studio) {
          studio.fallback.visible = false;
          studio.attached(root);
        }
      }, () => {
        loading--;
        stream();
      }));
    }
  }
  return {
    update({x,z}, room) {
      occupied = room;
      sealed = false;
      // The bath has no window and the studio brings its own view. Restore the
      // shared exterior on the first movement of their doors, before a gap can appear.
      let enclosed;
      for (const {door, bounds: [left, right, near, far]} of privateRooms) {
        if (remaining.has(door.room) && (door.opened || occupied === door.room)) requested.add(door.room);
        if (occupied === door.room && door.angle === 0 && !door.opened && door.room !== "bedroom") sealed = true;
        const inside = x >= left && x <= right && z >= near && z <= far;
        if (inside && door.angle === 0 && door.room !== "bedroom") enclosed = door.room;
        const visible = inside || door.angle !== 0;
        shown.set(door.room, visible);
        const set = sets.get(door.room);
        if (!set) stand(door.room, visible);
        if (set) set.visible = visible;
        else if (door.room === "bedroom") bed.visible = visible;
        else if (door.room === "studio" && studio) studio.fallback.visible = visible;
      }
      for (const name of publicRooms) {
        shown.set(name, !enclosed);
        const set = sets.get(name);
        if (set) set.visible = !enclosed;
        else stand(name, !enclosed);
      }
      stream();
      return !enclosed;
    },
    shows: (name) => shown.get(name) === true,
    dispose() {
      for (const release of disposers) release();
      remaining.clear();
      requested.clear();
      shown.clear();
      sets.clear();
      delete scene.userData.suite;
      bed.visible = true;
    },
  };
}
