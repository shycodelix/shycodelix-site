/* ---------------------------------------------------------------------------
   The package's public surface. Two entry points, one barrel: a game that wants
   the core imports `./engine`, a surface that wants tier detection and the
   frame governor imports `./facade`, and anything that just wants "the engine"
   imports this.
   --------------------------------------------------------------------------- */

export * from "./engine.js";
export * from "./facade.js";
export * from "./sensitivity.js";
export * from "./device.js";
export * from "./procgen.js";
export * from "./signal.js";
export * from "./prefabs.js";
export * from "./population.js";
export * from "./crowd.js";
export * from "./datamodel.js";
export * from "./interactables.js";
export * from "./assets.js";
export * from "./vehicles.js";
export * from "./physics.js";
export * from "./room.js";
export * from "./licences.js";
export * from "./asakura.js";
export * from "./contracts.js";
export * from "./city.js";
export * from "./web.js";
export * from "./ui-rune.js";
export * from "./loop.js";
export * from "./input.js";
export * from "./pool.js";
export * from "./camera.js";
export * from "./design.js";
export * from "./interactions.js";
export * from "./craft.js";
export * from "./media-compute.js";
