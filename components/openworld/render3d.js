/* ---------------------------------------------------------------------------
   Avante Open World — the modern renderer.

   The district's simulation (movement, collisions, the car, missions) lives in
   `RoomWalk.js` and is renderer-agnostic. This module is the *picture*: a
   Three.js/WebGL2 scene built from the same `MAP` grid and the same `PROPS`
   list, with a real perspective camera, physically-based materials, shadows, a
   sky that follows the district clock, and rain.

   Why a second renderer rather than "better colours on the raycaster": a
   320×200 raycast image is the PSX look by construction — one-pixel columns,
   flat fills, billboard sprites. You cannot grade it into a modern open world.
   So Modern renders here and Low-poly keeps the raycaster exactly as it was.

   Everything is guarded: if `three` cannot load or a WebGL2 context cannot be
   created, `createRenderer` resolves to `null` and the caller keeps drawing the
   2D canvas. A missing GPU is a quality downgrade, not a blank screen.
   --------------------------------------------------------------------------- */

import { createDistrictKit } from "./district3d";
import { fitAvatar, fitVehicle, loadManifestModels, tagVehiclePaint, wheelSpinNodes } from "./gltf";
import { createDataModel } from "../../packages/avante-engine/src/datamodel.js";
import { generateAround, worldSeed } from "../../packages/avante-engine/src/procgen.js";
import { parseStreamRadius, ringFor, shouldStream } from "./stream";
import { GATES } from "../../packages/avante-engine/src/gates.js";
import { PRIMITIVES } from "../../packages/avante-engine/src/design/tokens.js";

const CELL = 1;
const WALL_HEIGHT = 2.6;
const TOWER_HEIGHT = 6.4;

/* The same four light states the 2D pipeline uses, in 3D terms — plus the three
   numbers that make a street read as a place rather than a lighting test: the
   `haze` the hemisphere sky takes on, the `bounce` warm light the ground throws
   back up (the golden-hour trick), and `wet`, how much of the world the asphalt
   is willing to give back. */
const SKY = {
  DAWN: { top: "#1a2b46", mid: "#5a6a86", low: "#d8a274", fog: "#7c8298", haze: "#c9a281", bounce: "#ffb27a", sun: "#ffd2a0", density: 0.028, sunY: 0.18, sunI: 1.5, amb: 0.5, exposure: 1.08, wet: 0.45 },
  DAY: { top: "#1f4f82", mid: "#6ea3cd", low: "#dbeaf5", fog: "#a9c6da", haze: "#cfe4f2", bounce: "#9fc6e8", sun: "#fff6e0", density: 0.018, sunY: 0.75, sunI: 2.1, amb: 0.8, exposure: 1.02, wet: 0.16 },
  DUSK: { top: "#2a1730", mid: "#9b4652", low: "#ffab63", fog: "#8c5a54", haze: "#ff9a5a", bounce: "#ff8a4a", sun: "#ff8f45", density: 0.026, sunY: 0.14, sunI: 1.7, amb: 0.45, exposure: 1.14, wet: 0.58 },
  // `amb` is what a surface the sun cannot see still gets, and at night a room
  // needs more of it than a street: 0.22 left the penthouse ceiling pure black,
  // which reads as an unlit box rather than a room with the lights on. The
  // bounce colour is the city's own sodium-lit haze, so the fill is warm, not
  // a neutral grey that would flatten the wood.
  NIGHT: { top: "#04060e", mid: "#0a1224", low: "#1b2b4a", fog: "#0b1322", haze: "#173055", bounce: "#4a5a7a", sun: "#9fc0ff", density: 0.034, sunY: 0.35, sunI: 0.35, amb: 0.38, exposure: 1.32, wet: 0.72 },
};

function skyMaterial(THREE, uniforms) {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms,
    vertexShader: `
      varying vec3 vWorld;
      void main() {
        vWorld = (modelMatrix * vec4(position, 1.0)).xyz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uTop;
      uniform vec3 uMid;
      uniform vec3 uLow;
      uniform vec3 uSun;
      uniform vec3 uSunDir;
      varying vec3 vWorld;
      void main() {
        vec3 dir = normalize(vWorld);
        float h = clamp(dir.y * 0.5 + 0.5, 0.0, 1.0);
        vec3 colour = mix(uLow, uMid, smoothstep(0.42, 0.6, h));
        colour = mix(colour, uTop, smoothstep(0.58, 0.92, h));
        float glow = pow(max(dot(dir, normalize(uSunDir)), 0.0), 24.0);
        colour += uSun * glow * 0.9;
        gl_FragColor = vec4(colour, 1.0);
      }
    `,
  });
}

function facadeTexture(THREE, { base = "#0d1522", lit = "#f2c777", cool = "#7fd8ff", cols = 8, rows = 10, seed = 1 } = {}) {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 128, 128);
  const cw = 128 / cols;
  const ch = 128 / rows;
  for (let x = 0; x < cols; x += 1) {
    for (let y = 0; y < rows; y += 1) {
      // Deterministic pseudo-random, so the tower looks the same every reload.
      const on = ((x * 13 + y * 7 + seed * 5) % 11) < 4;
      ctx.fillStyle = on ? (((x + y + seed) % 5) ? lit : cool) : "#151d2a";
      ctx.globalAlpha = on ? 0.85 : 1;
      ctx.fillRect(x * cw + 1.5, y * ch + 1.5, cw - 3, ch - 3);
    }
  }
  ctx.globalAlpha = 1;
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * A soft radial falloff. This is the cheapest bloom there is: one additive
 * camera-facing sprite per light, against a second render target and a blur
 * pass the district does not have the budget for on a phone.
 */
function glowTexture(THREE) {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext("2d");
  const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, "rgba(255,255,255,1)");
  gradient.addColorStop(0.35, "rgba(255,255,255,0.42)");
  gradient.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 64, 64);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** Bright in the middle, dim at the corners: multiplied over the frame, it is a
 *  vignette without a post-process pass. The centre is the token layer's warm
 *  paper white, not pure white, so the frame keeps the room's warmth. */
function vignetteTexture(THREE) {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 92);
  gradient.addColorStop(0, PRIMITIVES.neutral[50]);
  gradient.addColorStop(0.62, "#efeff3");
  gradient.addColorStop(1, "#7a7d88");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(canvas);
}

