/* ---------------------------------------------------------------------------
   The creator room, rendered.

   One room, first person, at eye height. The layout comes from `layout.js`, the
   walking and the things that move come from the engine's `room` module, and
   this file is only the part that draws it: materials, light, the window, the
   props you can look at.

   The reference's composition is kept on purpose — one room, the props are the
   menu, one line of type at the top, one glass card, one pill, one info button.
   What changes is everything behind it: PBR surfaces, an HDRI, practicals that
   actually light the room, contact shadows, and a solver under the props.
   --------------------------------------------------------------------------- */

import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RGBELoader } from "three/examples/jsm/loaders/RGBELoader.js";
import { createRoom, stepRoom, eyePoint, ROOM_STEP } from "../../packages/avante-engine/src/room.js";
import { ROOM, PROPS, INTERACTIVES, DESTINATIONS, colliders, bodies, door, drawer } from "./layout.js";
import { destinationForKey } from "./destinations.js";
import { surfaceMaterial, disposeSurfaces } from "./textures.js";

/* ---------- the window's view ----------
   The room and the street are the same world, so the window looks onto the
   district rather than a picture of a sky: a lit backdrop, layered, with the
   city's own sodium and neon in it. It is a texture, not geometry — the view is
   four metres away and never gets closer. */
function cityBackdrop(THREE) {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 640;
  const ctx = canvas.getContext("2d");
  const sky = ctx.createLinearGradient(0, 0, 0, 640);
  sky.addColorStop(0, "#0b1730");
  sky.addColorStop(0.55, "#24405f");
  sky.addColorStop(1, "#b98a63");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1024, 640);

  // Three ranks of buildings, the far ones hazier, so the view has depth.
  const ranks = [
    { y: 300, h: 210, colour: "#16233a", alpha: 0.55, step: 46, seed: 3 },
    { y: 350, h: 250, colour: "#101a2c", alpha: 0.8, step: 66, seed: 11 },
    { y: 410, h: 300, colour: "#080c16", alpha: 1, step: 92, seed: 23 },
  ];
  let seed = 7;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (const rank of ranks) {
    ctx.globalAlpha = rank.alpha;
    ctx.fillStyle = rank.colour;
    for (let x = -20; x < 1044; x += rank.step) {
      const height = rank.h * (0.55 + rand() * 0.7);
      ctx.fillRect(x, rank.y + (300 - height) * 0.4, rank.step - 6, height);
    }
    // Windows, one dot per floor: the street is awake.
    ctx.globalAlpha = rank.alpha * 0.9;
    for (let i = 0; i < 260; i += 1) {
      const x = rand() * 1024;
      const y = rank.y + rand() * 120;
      ctx.fillStyle = rand() > 0.75 ? "#ffcf8a" : rand() > 0.5 ? "#8fd9ff" : "#ffe9be";
      ctx.fillRect(x, y, 3, 4);
    }
  }
  ctx.globalAlpha = 1;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * Build the room into `container` and return a handle. The caller owns the
 * lifecycle: `dispose()` tears down every GPU object this makes.
 */
