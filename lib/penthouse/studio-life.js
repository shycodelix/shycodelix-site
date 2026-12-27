// What moves in Room 03: the chair, the three screens, the microphone light, the
// hour in the window and the light that reaches the player. The rest is baked.
import * as T from "three";
import { deskSeat, CHAIR_IDLE, DESK, SEAT } from "./desk-seat.js";
import { mountVista } from "./seoul-vista.js";
import { STUDIO_GAMES } from "./studio-games.js";

/** The set stores light up to this many times its paper white. */
export const SET_RANGE = 4;
const INK = "#0d1419", PAPER = "#e9dcc3", WARM = "#f0a15a", TEAL = "#79d3c2";
const SHEET = [512, 320], CELL = { display: [0, 0, 512, 216], tube: [0, 224, 128, 96], sign: [136, 224, 192, 64] };

function screens() {
  const canvas = document.createElement("canvas"); [canvas.width, canvas.height] = SHEET;
  const c = canvas.getContext("2d"), texture = new T.CanvasTexture(canvas); texture.colorSpace = T.SRGBColorSpace; texture.anisotropy = 4;
  const geometry = new T.BufferGeometry(), position = [], uv = [], index = [];
  const face = (cell, x, y, z, w, h, yaw) => {
    const [cx, cy, cw, ch] = CELL[cell], at = position.length / 3, rx = Math.cos(yaw), rz = -Math.sin(yaw);
    for (const [u, v] of [[-0.5, 0.5], [0.5, 0.5], [0.5, -0.5], [-0.5, -0.5]]) { position.push(x + rx * u * w, y + v * h, z + rz * u * w); uv.push((cx + 0.5 + (u + 0.5) * (cw - 1)) / SHEET[0], 1 - (cy + 0.5 + (0.5 - v) * (ch - 1)) / SHEET[1]); }
    index.push(at, at + 3, at + 2, at, at + 2, at + 1);
  };
  face("display", 6.97, 1.085, 6.583, 0.87, 0.365, Math.PI);
  face("tube", 7.77, 0.985, 6.33, 0.29, 0.215, Math.PI + 0.24);
  face("sign", 2.135, 2.62, 3.8, 0.54, 0.18, Math.PI / 2);
  geometry.setAttribute("position", new T.Float32BufferAttribute(position, 3)); geometry.setAttribute("uv", new T.Float32BufferAttribute(uv, 2)); geometry.setIndex(index);
  const mesh = new T.Mesh(geometry, new T.MeshBasicMaterial({ map: texture })); mesh.name = "Room 03 screens";
  const on = (cell, draw) => { const [x, y, w, h] = CELL[cell]; c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.translate(x, y); draw(w, h); c.restore(); texture.needsUpdate = true; };

  /** The launcher at rest: the same library the PC opens, as plain tiles. */
  function display(awake) {
    on("display", (w, h) => {
      const sky = c.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, "#16283c"); sky.addColorStop(0.7, "#3b3b56"); sky.addColorStop(1, "#8a5146");
      c.fillStyle = sky; c.fillRect(0, 0, w, h);
      c.fillStyle = "#131c2a"; c.beginPath(); c.moveTo(0, h); for (let x = 0; x <= w; x += 16) c.lineTo(x, h - 34 - 16 * Math.sin(x * 0.021) - 9 * Math.sin(x * 0.057 + 1)); c.lineTo(w, h); c.fill();
      c.fillStyle = PAPER; c.font = "700 17px system-ui, sans-serif"; c.fillText("SKYHOUSE", 22, 32);
      c.fillStyle = WARM; c.fillRect(22, 40, 40, 3);
      if (!awake) { c.fillStyle = PAPER; c.font = "300 46px system-ui, sans-serif"; c.fillText("Room 03", 22, 116); c.font = "14px system-ui, sans-serif"; c.fillText("Sit down to play", 24, 142); return; }
      STUDIO_GAMES.slice(0, 8).forEach((game, i) => {
        const x = 22 + (i % 4) * 119, y = 58 + Math.floor(i / 4) * 76;
        c.fillStyle = [WARM, TEAL, "#c8574a", "#d8b45e", "#7d93c7", "#6fa37a", "#b87fa0", "#8f9aa0"][i]; c.fillRect(x, y, 110, 46);
        c.fillStyle = "#0000003a"; c.fillRect(x, y + 30, 110, 16); c.fillStyle = PAPER; c.font = "700 10px system-ui, sans-serif"; c.fillText(String(game.title).slice(0, 17), x, y + 60);
      });
    });
  }
  /** The tube carries the broadcast level, or a quiet card when off air. */
  function tube(live, t) {
    on("tube", (w, h) => {
      c.fillStyle = live ? "#1a120d" : "#0b1c1d"; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 13; i++) { const level = live ? 0.12 + 0.72 * Math.abs(Math.sin(t * 4 + i * 9.7)) : 0.1; c.fillStyle = live ? (i % 4 ? "#ffcf8a" : "#ff8845") : TEAL; c.fillRect(9 + i * 8.6, h - 14 - level * 58, 6, level * 58); }
      c.fillStyle = live ? "#ffb27a" : TEAL; c.font = "700 11px monospace"; c.fillText(live ? "LIVE 03" : "STANDBY", 9, 17);
      c.fillStyle = "#00000038"; for (let y = 0; y < h; y += 3) c.fillRect(0, y, w, 1);
    });
  }
  function sign(live) {
    on("sign", (w, h) => {
      c.fillStyle = live ? "#5a130c" : INK; c.fillRect(0, 0, w, h); c.strokeStyle = live ? "#ff8a5c" : "#3a3431"; c.lineWidth = 4; c.strokeRect(5, 5, w - 10, h - 10);
      c.fillStyle = live ? "#ffd9b8" : "#57504a"; c.font = "700 34px system-ui, sans-serif"; c.textAlign = "center"; c.fillText("ON AIR", w / 2, h / 2 + 12);
    });
  }
  return { mesh, display, tube, sign, dispose: () => texture.dispose() };
}

