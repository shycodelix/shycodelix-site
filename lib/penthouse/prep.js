import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

// One original Blender mesh. Never a simulation object or a use target.
export function mountPrep(scene, dynamic, loader = new GLTFLoader()) {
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
  loader.load("/assets/skyhouse/prep.glb", ({ scene: root }) => {
    if (closed) return release(root);
    // Keep the offline strip lighting through the async static bake.
    model = root;
    dynamic.add(root);
    scene.add(root);
  }, undefined, () => { /* The built-in worktop and appliances remain usable. */ });
  return () => {
    closed = true;
    if (model) release(model);
    model = null;
  };
}