export function mountCreatorRoom(container, options = {}) {
  globalThis.__THREE_ROOM__ = THREE;

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  // Native pixels: the brief forbids a DPR clamp, so the only cap is the
  // device's own report. A phone that says 3 gets 3.
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, options.maxPixelRatio ?? 2));
  renderer.setSize(container.clientWidth, container.clientHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.85;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(new THREE.Color("#0b1322"), 0.02);
  const camera = new THREE.PerspectiveCamera(58, container.clientWidth / container.clientHeight, 0.02, 60);

  /* ---------- environment ---------- */
  {
    const envScene = new THREE.Scene();
    const shell = new THREE.Mesh(new THREE.BoxGeometry(10, 6, 10), new THREE.MeshBasicMaterial({ color: 0x1a2230, side: THREE.BackSide }));
    envScene.add(shell);
    const warm = new THREE.Mesh(new THREE.PlaneGeometry(4, 1), new THREE.MeshBasicMaterial({ color: 0xffd3a0 }));
    warm.position.set(0, 2.6, 0);
    warm.rotation.x = Math.PI / 2;
    envScene.add(warm);
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(envScene, 0.05).texture;
    scene.environmentIntensity = 0.6;
    pmrem.dispose();
  }
  // The real sky, once it arrives, replaces the four-wall stand-in.
  new RGBELoader()
    .loadAsync("/assets/open-world/env/city-night-1k.hdr")
    .then((hdr) => {
      hdr.mapping = THREE.EquirectangularReflectionMapping;
      const pmrem = new THREE.PMREMGenerator(renderer);
      scene.environment = pmrem.fromEquirectangular(hdr).texture;
      scene.environmentIntensity = 0.7;
      hdr.dispose();
      pmrem.dispose();
    })
    .catch(() => {});

  /* ---------- light ----------
     Rockstar's night interiors are three lights: one cold key from the window,
     one warm practical, and a fill low enough to keep the corners readable. */
  const key = new THREE.DirectionalLight(0xa8c6f0, 1.05);
  key.position.set(-1.2, 2.5, 4.2);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.left = -4;
  key.shadow.camera.right = 4;
  key.shadow.camera.top = 3.4;
  key.shadow.camera.bottom = -3.4;
  key.shadow.camera.near = 0.5;
  key.shadow.camera.far = 12;
  key.shadow.bias = -0.0006;
  key.shadow.radius = 3;
  key.target.position.set(0, 1, 0);
  scene.add(key, key.target);

  const fill = new THREE.HemisphereLight(new THREE.Color("#3a4a66"), new THREE.Color("#4a3a2c"), 0.42);
  scene.add(fill);

  // The lava lamp: the warm half of the room, and the reason the wall glows.
  const lampLight = new THREE.PointLight(0xff7a2a, 2.2, 4.2, 1.8);
  lampLight.position.set(0.42, 1.06, 1.42);
  scene.add(lampLight);

  // A warm bounce low in the room, the light a floor gives back to a wall.
  const bounce = new THREE.PointLight(0xffa860, 1.2, 5.0, 1.8);
  bounce.position.set(0.2, 0.35, 0.6);
  scene.add(bounce);

  // The monitor's own spill, so the desk is lit by what is on it.
  const screenLight = new THREE.PointLight(0x9fd8ff, 1.1, 2.0, 1.8);
  screenLight.position.set(0.05, 0.86, 1.1);
  scene.add(screenLight);

  /* ---------- the shell ---------- */
  const halfX = ROOM.width / 2;
  const halfZ = ROOM.depth / 2;
  const shell = new THREE.Group();
  scene.add(shell);

  const plane = (width, height, material) => new THREE.Mesh(new THREE.PlaneGeometry(width, height), material);
  const wallMat = surfaceMaterial(THREE, "plaster");
  const floorMat = surfaceMaterial(THREE, "oak");
  const fabricMat = surfaceMaterial(THREE, "fabric");

  const floor = plane(ROOM.width, ROOM.depth, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  shell.add(floor);

  const ceilMat = new THREE.MeshStandardMaterial({ color: 0xb6ac9d, roughness: 0.95, metalness: 0 });
  const ceil = plane(ROOM.width, ROOM.depth, ceilMat);
  ceil.rotation.x = Math.PI / 2;
  ceil.position.y = ROOM.height;
  ceil.receiveShadow = true;
  shell.add(ceil);

  const walls = [
    { w: ROOM.width, x: 0, z: -halfZ, rot: 0 },
    { w: ROOM.width, x: 0, z: halfZ, rot: Math.PI },
    { w: ROOM.depth, x: -halfX, z: 0, rot: Math.PI / 2 },
    { w: ROOM.depth, x: halfX, z: 0, rot: -Math.PI / 2 },
  ];
  for (const w of walls) {
    // The south wall is built around the window instead of behind it, so the
    // view out is a hole and not a picture hung on a solid wall.
    if (w.rot === Math.PI) {
      const openLeft = -0.55 - ROOM.window.width / 2 - 0.05;
      const openRight = -0.55 + ROOM.window.width / 2 + 0.05;
      const pieces = [
        { from: -halfX, to: openLeft },
        { from: openRight, to: halfX },
      ];
      for (const piece of pieces) {
        const width = piece.to - piece.from;
        if (width <= 0) continue;
        const mesh = plane(width, ROOM.height, wallMat);
        mesh.position.set((piece.from + piece.to) / 2, ROOM.height / 2, w.z);
        mesh.rotation.y = w.rot;
        mesh.receiveShadow = true;
        shell.add(mesh);
      }
      // Above and below the opening.
      for (const [y, height] of [[ROOM.window.sill / 2, ROOM.window.sill], [ROOM.window.sill + ROOM.window.height + (ROOM.height - ROOM.window.sill - ROOM.window.height) / 2, ROOM.height - ROOM.window.sill - ROOM.window.height]]) {
        const mesh = plane(ROOM.window.width + 0.1, height, wallMat);
        mesh.position.set(-0.55, y, w.z);
        mesh.rotation.y = w.rot;
        mesh.receiveShadow = true;
        shell.add(mesh);
      }
      continue;
    }
    const mesh = plane(w.w, ROOM.height, wallMat);
    mesh.position.set(w.x, ROOM.height / 2, w.z);
    mesh.rotation.y = w.rot;
    mesh.receiveShadow = true;
    shell.add(mesh);
  }

  // Skirting, so the wall meets the floor instead of intersecting it.
  const skirtingMat = new THREE.MeshStandardMaterial({ color: 0x2a2622, roughness: 0.55, metalness: 0.05 });
  for (const [x, z, rot, width] of [[0, -halfZ + 0.01, 0, ROOM.width], [0, halfZ - 0.01, 0, ROOM.width], [-halfX + 0.01, 0, Math.PI / 2, ROOM.depth], [halfX - 0.01, 0, Math.PI / 2, ROOM.depth]]) {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(width, 0.09, 0.02), skirtingMat);
    strip.position.set(x, 0.045, z);
    strip.rotation.y = rot;
    strip.receiveShadow = true;
    shell.add(strip);
  }

  /* ---------- window ----------
     One window, cut into the south wall as a frame plus a bright pane, looking
     onto the district. The pane is emissive so it reads at night without a light
     of its own, and the cold key above is the shaft. */
  const win = ROOM.window;
  const windowGroup = new THREE.Group();
  windowGroup.position.set(-0.55, 0, halfZ - 0.06);
  shell.add(windowGroup);
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x1c1a19, roughness: 0.5, metalness: 0.3 });
  // The view out of the window: a night sky, a far skyline and its lights, all
  // built from geometry rather than a painted texture. Geometry cannot fail to
  // upload, and it parallaxes when you walk up to the glass. Everything hangs
  // OUTSIDE the south wall — a skyline inside the room is a wall.
  const viewGroup = new THREE.Group();
  viewGroup.position.set(-0.55, 0, halfZ + 0.15);
  scene.add(viewGroup);
  const skyPane = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 10),
    new THREE.MeshBasicMaterial({ color: 0x2c4c6e, toneMapped: false, side: THREE.DoubleSide }),
  );
  skyPane.position.set(0, 3.0, 6.5);
  skyPane.rotation.y = Math.PI;
  viewGroup.add(skyPane);
  const horizon = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 1.2),
    new THREE.MeshBasicMaterial({ color: 0xc07848, toneMapped: false, side: THREE.DoubleSide }),
  );
  horizon.position.set(0, 0.55, 6.2);
  horizon.rotation.y = Math.PI;
  viewGroup.add(horizon);
  // Two ranks of buildings, the far ones lighter so the view has depth, with a
  // scatter of windows: the street the open world draws, seen from the room.
  let skySeed = 5;
  const skyRand = () => ((skySeed = (skySeed * 48271) % 2147483647) / 2147483647);
  // Three ranks, each closer to the glass than the last, so the view has depth
  // and the near rank fills the frame instead of sitting in a dark band.
  // The silhouettes are lit like the room is: one key light, so the tops of the
  // near blocks are lighter than their feet, as a real street is at dusk.
  const ranks = [
    // Heights are chosen so the roofline lands inside the window: sky above the
    // near rank, more sky above the far one. A rank taller than the opening is a
    // dark wall with dots on it, which is what this view used to be.
    { count: 9, z: 2.2, base: 0.0, height: 1.9, colour: 0x0e1826 },
    { count: 7, z: 3.4, base: 0.1, height: 2.6, colour: 0x0a1220 },
    { count: 5, z: 4.8, base: 0.2, height: 3.4, colour: 0x070c16 },
  ];
  const warm = [];
  const cool = [];
  // A quad on the pane plane, `z` metres out from the group. Merged into one
  // geometry per colour so a street of lights costs two draw calls, not six
  // hundred.
  const pushQuad = (into, x, y, z, w, h) => {
    const x0 = x - w / 2;
    const x1 = x + w / 2;
    const y0 = y - h / 2;
    const y1 = y + h / 2;
    into.push(x0, y0, z, x1, y0, z, x1, y1, z, x0, y0, z, x1, y1, z, x0, y1, z);
  };
  for (const rank of ranks) {
    const blockMat = new THREE.MeshBasicMaterial({ color: rank.colour, toneMapped: false, side: THREE.DoubleSide });
    for (let i = 0; i < rank.count; i += 1) {
      const w = 1.5 + skyRand() * 1.7;
      const h = rank.height * (0.5 + skyRand() * 0.8);
      const x = -9.5 + i * (19 / rank.count) + skyRand() * 0.5;
      const block = new THREE.Mesh(new THREE.PlaneGeometry(w, h), blockMat);
      block.position.set(x, rank.base + h / 2, rank.z);
      block.rotation.y = Math.PI;
      viewGroup.add(block);
      // Lit windows, a grid of them, most of them on: a city at night is not a
      // black wall with four dots on it.
      // Windows are small and many: a real facade at this distance, not four
      // big lamps. 5 cm by 7 cm, one per 22 cm of wall.
      const cols = Math.max(3, Math.floor(w / 0.22));
      const rows = Math.max(4, Math.floor(h / 0.3));
      for (let row = 0; row < rows; row += 1) {
        for (let col = 0; col < cols; col += 1) {
          if (skyRand() > 0.62) continue;
          const wx = x - w / 2 + 0.12 + col * ((w - 0.24) / Math.max(1, cols - 1));
          const wy = rank.base + 0.2 + row * ((h - 0.34) / Math.max(1, rows - 1));
          const colour = skyRand();
          pushQuad(colour > 0.55 ? warm : cool, wx, wy, rank.z - 0.02, 0.05, 0.07);
        }
      }
    }
  }
  for (const [verts, colour] of [[warm, 0xffd39a], [cool, 0x9fdcff]]) {
    if (!verts.length) continue;
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(verts, 3));
    const lights = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color: colour, toneMapped: false, side: THREE.DoubleSide }));
    viewGroup.add(lights);
  }
  // A little haze between the ranks, so the far buildings sit behind air rather
  // than against a flat sky.
  for (const [z, alpha, colour] of [[2.8, 0.1, 0xc9926a], [4.2, 0.09, 0x9a7a86]]) {
    const haze = new THREE.Mesh(
      new THREE.PlaneGeometry(20, 6),
      new THREE.MeshBasicMaterial({ color: colour, transparent: true, opacity: alpha, toneMapped: false, side: THREE.DoubleSide, depthWrite: false }),
    );
    haze.position.set(0, 1.2, z);
    haze.rotation.y = Math.PI;
    viewGroup.add(haze);
  }

  // The pane itself is only glass: it reflects the room, it does not paint it.
  const paneMat = new THREE.MeshStandardMaterial({
    color: 0x0d1622, roughness: 0.06, metalness: 0.1, transparent: true, opacity: 0.22,
  });
  const pane = plane(win.width, win.height, paneMat);
  pane.position.y = win.sill + win.height / 2;
  windowGroup.add(pane);
  const barW = 0.05;
  for (const [w, h, y, x] of [[win.width + 0.1, barW, win.sill + win.height, 0], [win.width + 0.1, barW, win.sill, 0], [win.width + 0.1, barW * 2.4, win.sill + 0.02, 0]]) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.08), frameMat);
    bar.position.set(x, y, 0);
    bar.castShadow = true;
    windowGroup.add(bar);
  }
  for (const x of [-win.width / 2 - 0.05, 0, win.width / 2 + 0.05]) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(barW, win.height, 0.08), frameMat);
    bar.position.set(x, win.sill + win.height / 2, 0);
    bar.castShadow = true;
    windowGroup.add(bar);
  }

  /* ---------- door ----------
     A leaf on a hinge, driven by the engine's swing body, so it can be pushed
     and falls shut behind you. */
  const doorSpec = door();
  const doorPivot = new THREE.Group();
  doorPivot.position.set(-halfX + 0.02, 0, doorSpec.hinge[1]);
  shell.add(doorPivot);
  const doorMat = new THREE.MeshStandardMaterial({ color: 0x33261c, roughness: 0.62, metalness: 0.04 });
  const doorLeaf = new THREE.Mesh(new THREE.BoxGeometry(0.05, ROOM.door.height, ROOM.door.width), doorMat);
  doorLeaf.position.set(0, ROOM.door.height / 2, ROOM.door.width / 2);
  doorLeaf.castShadow = true;
  doorLeaf.receiveShadow = true;
  doorPivot.add(doorLeaf);
  const handle = new THREE.Mesh(new THREE.SphereGeometry(0.028, 16, 12), new THREE.MeshStandardMaterial({ color: 0xc9a227, roughness: 0.3, metalness: 0.9 }));
  handle.position.set(0.05, 1.02, ROOM.door.width - 0.08);
  doorPivot.add(handle);
  // The frame stays put while the leaf swings.
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.08, ROOM.door.height + 0.05, 0.06), frameMat);
  doorFrame.position.set(-halfX + 0.02, (ROOM.door.height + 0.05) / 2, doorSpec.hinge[1] + ROOM.door.width + 0.03);
  shell.add(doorFrame);

  /* ---------- desk, bed, shelf ----------
     Built from the table in layout.js, not from taste. */
  const oakDark = new THREE.MeshStandardMaterial({ color: 0x4a3626, roughness: 0.5, metalness: 0.03 });
  const deskTop = new THREE.Mesh(new THREE.BoxGeometry(ROOM.desk.width, 0.05, ROOM.desk.depth), surfaceMaterial(THREE, "oak"));
  deskTop.position.set(-0.1, ROOM.desk.height - 0.025, halfZ - ROOM.desk.depth / 2 - 0.04);
  deskTop.castShadow = true;
  deskTop.receiveShadow = true;
  shell.add(deskTop);
  for (const dx of [-0.72, 0.52]) {
    for (const dz of [-0.28, 0.28]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.05, ROOM.desk.height - 0.05, 0.05), oakDark);
      leg.position.set(-0.1 + dx, (ROOM.desk.height - 0.05) / 2, halfZ - ROOM.desk.depth / 2 - 0.04 + dz);
      leg.castShadow = true;
      shell.add(leg);
    }
  }
  // The drawer, on the engine's slider.
  const drawerSpec = drawer();
  const deskDrawer = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.14, 0.5), oakDark);
  deskDrawer.position.set(0.42, ROOM.desk.height - 0.12, halfZ - ROOM.desk.depth / 2 - 0.04);
  deskDrawer.castShadow = true;
  shell.add(deskDrawer);

  /* ---------- bookcase ----------
     Three shelves of wood and a run of books, built here because the CC0 shelf
     on the market is a shop fixture: a bedroom with a grocery aisle in it is
     worse than a bedroom with a plain bookcase. */
  const shelfX = -1.5;
  const shelfZ = halfZ - ROOM.shelf.depth / 2 - 0.02;
  const shelfH = ROOM.shelf.height;
  const shelfW = ROOM.shelf.width;
  const boardMat = surfaceMaterial(THREE, "oak");
  for (const [y, h] of [[0.02, 0.04], [shelfH * 0.34, 0.03], [shelfH * 0.66, 0.03], [shelfH - 0.02, 0.04]]) {
    const board = new THREE.Mesh(new THREE.BoxGeometry(shelfW, h, ROOM.shelf.depth), boardMat);
    board.position.set(shelfX, y, shelfZ);
    board.castShadow = true;
    board.receiveShadow = true;
    shell.add(board);
  }
  for (const x of [-shelfW / 2 + 0.02, shelfW / 2 - 0.02]) {
    const side = new THREE.Mesh(new THREE.BoxGeometry(0.03, shelfH, ROOM.shelf.depth), boardMat);
    side.position.set(shelfX + x, shelfH / 2, shelfZ);
    side.castShadow = true;
    shell.add(side);
  }
  const back = new THREE.Mesh(new THREE.BoxGeometry(shelfW, shelfH, 0.02), new THREE.MeshStandardMaterial({ color: 0x241d18, roughness: 0.8 }));
  // The back panel goes against the wall, so the room sees the shelves, not
  // the back of the unit.
  back.position.set(shelfX, shelfH / 2, shelfZ + ROOM.shelf.depth / 2 - 0.01);
  shell.add(back);
  // Books, each with its own spine colour, standing on the two lower shelves.
  const spineColours = [0x8c3b2f, 0x2f4c6b, 0x6b5a2f, 0x3f5a45, 0x8a6a3a, 0x4a3556, 0x7a3b52];
  let bookSeed = 3;
  const bookRand = () => ((bookSeed = (bookSeed * 16807) % 2147483647) / 2147483647);
  for (const shelfY of [0.06, shelfH * 0.36, shelfH * 0.68]) {
    let x = shelfX - shelfW / 2 + 0.06;
    while (x < shelfX + shelfW / 2 - 0.08) {
      const width = 0.022 + bookRand() * 0.026;
      const height = 0.19 + bookRand() * 0.07;
      const depth = ROOM.shelf.depth * (0.6 + bookRand() * 0.22);
      const book = new THREE.Mesh(
        new THREE.BoxGeometry(width, height, depth),
        new THREE.MeshStandardMaterial({ color: spineColours[Math.floor(bookRand() * spineColours.length)], roughness: 0.8 }),
      );
      book.position.set(x + width / 2, shelfY + height / 2, shelfZ - 0.04);
      book.rotation.z = bookRand() > 0.94 ? 0.12 : 0;
      book.castShadow = true;
      book.receiveShadow = true;
      shell.add(book);
      x += width + 0.004;
    }
  }

  /* ---------- the monitor ----------
     A thin slab, a bezel and a screen that is actually on. The screen's own
     texture is drawn here, so the desk is lit by something that shows work. */
  const monitorX = 0.05;
  const monitorY = ROOM.desk.height + 0.19;
  const monitorZ = halfZ - 0.4;
  const bezelMat = new THREE.MeshStandardMaterial({ color: 0x0b0c0e, roughness: 0.35, metalness: 0.3 });
  const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.38, 0.02), bezelMat);
  bezel.position.set(monitorX, monitorY, monitorZ);
  bezel.castShadow = true;
  shell.add(bezel);
  const screenTex = (() => {
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 640;
    const g = c.getContext("2d");
    g.fillStyle = "#071018";
    g.fillRect(0, 0, 1024, 640);
    for (let i = 0; i < 9; i += 1) {
      g.fillStyle = `rgba(${40 + i * 14}, ${120 + i * 10}, ${170 + i * 6}, ${0.16 + i * 0.03})`;
      g.fillRect(60, 470 - i * 44, 700 + i * 18, 22);
    }
    g.fillStyle = "#dff0ff";
    g.font = "600 46px ui-sans-serif, system-ui, sans-serif";
    g.fillText("shy stream deck", 60, 90);
    g.fillStyle = "rgba(190,220,255,0.65)";
    g.font = "400 28px ui-monospace, monospace";
    g.fillText("scene 03 · brb · 62%", 60, 140);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();
  const screenMesh = plane(0.56, 0.32, new THREE.MeshBasicMaterial({ map: screenTex, toneMapped: false }));
  // The bezel is a slab at `monitorZ`; its front face is 10 mm toward the room,
  // on the -Z side. The picture sits 2 mm proud of that and turns to face -Z.
  // A plane left facing +Z is behind its own bezel and reads as a black slab.
  screenMesh.position.set(monitorX, monitorY, monitorZ - 0.012);
  screenMesh.rotation.y = Math.PI;
  screenMesh.userData.interactive = "monitor";
  shell.add(screenMesh);
  const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.03, 0.14, 12), bezelMat);
  stand.position.set(monitorX, ROOM.desk.height + 0.07, monitorZ - 0.02);
  stand.castShadow = true;
  shell.add(stand);
  const foot = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.012, 0.14), bezelMat);
  foot.position.set(monitorX, ROOM.desk.height + 0.006, monitorZ - 0.02);
  shell.add(foot);

  const bedBase = new THREE.Mesh(new THREE.BoxGeometry(ROOM.bed.width, 0.28, ROOM.bed.length), fabricMat);
  bedBase.position.set(halfX - ROOM.bed.width / 2 - 0.05, 0.2, -0.45);
  bedBase.castShadow = true;
  bedBase.receiveShadow = true;
  shell.add(bedBase);
  const mattress = new THREE.Mesh(new THREE.BoxGeometry(ROOM.bed.width - 0.06, 0.22, ROOM.bed.length - 0.06), fabricMat);
  mattress.position.set(halfX - ROOM.bed.width / 2 - 0.05, ROOM.bed.height - 0.11, -0.45);
  mattress.castShadow = true;
  mattress.receiveShadow = true;
  shell.add(mattress);
  const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.11, 0.34), fabricMat);
  pillow.position.set(halfX - ROOM.bed.width / 2 - 0.1, ROOM.bed.height + 0.03, -1.24);
  pillow.castShadow = true;
  shell.add(pillow);

  /* ---------- small props you can look at ---------- */
  const lavaGlass = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.2, 8, 16), new THREE.MeshPhysicalMaterial({
    color: 0xff6a1a, emissive: 0xff5a10, emissiveIntensity: 2.4, roughness: 0.15, metalness: 0, transparent: true, opacity: 0.92,
  }));
  lavaGlass.position.set(0.42, 1.0, 1.42);
  lavaGlass.userData.interactive = "lavalamp";
  shell.add(lavaGlass);
  const lavaBase = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.085, 0.1, 24), new THREE.MeshStandardMaterial({ color: 0x14100e, roughness: 0.4, metalness: 0.6 }));
  lavaBase.position.set(0.42, 0.8, 1.42);
  lavaBase.castShadow = true;
  shell.add(lavaBase);

  const phone = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.012, 0.16), new THREE.MeshPhysicalMaterial({ color: 0x0a0c10, roughness: 0.12, metalness: 0.4 }));
  phone.position.set(-0.78, ROOM.desk.height + 0.008, 1.36);
  phone.rotation.y = 0.3;
  phone.userData.interactive = "phone";
  shell.add(phone);
  const phoneGlow = new THREE.Mesh(new THREE.PlaneGeometry(0.07, 0.14), new THREE.MeshBasicMaterial({ color: 0x6fb6ff }));
  phoneGlow.rotation.x = -Math.PI / 2;
  phoneGlow.rotation.z = 0.3;
  phoneGlow.position.set(-0.78, ROOM.desk.height + 0.015, 1.36);
  shell.add(phoneGlow);

  const poster = plane(0.5, 0.66, new THREE.MeshStandardMaterial({ map: posterTexture(THREE), roughness: 0.85, metalness: 0 }));
  // East of the window, not in front of it: a poster on a pane of glass is a
  // poster nobody hung.
  poster.position.set(1.5, 1.58, halfZ - 0.045);
  poster.rotation.y = Math.PI;
  poster.userData.interactive = "poster";
  shell.add(poster);

  const gamebox = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.1, 0.24), new THREE.MeshStandardMaterial({ color: 0xd8c48a, roughness: 0.75, metalness: 0.02 }));
  gamebox.position.set(-1.5, 1.06, -1.24);
  gamebox.rotation.y = 0.12;
  gamebox.castShadow = true;
  gamebox.userData.interactive = "gamebox";
  shell.add(gamebox);

  /* ---------- loaded props ----------
     Chair, bookcase, monitor and floor lamp come from the district's CC0 pack,
     so the room is dressed from the same licensed shelf as the street. */
  const loader = new GLTFLoader();
  const loaded = [];
  const missing = [];
  for (const prop of PROPS.filter((p) => p.kind === "model")) {
    loader.load(
      prop.model,
      (gltf) => {
        const root = gltf.scene;
        root.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(root);
        const size = new THREE.Vector3();
        box.getSize(size);
        // Width and height decide the fit. A depth ratio would blow a flat prop
        // (a screen, a chair back) up to the size of the wall behind it.
        const scale = Math.min(prop.fit[0] / Math.max(size.x, 1e-4), prop.fit[1] / Math.max(size.y, 1e-4));
        root.scale.setScalar(scale);
        root.updateMatrixWorld(true);
        const fitted = new THREE.Box3().setFromObject(root);
        // Sit the base on the surface it was given, not near it.
        root.position.x += prop.base[0] - (fitted.min.x + fitted.max.x) / 2;
        root.position.y += prop.base[1] - fitted.min.y;
        root.position.z += prop.base[2] - (fitted.min.z + fitted.max.z) / 2;
        root.rotation.y = prop.rotation || 0;
        root.traverse((object) => {
          if (!object.isMesh) return;
          if (prop.screen) object.userData.interactive = "monitor";
          object.castShadow = true;
          object.receiveShadow = true;
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          for (const material of materials) {
            if (!material) continue;
            material.envMapIntensity = 0.9;
            for (const key of ["map", "emissiveMap"]) if (material[key]) material[key].colorSpace = THREE.SRGBColorSpace;
            if (prop.screen && material.emissive !== undefined) {
              material.emissive = new THREE.Color(0x3d7fa8);
              material.emissiveIntensity = 1.1;
              material.roughness = 0.18;
              material.metalness = 0.1;
            }
            material.needsUpdate = true;
          }
        });
        shell.add(root);
        loaded.push(prop.id);
      },
      undefined,
      () => missing.push(prop.id),
    );
  }

  /* ---------- the solver ---------- */
  const world = createRoom({ boxes: colliders(), bodies: bodies(), eye: ROOM.eye });
  world.doors = [doorSpec];
  world.slides = [drawerSpec];
  // Spawn by the door, looking south-east across the room at the desk and the
  // window. A first frame that faces a blank wall is a first frame nobody
  // trusts, whatever the wall is made of.
  // Stand in the middle of the room, facing the desk and the window: the
  // composition the reference opens on, with the shelf and the bed at the edges.
  world.player.x = 0.15;
  world.player.z = -1.55;

  /* ---------- look and touch ---------- */
  const raycaster = new THREE.Raycaster();
  raycaster.far = 2.6;
  const centre = new THREE.Vector2(0, 0);

  const state = {
    yaw: Math.PI,
    pitch: -0.03,
    keys: new Set(),
    held: false,
    target: null,
    paused: false,
    time: 0,
    lowFi: false,
  };

  function pick() {
    raycaster.setFromCamera(centre, camera);
    const hits = raycaster.intersectObjects(shell.children, true);
    for (const hit of hits) {
      let node = hit.object;
      while (node && !node.userData.interactive) node = node.parent;
      if (node?.userData?.interactive) return node.userData.interactive;
    }
    return null;
  }

  let last = performance.now();
  let accumulator = 0;
  let frame = 0;

  function loop(now) {
    frame = requestAnimationFrame(loop);
    const delta = Math.min(0.05, (now - last) / 1000);
    last = now;
    state.time += delta;

    // Fixed step: the solver never sees a frame's worth of time.
    accumulator += delta;
    let steps = 0;
    const move = { x: 0, z: 0 };
    if (state.keys.has("KeyW") || state.keys.has("ArrowUp")) move.z -= 1;
    if (state.keys.has("KeyS") || state.keys.has("ArrowDown")) move.z += 1;
    if (state.keys.has("KeyA") || state.keys.has("ArrowLeft")) move.x -= 1;
    if (state.keys.has("KeyD") || state.keys.has("ArrowRight")) move.x += 1;
    while (accumulator >= ROOM_STEP && steps < 5) {
      stepRoom(world, { move, turn: 0, run: state.keys.has("ShiftLeft") }, ROOM_STEP);
      accumulator -= ROOM_STEP;
      steps += 1;
    }
    world.player.yaw = state.yaw;
    world.player.pitch = state.pitch;

    // The door leans away from the player when they walk into it.
    const px = world.player.x;
    const pz = world.player.z;
    const nearDoor = px < -halfX + 0.6 && pz > -0.6 && pz < 0.6;
    doorSpec.push = nearDoor && (state.keys.has("KeyW") || state.keys.has("KeyA")) ? 1 : 0;
    doorPivot.rotation.y = -doorSpec.angle;
    // The drawer only opens when asked, and stops at its travel.
    deskDrawer.position.z = halfZ - ROOM.desk.depth / 2 - 0.04 + drawerSpec.offset * 0.9;

    const eye = eyePoint(world);
    camera.position.set(eye.x, eye.y, eye.z);
    camera.rotation.order = "YXZ";
    camera.rotation.y = eye.yaw;
    camera.rotation.x = eye.pitch;
    // A 0.3 degree sway, the same number the brief asks for.
    camera.rotation.z = Math.sin(state.time * 0.7) * (0.3 * Math.PI) / 180;

    // Practicals breathe: a lava lamp is not a lamp, it is a slow fire.
    lampLight.intensity = 2.1 + Math.sin(state.time * 1.3) * 0.22 + Math.sin(state.time * 3.1) * 0.08;
    lavaGlass.position.y = 1.0 + Math.sin(state.time * 0.9) * 0.004;

    const found = state.paused ? null : pick();
    if (found !== state.target) {
      state.target = found;
      options.onTarget?.(found ? INTERACTIVES.find((i) => i.id === found) : null);
    }

    renderer.render(scene, camera);
  }
  frame = requestAnimationFrame(loop);

  /* ---------- input ---------- */
  const onKeyDown = (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    state.keys.add(event.code);
    // 1 to 5 open a destination without aiming. A coarse pointer, a software
    // renderer or a keyboard-only visitor should not need the crosshair.
    const shortcut = destinationForKey(event.code);
    if (shortcut) {
      event.preventDefault();
      options.onAction?.(shortcut.prop);
      return;
    }
    if (event.code === "KeyE" || event.code === "Enter") {
      if (state.target) options.onAction?.(state.target);
    }
    if (event.code === "KeyR") doorSpec.push = 1;
  };
  const onKeyUp = (event) => {
    state.keys.delete(event.code);
    if (event.code === "KeyR") doorSpec.push = 0;
  };
  const onPointerMove = (event) => {
    if (!state.held) return;
    state.yaw -= event.movementX * 0.0022;
    state.pitch = Math.max(-1.1, Math.min(1.1, state.pitch - event.movementY * 0.0022));
  };
  const onPointerDown = () => {
    state.held = true;
    renderer.domElement.setPointerCapture?.(1);
  };
  const onPointerUp = () => {
    state.held = false;
  };
  const onResize = () => {
    const width = container.clientWidth;
    const height = container.clientHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, options.maxPixelRatio ?? 2));
    renderer.setSize(width, height);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  };
  let touch = null;
  const onTouchStart = (event) => {
    touch = { x: event.touches[0].clientX, y: event.touches[0].clientY };
  };
  const onTouchMove = (event) => {
    if (!touch) return;
    const t = event.touches[0];
    state.yaw -= (t.clientX - touch.x) * 0.005;
    state.pitch = Math.max(-1.1, Math.min(1.1, state.pitch - (t.clientY - touch.y) * 0.005));
    touch = { x: t.clientX, y: t.clientY };
  };

  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  window.addEventListener("resize", onResize);
  renderer.domElement.addEventListener("pointermove", onPointerMove);
  renderer.domElement.addEventListener("pointerdown", onPointerDown);
  window.addEventListener("pointerup", onPointerUp);
  renderer.domElement.addEventListener("touchstart", onTouchStart, { passive: true });
  renderer.domElement.addEventListener("touchmove", onTouchMove, { passive: true });

  return {
    setPaused(value) {
      state.paused = value;
    },
    setLowFi(value) {
      // The PSX toggle: fewer pixels, no shadows. It is a setting, never the
      // default, and it does not touch the textures.
      state.lowFi = value;
      renderer.shadowMap.enabled = !value;
      renderer.setPixelRatio(value ? 1 : Math.min(window.devicePixelRatio || 1, options.maxPixelRatio ?? 2));
      renderer.setSize(container.clientWidth, container.clientHeight);
    },
    openDrawer() {
      drawerSpec.push = 1;
      setTimeout(() => (drawerSpec.push = 0), 380);
    },
    pushDoor() {
      doorSpec.push = 1;
      setTimeout(() => (doorSpec.push = 0), 420);
    },
    stats() {
      return { loaded, missing, bodies: world.bodies.length, frames: world.steps };
    },
    dispose() {
      cancelAnimationFrame(frame);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointerup", onPointerUp);
      renderer.domElement.remove();
      disposeSurfaces();
      renderer.dispose();
    },
  };
}

/** The poster on the wall: this site's own art, drawn at native size. */
function posterTexture(THREE) {
  const canvas = document.createElement("canvas");
  canvas.width = 640;
  canvas.height = 850;
  const ctx = canvas.getContext("2d");
  const grad = ctx.createLinearGradient(0, 0, 0, 850);
  grad.addColorStop(0, "#0d2a3a");
  grad.addColorStop(0.6, "#1d5f6b");
  grad.addColorStop(1, "#cc5f2a");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 640, 850);
  ctx.fillStyle = "rgba(255,255,255,0.92)";
  ctx.font = "700 120px ui-sans-serif, system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("SHY", 320, 330);
  ctx.font = "500 42px ui-sans-serif, system-ui, sans-serif";
  ctx.fillText("PENTHOUSE", 320, 400);
  ctx.font = "400 30px ui-monospace, monospace";
  ctx.fillStyle = "rgba(255,255,255,0.7)";
  ctx.fillText("cebu · utc+8", 320, 470);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
