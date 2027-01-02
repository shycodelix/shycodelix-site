import * as T from "three";
import { slotValue } from "../../packages/avante-engine/src/room-session.js";
import { streetSurface } from "./street-surfaces.js";

/* R-477: what every Kanda exterior shares, so the street and the harbor look
   like one city: lit windows, tiled surfaces and the night sky. */

/** Eight floors of windows: blinds, half-lit rooms, a few cold screens. */
export function cityWindows(seed = "seoul-first-street") {
  const vary = (slot, field) => slotValue(seed, slot, field);
  const c = document.createElement("canvas"); c.width = c.height = 512;
  const g = c.getContext("2d");
  g.fillStyle = "#57525e"; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 8; y += 1) {
    g.fillStyle = "#6a636c"; g.fillRect(0, y * 64, 512, 7); g.fillStyle = "#3d3a46"; g.fillRect(0, y * 64 + 7, 512, 3);
    for (let x = 0; x < 8; x += 1) {
      const key = `window-${x}-${y}`, lit = vary(key, "lit"), left = x * 64 + 9, top = y * 64 + 15, room = lit > .66 ? ["#ffdf9f", "#b9793f"] : lit > .54 ? ["#a9cbd8", "#4b6b80"] : ["#2a3148", "#171b2b"];
      const fill = g.createLinearGradient(0, top, 0, top + 40); fill.addColorStop(0, room[0]); fill.addColorStop(1, room[1]); g.fillStyle = fill; g.fillRect(left, top, 46, 40);
      if (lit > .54) { g.fillStyle = "#4b372c99"; const drop = 6 + 26 * vary(key, "blind"); if (vary(key, "side") > .5) g.fillRect(left, top, 46, drop); else g.fillRect(left + 30, top, 16, 40); g.fillRect(left + 6, top + 28, 14, 12); }
      g.fillStyle = "#37343f"; g.fillRect(left + 22, top, 3, 40); g.fillRect(left, top + 12, 46, 2); g.fillStyle = "#7d757b"; g.fillRect(left - 2, top + 40, 50, 3);
    }
  }
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8;
  return t;
}

export function mapSurface(kind) {
  const { pixels, size } = streetSurface(kind), t = new T.DataTexture(pixels, size, size);
  t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true;
  return t;
}

/** City glow on the horizon, deep blue overhead, a little broken cloud. */
export function skyDome(haze) {
  const g = new T.SphereGeometry(390, 32, 20), p = g.attributes.position, c = new Float32Array(p.count * 3), low = new T.Color(haze), mid = new T.Color(0x2c2b4c), high = new T.Color(0x11152d), ink = new T.Color();
  for (let i = 0; i < p.count; i += 1) {
    const up = Math.abs(p.getY(i)) / 390, a = Math.atan2(p.getZ(i), p.getX(i)), cloud = .5 + .5 * Math.sin(3 * a + 9 * up) * Math.sin(5 * a - 14 * up);
    ink.copy(low).lerp(mid, Math.min(1, up / .28)).lerp(high, Math.max(0, Math.min(1, (up - .22) / .6))).lerp(low, .22 * cloud * Math.max(0, 1 - up * 2)); ink.toArray(c, i * 3);
  }
  g.setAttribute("color", new T.BufferAttribute(c, 3));
  return new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide, fog: false, depthWrite: false }));
}