function microphone() {
  // A desk boom: base behind the mat, arm over it, capsule by the player's chin.
  const group = new T.Group(), steel = new T.MeshLambertMaterial({ color: 0x8d8a84 }), dark = new T.MeshLambertMaterial({ color: 0x2a2a2f }), lamp = new T.MeshBasicMaterial({ color: 0x3a1c15 });
  const bar = (m, a, b, r, r2 = r) => { const A = new T.Vector3(...a), B = new T.Vector3(...b), o = new T.Mesh(new T.CylinderGeometry(r2, r, A.distanceTo(B), 9), m); o.position.copy(A).add(B).multiplyScalar(0.5); o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), B.sub(A).normalize()); group.add(o); return o; };
  bar(dark, [7.52, 0.738, 6.62], [7.52, 0.76, 6.62], 0.06); bar(steel, [7.52, 0.75, 6.62], [7.5, 1.2, 6.6], 0.009); bar(steel, [7.5, 1.2, 6.6], [7.3, 1.12, 6.04], 0.008);
  bar(dark, [7.3, 1.12, 6.05], [7.26, 1.075, 5.9], 0.028, 0.034); bar(lamp, [7.298, 1.117, 6.043], [7.294, 1.112, 6.028], 0.032, 0.032);
  return { group, lamp };
}

export function mountStudioLife(scene, dynamic, blob) {
  const vista = mountVista(scene), view = new T.Box3(new T.Vector3(9, 0.92, 4.72), new T.Vector3(9.2, 2.62, 7.48)), frustum = new T.Frustum(), matrix = new T.Matrix4();
  dynamic.add(vista);
  const group = new T.Group(); group.name = "Room 03 live parts"; group.visible = false; scene.add(group); dynamic.add(group);
  const panels = screens(), mic = microphone(); group.add(panels.mesh, mic.group);
  let chair, paint, drawn = "", beat = -1, hour = -1;
  const night = new T.Color(SET_RANGE, SET_RANGE, SET_RANGE), day = new T.Color(SET_RANGE * 2.1, SET_RANGE * 2.35, SET_RANGE * 2.8);
  return {
    attached(root) {
      root.traverse((o) => { if (o.isMesh) paint = o.material; if (o.name.startsWith("Room_03_chair")) chair ??= o; });
      if (paint.map) paint.map.anisotropy = 4;
      hour = -1;
      if (chair) { const soft = new T.Mesh(blob.geometry, blob.material); soft.scale.set(0.95, 1, 0.95); soft.position.y = 0.0105; chair.add(soft); }
    },
    /** Before the frame is submitted: `camera` decides if the window is in sight. */
    update(state, shown, camera, daylight, t) {
      group.visible = shown && Boolean(paint);
      camera.updateMatrixWorld(); frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      vista.visible = shown && frustum.intersectsBox(view);
      if (vista.visible) { vista.material.uniforms.sun.value = daylight; vista.material.uniforms.elapsed.value = t; }
      if (!group.visible) return;
      if (hour !== daylight) { hour = daylight; paint.color.copy(night).lerp(day, daylight); }
      if (chair) {
        const seat = state.rest === DESK ? deskSeat(state) : null;
        chair.rotation.y = seat ? seat.chair : CHAIR_IDLE; chair.position.z = seat ? seat.chairZ : SEAT.chair[1];
      }
      const live = Boolean(state.flags.onAir), awake = state.rest === DESK && state.pose > 0.6, now = `${live}${awake}`;
      if (now !== drawn) { drawn = now; panels.display(awake); panels.sign(live); panels.tube(live, t); mic.lamp.color.setHex(live ? 0xff7a45 : 0x3a1c15); }
      else if (live && Math.floor(t * 10) !== beat) { beat = Math.floor(t * 10); panels.tube(true, t); }
    },
    dispose() { panels.dispose(); },
  };
}