/** A small emissive terminal screen, so props glow instead of being flat. */
function screenTexture(THREE, { title = "SHYCODELIX", accent = "#7cf0c0" } = {}) {
  // 512×288 is the smallest size at which a label on a 27-inch monitor is a
  // letter rather than a smear at arm's length on a 2× display.
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 288;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#04070d";
  ctx.fillRect(0, 0, 512, 288);
  ctx.fillStyle = accent;
  ctx.globalAlpha = 0.16;
  for (let y = 0; y < 288; y += 6) ctx.fillRect(0, y, 512, 1);
  ctx.globalAlpha = 1;
  ctx.fillStyle = accent;
  ctx.font = "700 44px ui-monospace, monospace";
  ctx.fillText(title, 28, 72);
  ctx.fillStyle = "rgba(255,255,255,0.72)";
  for (let line = 0; line < 6; line += 1) {
    ctx.fillRect(28, 108 + line * 26, 120 + ((line * 137) % 300), 9);
  }
  ctx.fillStyle = accent;
  ctx.globalAlpha = 0.55;
  ctx.fillRect(28, 268, 456, 2);
  ctx.globalAlpha = 1;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/* ---------------------------------------------------------------------------
   Procedural material set

   The room was eight flat colours and a 64 px panel tile, which is why it read
   as a greybox with lighting. Every surface a visitor stands on or looks at now
   gets a full-resolution canvas map — planks with grain and knots, trowelled
   plaster, a woven rug, quartz, brushed metal, poster art and a night skyline
   through the window. Each one is generated once at 512–2048 px, never
   downscaled, and given the renderer's own anisotropy ceiling so a floor plank
   still reads as a plank at a grazing angle.
   --------------------------------------------------------------------------- */

/** A deterministic generator: the same room every reload, not a new one. */
function seeded(seed) {
  let state = seed >>> 0 || 1;
  return () => {
    state ^= state << 13;
    state >>>= 0;
    state ^= state >> 17;
    state ^= state << 5;
    state >>>= 0;
    return state / 4294967296;
  };
}

function toTexture(THREE, canvas, { repeat = [1, 1], anisotropy = 4, srgb = true } = {}) {
  const map = new THREE.CanvasTexture(canvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(repeat[0], repeat[1]);
  map.anisotropy = anisotropy;
  if (srgb) map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

/** Eight oak boards: staggered seams, grain that bends, and a few knots. */
function oakCanvas() {
  const size = 1024;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  const rand = seeded(4102);
  const plank = size / 8;
  for (let row = 0; row < 8; row += 1) {
    const shift = (row * 137 + Math.floor(rand() * 90)) % size;
    for (let column = -1; column < 3; column += 1) {
      const x = column * (size / 2) + shift;
      const tone = 26 + rand() * 9;
      ctx.fillStyle = `hsl(28 ${34 + rand() * 8}% ${tone}%)`;
      ctx.fillRect(x, row * plank, size / 2, plank);
      // Grain: long, slightly bowed strokes, not noise.
      ctx.save();
      ctx.beginPath();
      ctx.rect(x, row * plank, size / 2, plank);
      ctx.clip();
      for (let line = 0; line < 26; line += 1) {
        const y = row * plank + rand() * plank;
        ctx.strokeStyle = `rgba(18, 10, 5, ${0.05 + rand() * 0.12})`;
        ctx.lineWidth = 0.6 + rand() * 1.6;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.bezierCurveTo(x + size / 8, y + (rand() - 0.5) * 5, x + size / 4, y + (rand() - 0.5) * 7, x + size / 2, y + (rand() - 0.5) * 4);
        ctx.stroke();
      }
      for (let knot = 0; knot < 2; knot += 1) {
        const kx = x + rand() * (size / 2);
        const ky = row * plank + rand() * plank;
        ctx.strokeStyle = "rgba(20, 11, 6, 0.35)";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(kx, ky, 5 + rand() * 6, 2 + rand() * 3, rand() * 3, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
      ctx.fillStyle = "rgba(8, 5, 3, 0.5)";
      ctx.fillRect(x, row * plank, 2, plank);
    }
    ctx.fillStyle = "rgba(8, 5, 3, 0.55)";
    ctx.fillRect(0, row * plank, size, 2);
  }
  return canvas;
}

/** Trowelled plaster: a soft base, faint diagonal passes, and grit. */
function plasterCanvas() {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  const rand = seeded(9931);
  ctx.fillStyle = "#cfbc9d";
  ctx.fillRect(0, 0, size, size);
  for (let band = 0; band < 26; band += 1) {
    ctx.strokeStyle = `rgba(255, 244, 224, ${0.02 + rand() * 0.04})`;
    ctx.lineWidth = 6 + rand() * 22;
    ctx.beginPath();
    const y = rand() * size;
    ctx.moveTo(-20, y);
    ctx.bezierCurveTo(size * 0.3, y + 20, size * 0.6, y - 24, size + 20, y + 8);
    ctx.stroke();
  }
  for (let speck = 0; speck < 2600; speck += 1) {
    ctx.fillStyle = rand() > 0.5 ? "rgba(90, 76, 56, 0.06)" : "rgba(255, 250, 238, 0.08)";
    ctx.fillRect(rand() * size, rand() * size, 1 + rand() * 2, 1 + rand() * 2);
  }
  return canvas;
}

/** A wool rug: a dark body, a border, a woven grid. */
function rugCanvas() {
  const size = 1024;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  const rand = seeded(2207);
  ctx.fillStyle = "#22252d";
  ctx.fillRect(0, 0, size, size);
  ctx.strokeStyle = "rgba(210, 174, 55, 0.5)";
  ctx.lineWidth = 10;
  ctx.strokeRect(44, 44, size - 88, size - 88);
  ctx.strokeStyle = "rgba(210, 174, 55, 0.22)";
  ctx.lineWidth = 3;
  ctx.strokeRect(70, 70, size - 140, size - 140);
  for (let y = 80; y < size - 80; y += 8) {
    ctx.fillStyle = `rgba(255, 255, 255, ${0.012 + rand() * 0.018})`;
    ctx.fillRect(80, y, size - 160, 3);
  }
  for (let dot = 0; dot < 5000; dot += 1) {
    ctx.fillStyle = rand() > 0.5 ? "rgba(0, 0, 0, 0.12)" : "rgba(255, 255, 255, 0.03)";
    ctx.fillRect(76 + rand() * (size - 152), 76 + rand() * (size - 152), 2, 2);
  }
  return canvas;
}

/** Quartz: warm white, grey aggregate, two faint veins. */
function quartzCanvas() {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  const rand = seeded(6113);
  ctx.fillStyle = "#f1ede4";
  ctx.fillRect(0, 0, size, size);
  for (let fleck = 0; fleck < 4200; fleck += 1) {
    const shade = 150 + Math.floor(rand() * 70);
    ctx.fillStyle = `rgba(${shade}, ${shade - 6}, ${shade - 14}, ${0.1 + rand() * 0.25})`;
    ctx.fillRect(rand() * size, rand() * size, 1 + rand() * 2.4, 1 + rand() * 2);
  }
  for (let vein = 0; vein < 2; vein += 1) {
    ctx.strokeStyle = `rgba(120, 116, 108, ${0.16 + rand() * 0.08})`;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(rand() * size, 0);
    ctx.bezierCurveTo(rand() * size, size * 0.3, rand() * size, size * 0.7, rand() * size, size);
    ctx.stroke();
  }
  return canvas;
}

/** Poster art: a banded field, a sun, and the title set for reading at 2 m. */
function artCanvas({ title, kicker, hue = 24 }) {
  const w = 512;
  const h = 768;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, `hsl(${hue} 46% 12%)`);
  sky.addColorStop(0.55, `hsl(${hue + 8} 58% 34%)`);
  sky.addColorStop(1, `hsl(${hue + 26} 62% 58%)`);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "rgba(255, 214, 150, 0.85)";
  ctx.beginPath();
  ctx.arc(w * 0.66, h * 0.3, w * 0.16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(8, 10, 14, 0.72)";
  ctx.beginPath();
  ctx.moveTo(0, h * 0.74);
  ctx.lineTo(w * 0.26, h * 0.58);
  ctx.lineTo(w * 0.46, h * 0.72);
  ctx.lineTo(w * 0.62, h * 0.62);
  ctx.lineTo(w * 0.86, h * 0.78);
  ctx.lineTo(w, h * 0.7);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "rgba(255, 255, 255, 0.9)";
  ctx.font = "600 20px system-ui, sans-serif";
  ctx.fillText(kicker.toUpperCase(), 44, 64);
  ctx.fillStyle = "#fff8ea";
  ctx.font = "800 62px system-ui, sans-serif";
  const words = title.split(" ");
  words.forEach((word, index) => ctx.fillText(word, 44, h - 132 + index * 62));
  ctx.fillStyle = "rgba(255, 255, 255, 0.5)";
  ctx.fillRect(44, h - 58, w - 88, 2);
  return canvas;
}

/** The view out of the window: a night skyline with lit windows and water. */
function cityCanvas() {
  const w = 2048;
  const h = 640;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  const rand = seeded(77);
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, "#04060f");
  sky.addColorStop(0.55, "#16233c");
  sky.addColorStop(0.78, "#3a4a63");
  sky.addColorStop(1, "#0a111d");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);
  for (let tower = 0; tower < 46; tower += 1) {
    const bw = 42 + rand() * 90;
    const bx = rand() * (w - bw);
    const bh = 90 + rand() * 380;
    ctx.fillStyle = `rgba(7, 10, 18, ${0.75 + rand() * 0.25})`;
    ctx.fillRect(bx, h * 0.78 - bh, bw, bh);
    for (let wy = h * 0.78 - bh + 12; wy < h * 0.78 - 8; wy += 14) {
      for (let wx = bx + 6; wx < bx + bw - 6; wx += 12) {
        if (rand() > 0.62) {
          ctx.fillStyle = rand() > 0.78 ? "rgba(127, 216, 255, 0.85)" : "rgba(255, 214, 150, 0.9)";
          ctx.fillRect(wx, wy, 5, 7);
        }
      }
    }
    if (rand() > 0.7) {
      ctx.fillStyle = "rgba(255, 90, 120, 0.8)";
      ctx.fillRect(bx + bw * 0.4, h * 0.78 - bh - 4, 5, 5);
    }
  }
  // Water: the skyline repeated and smeared downward.
  const water = ctx.createLinearGradient(0, h * 0.78, 0, h);
  water.addColorStop(0, "rgba(24, 44, 70, 0.85)");
  water.addColorStop(1, "rgba(4, 8, 14, 1)");
  ctx.fillStyle = water;
  ctx.fillRect(0, h * 0.78, w, h * 0.22);
  for (let streak = 0; streak < 220; streak += 1) {
    ctx.fillStyle = rand() > 0.5 ? "rgba(120, 190, 255, 0.18)" : "rgba(255, 210, 150, 0.16)";
    ctx.fillRect(rand() * w, h * 0.79 + rand() * h * 0.2, 2 + rand() * 26, 2);
  }
  return canvas;
}

/** The desk display: a dark dashboard with a real chart, not four grey bars. */
function dashboardCanvas() {
  const w = 1024;
  const h = 576;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  const rand = seeded(31);
  ctx.fillStyle = "#070b12";
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#0c1420";
  ctx.fillRect(0, 0, w, 54);
  ctx.fillStyle = "#7cf0c0";
  ctx.font = "700 24px ui-monospace, monospace";
  ctx.fillText("SHYCODELIX · STUDIO", 24, 36);
  ctx.fillStyle = "rgba(255, 255, 255, 0.45)";
  ctx.font = "500 16px ui-monospace, monospace";
  ctx.fillText("LIVE  ·  60 FPS  ·  WASM OK", w - 360, 36);
  // Left column: a stack of panels.
  for (let row = 0; row < 4; row += 1) {
    ctx.fillStyle = "rgba(255, 255, 255, 0.045)";
    ctx.fillRect(24, 78 + row * 112, 268, 96);
    ctx.fillStyle = "#ffd76a";
    ctx.fillRect(40, 96 + row * 112, 8, 8);
    ctx.fillStyle = "rgba(255, 255, 255, 0.5)";
    ctx.fillRect(60, 96 + row * 112, 120 + rand() * 90, 8);
    ctx.fillStyle = "rgba(255, 255, 255, 0.9)";
    ctx.font = "700 26px ui-monospace, monospace";
    ctx.fillText(["482", "96.4", "1.2M", "12"][row], 40, 142 + row * 112);
  }
  // Main chart.
  ctx.strokeStyle = "rgba(255, 255, 255, 0.08)";
  for (let grid = 0; grid < 5; grid += 1) {
    ctx.beginPath();
    ctx.moveTo(316, 96 + grid * 88);
    ctx.lineTo(w - 24, 96 + grid * 88);
    ctx.stroke();
  }
  ctx.strokeStyle = "#7cf0c0";
  ctx.lineWidth = 3;
  ctx.beginPath();
  let y = 330;
  for (let x = 316; x < w - 24; x += 18) {
    y += (rand() - 0.5) * 26;
    y = Math.min(470, Math.max(120, y));
    if (x === 316) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.fillStyle = "rgba(124, 240, 192, 0.14)";
  ctx.lineTo(w - 24, h - 30);
  ctx.lineTo(316, h - 30);
  ctx.closePath();
  ctx.fill();
  return canvas;
}

/**
 * Build the renderer. Resolves to `null` when WebGL or the three module is not
 * available — the caller then keeps the 2D canvas, which is exactly what the
 * low-poly mode draws anyway.
 */
export async function createRenderer(canvas, { props = [], map = [], seed = "bayshore" } = {}) {
  /* Boot timings, so a review can attribute a slow first body instead of
     guessing: when the renderer started, when the geometry was up, when the
     loader started, and when each row mounted. `stats().atmosphere.timings`
     carries them. */
  const timings = { startedAt: Math.round(performance.now()), sceneBuilt: null, loaderStart: null, firstMount: null, rows: {} };
  let THREE;
  try {
    THREE = await import("three");
  } catch {
    return null;
  }

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance", stencil: false });
  } catch {
    return null;
  }

  const size = () => ({
    width: Math.max(1, canvas.clientWidth || 1280),
    height: Math.max(1, canvas.clientHeight || 720),
  });
  const initial = size();
  // Full devicePixelRatio: the adaptive governor in `setScale` is the only thing
  // allowed to trade sharpness for frames, and it says so in `stats()`.
  renderer.setPixelRatio(window.devicePixelRatio || 1);
  renderer.setSize(initial.width, initial.height, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(68, initial.width / initial.height, 0.04, 140);

  /* ---------- environment ----------
     A standard material with nothing to reflect is a flat colour, which is most
     of why the glass, the quartz and the car looked like painted cardboard. One
     tiny emissive room is enough to give them a sky; PMREM is generated once at
     boot, not per frame. */
  {
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0x0a1018);
    const shell = new THREE.Mesh(new THREE.BoxGeometry(14, 9, 14), new THREE.MeshBasicMaterial({ color: 0x151b26, side: THREE.BackSide }));
    envScene.add(shell);
    const warm = new THREE.Mesh(new THREE.PlaneGeometry(9, 1.2), new THREE.MeshBasicMaterial({ color: 0xffdcb0 }));
    warm.position.set(0, 3.9, 0);
    warm.rotation.x = Math.PI / 2;
    envScene.add(warm);
    const windowPane = new THREE.Mesh(new THREE.PlaneGeometry(7, 3.4), new THREE.MeshBasicMaterial({ color: 0x2f5d94 }));
    windowPane.position.set(0, 2.2, -6.9);
    envScene.add(windowPane);
    const neon = new THREE.Mesh(new THREE.PlaneGeometry(3, 1), new THREE.MeshBasicMaterial({ color: 0xff6a3d }));
    neon.position.set(-6.9, 1.8, 1);
    neon.rotation.y = Math.PI / 2;
    envScene.add(neon);
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(envScene, 0.05);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.75;
    pmrem.dispose();
    envScene.traverse((object) => {
      object.geometry?.dispose?.();
      object.material?.dispose?.();
    });
  }

  /* ---------- the real environment map ----------
     The synthetic room above is the floor, not the ceiling: it gives a material
     something to reflect, but it is one grey box. A CC0 HDRI of a real city
     square is what makes a photoscanned bench, a car roof and a wet street read
     as lit by the same sky. It loads after first paint (1.5 MB, PMREM'd once),
     and if it never arrives the synthetic room stays — a downgrade, not a hole.
     Both maps are CC0 from Poly Haven; the manifest carries their hashes. */
  const envMaps = { day: null, night: null };
  let envWanted = "day";
  {
    const pmrem = new THREE.PMREMGenerator(renderer);
    const load = async (slot, url) => {
      const { RGBELoader } = await import("three/examples/jsm/loaders/RGBELoader.js");
      const hdr = await new RGBELoader().loadAsync(url);
      hdr.mapping = THREE.EquirectangularReflectionMapping;
      envMaps[slot] = pmrem.fromEquirectangular(hdr).texture;
      hdr.dispose();
      if (slot === envWanted) {
        scene.environment = envMaps[slot];
      }
    };
    load("day", "/assets/open-world/env/city-day-1k.hdr").catch(() => {});
    load("night", "/assets/open-world/env/city-night-1k.hdr").catch(() => {});
  }
  /** Pick the map the hour wants, once it has arrived. */
  function applyEnvironment(phaseName) {
    const slot = phaseName === "NIGHT" ? "night" : "day";
    envWanted = slot;
    if (envMaps[slot]) {
      scene.environment = envMaps[slot];
    }
  }

  /* ---------- sky, sun, fog ---------- */
  const skyUniforms = {
    uTop: { value: new THREE.Color(SKY.NIGHT.top) },
    uMid: { value: new THREE.Color(SKY.NIGHT.mid) },
    uLow: { value: new THREE.Color(SKY.NIGHT.low) },
    uSun: { value: new THREE.Color(SKY.NIGHT.sun) },
    uSunDir: { value: new THREE.Vector3(0.3, 0.4, 1) },
  };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(90, 32, 16), skyMaterial(THREE, skyUniforms));
  sky.frustumCulled = false;
  scene.add(sky);

  const sun = new THREE.Mesh(
    new THREE.SphereGeometry(2.2, 16, 12),
    new THREE.MeshBasicMaterial({ color: SKY.NIGHT.sun, transparent: true, opacity: 0.9, fog: false }),
  );
  scene.add(sun);

  scene.fog = new THREE.FogExp2(new THREE.Color(SKY.NIGHT.fog), SKY.NIGHT.density);

  /* ---------- lights ---------- */
  const hemi = new THREE.HemisphereLight(new THREE.Color("#243247"), new THREE.Color("#0a0b10"), 0.6);
  scene.add(hemi);

  const key = new THREE.DirectionalLight(0xffffff, 1.6);
  key.position.set(6, 9, 4);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = -13;
  key.shadow.camera.right = 13;
  key.shadow.camera.top = 13;
  key.shadow.camera.bottom = -13;
  key.shadow.camera.near = 1;
  key.shadow.camera.far = 40;
  key.shadow.bias = -0.0008;
  // Soft, not smeared: a 2.5 texel radius is a contact shadow with a penumbra,
  // where the default 1 reads as a hard stencil under a photoscanned prop.
  key.shadow.radius = 2.5;
  // The district is centred on the map, not the origin: a light aimed at (0,0,0)
  // would throw its shadow camera at the corner of the room.
  key.target.position.set(8, 0, 6);
  scene.add(key, key.target);

  // The screen's own spill: a warm fill at the desk, not in the middle of the
  // ceiling. It is what puts the keyboard and the mug in the monitors' light.
  const warmFill = new THREE.PointLight(0xffc78a, 5, 9, 1.4);
  warmFill.position.set(7.6, 1.2, 2.4);
  scene.add(warmFill);

  // The room's own bounce. A point light low in the studio only reaches what it
  // faces, so the ceiling stayed black; this one sits at head height and washes
  // the slab and the wall tops, which is the light a real room gets back off its
  // floor. No shadows: it is fill, and a second shadow map at night costs a
  // phone frame it does not need to spend.
  const interiorBounce = new THREE.PointLight(0xffd9b0, 7, 11, 1.6);
  interiorBounce.position.set(8, 2.1, 4.6);
  scene.add(interiorBounce);

  const neonA = new THREE.PointLight(0xff7a1a, 0, 12, 1.5);
  neonA.position.set(3.5, 2, 9.2);
  const neonB = new THREE.PointLight(0x38e1ff, 0, 12, 1.5);
  neonB.position.set(12.2, 2, 9.2);
  scene.add(neonA, neonB);

  /* ---------- wet asphalt ----------
     What makes a night street read as a place is not more lights: it is what the
     road does with the ones already there. Two pieces carry it — the asphalt's
     own specular response, which `applyMood` sets from the wetness of the hour,
     and a pool of stretched additive quads under each source. The pools are one
     instanced draw, so the effect costs a matrix set once and nothing per frame. */
  // Positioned against the lane the visitor actually walks and drives, and long
  // side is along the lane: a reflection on asphalt is a streak toward the
  // light, and a square patch reads as a decal instead.
  const POOLS = [
    { x: 3.5, z: 9.5, color: 0xff7a1a, w: 1.5, d: 4.2 },
    { x: 12.2, z: 9.5, color: 0x38e1ff, w: 1.5, d: 4.2 },
    { x: 4.6, z: 9.6, color: 0xffb347, w: 2.2, d: 2.6 },
    { x: 10.2, z: 9.6, color: 0xffb347, w: 2.2, d: 2.6 },
    { x: 14.0, z: 9.6, color: 0xffb347, w: 1.8, d: 2.2 },
    { x: 7.4, z: 10.6, color: 0xfff3c4, w: 1.2, d: 3.2 },
    { x: 9.2, z: 8.8, color: 0xff4a6b, w: 1.1, d: 2.8 },
    { x: 1.9, z: 8.6, color: 0xffd76a, w: 1.0, d: 2.6 },
    { x: 6.0, z: 11.4, color: 0x38e1ff, w: 0.9, d: 2.2 },
    { x: 11.4, z: 10.8, color: 0xc48bff, w: 0.9, d: 2.2 },
  ];
  // A wet street reflects the sign above it more than it reflects the sky, so
  // the streaks are additive and bright rather than a dark puddle texture.
  const POOL_BASE_OPACITY = 0.12;
  const POOL_WET_OPACITY = 0.62;
  const poolGeometry = new THREE.PlaneGeometry(1, 1);
  const poolMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const pools = new THREE.InstancedMesh(poolGeometry, poolMaterial, POOLS.length);
  pools.frustumCulled = false;
  {
    const dummy = new THREE.Object3D();
    const tint = new THREE.Color();
    POOLS.forEach((spot, index) => {
      dummy.position.set(spot.x, 0.012, spot.z);
      dummy.rotation.set(-Math.PI / 2, 0, 0);
      dummy.scale.set(spot.w, spot.d, 1);
      dummy.updateMatrix();
      pools.setMatrixAt(index, dummy.matrix);
      pools.setColorAt(index, tint.set(spot.color));
    });
    pools.instanceMatrix.needsUpdate = true;
    if (pools.instanceColor) pools.instanceColor.needsUpdate = true;
  }
  scene.add(pools);

  /* Sign glow: the halo the fog and the exposure cannot fake on their own. */
  const glows = new THREE.Group();
  const glowMap = glowTexture(THREE);
  for (const [x, z, color, lightSize] of [[3.5, 9.2, 0xff7a1a, 3.6], [12.2, 9.2, 0x38e1ff, 3.4], [8, 12.4, 0xffd7a0, 2.4]]) {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowMap, color, transparent: true, opacity: 0.34, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    sprite.position.set(x, 2.1, z);
    sprite.scale.setScalar(lightSize);
    glows.add(sprite);
  }
  scene.add(glows);

  /* The car's own light on the road: headlights ahead, tail lamps behind. They
     only exist on a wet street, which is what tells a visitor it is wet without
     a splash effect anywhere in the frame. */
  const carWet = new THREE.Group();
  const beamGeometry = new THREE.PlaneGeometry(2.6, 1.4);
  const tailGeometry = new THREE.PlaneGeometry(1.2, 0.9);
  const beam = new THREE.Mesh(beamGeometry, new THREE.MeshBasicMaterial({ color: 0xfff3c4, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  beam.rotation.x = -Math.PI / 2;
  beam.position.set(2.4, 0.014, 0);
  const tailStreak = new THREE.Mesh(tailGeometry, new THREE.MeshBasicMaterial({ color: 0xff3344, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  tailStreak.rotation.x = -Math.PI / 2;
  tailStreak.position.set(-1.4, 0.014, 0);
  carWet.add(beam, tailStreak);
  carWet.visible = false;
  scene.add(carWet);

  /* Vignette: a plane on the lens that multiplies the frame. It is sized from
     the lens in `render`, because a vignette that does not follow the fov is a
     grey band at the edge of a wide shot. */
  const vignetteGeometry = new THREE.PlaneGeometry(1, 1);
  // `premultipliedAlpha` is not optional here: three's multiply blend assumes
  // premultiplied colour and warns on every draw without it.
  const vignetteMaterial = new THREE.MeshBasicMaterial({ map: vignetteTexture(THREE), transparent: true, premultipliedAlpha: true, blending: THREE.MultiplyBlending, depthTest: false, depthWrite: false, fog: false });
  const vignette = new THREE.Mesh(vignetteGeometry, vignetteMaterial);
  vignette.position.set(0, 0, -0.6);
  vignette.frustumCulled = false;
  vignette.renderOrder = 999;
  camera.add(vignette);
  scene.add(camera);

  /* ---------- materials ---------- */
  const anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const floorMap = toTexture(THREE, oakCanvas(), { repeat: [5, 2.2], anisotropy });
  const wallMap = toTexture(THREE, plasterCanvas(), { repeat: [3, 1.4], anisotropy });
  const rugMap = toTexture(THREE, rugCanvas(), { repeat: [1, 1], anisotropy });
  const quartzMap = toTexture(THREE, quartzCanvas(), { repeat: [3, 1.2], anisotropy });
  const cityMap = toTexture(THREE, cityCanvas(), { repeat: [1, 1], anisotropy });
  const dashMap = toTexture(THREE, dashboardCanvas(), { repeat: [1, 1], anisotropy });

  const interiorWall = new THREE.MeshStandardMaterial({ map: wallMap, color: 0xe7d7bb, roughness: 0.9, metalness: 0.02 });
  const streetWall = new THREE.MeshStandardMaterial({ color: 0x232b38, roughness: 0.72, metalness: 0.18 });
  const glassWall = new THREE.MeshPhysicalMaterial({
    color: 0x0f2236, roughness: 0.06, metalness: 0.12, transparent: true, opacity: 0.42,
    clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 1.5,
  });
  const towerMat = new THREE.MeshStandardMaterial({
    map: facadeTexture(THREE, { seed: 3 }),
    emissiveMap: facadeTexture(THREE, { seed: 3 }),
    emissive: 0xffffff,
    emissiveIntensity: 0.75,
    roughness: 0.55,
    metalness: 0.3,
  });
  const streetFloor = new THREE.MeshPhysicalMaterial({
    color: 0x0a0e15, roughness: 0.34, metalness: 0.06, clearcoat: 1, clearcoatRoughness: 0.12,
  });
  const interiorFloor = new THREE.MeshPhysicalMaterial({ map: floorMap, color: 0xffffff, roughness: 0.52, metalness: 0.04, clearcoat: 0.4, clearcoatRoughness: 0.42 });
  const ceilingMat = new THREE.MeshStandardMaterial({ color: 0x232630, roughness: 0.85, metalness: 0.05 });
  const neonMat = (color) => new THREE.MeshBasicMaterial({ color });
  const metal = new THREE.MeshStandardMaterial({ color: 0x2a2f3a, roughness: 0.34, metalness: 0.85 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x14161d, roughness: 0.55, metalness: 0.45 });
  const wood = new THREE.MeshStandardMaterial({ map: floorMap, color: 0xb08a63, roughness: 0.62, metalness: 0.04 });
  const bone = new THREE.MeshStandardMaterial({ color: 0xe8e2d4, roughness: 0.55, metalness: 0.05 });
  const deskMat = new THREE.MeshPhysicalMaterial({ map: quartzMap, color: 0xffffff, roughness: 0.3, metalness: 0.06, clearcoat: 0.6, clearcoatRoughness: 0.18 });
  const rugMat = new THREE.MeshStandardMaterial({ map: rugMap, roughness: 0.97, metalness: 0 });
  const screenMat = new THREE.MeshStandardMaterial({ map: dashMap, emissiveMap: dashMap, emissive: 0xffffff, emissiveIntensity: 1.1, roughness: 0.22, metalness: 0 });
  // R-013 #8: the one reflective surface in the room. A screen reads as glass
  // because the sky is on it, and one plane of it is a bounded cost — a mirrored
  // floor would be a second render of the district. The environment map is the
  // scene's own, so the reflection is free of a second load.
  const screenGlass = new THREE.MeshPhysicalMaterial({
    color: 0xffffff, metalness: 1, roughness: 0.045, envMapIntensity: 1.6,
    transparent: true, opacity: 0.34, depthWrite: false,
  });
  const cityMat = new THREE.MeshBasicMaterial({ map: cityMap, toneMapped: false });
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x14171e, roughness: 0.35, metalness: 0.7 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xc9a24a, roughness: 0.28, metalness: 1 });
  const leatherMat = new THREE.MeshStandardMaterial({ color: 0x191b21, roughness: 0.5, metalness: 0.05 });

  /* ---------- geometry: floors ---------- */
  const width = (map[0] || "").length || 16;
  const depth = map.length || 12;
  const indoor = new THREE.Mesh(new THREE.PlaneGeometry(width, 7), interiorFloor);
  indoor.rotation.x = -Math.PI / 2;
  indoor.position.set(width / 2, 0, 3.5);
  indoor.receiveShadow = true;
  scene.add(indoor);

  // A rug under the desk. Without a change of surface, a desk in a 15 m room is
  // a prop dropped in a warehouse.
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 3.9), rugMat);
  rug.rotation.x = -Math.PI / 2;
  rug.position.set(7.7, 0.004, 3.15);
  rug.receiveShadow = true;
  scene.add(rug);

  /* ---------- the architectural shell ----------
     The room is a grid of one-metre cells and its walls are the only geometry a
     visitor ever sees the inside of, so the shell is generated from the map
     rather than hand-placed: every interior wall face gets a baseboard run, a
     crown mould above it and an LED cove tucked under the crown. Deriving the
     runs from the map is what makes a doorway a gap in the trim instead of
     something somebody has to remember to shorten.

     `faces` is that derivation: one entry per wall face a person can look at.
     A face is one metre long by construction (a cell is a metre), which is why
     the trim can be one instanced box per face rather than a merge pass. */
  const baseGeo = new THREE.BoxGeometry(1, 1, 1);
  const SHELL_DEPTH = 7; // the interior floor is seven cells deep
  const isSolidCell = (x, z) => {
    const cell = (map[z] || "")[x];
    return Boolean(cell) && cell !== "0";
  };
  const faces = [];
  for (let z = 0; z < SHELL_DEPTH; z += 1) {
    for (let x = 0; x < width; x += 1) {
      if (isSolidCell(x, z)) continue;
      for (const [dx, dz] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
        if (isSolidCell(x + dx, z + dz)) faces.push({ x, z, dx, dz });
      }
    }
  }

  // One instanced pass per trim profile. `thickness` is how far the profile
  // stands proud of the plaster, and every profile is inset by `SKIN` so no two
  // coplanar faces ever share a depth — that is the whole anti-z-fight rule.
  const SKIN = 0.004;
  const shellPass = (material, { height, lift, thickness, castShadow = true }) => {
    const geometry = new THREE.BoxGeometry(1, height, thickness);
    const mesh = new THREE.InstancedMesh(geometry, material, Math.max(1, faces.length));
    mesh.count = faces.length;
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    const dummy = new THREE.Object3D();
    faces.forEach((face, index) => {
      const alongX = face.dx === 0;
      dummy.position.set(
        face.x + 0.5 + face.dx * (0.5 - thickness / 2 - SKIN),
        lift + height / 2,
        face.z + 0.5 + face.dz * (0.5 - thickness / 2 - SKIN),
      );
      dummy.rotation.set(0, alongX ? 0 : Math.PI / 2, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      mesh.setMatrixAt(index, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    scene.add(mesh);
    return mesh;
  };

  const trimMaterial = frameMat;
  shellPass(trimMaterial, { height: 0.11, lift: 0, thickness: 0.03 });
  shellPass(trimMaterial, { height: 0.085, lift: WALL_HEIGHT - 0.085, thickness: 0.032 });
  // The cove is the light source the ceiling panels are pretending to be: a
  // warm emissive bead sitting in the shadow of the crown, which is what makes
  // a flat ceiling read as a lit architectural cove rather than a lid.
  shellPass(new THREE.MeshBasicMaterial({ color: 0xffd9a8 }), {
    height: 0.022,
    lift: WALL_HEIGHT - 0.13,
    thickness: 0.014,
    castShadow: false,
  });

  // Inside corner pillars: 0.22 m square, full height, at the four corners of
  // the interior. They are what gives the shell a thickness to read against at
  // the corners, where two trim runs would otherwise meet in a mitre nobody can
  // model on a 1 m grid.
  const PILLAR = 0.22;
  for (const [px, pz] of [[1, 1], [width - 2, 1], [1, SHELL_DEPTH - 1], [width - 2, SHELL_DEPTH - 1]]) {
    const pillar = new THREE.Mesh(baseGeo, interiorWall);
    pillar.scale.set(PILLAR, WALL_HEIGHT, PILLAR);
    pillar.position.set(px, WALL_HEIGHT / 2, pz);
    pillar.castShadow = true;
    pillar.receiveShadow = true;
    scene.add(pillar);
  }

  // The doorway into the town, cased: a header at 2.15 m and two 0.22 m jambs
  // give the opening a reveal, so stepping out is a threshold in a wall rather
  // than a gap where the geometry stopped.
  const DOOR_LOW = 2.15;
  const doorwayHeader = new THREE.Mesh(baseGeo, frameMat);
  doorwayHeader.scale.set(4, WALL_HEIGHT - DOOR_LOW, 0.3);
  doorwayHeader.position.set(6, DOOR_LOW + (WALL_HEIGHT - DOOR_LOW) / 2, 7.4);
  doorwayHeader.castShadow = true;
  scene.add(doorwayHeader);
  for (const jambX of [4.11, 7.89]) {
    const jamb = new THREE.Mesh(baseGeo, interiorWall);
    jamb.scale.set(0.22, DOOR_LOW, 0.34);
    jamb.position.set(jambX, DOOR_LOW / 2, 7.38);
    jamb.castShadow = true;
    jamb.receiveShadow = true;
    scene.add(jamb);
  }
  const threshold = new THREE.Mesh(baseGeo, brassMat);
  threshold.scale.set(3.6, 0.02, 0.34);
  threshold.position.set(6, 0.011, 7.38);
  threshold.receiveShadow = true;
  scene.add(threshold);

  // The north wall is glass across two cells. Mullions give it a scale, and the
  // skyline behind it gives the room somewhere to look: a window onto fog is a
  // grey rectangle.
  const mullion = (x, y, z, sx, sy, sz) => {
    const bar = new THREE.Mesh(baseGeo, frameMat);
    bar.scale.set(sx, sy, sz);
    bar.position.set(x, y, z);
    bar.castShadow = true;
    scene.add(bar);
  };
  for (const x of [5, 6, 7]) mullion(x, 1.3, 0.56, 0.055, 2.6, 0.1);
  mullion(6, 2.62, 0.56, 2.05, 0.07, 0.12);
  mullion(6, 0.04, 0.56, 2.05, 0.09, 0.16);
  const skylineView = new THREE.Mesh(new THREE.PlaneGeometry(9, 5.2), cityMat);
  skylineView.position.set(6, 2.6, -2.6);
  scene.add(skylineView);

  /* ---------- the window's light ----------
     A sun patch on the floor plus a soft quad standing in the beam. Two planes,
     no shadow-casting spot, and it is what makes the room read as lit from
     outside rather than from a lamp in the ceiling. */
  const sunPatch = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 3.4), new THREE.MeshBasicMaterial({ map: glowMap, color: 0xffd9a0, transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false }));
  sunPatch.rotation.x = -Math.PI / 2;
  sunPatch.position.set(6, 0.02, 2.9);
  scene.add(sunPatch);

  const shaft = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 4.6), new THREE.MeshBasicMaterial({ map: glowMap, color: 0xffe3b4, transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  shaft.position.set(6, 1.35, 2.2);
  shaft.rotation.set(-0.62, 0, 0);
  scene.add(shaft);

  // Dust in the beam: 140 points, no update cost, and it is why the shaft is a
  // volume rather than a decal.
  const dustCount = 140;
  const dustPositions = new Float32Array(dustCount * 3);
  for (let index = 0; index < dustCount; index += 1) {
    dustPositions[index * 3] = 4.4 + Math.random() * 3.2;
    dustPositions[index * 3 + 1] = 0.2 + Math.random() * 2.2;
    dustPositions[index * 3 + 2] = 0.8 + Math.random() * 3.4;
  }
  const dustGeometry = new THREE.BufferGeometry();
  dustGeometry.setAttribute("position", new THREE.BufferAttribute(dustPositions, 3));
  const dust = new THREE.Points(dustGeometry, new THREE.PointsMaterial({ color: 0xffe3b4, size: 0.02, transparent: true, opacity: 0.5, depthWrite: false }));
  scene.add(dust);

  const street = new THREE.Mesh(new THREE.PlaneGeometry(width, Math.max(1, depth - 7)), streetFloor);
  street.rotation.x = -Math.PI / 2;
  street.position.set(width / 2, 0.002, 7 + Math.max(1, depth - 7) / 2);
  street.receiveShadow = true;
  scene.add(street);

  // Lane markings: emissive strips, which is what sells "road" from above.
  for (let x = 0.6; x < width; x += 2.4) {
    const dash = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.08), neonMat(0xd7e8ff));
    dash.rotation.x = -Math.PI / 2;
    dash.position.set(x, 0.01, 9.5);
    scene.add(dash);
  }

  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(width, 7), ceilingMat);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(width / 2, WALL_HEIGHT, 3.5);
  scene.add(ceiling);

  // Coffers and light panels. A ceiling with structure reads as the top of a
  // room; the panels are what the two warm lights below are pretending to come
  // from, which is what stops the penthouse being a dark box with a lamp.
  for (let bay = 0; bay < 3; bay += 1) {
    const coffer = new THREE.Mesh(baseGeo, ceilingMat);
    coffer.scale.set(width - 1.4, 0.18, 0.16);
    coffer.position.set(width / 2, WALL_HEIGHT - 0.09, 1.5 + bay * 2.1);
    coffer.castShadow = true;
    scene.add(coffer);
  }
  const panelGeo = new THREE.PlaneGeometry(3.6, 0.5);
  const panelMat = new THREE.MeshBasicMaterial({ color: 0xffe8c8 });
  const interiorLights = [];
  for (const [px, pz, base] of [[4.5, 3.2, 7], [9.8, 3.3, 7], [7.5, 1.35, 3.2]]) {
    const panel = new THREE.Mesh(panelGeo, panelMat);
    panel.rotation.x = Math.PI / 2;
    panel.position.set(px, WALL_HEIGHT - 0.03, pz);
    scene.add(panel);
    // The desk panel is cool because it sits in front of the monitor: a warm
    // key and a cool fill is what tells a screen from a lamp.
    const lamp = new THREE.PointLight(px === 7.5 ? 0xbfe4ff : 0xffdfb6, base, 11, 1.6);
    lamp.position.set(px, WALL_HEIGHT - 0.22, pz);
    lamp.userData.base = base;
    scene.add(lamp);
    interiorLights.push(lamp);
  }

  /* ---------- geometry: walls from the same map ---------- */
  const wallGeo = new THREE.BoxGeometry(CELL, 1, CELL);
  for (let z = 0; z < depth; z += 1) {
    const row = map[z] || "";
    for (let x = 0; x < row.length; x += 1) {
      const cell = row[x];
      if (!cell || cell === "0") continue;
      const isTower = cell === "3";
      const isWindow = cell === "2";
      const height = isTower ? TOWER_HEIGHT : WALL_HEIGHT;
      const material = isTower ? towerMat : isWindow ? glassWall : (z < 7 ? interiorWall : streetWall);
      const mesh = new THREE.Mesh(wallGeo, material);
      mesh.scale.y = height;
      mesh.position.set(x + 0.5, height / 2, z + 0.5);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      scene.add(mesh);
      if (isTower) {
        const strip = new THREE.Mesh(
          new THREE.BoxGeometry(CELL * 0.92, 0.05, 0.02),
          neonMat(Math.random() > 0.5 ? 0xff4a6b : 0x38e1ff),
        );
        strip.position.set(x + 0.5, 1.1, z + 0.5 - 0.51);
        scene.add(strip);
      }
    }
  }

  /* ---------- props ---------- */
  const propMeshes = new Map();
  const screenFor = (title, accent) => new THREE.MeshBasicMaterial({ map: screenTexture(THREE, { title, accent }) });

  function buildProp(id) {
    const group = new THREE.Group();
    const add = (geometry, material, position, scale) => {
      const mesh = new THREE.Mesh(geometry, material);
      if (position) mesh.position.set(...position);
      if (scale) mesh.scale.set(...scale);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);
      return mesh;
    };
    const box = new THREE.BoxGeometry(1, 1, 1);

    switch (id) {
      case "monitor": {
        // The desk the room is built around: a 5.2 m quartz top on steel legs,
        // three displays, a task light and a chair pulled out of it. A studio is
        // not a single monitor on a stool.
        add(box, deskMat, [0, 0.72, 0], [5.2, 0.08, 1.04]);
        for (const legX of [-2.34, 2.34]) {
          for (const legZ of [-0.38, 0.38]) {
            add(box, frameMat, [legX, 0.34, legZ], [0.055, 0.68, 0.055]);
          }
        }
        add(box, metal, [0, 0.38, -0.48], [4.9, 0.48, 0.04]);
        // Centre display (ultrawide) and two angled sides.
        add(box, frameMat, [0, 1.3, -0.38], [1.66, 0.96, 0.06]);
        add(new THREE.PlaneGeometry(1.56, 0.86), screenMat, [0, 1.3, -0.345]);
        add(new THREE.PlaneGeometry(1.56, 0.86), screenGlass, [0, 1.3, -0.34]);
        for (const side of [-1, 1]) {
          const shell = add(box, frameMat, [side * 1.08, 1.24, -0.34], [1.0, 0.64, 0.05]);
          shell.rotation.y = side * 0.34;
          const face = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.56), screenFor(side < 0 ? "TOOLS" : "STREAM", side < 0 ? "#7cf0c0" : "#ffd76a"));
          face.position.set(side * 1.08, 1.24, -0.3);
          face.rotation.y = side * 0.34;
          group.add(face);
        }
        add(box, frameMat, [0, 0.82, -0.42], [0.5, 0.04, 0.28]);
        add(box, frameMat, [0, 1.02, -0.44], [0.06, 0.4, 0.06]);
        add(new THREE.SphereGeometry(0.085, 14, 10), neonMat(0xffe3b4), [1.92, 1.06, -0.24]);
        add(new THREE.CylinderGeometry(0.03, 0.03, 0.3, 8), metal, [1.92, 0.9, -0.24]);
        // The chair, turned a little: the room is being worked in, not staged.
        const chair = new THREE.Group();
        chair.position.set(0.3, 0, 1.16);
        chair.rotation.y = 0.42;
        const seat = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.1, 0.56), leatherMat);
        seat.position.set(0, 0.48, 0);
        const backRest = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.64, 0.08), leatherMat);
        backRest.position.set(0, 0.8, -0.26);
        backRest.rotation.x = -0.12;
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.055, 0.34, 10), metal);
        post.position.set(0, 0.28, 0);
        chair.add(seat, backRest, post);
        for (let spoke = 0; spoke < 5; spoke += 1) {
          const angle = (spoke / 5) * Math.PI * 2;
          const arm = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.035, 0.05), frameMat);
          arm.position.set(Math.cos(angle) * 0.15, 0.09, Math.sin(angle) * 0.15);
          arm.rotation.y = -angle;
          chair.add(arm);
        }
        chair.traverse((part) => { if (part.isMesh) { part.castShadow = true; part.receiveShadow = true; } });
        group.add(chair);
        break;
      }
      case "tower": {
        // Glass side panel, three lit fans, a cable channel: the rig is a prop
        // a visitor is meant to inspect, so it has to survive being looked at.
        add(box, dark, [0, 0.36, 0], [0.4, 0.72, 0.42]);
        add(new THREE.BoxGeometry(0.34, 0.64, 0.02), new THREE.MeshPhysicalMaterial({ color: 0x0a0e14, transparent: true, opacity: 0.55, roughness: 0.04, metalness: 0.2, clearcoat: 1 }), [0, 0.36, 0.215]);
        for (let fan = 0; fan < 3; fan += 1) {
          const ring = add(new THREE.TorusGeometry(0.085, 0.014, 8, 22), neonMat(fan === 1 ? 0x38e1ff : 0xff4a6b), [-0.06, 0.18 + fan * 0.17, 0.2]);
          ring.rotation.x = 0;
          add(new THREE.CircleGeometry(0.075, 18), dark, [-0.06, 0.18 + fan * 0.17, 0.199]);
        }
        add(box, neonMat(0x7cf0c0), [0.14, 0.5, 0.2], [0.02, 0.32, 0.01]);
        add(box, metal, [0, 0.05, 0], [0.44, 0.06, 0.46]);
        add(box, frameMat, [0, 0.74, 0], [0.4, 0.03, 0.42]);
        break;
      }
      case "deck":
        add(box, dark, [0, 0.02, 0], [0.62, 0.035, 0.42]);
        for (let index = 0; index < 9; index += 1) {
          const lit = index % 4 === 0 ? 0xff4d6d : index % 3 === 0 ? 0x38e1ff : 0xffd76a;
          add(box, neonMat(lit), [-0.22 + (index % 3) * 0.22, 0.042, -0.12 + Math.floor(index / 3) * 0.12], [0.075, 0.014, 0.075]);
        }
        add(box, frameMat, [0, 0.055, 0.17], [0.58, 0.012, 0.06]);
        break;
      case "mic": {
        add(new THREE.CylinderGeometry(0.07, 0.09, 0.02, 16), frameMat, [0, 0.01, 0]);
        const arm = add(box, metal, [0, 0.2, 0.06], [0.03, 0.42, 0.03]);
        arm.rotation.x = 0.24;
        const boom = add(new THREE.CylinderGeometry(0.018, 0.018, 0.34, 8), metal, [0, 0.38, 0.18]);
        boom.rotation.x = Math.PI / 2 - 0.2;
        add(new THREE.SphereGeometry(0.055, 14, 10), dark, [0, 0.42, 0.34]);
        add(new THREE.TorusGeometry(0.058, 0.008, 6, 16), brassMat, [0, 0.42, 0.34]);
        break;
      }
      case "mug":
        add(new THREE.CylinderGeometry(0.075, 0.065, 0.11, 20), bone, [0, 0.055, 0]);
        add(new THREE.TorusGeometry(0.05, 0.014, 8, 16), bone, [0.085, 0.06, 0]);
        add(new THREE.CylinderGeometry(0.068, 0.068, 0.004, 18), new THREE.MeshStandardMaterial({ color: 0x2a1a12, roughness: 0.3 }), [0, 0.106, 0]);
        break;
      case "keyboard": {
        add(box, frameMat, [0, 0.014, 0], [0.62, 0.028, 0.24]);
        add(box, dark, [0, 0.03, 0], [0.58, 0.008, 0.2]);
        for (let row = 0; row < 4; row += 1) {
          for (let cap = 0; cap < 13; cap += 1) {
            add(box, bone, [-0.25 + cap * 0.0415, 0.038, -0.07 + row * 0.045], [0.034, 0.008, 0.034]);
          }
        }
        add(box, neonMat(0x7cf0c0), [0.26, 0.04, 0.09], [0.03, 0.004, 0.06]);
        break;
      }
      case "tv": {
        add(box, frameMat, [0, 1.12, 0], [1.72, 1.02, 0.08]);
        add(new THREE.PlaneGeometry(1.62, 0.9), screenFor("SKULLMUG_TV", "#ff4d6d"), [0, 1.12, 0.045]);
        add(box, dark, [0, 0.42, 0.1], [1.5, 0.5, 0.42]);
        add(box, neonMat(0xff4d6d), [0, 0.5, 0.32], [0.3, 0.02, 0.01]);
        add(new THREE.CylinderGeometry(0.03, 0.03, 0.18, 8), metal, [0, 0.78, 0]);
        break;
      }
      case "arcade": {
        add(box, new THREE.MeshStandardMaterial({ color: 0x1b2233, roughness: 0.45, metalness: 0.35 }), [0, 0.62, 0], [0.62, 1.24, 0.5]);
        add(box, frameMat, [0, 1.3, 0], [0.66, 0.14, 0.54]);
        add(box, neonMat(0xff7a1a), [0, 1.3, 0.27], [0.58, 0.09, 0.02]);
        add(new THREE.PlaneGeometry(0.48, 0.4), screenFor("WANGAN", "#38e1ff"), [0, 0.92, 0.255]);
        add(box, dark, [0, 0.66, 0.2], [0.56, 0.06, 0.22]);
        add(new THREE.CylinderGeometry(0.014, 0.02, 0.12, 8), metal, [-0.16, 0.75, 0.2]);
        add(new THREE.SphereGeometry(0.032, 10, 8), neonMat(0xff4d6d), [-0.16, 0.82, 0.2]);
        for (let button = 0; button < 3; button += 1) {
          add(new THREE.CylinderGeometry(0.022, 0.022, 0.016, 10), neonMat([0xffd76a, 0x38e1ff, 0x39d353][button]), [0.02 + button * 0.08, 0.7, 0.2]);
        }
        break;
      }
      case "arena":
      case "clash":
        add(box, dark, [0, 0.45, 0], [1.0, 0.9, 0.12]);
        add(new THREE.PlaneGeometry(0.9, 0.8), screenFor(id === "arena" ? "AVANTE ARENA" : "LANE CLASH", id === "arena" ? "#ff7a1a" : "#c48bff"), [0, 0.45, 0.065]);
        break;
      case "coupe":
        const bodyMaterial = new THREE.MeshPhysicalMaterial({ color: 0x2b3448, roughness: 0.25, metalness: 0.7, clearcoat: 1, clearcoatRoughness: 0.08 });
        bodyMaterial.userData.body = true;
        add(box, bodyMaterial, [0, 0.26, 0], [1.9, 0.24, 0.82]);
        const underglow = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 1.0), new THREE.MeshBasicMaterial({ color: 0x38e1ff, transparent: true, opacity: 0.5 }));
        underglow.rotation.x = -Math.PI / 2;
        underglow.position.y = 0.02;
        group.add(underglow);
        group.userData.underglow = underglow;
        add(box, new THREE.MeshPhysicalMaterial({ color: 0x0d1220, roughness: 0.1, metalness: 0.4, clearcoat: 1 }), [-0.1, 0.42, 0], [0.9, 0.2, 0.7]);
        for (const [wx, wz] of [[-0.62, 0.42], [0.62, 0.42], [-0.62, -0.42], [0.62, -0.42]]) {
          const wheel = add(new THREE.CylinderGeometry(0.16, 0.16, 0.12, 14), dark, [wx, 0.16, wz]);
          wheel.rotation.x = Math.PI / 2;
        }
        add(box, neonMat(0xfff3c4), [0.96, 0.28, 0.26], [0.03, 0.06, 0.12]);
        add(box, neonMat(0xfff3c4), [0.96, 0.28, -0.26], [0.03, 0.06, 0.12]);
        add(box, neonMat(0xff3344), [-0.96, 0.3, 0.26], [0.03, 0.05, 0.12]);
        add(box, neonMat(0xff3344), [-0.96, 0.3, -0.26], [0.03, 0.05, 0.12]);
        break;
      case "lamp":
        add(new THREE.CylinderGeometry(0.035, 0.045, 2.3, 8), metal, [0, 1.15, 0]);
        add(new THREE.SphereGeometry(0.11, 12, 8), neonMat(0xffd7a0), [0, 2.3, 0]);
        break;
      case "sign":
        add(new THREE.CylinderGeometry(0.04, 0.04, 1.6, 6), metal, [0, 0.8, 0]);
        add(new THREE.PlaneGeometry(0.9, 0.5), screenFor("WANGAN.EXE", "#ffd76a"), [0, 1.55, 0.03]);
        break;
      case "kiosk":
        add(box, wood, [0, 0.5, 0], [1.0, 1.0, 0.7]);
        add(box, neonMat(0xffd76a), [0, 1.02, 0], [1.1, 0.04, 0.8]);
        add(new THREE.PlaneGeometry(0.6, 0.3), screenFor("AVANTE ARENA", "#ff7a1a"), [0, 0.72, 0.36]);
        break;
      case "chair": {
        // A beanbag with a back: squashed sphere, seam, a cushion that remembers
        // somebody sitting in it.
        const bean = add(new THREE.SphereGeometry(0.42, 18, 14), new THREE.MeshStandardMaterial({ color: 0x2b2f3a, roughness: 0.92 }), [0, 0.26, 0]);
        bean.scale.set(1.1, 0.62, 1.05);
        const back = add(new THREE.SphereGeometry(0.3, 16, 12), new THREE.MeshStandardMaterial({ color: 0x242833, roughness: 0.92 }), [0, 0.4, -0.24]);
        back.scale.set(1.15, 0.9, 0.7);
        const seam = add(new THREE.TorusGeometry(0.36, 0.012, 6, 24), new THREE.MeshStandardMaterial({ color: 0xd2ae37, roughness: 0.5, metalness: 0.4 }), [0, 0.13, 0]);
        seam.rotation.x = Math.PI / 2;
        break;
      }
      case "cases":
        for (let index = 0; index < 6; index += 1) {
          add(box, index % 2 ? dark : frameMat, [0.12 * (index % 2), 0.03 + index * 0.046, 0], [0.3, 0.04, 0.32]);
          add(box, neonMat([0xd2ae37, 0x7a5a8f, 0x2f5d94][index % 3]), [0.12 * (index % 2), 0.036 + index * 0.046, 0.16], [0.2, 0.028, 0.004]);
        }
        break;
      case "shelf": {
        add(box, wood, [0, 0.9, 0], [1.5, 1.8, 0.3]);
        add(box, frameMat, [-0.73, 0.9, 0.16], [0.04, 1.8, 0.02]);
        for (let board = 0; board < 4; board += 1) {
          const y = 0.28 + board * 0.44;
          add(box, wood, [0, y, 0.02], [1.42, 0.035, 0.28]);
          for (let book = 0; book < 7; book += 1) {
            const tall = 0.16 + ((book * 7 + board * 3) % 5) * 0.022;
            add(box, neonMat([0xb4462f, 0x2f5d94, 0xd2ae37, 0x3f6b45, 0x7a5a8f][(book + board) % 5]), [-0.6 + book * 0.11, y + tall / 2 + 0.018, 0.02], [0.075, tall, 0.2]);
          }
        }
        // Three trophies on the top: cylinder, stem, cup.
        for (let cup = 0; cup < 3; cup += 1) {
          add(new THREE.CylinderGeometry(0.05, 0.06, 0.05, 12), frameMat, [-0.4 + cup * 0.4, 1.86, 0.02]);
          add(new THREE.CylinderGeometry(0.015, 0.015, 0.12, 8), brassMat, [-0.4 + cup * 0.4, 1.94, 0.02]);
          add(new THREE.SphereGeometry(0.07, 12, 10), brassMat, [-0.4 + cup * 0.4, 2.03, 0.02]);
        }
        break;
      }
      case "poster": {
        add(box, frameMat, [0, 1.5, 0], [1.06, 1.5, 0.04]);
        const art = new THREE.Mesh(new THREE.PlaneGeometry(0.96, 1.4), new THREE.MeshBasicMaterial({ map: toTexture(THREE, artCanvas({ title: "AVANTE", kicker: "esports operations", hue: 168 }), { anisotropy: 4 }) }));
        art.position.set(0, 1.5, 0.025);
        group.add(art);
        break;
      }
      case "plant": {
        const leaf = new THREE.MeshStandardMaterial({ color: 0x2f6b3c, roughness: 0.78, metalness: 0.02, side: THREE.DoubleSide });
        add(new THREE.CylinderGeometry(0.2, 0.15, 0.34, 16), new THREE.MeshStandardMaterial({ color: 0x6b5445, roughness: 0.92 }), [0, 0.17, 0]);
        add(new THREE.CylinderGeometry(0.185, 0.185, 0.02, 16), new THREE.MeshStandardMaterial({ color: 0x2b1d14, roughness: 0.95 }), [0, 0.335, 0]);
        for (let index = 0; index < 9; index += 1) {
          const angle = (index / 9) * Math.PI * 2;
          const height = 0.62 + (index % 3) * 0.17;
          const stem = add(new THREE.CylinderGeometry(0.008, 0.01, height - 0.3, 5), new THREE.MeshStandardMaterial({ color: 0x3d5a35, roughness: 0.9 }), [Math.cos(angle) * 0.06, 0.33 + (height - 0.3) / 2, Math.sin(angle) * 0.06]);
          stem.rotation.z = Math.cos(angle) * 0.18;
          stem.rotation.x = Math.sin(angle) * 0.18;
          const blade = new THREE.Mesh(new THREE.CircleGeometry(0.26, 12), leaf);
          blade.scale.set(1, 0.52, 1);
          blade.position.set(Math.cos(angle) * 0.34, height, Math.sin(angle) * 0.34);
          blade.rotation.set(-1.15, angle, 0.2);
          blade.castShadow = true;
          group.add(blade);
        }
        break;
      }
      case "bot":
        add(new THREE.CapsuleGeometry(0.16, 0.3, 6, 12), new THREE.MeshStandardMaterial({ color: 0x215e34, roughness: 0.5, metalness: 0.3 }), [0, 0.34, 0]);
        add(box, neonMat(0x39d353), [0, 0.44, 0.14], [0.1, 0.03, 0.02]);
        break;
      case "door": {
        add(box, frameMat, [0, 1.1, 0], [1.1, 2.24, 0.14]);
        const panel = add(box, new THREE.MeshStandardMaterial({ color: 0x1a1f2a, roughness: 0.4, metalness: 0.6 }), [0, 1.08, 0.08], [0.96, 2.1, 0.06]);
        panel.castShadow = true;
        add(new THREE.CylinderGeometry(0.018, 0.018, 0.22, 8), brassMat, [0.36, 1.02, 0.14]);
        add(box, neonMat(0x38e1ff), [0, 2.19, 0.08], [0.88, 0.025, 0.02]);
        break;
      }
      case "ramp": {
        const wedge = add(box, new THREE.MeshStandardMaterial({ color: 0x2b3140, roughness: 0.5, metalness: 0.4 }), [0, 0.26, 0], [1.5, 0.12, 1.4]);
        wedge.rotation.x = -0.3;
        add(box, neonMat(0xffb347), [0, 0.46, -0.62], [1.4, 0.03, 0.05]);
        break;
      }
      default: {
        // Anything the engine's asset registry knows is built by the district
        // kit; only an id neither knows becomes a crate (and the tests forbid
        // that from happening silently).
        const built = kit.asset(id);
        if (built) {
          group.add(built);
          break;
        }
        add(box, dark, [0, 0.3, 0], [0.5, 0.6, 0.5]);
        add(box, neonMat(0x9fb0c8), [0, 0.62, 0.26], [0.3, 0.02, 0.01]);
      }
    }
    return group;
  }

  /* ---------- the district outside the room ---------- */
  // Built before the prop loop: `buildProp` falls back to `kit.asset` for every
  // registry id it does not handcraft, and a `const` reached before its own
  // declaration is a temporal dead zone — the room threw on boot.
  const kit = createDistrictKit(THREE);

  // Props that live on the desk rather than on the floor, and the wall pieces
  // that have to face back into the room. Without the lift the mug sits at the
  // skirting; without the turn the television shows the street its back.
  const DESK_TOP = 0.76;
  const ON_DESK = new Set(["deck", "mic", "mug", "keyboard"]);
  const FACING = { tv: Math.PI, arcade: Math.PI, door: -Math.PI / 2 };

  for (const prop of props) {
    if (!prop || !prop.id) continue;
    const mesh = buildProp(prop.id);
    mesh.position.set(prop.x, ON_DESK.has(prop.id) ? DESK_TOP : 0, prop.y);
    if (FACING[prop.id]) mesh.rotation.y = FACING[prop.id];
    scene.add(mesh);
    propMeshes.set(prop.id, mesh);
  }

  /* ---------- the protagonist's body ----------
     A first-person game can get away with a camera; a room you can look at in
     third person cannot. The body is built from capsules and three pivots per
     arm and leg so the walk is a swing rather than a slide, and it is hidden in
     first person instead of being clipped through the near plane. */
  const avatar = new THREE.Group();
  {
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xc99a72, roughness: 0.62, metalness: 0.02 });
    const hoodieMat = new THREE.MeshStandardMaterial({ color: 0x23262f, roughness: 0.84, metalness: 0.03 });
    const jeansMat = new THREE.MeshStandardMaterial({ color: 0x1b2230, roughness: 0.88 });
    const shoeMat = new THREE.MeshStandardMaterial({ color: 0xe6e2d8, roughness: 0.64 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x14100d, roughness: 0.86 });
    const piece = (geometry, material, position) => {
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(...position);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      avatar.add(mesh);
      return mesh;
    };
    piece(new THREE.CapsuleGeometry(0.15, 0.12, 6, 12), jeansMat, [0, 0.94, 0]);
    const torso = piece(new THREE.CapsuleGeometry(0.2, 0.42, 8, 14), hoodieMat, [0, 1.23, 0]);
    piece(new THREE.CylinderGeometry(0.05, 0.058, 0.1, 10), skinMat, [0, 1.5, 0]);
    piece(new THREE.SphereGeometry(0.115, 20, 16), skinMat, [0, 1.6, 0]);
    piece(new THREE.SphereGeometry(0.122, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.58), hairMat, [0, 1.615, 0]);
    const legPivots = [-1, 1].map((side) => {
      const pivot = new THREE.Group();
      pivot.position.set(side * 0.1, 0.9, 0);
      const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.3, 6, 10), jeansMat);
      thigh.position.set(0, -0.2, 0);
      const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.3, 6, 10), jeansMat);
      shin.position.set(0, -0.52, 0);
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.07, 0.26), shoeMat);
      foot.position.set(0, -0.7, 0.05);
      for (const part of [thigh, shin, foot]) { part.castShadow = true; part.receiveShadow = true; }
      pivot.add(thigh, shin, foot);
      avatar.add(pivot);
      return pivot;
    });
    const armPivots = [-1, 1].map((side) => {
      const pivot = new THREE.Group();
      pivot.position.set(side * 0.24, 1.42, 0);
      const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.26, 6, 10), hoodieMat);
      sleeve.position.set(0, -0.16, 0);
      const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.24, 6, 10), hoodieMat);
      forearm.position.set(0, -0.4, 0);
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 10), skinMat);
      hand.position.set(0, -0.56, 0);
      for (const part of [sleeve, forearm, hand]) { part.castShadow = true; part.receiveShadow = true; }
      pivot.add(sleeve, forearm, hand);
      avatar.add(pivot);
      return pivot;
    });
    avatar.userData = { torso, legPivots, armPivots };
  }
  avatar.visible = false;
  scene.add(avatar);

  /* ---------- the protagonist's real body ----------
     The manifest's character is a real rigged glTF the build gate refuses to
     ship without; when its binary arrives it takes over the avatar wrapper,
     playing its own walk clip at the pace the sim measures. The capsule
     assembly stays as the fallback for a fetch that fails — a model the gate
     verified can still fail at runtime, and the rule of this module is that a
     quality downgrade is honest, a blank screen is not. */
  let avatarMixer = null;
  let avatarAction = null;
  let drawnModels = 0;
  /** The rigged characters the crowd clones, and SkeletonUtils' clone itself.
   *  Both arrive with the manifest, so the crowd is rebuilt once they do: a
   *  street of people is a street of skeletons, not a street of limb parts. */
  const characterRigs = [];
  let cloneSkeletonFn = null;
  /** Why the manifest chain stopped, if it did. A silent catch is how a whole
   *  quality upgrade disappears and looks like a working scene. */
  let modelError = null;
  /** The coupe's paint materials, once the manifest's car has taken the slot. */
  let carPaint = [];
  let wheelAngle = 0;
  let lastCarX = null;
  let lastCarY = null;
  const WHEEL_RADIUS = 0.16;
  /* ---------- the manifest, applied as it arrives ----------
     Waiting for every row before standing anything in is what made the world
     take half a minute to dress: one 5 MB car held the avatar, the coupe and the
     crowd behind it while every file had already downloaded. Each row is applied
     the moment it parses, so the first person is on screen in about a second and
     the district fills in around them. */
  let firstCharacterAt = null;

  /** Stand the player's own body in, once. */
  function mountAvatar(man) {
    const fitted = fitAvatar(THREE, man.gltf.scene, 1.7);
    if (!fitted) return;
    fitted.traverse((object) => {
      if (object.isMesh) {
        object.castShadow = true;
        object.receiveShadow = true;
      }
    });
    // The capsules made way: nothing here is shared with the rest of the scene,
    // so their geometry and materials go with them.
    avatar.traverse((object) => {
      if (object.geometry) object.geometry.dispose();
      const material = object.material;
      if (Array.isArray(material)) material.forEach((entry) => entry.dispose?.());
      else material?.dispose?.();
    });
    avatar.clear();
    avatar.add(fitted);
    avatarMixer = new THREE.AnimationMixer(fitted);
    // Walk if the body ships one, else Run retimed by the crowd's own fallback,
    // else whatever came first: a body without a walk cycle still has to move.
    const walkClip = man.gltf.animations.find((clip) => /walk/i.test(clip.name || ""))
      || man.gltf.animations.find((clip) => /run/i.test(clip.name || ""))
      || man.gltf.animations[0];
    avatarAction = avatarMixer.clipAction(walkClip);
    avatarAction.play();
    drawnModels += 1;
    firstCharacterAt = Math.round(performance.now());
    timings.firstMount = firstCharacterAt;
  }

  /** Put the manifest's car in the coupe's slot, once. */
  function mountCoupe(car) {
    const coupe = propMeshes.get("coupe");
    if (!car?.gltf?.scene || !coupe || coupe.userData.model) return;
    const fittedCar = fitVehicle(THREE, car.gltf.scene, 1.9);
    if (!fittedCar) return;
    fittedCar.traverse((object) => {
      if (!object.isMesh) return;
      object.castShadow = true;
      object.receiveShadow = true;
    });
    carPaint = tagVehiclePaint(fittedCar);
    coupe.userData.wheels = wheelSpinNodes(THREE, fittedCar);
    for (const child of [...coupe.children]) {
      if (child !== coupe.userData.underglow) child.visible = false;
    }
    coupe.add(fittedCar);
    coupe.userData.model = fittedCar;
    drawnModels += 1;
  }

  /* ---------- furniture as real meshes ----------
     The six `props/k-furniture-*.glb` replace the hand-built desk, chair, shelf,
     lamp, screen and settee. Each row keeps its existing trigger anchor — the pill
     text, the dialogue and the interaction code all still resolve by prop id — and
     only the meshes under the wrapper change. A row that cannot be fitted leaves
     the anchor exactly as it was rather than blanking it. */
  // `prop-desk` is deliberately absent: the room's desk is a 5.2 m quartz top on
  // steel legs built into the monitor prop, and the kit desk is 0.73 m wide by
  // 0.38 m tall. Stretching it to the room's width would make it 2.7 m tall, and
  // standing it at its own size put a dark slab in front of the spawn camera. The
  // hand-built studio desk stays; the verdict is recorded below.
  const FURNITURE = {
    "prop-chair": { anchor: "chair", height: 0.95 },
    "prop-bookcase": { anchor: "shelf", height: 1.85 },
    "prop-lamp": { anchor: "lamp", height: 1.7 },
    "prop-screen": { anchor: "monitor", height: 0.44 },
    "prop-bench": { anchor: "bench", height: 0.46 },
  };
  /** Rows that cannot be placed, with the reason a review can argue with. */
  const FURNITURE_REJECTED = {
    "prop-desk": "kit desk is 0.73 m × 0.38 m; the room's desk is a 5.2 m quartz studio top, so stretching it to fit would stand 2.7 m tall",
  };
  const furniture = [];

  function clearWrapper(wrapper) {
    for (const child of [...wrapper.children]) {
      wrapper.remove(child);
      child.traverse((object) => {
        if (!object.isMesh) return;
        object.geometry?.dispose?.();
        const materials = Array.isArray(object.material) ? object.material : [object.material];
        for (const material of materials) material?.dispose?.();
      });
    }
  }

  /** Put one vendored furniture model where the hand-built prop stood. */
  function mountFurniture(entry) {
    const id = entry?.row?.id;
    const spec = FURNITURE[id];
    if (!spec) {
      const reason = FURNITURE_REJECTED[id];
      if (reason && !furniture.some((item) => item.id === id)) furniture.push({ id, anchor: null, meshes: 0, mounted: false, reason });
      return;
    }
    const fitted = fitAvatar(THREE, entry.gltf.scene, spec.height);
    if (!fitted) return;
    let meshes = 0;
    fitted.traverse((object) => {
      if (!object.isMesh) return;
      meshes += 1;
      object.castShadow = true;
      object.receiveShadow = true;
    });
    // A model with no mesh is not furniture; the hand-built prop stays.
    if (!meshes) return;
    let wrapper = propMeshes.get(spec.anchor);
    if (!wrapper) {
      if (!spec.at) return;
      wrapper = new THREE.Group();
      wrapper.position.set(spec.at.x, 0, spec.at.y);
      scene.add(wrapper);
      propMeshes.set(spec.anchor, wrapper);
    }
    clearWrapper(wrapper);
    if (spec.yaw) fitted.rotation.y = spec.yaw;
    wrapper.add(fitted);
    wrapper.updateMatrixWorld(true);
    wrapper.userData.furniture = entry.row.id;
    // Where it actually stands and how big it actually is: a prop you cannot see
    // in a number is a prop nobody can check.
    const box = new THREE.Box3().setFromObject(fitted);
    const dims = new THREE.Vector3();
    const centre = new THREE.Vector3();
    box.getSize(dims);
    box.getCenter(centre);
    furniture.push({
      id: entry.row.id,
      anchor: spec.anchor,
      mounted: true,
      meshes,
      at: [Number(centre.x.toFixed(2)), Number(centre.y.toFixed(2)), Number(centre.z.toFixed(2))],
      size: [Number(dims.x.toFixed(2)), Number(dims.y.toFixed(2)), Number(dims.z.toFixed(2))],
    });
    drawnModels += 1;
  }

  /* ---------- the street fleet ----------
     `k-car-sedan`, `k-car-ambulance` and `k-car-box` are vendored models with real
     wheel nodes (`wheel-front-left`/`-right`, `wheel-back-left`/`-right`). They sit
     in the boulevard lanes, drive their own four wheels from their own speed,
     flash their brake lamps when they turn around, and stand on the ground at the
     radius their tyres actually have — not at a guess. */
  const fleet = [];
  // Only the three kit cars that actually name their wheels. `ToyCar` and the
  // coupe are handled elsewhere, and a model without wheel nodes is not a fleet
  // car however vehicle-shaped it looks.
  // `vehicle-box` is left out on purpose: its GLB contains one node named "box"
  // and no wheel nodes at all, so it cannot satisfy "four named wheels".
  const FLEET_IDS = ["vehicle-sedan", "vehicle-ambulance"];
  const FLEET_SPEED = 3.2;
  const FLEET_FROM = -9;
  const FLEET_TO = 13;
  const FLEET_Z = [7.4, 9.1, 10.6];
  const FLEET_BRAKE = 0.9; // seconds a car holds its brake lamps on after turning

  function mountFleetCar(entry, index) {
    const scene3d = entry?.gltf?.scene;
    if (!scene3d) return;
    const car = fitVehicle(THREE, scene3d, 4.2);
    if (!car) return;
    car.traverse((object) => {
      if (!object.isMesh) return;
      object.castShadow = true;
      object.receiveShadow = true;
    });

    // Clearcoat respray: the kit ships flat paint, and a street car at night is
    // read by its highlight, so the paint gets a clearcoat layer over whatever
    // base colour the model already carries.
    let paint = tagVehiclePaint(car);
    if (!paint.length) {
      // The kit paints everything through one material called `colormap`, which
      // matches no paint name. Fall back to every material that is not glass or
      // rubber, so the respray still lands on the bodywork.
      const seen = new Set();
      car.traverse((object) => {
        const materials = Array.isArray(object.material) ? object.material : [object.material];
        for (const material of materials) {
          if (!material?.color || seen.has(material)) continue;
          if (/(glass|tyre|tire|wheel|hub|chrome)/i.test(String(material.name || ""))) continue;
          seen.add(material);
          paint.push(material);
        }
      });
    }
    // Clearcoat needs a physical material. The kit's paint is MeshStandardMaterial,
    // which has no `clearcoat` at all — the old loop skipped every material it was
    // handed and reported `paint: 0`. Convert in place, carrying the map (with its
    // colour space and wrapping) and the base response across.
    const painted = [];
    for (const material of paint) {
      let target = material;
      if (!("clearcoat" in material)) {
        target = new THREE.MeshPhysicalMaterial({
          name: material.name,
          color: material.color ? material.color.clone() : new THREE.Color(0xffffff),
          map: material.map || null,
          roughness: typeof material.roughness === "number" ? material.roughness : 0.4,
          metalness: typeof material.metalness === "number" ? material.metalness : 0,
          transparent: Boolean(material.transparent),
          opacity: typeof material.opacity === "number" ? material.opacity : 1,
          side: material.side,
        });
        if (target.map) {
          target.map.colorSpace = material.map.colorSpace;
          target.map.wrapS = material.map.wrapS;
          target.map.wrapT = material.map.wrapT;
        }
        car.traverse((object) => {
          const current = object.material;
          if (current === material) object.material = target;
          else if (Array.isArray(current)) object.material = current.map((slot) => (slot === material ? target : slot));
        });
      }
      target.clearcoat = 1;
      target.clearcoatRoughness = 0.06;
      if (typeof target.roughness === "number") target.roughness = Math.min(target.roughness, 0.32);
      target.needsUpdate = true;
      painted.push(target);
    }
    paint = painted;

    const wheels = wheelSpinNodes(THREE, car);
    const brakes = [];
    // The kit has no lamp nodes and one shared material, so the rear lamps are
    // built: two emissive boxes on the tail, parented to the body, so they travel
    // (and turn) with it. This is two materials per car, not an asset problem.
    {
      car.updateMatrixWorld(true);
      const body = new THREE.Box3().setFromObject(car);
      const extent = new THREE.Vector3();
      body.getSize(extent);
      if (extent.x > 0 && extent.y > 0 && extent.z > 0) {
        const lampGeometry = new THREE.BoxGeometry(extent.x * 0.04, extent.y * 0.11, extent.z * 0.17);
        for (const side of [-1, 1]) {
          const material = new THREE.MeshStandardMaterial({
            name: "brake-lamp",
            color: 0x2a0505,
            emissive: new THREE.Color(0xff2a1a),
            emissiveIntensity: 0.4,
            roughness: 0.35,
          });
          const lamp = new THREE.Mesh(lampGeometry, material);
          lamp.name = side < 0 ? "brake-left" : "brake-right";
          lamp.position.set(body.min.x + extent.x * 0.015, body.min.y + extent.y * 0.46, side * extent.z * 0.35);
          car.add(lamp);
          brakes.push(material);
        }
      }
    }
    car.traverse((object) => {
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      for (const material of materials) {
        if (!material?.emissive) continue;
        if (!/(lamp|light|brake|tail|signal)/i.test(String(material.name || ""))) continue;
        material.emissive.set(0xff2a1a);
        material.emissiveIntensity = 0.15;
        brakes.push(material);
      }
    });

    const wrapper = new THREE.Group();
    wrapper.add(car);
    const z = FLEET_Z[index % FLEET_Z.length];
    wrapper.position.set(FLEET_FROM + ((index * 4.6) % (FLEET_TO - FLEET_FROM)), 0, z);
    wrapper.rotation.y = index % 2 ? -Math.PI / 2 : Math.PI / 2;
    scene.add(wrapper);
    wrapper.updateMatrixWorld(true);

    // The ground contact is measured, not assumed: half the tyre's own height.
    let radius = WHEEL_RADIUS * 2;
    if (wheels.length) {
      const box = new THREE.Box3().setFromObject(wheels[0]);
      const tyre = new THREE.Vector3();
      box.getSize(tyre);
      if (tyre.y > 0) radius = tyre.y / 2;
    }

    fleet.push({
      id: entry.row.id,
      wrapper,
      wheels,
      brakes,
      radius,
      dir: index % 2 ? -1 : 1,
      angle: 0,
      brakeUntil: 0,
      paint: paint.filter((material) => "clearcoat" in material).length,
    });
    drawnModels += 1;
  }

  /** The manifest's car, kept as the street's traffic body too: the same
   *  verified model, instanced per part by `trafficField`, so parked and
   *  cruising cars on the block are the car the visitor drives. */
  let trafficModel = null;

  /** One row, applied in arrival order. */
  /**
   * Dress a vendored model for this scene: real shadows, sRGB maps, and an
   * environment response that matches the sky it stands under. Without this a
   * photoscanned prop keeps the loader's defaults and reads as a cut-out.
   */
  function dressModel(entry) {
    const row = entry?.row;
    const root = entry?.gltf?.scene;
    if (!row || !root) return;
    const skinned = row.role === "character" || !!root.getObjectByProperty?.("isSkinnedMesh", true);
    root.traverse((object) => {
      if (!object.isMesh) return;
      // A skinned crowd with shadow-casting skin is the most expensive thing in
      // this scene; people keep their contact shadow from the ground pass instead.
      object.castShadow = !skinned;
      object.receiveShadow = true;
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      for (const material of materials) {
        if (!material) continue;
        material.envMapIntensity = row.role === "vehicle" ? 1.35 : 1.1;
        for (const slot of ["map", "emissiveMap", "normalMap", "roughnessMap", "metalnessMap", "aoMap"]) {
          const texture = material[slot];
          if (!texture) continue;
          if (slot === "map" || slot === "emissiveMap") texture.colorSpace = THREE.SRGBColorSpace;
          texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
          texture.needsUpdate = true;
        }
        material.needsUpdate = true;
      }
    });
  }

  function applyModel(entry) {
    const row = entry?.row;
    if (!row) return;
    try {
      dressModel(entry);
    } catch {
      // A material that refuses to dress is still a model that draws.
    }
    if (row.role === "character" && entry.gltf?.scene && entry.gltf.animations?.length) {
      characterRigs.push(entry);
      // Mini bodies first: a quarter of the weight and a real walk cycle, so a
      // street dressed from them costs less and moves better than the toons.
      characterRigs.sort(
        (a, b) => Number(b.row.id.includes("mini")) - Number(a.row.id.includes("mini")),
      );
      if (!avatarMixer) mountAvatar(entry);
      // Every new body is a new silhouette the crowd can wear, so the street is
      // re-dressed as bodies arrive rather than once at the end.
      if (!cloneSkeletonFn) {
        import("three/examples/jsm/utils/SkeletonUtils.js")
          .then((mod) => {
            cloneSkeletonFn = mod.clone;
            rebuildLife();
          })
          .catch(() => {});
      } else {
        rebuildLife();
      }
    } else if (row.id === "vehicle-city-car") {
      mountCoupe(entry);
      // The street gets the same body: `trafficField` clones the fitted scene
      // and instances each part, so the lane stops being boxes the moment the
      // car arrives. A rebuild is a matrix pass, not a download.
      trafficModel = entry;
      rebuildLife();
    } else if (FLEET_IDS.includes(row.id)) {
      mountFleetCar(entry, fleet.length);
    } else if (row.role === "prop" || row.role === "furniture") {
      mountFurniture(entry);
    } else if (row.role === "building") {
      townModels.push(entry);
      rebuildTown();
    }
  }

  timings.loaderStart = Math.round(performance.now());

  /** The per-row phase table, keyed by manifest id. `stats()` exposes it, so a
   *  slow or dropped row is a number with a reason instead of a blank scene. */
  function recordRow(row, phase, detail) {
    if (!row?.id) return;
    const at = Math.round(performance.now() - timings.startedAt);
    const entry = (timings.rows[row.id] ||= { id: row.id, role: row.role || null, priority: row.priority || "lazy" });
    if (phase === "start") entry.start = at;
    else if (phase === "mounted" || phase === "parsed") entry[phase] = at;
    else entry[phase] = {
      at,
      ...(detail && typeof detail === "object"
        ? { ...detail, message: detail.message ? String(detail.message).slice(0, 200) : null }
        : { detail: detail === undefined || detail === null ? null : String(detail).slice(0, 200) }),
    };
  }

  loadManifestModels(THREE, { onModel: applyModel, onRow: recordRow }).catch((error) => {
    modelError = error?.message ? String(error.message) : String(error);
  });

  let seedValue = worldSeed(seed);
  let chunkCenter = generateAround({ seed: seedValue, radius: 1 })[0];
  const ambientTraffic = kit.traffic(chunkCenter);
  scene.add(ambientTraffic);
  const ambientPeds = kit.pedestrians(chunkCenter);
  scene.add(ambientTraffic, ambientPeds);

  /* ---------- the living district ----------
     The ring is not scenery: it is a `DataModel`. `Workspace` owns every
     pedestrian, car and bench the sector population generated, and this file
     draws whatever the workspace holds. That boundary is what keeps the world
     testable without a GPU and lets a second backend draw the same entities. */
  const makeWorld = (value) => createDataModel({ seed: value, capacity: 1400, sectorCapacity: 25 });
  let world = makeWorld(seedValue);
  let districtLife = null;
  /** Sandbox spawns get their own ids so two of them never collide. */
  let counter = 0;

  /** Throw away the instanced geometry of the last ring. Shared palette
   *  materials are not ours, so only the per-crowd ones are disposed. */
  function disposeLife(group) {
    // A rigged crowd owns cloned skeletons and cloned materials, and none of
    // them are instanced: it hands back its own teardown rather than making this
    // walk the scene graph guessing which meshes are temporary.
    group.traverse((object) => object.userData?.dispose?.());
    group.traverse((object) => {
      if (!object.isInstancedMesh) return;
      // A pass whose geometry belongs to a model the scene still draws (the
      // street's cars, the town) gives up its instance buffer only: disposing the
      // shared geometry would make the coupe re-upload the car it is wearing.
      if (object.userData?.shared) return;
      object.geometry.dispose?.();
      if (object.material?.userData?.owned) object.material.dispose?.();
    });
  }

  // Where the walk starts, kept in step with RoomWalk's `x: 8, y: 4.4`. Declared
  // above its first reader: a const used by rebuildLife while the closure is
  // still building is a temporal-dead-zone crash, not a missing value.
  const STANDING_SPAWN = { x: 4, z: 4.4 };

  /** Rebuild the crowd, traffic and street furniture from the workspace. */
  function rebuildLife() {
    if (districtLife) {
      scene.remove(districtLife);
      disposeLife(districtLife);
      districtLife = null;
    }
    const npcs = [];
    const cars = [];
    const worldProps = [];
    for (const entity of world.workspace.children()) {
      if (entity.npc) npcs.push(entity.npc);
      else if (entity.vehicle) cars.push(entity.vehicle);
      else if (entity.prop) worldProps.push(entity.prop);
    }
    const life = new THREE.Group();
    life.add(
      kit.streetProps(worldProps),
      kit.trafficField(cars, { model: trafficModel }),
      kit.crowd(npcs, { rigs: characterRigs, cloneSkeleton: cloneSkeletonFn, clear: { ...STANDING_SPAWN, radius: 2.5 } }),
    );
    districtLife = life;
    scene.add(life);
  }

  /* ---------- the real town ----------
     `town/*.glb` buildings, instanced from the chunk blocks. The block towers
     are gone: `skyline()` now draws only palms and planters, and this draws the
     architecture. Buildings arrive after the avatar, so the town group is rebuilt
     whenever a model lands and whenever the ring streams. */
  const townModels = [];
  let townGroup = null;

  function rebuildTown(chunks) {
    if (townGroup) {
      scene.remove(townGroup);
      townGroup.userData.dispose?.();
      townGroup = null;
    }
    if (!townModels.length) return;
    const ring = chunks || ringFor(seedValue, streamAt.x, streamAt.z, streamRadius);
    townGroup = kit.instanceTown(townModels, ring, { center: streamAt, seed: seedValue });
    scene.add(townGroup);
  }

  /* ---------- the streamed skyline ---------- */
  // The district is not a diorama: the ring of towers is what `generateNear`
  // says is within reach of wherever the visitor actually is, rebuilt only when
  // they travel far enough for a new chunk to matter. Rebuilding costs one
  // chunk query and a few instanced matrices, which is cheap enough to do on
  // the frame it happens rather than deferring it.
  let streamAt = { x: 0, z: 0 };
  let skyline = null;
  // `?stream=28` shrinks the ring for a frame-budget review; the default is
  // the shipped radius, and the override is clamped before it reaches a query.
  const streamRadius = parseStreamRadius(typeof window === "undefined" ? "" : window.location.search);

  function stream(x, z, force = false) {
    if (!force && !shouldStream(streamAt, x, z)) return;
    if (!Number.isFinite(x) || !Number.isFinite(z)) return;
    streamAt = { x, z };
    const ringChunks = ringFor(seedValue, x, z, streamRadius);
    const next = kit.skyline(ringChunks, { center: { x, z }, seed: seedValue });
    if (skyline) {
      scene.remove(skyline);
      skyline.userData.dispose?.();
    }
    skyline = next;
    scene.add(skyline);
    rebuildTown(ringChunks);
    // Same place, same seed, same people: the workspace streams sectors around
    // the visitor and the renderer redraws only when the sector set actually
    // changed. The skyline moves every ring step, but a walker inside the same
    // ring must not be torn down and rebuilt just because a chunk swapped.
    const ring = world.workspace.streamTo(x, z, { radius: 2, force });
    if (ring.changed || !districtLife) rebuildLife();
  }

  stream(0, 0, true);
  timings.sceneBuilt = Math.round(performance.now());

  /* ---------- the boulevard hoops ---------- */
  // The geometry of the time-trial contract, drawn where the sim checks it. A
  // hoop is a torus standing across the lane: the car passes through it, so it
  // has no collider and no wall.
  // The hoop's radius is the gate's radius: what is drawn is what is checked.
  // All three are one instanced pass with a per-instance colour, so a cleared
  // hoop costs a colour write rather than a material swap and a draw.
  const gateGeometry = new THREE.TorusGeometry(GATES[0].r, 0.07, 8, 28);
  const gateMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 });
  const gateMesh = new THREE.InstancedMesh(gateGeometry, gateMaterial, GATES.length);
  gateMesh.frustumCulled = false;
  const GATE_OFF = new THREE.Color(0xffb347);
  const GATE_ON = new THREE.Color(0x7cf0c0);
  const gateDummy = new THREE.Object3D();
  let gateDone = new Set();
  let gateKey = "";

  function paintGates(done) {
    GATES.forEach((gate, index) => {
      const on = done.has(gate.id);
      gateDummy.position.set(gate.x, 1.5, gate.z);
      gateDummy.rotation.set(0, Math.PI / 2, 0);
      gateDummy.scale.setScalar(on ? 1.08 : 1);
      gateDummy.updateMatrix();
      gateMesh.setMatrixAt(index, gateDummy.matrix);
      gateMesh.setColorAt(index, on ? GATE_ON : GATE_OFF);
    });
    gateMesh.instanceMatrix.needsUpdate = true;
    if (gateMesh.instanceColor) gateMesh.instanceColor.needsUpdate = true;
  }

  paintGates(gateDone);
  scene.add(gateMesh);

  /** Light the hoops the visitor has already passed. */
  function setGates(cleared = []) {
    const list = Array.isArray(cleared) ? cleared : [];
    // The sim calls this once per cleared gate; a repeated call with the same
    // list must not rewrite three matrices and three colours.
    const signature = [...list].sort().join(",");
    if (signature === gateKey) return;
    gateKey = signature;
    const done = new Set(list);
    // Only a hoop that just turned is worth a puff: a reload restoring three
    // cleared hoops should not kick up dust in an empty street.
    const fresh = GATES.filter((gate) => done.has(gate.id) && !gateDone.has(gate.id));
    gateDone = done;
    paintGates(done);
    if (fresh.length) puffAt(fresh[0].x, fresh[0].z);
  }

  /* ---------- the dust a cleared hoop kicks up ---------- */
  const puffCount = 16;
  const puffPositions = new Float32Array(puffCount * 3);
  const puffGeometry = new THREE.BufferGeometry();
  puffGeometry.setAttribute("position", new THREE.BufferAttribute(puffPositions, 3));
  const puffMaterial = new THREE.PointsMaterial({ color: 0xd9e2f0, size: 0.11, transparent: true, opacity: 0, depthWrite: false });
  const puff = new THREE.Points(puffGeometry, puffMaterial);
  puff.visible = false;
  scene.add(puff);
  const puffSeed = Array.from({ length: puffCount }, () => [Math.random() - 0.5, Math.random(), Math.random() - 0.5]);
  let puffLife = 0;
  let puffAtX = 0;
  let puffAtZ = 0;

  function puffAt(x, z) {
    if (!Number.isFinite(x) || !Number.isFinite(z)) return;
    puffAtX = x;
    puffAtZ = z;
    puffLife = 1;
    puff.visible = true;
    tickPuff(0);
  }

  function tickPuff(dt) {
    if (!puff.visible) return;
    puffLife = Math.max(0, puffLife - dt * 1.5);
    const spread = (1 - puffLife) * 1.5 + 0.05;
    for (let index = 0; index < puffCount; index += 1) {
      puffPositions[index * 3] = puffAtX + puffSeed[index][0] * spread;
      puffPositions[index * 3 + 1] = 0.08 + puffSeed[index][1] * spread * 0.7;
      puffPositions[index * 3 + 2] = puffAtZ + puffSeed[index][2] * spread;
    }
    puffGeometry.getAttribute("position").needsUpdate = true;
    puffMaterial.opacity = puffLife * 0.75;
    if (puffLife === 0) puff.visible = false;
  }

  /* ---------- rain ---------- */
  const rainCount = 1400;
  const rainGeometry = new THREE.BufferGeometry();
  const rainPositions = new Float32Array(rainCount * 3);
  for (let index = 0; index < rainCount; index += 1) {
    rainPositions[index * 3] = Math.random() * 24 - 4;
    rainPositions[index * 3 + 1] = Math.random() * 8;
    rainPositions[index * 3 + 2] = Math.random() * 16 - 2;
  }
  rainGeometry.setAttribute("position", new THREE.BufferAttribute(rainPositions, 3));
  const rainMaterial = new THREE.PointsMaterial({ color: 0xbcd4ff, size: 0.035, transparent: true, opacity: 0.55, sizeAttenuation: true, depthWrite: false });
  const rain = new THREE.Points(rainGeometry, rainMaterial);
  rain.visible = false;
  scene.add(rain);

  /* ---------- per-frame ---------- */
  let phase = "";
  let rainOn = null;
  /** 0 is a dry street, 1 is a street reflecting the sign above it. */
  let wetness = 0;

  const clamp01 = (value) => Math.min(1, Math.max(0, value));
  const lerp = (from, to, t) => from + (to - from) * t;
  // R-013 #11: the eye settles instead of being welded to the body.
  const cameraWeight = { eye: null };

  /**
   * How wet the asphalt is. Rain dominates; the hour sets the base, because a
   * humid night holds a sheen a dry noon does not. The potato tier still gets
   * gloss, just less of it — a dry street is the look the frame budget is
   * allowed to fall back to.
   */
  function wetFor(palette, state) {
    const base = state.rain ? 1 : (palette?.wet ?? 0.2) * 0.55;
    return clamp01(base) * (state.quality === "potato" ? 0.55 : 1);
  }

  /**
   * Everything a change of hour, weather or toggle changes about the light. One
   * function on purpose: the sky, the fog, the bounce, the asphalt and the two
   * effects toggles all have to agree, and a second entry point is how they stop
   * agreeing.
   */
  function applyMood(nextPhase, state, wet) {
    const palette = SKY[nextPhase] || SKY.NIGHT;
    skyUniforms.uTop.value.set(palette.top);
    skyUniforms.uMid.value.set(palette.mid);
    skyUniforms.uLow.value.set(palette.low);
    skyUniforms.uSun.value.set(palette.sun);
    scene.fog.color.set(palette.fog);
    // The fog toggle is a 3D setting too: off is a thinner haze, not an absent
    // world, because a horizon with no atmosphere is a horizon with no distance.
    fogBase = palette.density * (state.fog === false ? 0.32 : 1);
    scene.fog.density = fogBase * shed.draw;
    const angle = nextPhase === "DAY" ? 0.9 : nextPhase === "DAWN" ? 2.3 : nextPhase === "DUSK" ? 3.9 : 5.2;
    const dir = new THREE.Vector3(Math.cos(angle), palette.sunY, Math.sin(angle)).normalize();
    skyUniforms.uSunDir.value.copy(dir);
    sun.position.copy(dir.clone().multiplyScalar(70));
    sun.material.color.set(palette.sun);
    sun.material.opacity = nextPhase === "NIGHT" ? 0.55 : 0.92;
    key.position.copy(dir).multiplyScalar(18).add(new THREE.Vector3(8, 0, 6));
    key.intensity = palette.sunI;
    key.color.set(palette.sun);
    // The warm bounce is the golden-hour trick: a lit hemisphere floor lifts
    // every underside in frame, which is what makes late light read as light
    // bouncing around the street rather than as an orange filter on the lens.
    hemi.color.set(palette.haze || palette.mid);
    hemi.groundColor.set(palette.bounce || palette.low);
    hemi.intensity = palette.amb;
    neonA.intensity = nextPhase === "NIGHT" ? 18 : nextPhase === "DUSK" ? 12 : 3;
    neonB.intensity = nextPhase === "NIGHT" ? 16 : nextPhase === "DUSK" ? 10 : 2;
    warmFill.intensity = nextPhase === "NIGHT" || nextPhase === "DUSK" ? 9 : 4;
    renderer.toneMappingExposure = palette.exposure ?? (nextPhase === "NIGHT" ? 1.25 : 1.05);
    // The room has its own light. By day the window is the source and the
    // fixtures step back; at night they carry the room and the window is a view.
    const roomLight = nextPhase === "DAY" ? 0.5 : nextPhase === "DAWN" ? 0.72 : 1;
    for (const lamp of interiorLights) lamp.intensity = lamp.userData.base * roomLight;
    sunPatch.material.opacity = nextPhase === "DAY" ? 0.28 : nextPhase === "DUSK" ? 0.34 : nextPhase === "DAWN" ? 0.16 : 0.02;
    shaft.material.opacity = nextPhase === "DAY" ? 0.13 : nextPhase === "DUSK" ? 0.2 : nextPhase === "DAWN" ? 0.1 : 0.012;
    applyEnvironment(nextPhase);
    // An HDRI is a measurement of a real sky, so it carries more light than the
    // synthetic room it replaces; the intensity is what keeps a night street
    // dark instead of washed by a graphic of a sky.
    scene.environmentIntensity = nextPhase === "NIGHT" ? 0.35 : nextPhase === "DUSK" ? 0.62 : 0.8;
    wetness = wet;
    // Asphalt is a different material wet: rough when dry, close to a mirror
    // when wet, with a clearcoat that gives the sky and the signs back.
    streetFloor.roughness = lerp(0.44, 0.055, wet);
    streetFloor.clearcoatRoughness = lerp(0.18, 0.03, wet);
    streetFloor.metalness = lerp(0.06, 0.3, wet);
    // Two toggles, two effects: each one is a frame-budget decision, not a mood.
    pools.visible = !shed.effects && state.reflections !== false;
    poolMaterial.opacity = POOL_BASE_OPACITY + wet * POOL_WET_OPACITY;
    glows.visible = !shed.effects && state.bloom !== false;
    vignette.visible = !shed.effects && state.bloom !== false;
    // The palette's density, before the detail rung multiplies it: a shorter
    // draw distance is a thicker haze, which costs nothing and pops nothing.
    phase = nextPhase;
  }

  /** Everything the mood depends on, so a toggle restyles the next frame. */
  function moodKeyFor(nextPhase, state) {
    return `${nextPhase}:${state.rain ? 1 : 0}:${state.fog === false ? 0 : 1}:${state.reflections === false ? 0 : 1}:${state.bloom === false ? 0 : 1}:${state.quality || ""}`;
  }

  let moodKey = "";

  /** A new seed rebuilds the skyline and the ambient street, in place. */
  function setWorld(nextSeed) {
    seedValue = worldSeed(nextSeed);
    // A new seed is a new world: the DataModel is rebuilt rather than retuned,
    // because every sector key it holds belongs to the old one.
    world.dispose();
    world = makeWorld(seedValue);
    chunkCenter = generateAround({ seed: seedValue, radius: 1 })[0];
    // The street is pooled, not rebuilt: same cars and walkers, new seed's
    // speeds and shirts. Disposing them would drop a frame and re-upload every
    // geometry for a change the visitor should read as the city changing.
    kit.retune(ambientTraffic, chunkCenter);
    kit.retune(ambientPeds, chunkCenter);
    // Same place, new city: the ring is rebuilt from the last streamed point so
    // a seed change does not teleport the visitor back to the origin.
    stream(streamAt.x, streamAt.z, true);
  }

  // Seconds of underglow pulse left after a respray, so the purchase reads in
  // the world instead of only in the wallet.
  let glowPulse = 0;

  /** A respray or a different body: the coupe is the only car with a body tag. */
  function setVehicle(look) {
    const coupe = propMeshes.get("coupe");
    if (!coupe || !look) return;
    coupe.traverse((object) => {
      if (object.isMesh && object.material?.userData?.body && look.color) {
        object.material.color.set(look.color);
      }
    });
    if (coupe.userData.underglow && look.underglow) {
      coupe.userData.underglow.material.color.set(look.underglow);
      glowPulse = 1.2;
    }
    if (Number.isFinite(look.scale) && look.scale > 0) {
      coupe.scale.set(look.scale, 1, look.scale);
    }
  }

  let lastSize = initial;
  // The render scale is a multiplier on the pixel ratio, not a resize, so the
  // CSS box and the camera aspect never change when it moves. It never goes
  // below 1: the promise is native resolution, and a cheaper frame comes from
  // the detail ladder (`setDetail`) instead of from a smaller backing store.
  let renderScale = 1;
  let lastWalk = 0;
  const baseRatio = () => window.devicePixelRatio || 1;

  function setScale(next) {
    if (!Number.isFinite(next)) return;
    // 1 is the floor, 2 the ceiling (a supersampled capture). Never below the
    // display: check-fidelity has no exemption for this file, on purpose.
    renderScale = Math.min(2, Math.max(1, next));
    renderer.setPixelRatio(baseRatio() * renderScale);
    const live = size();
    lastSize = live;
    renderer.setSize(live.width, live.height, false);
  }

  // What a missed frame budget may take away, in the order the governor takes
  // it: shadow resolution, then the post effects, then the fog that reads as
  // draw distance. The visitor's own toggles always win — this can take an
  // effect away, never switch on one they turned off.
  const shed = { effects: false, draw: 1 };
  // The palette's own fog density, kept so a rung can be applied without a
  // phase change to re-run the mood pass.
  let fogBase = null;

  function setDetail(next) {
    if (!next || typeof next !== "object") return;
    if (Number.isFinite(next.shadowMap) && next.shadowMap !== key.shadow.mapSize.x) {
      key.shadow.mapSize.set(next.shadowMap, next.shadowMap);
      // A shadow map is allocated at its size, so a new mapSize is ignored
      // until the old map is thrown away.
      if (key.shadow.map) {
        key.shadow.map.dispose();
        key.shadow.map = null;
      }
    }
    shed.effects = next.effects === false;
    shed.draw = Number.isFinite(next.draw) && next.draw > 0 ? next.draw : 1;
  }

  // Rolling cost of the last draws, in ms, for the HUD's before/after numbers.
  let frameAverage = null;
  function render(state, dt) {
    if (!state) return;
    // The street moves: traffic slides along the lane and pedestrians walk the
    // promenade. Cheap, but an empty street reads as a diorama.
    const step = Math.min(dt, 0.08);
    // A blinker is the cheapest way to make traffic read as traffic: one lamp
    // blinking at the lane's edge says the car is going somewhere on purpose.
    const blinkOn = Math.floor(performance.now() / 460) % 2 === 0;
    for (const car of ambientTraffic.userData.cars || []) {
      car.position.x += car.userData.speed * step;
      if (car.position.x > 18) car.position.x = -2;
      if (car.userData.blinker) car.userData.blinker.visible = blinkOn;
    }
    // A horn within reach stops the pavement and turns the walkers towards it.
    // The sim stamps `hornAt` when the horn actually sounds (sound on), so the
    // reaction can only happen for a horn the visitor heard.
    const sinceHorn = state.hornAt ? (performance.now() - state.hornAt) / 1000 : 99;
    for (const walker of ambientPeds.userData.walkers || []) {
      const near = walker.position.distanceTo(camera.position) < 9;
      if (sinceHorn < 1.4 && near) {
        walker.rotation.y = Math.atan2(camera.position.x - walker.position.x, camera.position.z - walker.position.z);
        walker.position.y = Math.min(0.06, walker.position.y + step * 0.4);
        continue;
      }
      walker.position.y = Math.max(0, walker.position.y - step * 0.6);
      walker.position.z += walker.userData.dir * step * 0.5;
      if (walker.position.z > 11.4 || walker.position.z < 7.2) walker.userData.dir *= -1;
    }
    // The district itself walks: every crowd, car and cone the workspace owns,
    // animated by its own update so a sector that is not on screen costs
    // nothing but a matrix array it already owns.
    if (districtLife) {
      const now = performance.now() / 1000;
      // The camera goes in because the crowd drops hair and limbs by distance:
      // detail is a screen-space budget, not a per-sector constant.
      for (const layer of districtLife.children) layer.userData.update?.(step, now, camera);
    }
    // The canvas starts hidden (the 2D view draws until a context exists), so
    // its first measured size can be 0. Re-measure on the way in rather than
    // trusting the mount-time dimensions.
    const live = size();
    if (Math.abs(live.width - lastSize.width) > 1 || Math.abs(live.height - lastSize.height) > 1) {
      lastSize = live;
      renderer.setSize(live.width, live.height, false);
      camera.aspect = live.width / live.height;
      camera.updateProjectionMatrix();
    }
    const palettePhase = SKY[state.phase] ? state.phase : "NIGHT";
    const nextMood = moodKeyFor(palettePhase, state);
    if (nextMood !== moodKey) {
      moodKey = nextMood;
      applyMood(palettePhase, state, wetFor(SKY[palettePhase], state));
    }
    // The detail rung applies every frame, not only when the mood changes: a
    // budget that recovers has to hand the effects back without a phase change
    // to trigger it, and a rung is one boolean and one multiplier.
    const wantEffects = !shed.effects;
    const wantPools = wantEffects && state.reflections !== false;
    const wantGlow = wantEffects && state.bloom !== false;
    if (pools.visible !== wantPools) pools.visible = wantPools;
    if (glows.visible !== wantGlow) glows.visible = wantGlow;
    if (vignette.visible !== wantGlow) vignette.visible = wantGlow;
    if (fogBase !== null) scene.fog.density = fogBase * shed.draw;

    if (rainOn !== Boolean(state.rain)) {
      rainOn = Boolean(state.rain);
      rain.visible = rainOn;
    }
    if (rainOn) {
      const positions = rainGeometry.getAttribute("position");
      const fall = Math.min(dt, 0.1) * 9;
      for (let index = 0; index < rainCount; index += 1) {
        let y = positions.array[index * 3 + 1] - fall;
        if (y < 0) y += 9;
        positions.array[index * 3 + 1] = y;
      }
      positions.needsUpdate = true;
      rain.position.set(state.x - 8, 0, state.y - 6);
    }

    // Dynamic props: the coupe and ShyBot are moved by the simulation.
    const coupe = propMeshes.get("coupe");
    if (coupe) {
      coupe.position.set(state.car.x, 0, state.car.y);
      coupe.rotation.y = -state.car.dir;
      coupe.visible = !state.car.active;
      // A real body rolls: the wheel nodes turn by the distance the sim moved
      // the car over the tyre's radius, so the wheels match the road at any
      // speed instead of spinning on a fixed clock.
      const wheels = coupe.userData.wheels;
      if (wheels?.length) {
        if (lastCarX !== null) {
          const rolled = Math.hypot(state.car.x - lastCarX, state.car.y - lastCarY);
          if (rolled > 0) {
            wheelAngle -= rolled / WHEEL_RADIUS;
            for (const wheel of wheels) wheel.rotation.z = (wheel.userData.spinBase || 0) + wheelAngle;

    // The street fleet: each car drives its own lane and turns around at the
    // ends, so its wheels and brake lamps are visibly wired to its own motion.
    if (fleet.length) {
      const now = performance.now();
      const tick = Math.min(dt, 0.05);
      for (const car of fleet) {
        car.wrapper.position.x += car.dir * FLEET_SPEED * tick;
        if (car.wrapper.position.x > FLEET_TO) {
          car.wrapper.position.x = FLEET_TO;
          car.dir = -1;
          car.brakeUntil = now + FLEET_BRAKE * 1000;
        } else if (car.wrapper.position.x < FLEET_FROM) {
          car.wrapper.position.x = FLEET_FROM;
          car.dir = 1;
          car.brakeUntil = now + FLEET_BRAKE * 1000;
        }
        car.wrapper.rotation.y = car.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
        // Rolling without slipping: the angle is distance over the tyre's radius.
        car.angle -= (FLEET_SPEED * step) / car.radius;
        for (const wheel of car.wheels) wheel.rotation.z = (wheel.userData.spinBase || 0) + car.angle;
        const lit = now < car.brakeUntil ? 2.4 : 0.15;
        for (const material of car.brakes) material.emissiveIntensity = lit;
      }
    }
          }
        }
        lastCarX = state.car.x;
        lastCarY = state.car.y;
      }
    }
    const bot = propMeshes.get("bot");
    if (bot) {
      const source = props.find((prop) => prop.id === "bot");
      if (source) bot.position.set(source.x, 0, source.y);
    }

    tickPuff(Math.min(dt, 0.08));
    dust.rotation.y += Math.min(dt, 0.08) * 0.03;

    if (glowPulse > 0 && coupe?.userData.underglow) {
      glowPulse = Math.max(0, glowPulse - Math.min(dt, 0.08));
      const material = coupe.userData.underglow.material;
      material.opacity = glowPulse > 0 ? 0.35 + Math.abs(Math.sin(glowPulse * 16)) * 0.6 : 0.5;
    }

    const driving = Boolean(state.car.active);
    // The coupe's own light only lands on a wet road, and only from inside the
    // car: a parked car does not shine its headlights at the pavement.
    carWet.visible = driving && wetness > 0.05;
    if (carWet.visible) {
      carWet.position.set(state.car.x, 0, state.car.y);
      carWet.rotation.y = -state.car.dir;
      beam.material.opacity = wetness * 0.3;
      tailStreak.material.opacity = wetness * 0.45;
    }
    const persona = state.persona === 1 ? 0.09 : 0;
    const eye = (state.crouch ? 1.1 : 1.55 + persona) - (state.up || 0) * 0.18;
    const bob = state.bobOn && !state.reduce ? Math.sin((state.walk || 0) * 6) * 0.012 : 0;

    // The body reads the walk: the legs swing, the arms counter-swing, the
    // chest breathes when you stop. `walk` is the sim's distance accumulator, so
    // the stride is tied to metres moved rather than to frame rate.
    const footCam = state.footCam || 0;
    avatar.visible = !driving && footCam > 0;
    if (avatar.visible) {
      const stepped = Math.abs(state.walk - lastWalk);
      if (avatarMixer && avatarAction) {
        // The clip's own pace follows the metres the sim moved this frame, the
        // way the capsules' swing did; standing still nears a stop rather than
        // marching in place at full stride.
        avatarAction.timeScale = Math.min(1.8, Math.max(0, stepped * 40 + 0.08));
        avatarMixer.update(Math.min(dt, 0.08));
      } else {
        const stride = Math.sin(state.walk * 3.1) * Math.min(1, stepped * 40 + 0.1);
        const { torso, legPivots, armPivots } = avatar.userData;
        legPivots[0].rotation.x = stride * 0.62;
        legPivots[1].rotation.x = -stride * 0.62;
        armPivots[0].rotation.x = -stride * 0.48;
        armPivots[1].rotation.x = stride * 0.48;
        torso.position.y = 1.23 + Math.sin(performance.now() / 900) * 0.008;
      }
      avatar.position.set(state.x, 0, state.y);
      avatar.rotation.y = Math.PI / 2 - state.dir;
    }
    lastWalk = state.walk;

    if (driving) {
      const cameraMode = state.car.camera || 0;
      const dir = state.cam?.dir ?? state.car.dir;
      const originX = state.cam?.x ?? state.car.x;
      const originZ = state.cam?.y ?? state.car.y;
      const back = cameraMode === 0 ? 2.5 : cameraMode === 1 ? 0.18 : 0.5;
      const height = cameraMode === 0 ? 1.2 : cameraMode === 1 ? 0.85 : 0.55;
      camera.position.set(originX - Math.cos(dir) * back, height, originZ - Math.sin(dir) * back);
      const look = cameraMode === 0 ? 3.5 : 4.5;
      camera.lookAt(originX + Math.cos(dir) * look, cameraMode === 0 ? 0.55 : 0.5, originZ + Math.sin(dir) * look);
      camera.fov = cameraMode === 2 ? 74 : 66;
    } else if (footCam > 0) {
      // On foot, a shoulder camera and a wide camera. The lens stays inside the
      // studio: a chase camera through a wall is the street from the wrong side.
      const x = state.x;
      const z = state.y;
      const dir = state.dir;
      const distance = footCam === 1 ? 2.5 : 4.4;
      const height = footCam === 1 ? 1.62 : 2.2;
      const shoulder = footCam === 1 ? 0.42 : 0;
      camera.position.set(
        x - Math.cos(dir) * distance + Math.cos(dir + Math.PI / 2) * shoulder,
        height + bob,
        z - Math.sin(dir) * distance + Math.sin(dir + Math.PI / 2) * shoulder,
      );
      if (z < 7) {
        camera.position.x = Math.min(width - 1.15, Math.max(1.15, camera.position.x));
        camera.position.z = Math.min(6.85, Math.max(1.15, camera.position.z));
      }
      // Backed into a wall, the clamp can leave the lens closer to the body than
      // the shoulder distance. Rather than end up inside the head, the camera
      // rises and looks down at the character it can no longer stand behind.
      const gap = Math.hypot(camera.position.x - x, camera.position.z - z);
      if (gap < 1.5) {
        camera.position.y = Math.min(2.7, height + (1.5 - gap) * 1.3);
        camera.lookAt(x, 1.3, z);
      } else {
        camera.lookAt(x + Math.cos(dir) * 1.6, 1.25, z + Math.sin(dir) * 1.6);
      }
      camera.fov = footCam === 1 ? 64 : 56;
    } else {
      const x = state.x;
      const z = state.y;
      const dir = state.dir;
      // The height is eased, so a step is a settle and a stop is a stop:
      // weight comes from the lag, not from a bigger bob. Reduced motion takes
      // the same eye with no lag at all, because lag is motion.
      const target = eye + bob;
      cameraWeight.eye = cameraWeight.eye == null || state.reduce ? target : lerp(cameraWeight.eye, target, 0.25);
      const pitch = state.crouch ? -0.18 : 0;
      camera.position.set(x, cameraWeight.eye, z);
      camera.lookAt(x + Math.cos(dir) * 3, cameraWeight.eye + pitch, z + Math.sin(dir) * 3);
      camera.fov = 68;
    }
    camera.updateProjectionMatrix();
    // The vignette sits on the lens, so it is sized from the lens: 6 cm in front
    // of the camera, as wide as the frustum is at that distance.
    const vignetteHeight = 2 * 0.6 * Math.tan((camera.fov * Math.PI) / 360) * 1.08;
    vignette.scale.set(vignetteHeight * camera.aspect, vignetteHeight, 1);

    // The ring follows whichever body the visitor is driving or walking. This
    // is the only per-frame cost of streaming: two subtractions and a hypot,
    // and a rebuild only every three quarters of a chunk.
    if (driving) stream(state.car.x, state.car.y);
    else stream(state.x, state.y);

    const frameStart = typeof performance !== "undefined" ? performance.now() : 0;
    renderer.render(scene, camera);
    if (frameStart) {
      const cost = performance.now() - frameStart;
      frameAverage = frameAverage === null ? cost : frameAverage * 0.9 + cost * 0.1;
    }
  }

  function resize() {
    const next = size();
    lastSize = next;
    renderer.setSize(next.width, next.height, false);
    camera.aspect = next.width / next.height;
    camera.updateProjectionMatrix();
  }

  const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(resize) : null;
  observer?.observe(canvas);

  /* ---------- the spawn probe ----------
     The spawn frame is measured, not eyeballed: rays through a pixel grid from the
     live camera, against the whole scene, reporting what they hit. A dark mass in
     the middle of the room is then a mesh with a name instead of a suspicion. */
  function probe({ cols = 5, rows = 5, region = "centre" } = {}) {
    const raycaster = new THREE.Raycaster();
    raycaster.far = 80;
    // Points default to a one-metre hit threshold, which makes a single dust mote
    // read as a wall across the whole frame. Only geometry within 5 cm of a ray's
    // path counts, and translucent dust is not geometry at all.
    raycaster.params.Points.threshold = 0.05;
    const centre = region === "lowLeft" ? [-0.72, -0.6] : [0, 0];
    const span = region === "lowLeft" ? [0.26, 0.3] : [0.22, 0.22];
    const round = (value) => Number(value.toFixed(2));
    const out = [];
    for (let i = 0; i < cols; i += 1) {
      for (let j = 0; j < rows; j += 1) {
        const nx = cols === 1 ? centre[0] : centre[0] + (i / (cols - 1) - 0.5) * 2 * span[0];
        const ny = rows === 1 ? centre[1] : centre[1] + (j / (rows - 1) - 0.5) * 2 * span[1];
        raycaster.setFromCamera({ x: nx, y: ny }, camera);
        const first = raycaster
          .intersectObject(scene, true)
          .filter((hit) => hit.object?.visible !== false)
          .filter((hit) => !(hit.object?.isPoints && (hit.object.material?.opacity ?? 1) < 0.9))
          // The vignette is a multiply-blended plane on the lens, drawn over the
          // frame with depthTest off. It is not room geometry: a sightline test
          // that counts it measures the lens, not the room.
          .filter((hit) => hit.object?.material?.depthTest !== false)
          [0];
        const ndc = [round(nx), round(ny)];
        if (!first) { out.push({ ndc, hit: null }); continue; }
        const chain = [];
        let node = first.object;
        while (node && chain.length < 6) { chain.push(node.name || node.type); node = node.parent; }
        const box = new THREE.Box3().setFromObject(first.object);
        out.push({
          ndc,
          name: first.object.name || first.object.type,
          chain: chain.join(" < "),
          geometry: first.object.geometry?.type || null,
          distance: round(first.distance),
          box: { min: box.min.toArray().map(round), max: box.max.toArray().map(round) },
        });
      }
    }
    return out;
  }

  /** The two numbers the spawn regression gate reads. */
  function spawnReport() {
    const centre = probe({ cols: 5, rows: 5 });
    const low = probe({ cols: 5, rows: 5, region: "lowLeft" });
    const hits = [...centre, ...low].filter((entry) => typeof entry.distance === "number");
    const nearest = hits.length ? Math.min(...hits.map((entry) => entry.distance)) : null;
    const nearestHit = hits.find((entry) => entry.distance === nearest) || null;
    const blocked = low.filter((entry) => typeof entry.distance === "number" && entry.distance < 2).length;
    const centreDistances = centre.filter((e) => typeof e.distance === "number").map((e) => e.distance);
    const spread = centreDistances.length ? Math.max(...centreDistances) - Math.min(...centreDistances) : 0;
    return {
      camera: [camera.position.x, camera.position.y, camera.position.z].map((v) => Number(v.toFixed(2))),
      nearest: nearest === null ? null : nearest,
      nearestName: nearestHit?.name || null,
      nearestChain: nearestHit?.chain || null,
      nearestBox: nearestHit?.box || null,
      nearestGeometry: nearestHit?.geometry || null,
      lowLeftCoverage: Number((blocked / low.length).toFixed(2)),
      centreNearest: Number(centre.filter((e) => typeof e.distance === "number").reduce((min, e) => Math.min(min, e.distance), Infinity).toFixed(2)),
      // A wall answers every ray at the same range: a spawn that is "clear" by
      // distance but flat across the frame still shows the player nothing.
      centreSpread: Number(spread.toFixed(2)),
      // The nearest walker the street actually draws, and how many it held back
      // so the first frame is room rather than a shoulder.
      nearestWalker: (() => {
        const node = districtLife?.children?.find((child) => child.userData?.nearestTo);
        const value = node?.userData.nearestTo(STANDING_SPAWN.x, STANDING_SPAWN.z);
        return Number.isFinite(value) ? Number(value.toFixed(2)) : null;
      })(),
      // The whole centre grid, so a frame that is one flat surface can name the
      // mesh instead of describing it.
      centre: centre.map((e) => ({ ndc: e.ndc, name: e.name, chain: e.chain, geometry: e.geometry, distance: e.distance, box: e.box })),
      heldBackWalkers: districtLife?.children?.find((child) => child.userData?.heldBack)?.userData.heldBack ?? 0,
    };
  }

  return {
    backend: "webgl",
    render,
    resize,
    setScale,
    setDetail,
    setWorld,
    setVehicle,
    setGates,
    /** The registry the drawer lists: the same validated templates a sector
     *  clones, so the sandbox cannot invent a component nobody can draw. */
    prefabs() {
      return world.replicatedStorage.list();
    },
    /**
     * Spawn one prefab into the world at a point. The entity carries the same
     * shape a streamed one does (`npc` / `vehicle` / `prop`), because the
     * instanced layers read that, not the prefab id — a spawn that skipped it
     * would exist in the DataModel and be invisible on screen.
     */
    spawn(prefabId, at = {}) {
      const template = world.replicatedStorage.get(prefabId);
      if (!template) return null;
      const x = Number(at.x) || 0;
      const z = Number(at.z) || 0;
      const yaw = Number(at.yaw) || 0;
      const id = `sandbox:${prefabId}:${counter++}`;
      const data = {};
      if (template.kind === "character") {
        data.npc = { id, x, z, yaw, speed: 0, span: 1, appearance: at.appearance || {} };
      } else if (template.kind === "vehicle") {
        data.vehicle = { id, prefab: prefabId, x, z, yaw, paint: at.paint || "#38e1ff", accent: "#ffd76a", speed: 0, span: 0, cruising: false, driver: null };
      } else {
        data.prop = { id, kind: prefabId, x, z, yaw, scale: 1 };
      }
      const entity = world.workspace.spawn(prefabId, { x, z, yaw, data });
      if (!entity) return null;
      rebuildLife();
      return { id: entity.id, prefab: entity.prefab, kind: entity.kind };
    },
    /** What the atmosphere actually settled on, for the debug snapshot. */
    stats() {
      const population = world.workspace.stats();
      const layers = districtLife
        ? districtLife.children.map((layer) => ({ kind: layer.userData.kind, count: layer.userData.count || 0 }))
        : [];
      return {
        phase,
        wet: Math.round(wetness * 100) / 100,
        reflections: pools.visible,
        glow: glows.visible,
        scale: renderScale,
        // What the light settled on, so a capture can be tied to a number: the
        // phase, the exposure the palette chose, the fog the same palette set, the
        // one sun, and whether the HDRI or the synthetic room is standing in as
        // the environment. "synthetic" is honest, not a failure: it is the first
        // second of every load, and the fallback if the HDR never arrives.
        lighting: {
          phase,
          exposure: renderer.toneMappingExposure,
          toneMapping: renderer.toneMapping === THREE.ACESFilmicToneMapping ? "aces" : String(renderer.toneMapping),
          fogColor: "#" + scene.fog.color.getHexString(),
          fogDensity: Number(scene.fog.density.toFixed(5)),
          environment: envMaps[envWanted] ? "hdri" : "synthetic",
          environmentSlot: envWanted,
          environmentIntensity: scene.environmentIntensity,
          sun: {
            intensity: key.intensity,
            color: "#" + key.color.getHexString(),
            y: Number(key.position.y.toFixed(2)),
            shadowMap: key.shadow.mapSize.x,
            shadowRadius: key.shadow.radius,
            castShadow: key.castShadow,
          },
          hemisphere: { intensity: hemi.intensity, sky: "#" + hemi.color.getHexString() },
        },
        // How many manifest models actually took a slot, so a review can tell
        // "the binary loaded and stood in" from "the capsule fell back".
        models: drawnModels,
        // The reason a model did not take its slot, when one did not: "0 models"
        // with no reason is the least useful line in a review.
        modelError,
        // Milliseconds from boot to the first rigged body on screen — the number
        // that says whether the world dresses in one second or in thirty.
        characterMs: firstCharacterAt,
        // The phase table: renderer start → geometry up → loader start → first
        // mount. Times are milliseconds from renderer start.
        timings: {
          ...timings,
          sceneBuiltMs: timings.sceneBuilt === null ? null : timings.sceneBuilt - timings.startedAt,
          loaderStartMs: timings.loaderStart === null ? null : timings.loaderStart - timings.startedAt,
          firstMountMs: timings.firstMount === null ? null : timings.firstMount - timings.startedAt,
        },
        // "Town landed" as numbers: how many building rows the manifest handed
        // over, how many blocks the ring offered, and how many instanced meshes
        // the group actually holds. A null here means no building row has mounted.
        town: {
          rows: townModels.length,
          slots: townGroup?.userData?.slots ?? 0,
          buildings: townGroup?.userData?.buildings ?? 0,
          draws: townGroup?.userData?.draws ?? 0,
          children: townGroup?.children?.length ?? 0,
        },
        rowErrors: Object.values(timings.rows).filter((entry) => entry.error || entry["mount-error"] || entry.timeout).length,
        // Frame cost and draw calls, so a HUD change can be measured instead of
        // argued about: the same numbers the overlay is compared against.
        perf: {
          frameMs: frameAverage === null ? null : Number(frameAverage.toFixed(2)),
          draws: renderer.info.render.calls,
          triangles: renderer.info.render.triangles,
        },
        // The spawn sightline, as numbers a gate can fail on: how close the
        // nearest centre/low-left hit is, and how much of low-left it blocks.
        spawn: spawnReport(),
        // Which vendored furniture model replaced which hand-built prop.
        furniture: furniture.map((item) => ({ ...item })),
        camera: {
          at: [Number(camera.position.x.toFixed(2)), Number(camera.position.y.toFixed(2)), Number(camera.position.z.toFixed(2))],
          yaw: Number(camera.rotation.y.toFixed(3)),
        },
        // The fleet, as checkable facts: which cars stand in the street, how many
        // named wheel nodes each drives, how many brake materials glow, and the
        // radius the tyres actually measured.
        fleet: fleet.map((car) => ({
          id: car.id,
          wheels: car.wheels.length,
          brakes: car.brakes.length,
          paint: car.paint,
          radius: Number(car.radius.toFixed(3)),
        })),
        // Which crowd is actually standing in the street, and whether it is
        // rigged clones or the primitive fallback.
        crowd: districtLife?.children
          .filter((layer) => String(layer.userData?.kind || "").startsWith("crowd"))
          .map((layer) => ({ kind: layer.userData.kind, count: layer.userData.count, rigged: Boolean(layer.userData.rigged) })) ?? [],
        // How many paint materials the garage can actually respray on the body
        // that is standing in the coupe's slot: zero means the fallback is
        // drawing and the respray has nothing real to colour.
        carPaint: carPaint.length,
        // What the DataModel actually holds, so a review can tell a populated
        // district from a renderer that quietly drew nothing.
        district: { entities: population.entities, sectors: population.sectors, reused: population.reused, layers },
      };
    },
    probe,
    spawnReport,
    dispose() {
      observer?.disconnect();
      if (districtLife) {
        scene.remove(districtLife);
        disposeLife(districtLife);
        districtLife = null;
      }
      world.dispose();
      vignetteGeometry.dispose();
      vignetteMaterial.dispose();
      poolGeometry.dispose();
      poolMaterial.dispose();
      glowMap.dispose();
      beamGeometry.dispose();
      tailGeometry.dispose();
      scene.traverse((object) => {
        if (object.geometry) object.geometry.dispose();
        const material = object.material;
        if (Array.isArray(material)) material.forEach((entry) => entry.dispose?.());
        else material?.dispose?.();
      });
      renderer.dispose();
    },
  };
}
