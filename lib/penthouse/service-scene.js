import * as T from "three";
import { mapSurface } from "./street-look.js";
import { SURFACES } from "./street-surfaces.js";
import { serviceRoute } from "../../packages/avante-engine/src/seoul-services.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { slotValue } from "../../packages/avante-engine/src/room-session.js";

// Original metre-scale storefronts. The simulation owns all footprints and
// access decisions. Geometry, lettering and baked colour stay in this view.
const fronts = {
  store: ["별빛 편의점", "STARLIGHT MART", "#14675d", 0x449a88],
  cafe: ["온기 카페", "ONGI CAFE", "#8f3932", 0xb45236],
  kiosk: ["길 안내소", "WAYFINDING", "#244a78", 0x3f72ac],
};
const dark = 0x292531, brass = 0xe5ae67, ivory = 0xffebc6, wood = 0x935335;

export function mountServices(scene, venues, state, camera, layout) {
  const showItem = camera && mountInspection(camera);
  const solids = [], signs = [];
  const sheet = document.createElement("canvas");
  sheet.width = 768;
  sheet.height = venues.length * 256;
  const ctx = sheet.getContext("2d");
  const map = new T.CanvasTexture(sheet);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;

  for (const [i, venue] of venues.entries()) {
    const { x, z, id } = venue, cafe = id === "cafe", trim = fronts[id][3];
    const stoolX = 1.9, stoolZ = 1.4, floorY = .018;
    function bake(source, colour, glow = false) {
      const ground = source === floor, geo = source.index ? source.toNonIndexed() : source;
      const p = geo.attributes.position, n = geo.attributes.normal;
      const base = new T.Color(colour), rgb = new Float32Array(p.count * 3), uv = new Float32Array(p.count * 2);
      for (let j = 0; j < p.count; j++) {
        const up = Math.abs(n.getY(j)) > .6, across = Math.abs(n.getX(j)) > Math.abs(n.getZ(j));
        uv.set([((up || !across ? p.getX(j) : depth(j)) + x) / SURFACES.plaster, (up ? depth(j) : p.getY(j)) / SURFACES.plaster], j * 2);
        const side = Math.abs(p.getX(j)), h = p.getY(j), d = depth(j);
        const pool = Math.max(0, 1 - Math.hypot(side * .72, d - 1.85, (h - 2.8) * .46) / 3.5);
        const face = .8 + .2 * n.getY(j) - .16 * Math.abs(n.getX(j));
        let light = glow ? 1 : face * (.32 + pool * .94) * (h < .13 ? .75 : 1);
        // Bake contact into the café floor grid once, in venue-local metres.
        if (ground) light *= [1, cafe ? .62 : .86][((j / 6 | 0) % 12 + ((j / 6 | 0) / 12 | 0)) % 2];
        if (cafe && ground) {
          const stool = Math.hypot(p.getX(j) - stoolX, d - stoolZ);
          const kick = Math.hypot(Math.max(0, side - 1.97), Math.max(0, Math.abs(d - 2.95) - .33));
          light *= 1 - .72 * Math.max(0, 1 - stool / .72, 1 - kick / .55);
        }
        rgb.set([base.r * light, base.g * light * (glow ? 1 : .89), base.b * light * (glow ? 1 : .74)], j * 3);
      }
      geo.setAttribute("color", new T.BufferAttribute(rgb, 3)); geo.setAttribute("uv", new T.BufferAttribute(uv, 2));
      function depth(j) { return p.getZ(j); }
      solids.push(geo.translate(x, 0, z));
    }
    const box = (a, b, c, w, h, d, colour, glow) =>
      bake(new T.BoxGeometry(w, h, d).translate(a, b, c), colour, glow);
    const round = (a, b, c, r, h, colour, glow) =>
      bake(new T.CylinderGeometry(r, r, h, r < .06 ? 8 : 10).translate(a, b, c), colour, glow);
    function sign(row, y, depth, w, left = 0, right = 768, height = w / 6) {
      const g = new T.PlaneGeometry(w, height), uv = g.attributes.uv;
      for (let k = 0; k < uv.count; k++) {
        uv.setX(k, (left + uv.getX(k) * (right - left)) / 768);
        uv.setY(k, 1 - (2 * i + row + .985 - uv.getY(k) * .97) / (venues.length * 2));
      }
      signs.push(g.rotateY(Math.PI).translate(x, y, z + depth));
    }

    // Recessed threshold, inset panels, ceiling strips and wall washers.
    const floor = new T.PlaneGeometry(6, 4, 12, 8).rotateX(-Math.PI / 2).translate(0, floorY, 2);
    bake(floor, cafe ? 0xeab485 : 0xc7bca7);
    box(0, 3.13, 2, 6, .18, 4, dark);
    box(0, 1.52, 3.92, 6, 3.04, .16, cafe ? wood : 0xc1b49a);
    for (const s of [-1, 1]) {
      box(s * 2.92, 1.52, 2, .16, 3.04, 4, 0xdcc4a1);
      // Outside: a stone skirt, two battens and a downpipe on the passage wall.
      box(s * 3.01, .3, 2.05, .04, .6, 3.9, 0x6e6468); box(s * 3.02, .62, 2.05, .06, .05, 3.9, 0xa79a92);
      for (const a of [1.2, 2.6]) box(s * 3.015, 1.85, a, .035, 2.4, .07, trim);
      round(s * 3.06, 1.52, 3.72, .045, 3.04, 0x8d9096);
      box(s * 2.1, 1.22, .08, 1.8, 2.44, .16, trim);
      box(s * 2.1, 1.37, -.01, 1.54, 1.85, .04, dark);
      for (let j = 0; j < 7; j++) box(s * (1.43 + j * .22), 1.37, -.04, .064, 1.85, .06, cafe ? wood : trim);
      box(s * 1.25, 1.25, -.02, .065, 2.5, .05, brass, true);
      box(s * 2.78, .11, 2, .12, .18, 3.7, dark);
      box(s * 1.5, 3, 1.9, .13, .07, 2.9, ivory, true);
    }
    box(0, 2.83, .02, 6, .92, .32, dark);
    // Short enough that it never hides the sign above it.
    box(0, 2.33, -.2, 6.1, .08, .34, trim);
    box(0, 2.28, -.24, 4.5, .025, .06, ivory, true);
    sign(0, 2.83, -.145, 5.25);
    sign(1, 2.09, 3.77, 3.48, 0, id === "kiosk" ? 432 : 768);

    // Service counter, kick plate and ribbed veneer. The centre stays
    // clear for interaction and the opening remains 2.4 m wide.
    box(0, .055, 2.95, 3.93, .1, .64, dark);
    box(0, .49, 2.95, 3.94, .82, .66, cafe ? wood : trim);
    for (let j = -15; j <= 15; j++) box(j * .125, .49, 2.61, .018, .79, .026, dark);
    box(0, .94, 2.95, 4, .08, .7, ivory);
    box(0, .887, 2.595, 3.91, .022, .018, brass, true);
    // Skirting and a rail tie the back wall to the sides.
    box(0, 3, 3.82, 5.7, .1, .05, dark); box(0, 1.14, 3.825, id === "store" ? 3.6 : 5.7, .04, .03, brass);
    if (id === "store") {
      for (const s of [-1, 1]) {
        box(s * 2.28, 1.37, 3.71, .94, 2.44, .23, dark);
        for (let row = 0; row < 6; row++) {
          const level = .32 + row * .36;
          box(s * 2.28, level, 3.54, .94, .036, .22, ivory, true);
          for (let column = 0; column < 5; column++) {
            const key = id + "/" + s + "/" + row + "/" + column;
            const pick = slotValue(venue.seed ?? id, key, "label"), a = s * (1.96 + column * .16);
            const tint = [0xffc842, 0x8cc4cd, 0xd8563c, 0x6fa85a, 0xe7e0cf, 0x8d6fb5][(row * 2 + (pick > .5 ? 1 : 0)) % 6];
            // Bottles, tins and packets, one kind to a shelf.
            if (row % 3 === 0) { round(a, level + .11, 3.54, .046, .19, tint); round(a, level + .235, 3.54, .02, .06, ivory); round(a, level + .12, 3.54, .048, .06, ivory); }
            else if (row % 3 === 1) { round(a, level + .08, 3.54, .055, .13, tint); round(a, level + .15, 3.54, .05, .012, 0xc9ccd0); if (pick > .35) round(a, level + .215, 3.54, .055, .12, tint); }
            else { box(a, level + .03 + .1 * (1 + pick * .3), 3.54, .13, .2 * (1 + pick * .3), .09, tint); box(a, level + .13, 3.49, .09, .07, .012, ivory); }
          }
        }
      }
      // The till: a cash drawer, a keypad and a screen with the running total.
      box(.98, 1.03, 2.96, .46, .1, .36, 0x3b3f4c); box(.98, 1.03, 2.775, .4, .06, .012, 0x555a68); box(.98, 1.03, 2.766, .07, .014, .008, brass);
      for (let r = 0; r < 3; r++) for (let j = 0; j < 4; j++) box(.84 + j * .05, 1.088, 2.83 + r * .05, .036, .014, .036, r === 2 && j === 3 ? 0xd8563c : ivory);
      box(1.1, 1.12, 3.03, .04, .12, .04, dark); box(1.06, 1.27, 3.04, .36, .26, .035, 0x2a2d38); box(1.06, 1.27, 3.02, .325, .225, .006, 0x17424a, true);
      box(1.06, 1.355, 3.015, .3, .035, .004, 0x49b39a, true); for (let r = 0; r < 3; r++) { box(1.0, 1.31 - r * .03, 3.015, .15, .011, .004, 0xcfe9df, true); box(1.18, 1.31 - r * .03, 3.015, .05, .011, .004, 0xffcf7a, true); } box(1.14, 1.195, 3.015, .13, .03, .004, 0xffcf7a, true);
      // A chilled cabinet behind the till, and sweets by the counter edge.
      box(0, 1.5, 3.78, 2.5, .68, .1, 0x22343c); box(0, 1.5, 3.72, 2.38, .58, .02, 0x4f8996, true);
      for (const y of [1.225, 1.545]) { box(0, y, 3.67, 2.38, .022, .11, 0xc9d4d6); box(0, y - .002, 3.612, 2.38, .03, .006, ivory, true); } for (const a of [-1.2, -.4, .4, 1.2]) box(a, 1.5, 3.61, .03, .66, .02, 0x22343c); for (const a of [-.48, .32, 1.12]) box(a, 1.5, 3.59, .014, .24, .02, 0xc9ccd0);
      for (let j = 0; j < 15; j++) { const a = -1.08 + j * .154, kind = Math.floor(j / 3) % 3; round(a, 1.335, 3.68, .042, .2, [0xe88722, 0x24796c, 0xd8d2c2][kind]); round(a, 1.45, 3.68, .018, .04, ivory); round(a, 1.33, 3.68, .0435, .07, [ivory, 0xf0d27a, 0xc2372d][kind]); round(a, 1.636, 3.68, .04, .16, [0xc2372d, 0xe8c23a, 0x3f6fae][kind]); round(a, 1.64, 3.68, .0412, .05, ivory); round(a, 1.72, 3.68, .034, .01, 0xc9ccd0); }
      for (let j = 0; j < 4; j++) { box(-1.5 + j * .22, 1.04, 2.82, .19, .12, .26, ivory); box(-1.5 + j * .22, 1.1, 2.82, .16, .05, .22, [0xd8563c, 0xe0a526, 0x6fa85a, 0xa35c86][j]); }
    } else if (cafe) {
      // Glazed tiles, a shelf of cups and three lamps over the counter.
      for (let r = 0; r < 5; r++) for (let j = 0; j < 19; j++) box(-2.7 + j * .3, 1.24 + r * .125, 3.83, .285, .112, .02, (j * 7 + r * 3) % 5 ? 0x4f7f78 : 0x6c9c90);
      for (const s of [-1, 1]) { box(s * 2.25, 2.1, 3.7, 1.1, .035, .26, 0xc98b58); for (let j = 0; j < 6; j++) { round(s * (1.83 + j * .17), 2.17, 3.68, .05, .1, [ivory, 0xc9704c, 0x5f8f88][j % 3]); } box(s * 2.25, 2.5, 3.7, 1.1, .035, .26, 0xc98b58); for (let j = 0; j < 4; j++) round(s * (1.88 + j * .25), 2.61, 3.68, .075, .18, [0x8a5a34, 0xd9c6a0][j % 2]); }
      for (const a of [-1, 0, 1]) { box(a, 2.84, 2.9, .012, .42, .012, dark); bake(new T.CylinderGeometry(.05, .17, .15, 12).translate(a, 2.58, 2.9), 0xb5523a); round(a, 2.505, 2.9, .12, .02, ivory, true); }
      // A stool, an enamel espresso machine, plates and a toast display.
      round(stoolX, (floorY + .085) / 2, stoolZ, .32, .085 - floorY, dark);
      round(stoolX, .273, stoolZ, .06, .39, brass);
      round(stoolX, .485, stoolZ, .34, .095, trim);
      // Enamel fascia and a ribbed drip tray, all in the existing colour bake.
      const steel = 0xb4bcb5;
      box(-1.33, 1.2, 3, .85, .44, .47, 0x597479);
      box(-1.33, 1.19, 2.76, .76, .29, .04, dark);
      box(-1.33, 1.369, 2.747, .82, .092, .066, steel);
      box(-1.33, 1.015, 2.68, .79, .07, .16, dark);
      box(-1.33, 1.055, 2.68, .79, .01, .16, steel);
      for (let slot = -8; slot <= 8; slot++) box(-1.33 + slot * .043, 1.061, 2.622, .012, .002, .03, dark);
      for (const a of [-1.51, -1.16]) {
        box(a, 1.37, 2.707, .12, .045, .016, dark);
        box(a, 1.37, 2.696, .064, .012, .007, 0xffba64, true);
        round(a, 1.3, 2.69, .071, .05, steel);
        round(a, 1.25, 2.69, .016, .05, brass);
        round(a, 1.1025, 2.69, .049, .085, ivory);
        round(a, 1.1455, 2.69, .042, .001, 0x542916);
        const side = Math.sign(a + 1.33);
        bake(new T.TorusGeometry(.025, .006, 4, 8).translate(a + side * .052, 1.104, 2.69), ivory);
      }
      // Centre the egg toast on the stack, like the meal shown on inspection.
      for (let j = 0; j < 4; j++) {
        round(.96, .99 + j * .026, 3, .158, .02, ivory);
        round(.96, 1.003 + j * .026, 3, .16, .006, trim);
      }
      box(.96, 1.104, 3, .16, .04, .14, 0x974620);
      box(.96, 1.13, 3, .156, .012, .138, 0xfac85c);
      round(.96, 1.14, 3, .062, .008, ivory);
      round(.96, 1.152, 3, .03, .016, 0xff9a20);
    } else {
      box(0, 1.35, 3, 1.76, .74, .12, dark);
      sign(1, 1.35, 2.935, 1.65, 432, 768, .63);
      // Leaflet racks, a clock and lost umbrellas.
      for (const s of [-1, 1]) { box(s * 2.25, 1.75, 3.79, 1, 1.5, .07, 0x8a5f42); for (let r = 0; r < 4; r++) { box(s * 2.25, 1.14 + r * .35, 3.72, .96, .05, .08, dark); for (let j = 0; j < 5; j++) box(s * (1.87 + j * .19), 1.28 + r * .35, 3.73, .15, .24, .02, [0xd8563c, 0xe8d9b0, 0x4f8aa8, 0x6fa85a, 0xe0a526][(j + r * 2) % 5]); } }
      round(-1.35, 1.02, 2.95, .1, .09, 0x8a5f42); round(1.4, .985, 2.95, .2, .012, 0xe8d9b0);
    }
  }

  // Let the opaque panels and shop walls reject the street behind them
  // through normal depth testing. Keep glass in the transparent pass.
  function batch(list, material, order) {
    const mesh = new T.Mesh(mergeGeometries(list), material);
    mesh.renderOrder = order;
    scene.add(mesh);
    for (const geo of list) geo.dispose();
  }
  const surface = new T.MeshBasicMaterial({ vertexColors: true, map: mapSurface("plaster") });
  surface.addEventListener("dispose", () => surface.map.dispose());
  batch(solids, surface, -1);
  const lettering = new T.MeshBasicMaterial({ map });
  lettering.addEventListener("dispose", () => map.dispose());
  batch(signs, lettering, -2);

  function write(row, ko, en, paper) {
    const y = row * 128;
    ctx.fillStyle = paper;
    ctx.fillRect(0, y, 768, 128);
    ctx.textAlign = "center";
    ctx.fillStyle = "#fff1cf";
    ctx.font = '700 61px "Noto Sans KR", "Malgun Gothic", sans-serif';
    ctx.fillText(ko, 384, y + 69, 728);
    ctx.font = "600 29px system-ui,sans-serif";
    ctx.fillText(en, 384, y + 108, 728);
  }
  // The last 336 pixels of the kiosk interior row are the physical display.
  // Compress the long northbound stretch to keep the shop entrances distinct.
  function diagram(row) {
    const y = row * 128;
    ctx.fillStyle = "#14343c";
    ctx.fillRect(432, y, 336, 128);
    const ids = ["store", "cafe", "tower"];
    const routes = ids.map(id => serviceRoute({ venues, layout }, id));
    const [origin, turn] = routes[0];
    const centre = routes[1].at(-1)[0];
    const projectX = x => 600 + 48 * (x - centre) / (origin[0] - centre);
    const projectY = z => y + 52 + (z > turn[1] ? 21 : z < turn[1] ? -24 : 0);
    function trace(points, ink, width) {
      ctx.strokeStyle = ink;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(projectX(origin[0]), projectY(origin[1]));
      for (const [x,z] of points.slice(1)) ctx.lineTo(projectX(x), projectY(z));
      ctx.stroke();
    }
    for (const path of routes) trace(path, "#689897", 3);
    const selected = ids.indexOf(state.destination);
    if (selected >= 0) trace(routes[selected], "#ffc26d", 6);
    const stops = [...routes.map(path => path.at(-1)), origin];
    ctx.font = '700 14px "Noto Sans KR", sans-serif';
    stops.forEach(([x,z], i) => {
      const px = projectX(x), py = projectY(z);
      ctx.fillStyle = i === selected ? "#ffc26d" : i === 3 ? "#80f3db" : "#fff1cf";
      const r = i === selected ? 7 : 4;
      ctx.fillRect(px - r, py - r, 2*r, 2*r);
      ctx.fillText(["편의점", "카페", "타워", "여기"][i], px, py + (i === 2 ? -10 : 24));
    });
  }
  let previous;
  function update() {
    if (showItem) showItem(state.inspected ? state.item : null);
    const open = state.hour >= 7 && state.hour < 23;
    const status = [open, state.seated, state.item, state.destination].join("/");
    if (previous === status) return;
    previous = status;
    venues.forEach(({ id }, i) => {
      const [ko, en, paper] = fronts[id];
      const closed = id === "cafe" && !open;
      write(2 * i, ko, closed ? "CLOSED  /  07–23" : en, closed ? "#432c34" : paper);
      if (id === "cafe") {
        write(2 * i + 1, closed ? "영업 종료" : "토스트", closed ? "07:00 – 23:00" : state.seated ? "ENJOY YOUR TOAST" : "TOAST  /  TAKE A SEAT", "#58332b");
      } else if (id === "store") {
        const drink = state.item === "yuzu" ? "YUZU" : state.item === "barley" ? "BARLEY TEA" : null;
        write(2 * i + 1, "유자차   ·   보리차", drink ? "PICKUP  ·  " + drink : "YUZU  /  BARLEY TEA", paper);
      } else {
        ctx.save();
        ctx.scale(432 / 768, 1);
        write(2 * i + 1, "우리 동네", state.destination === "tower" ? "CENTRAL TOWER" : fronts[state.destination]?.[1] ?? "LOCAL MAP", paper);
        ctx.restore();
        diagram(2 * i + 1);
      }
    });
    map.needsUpdate = true;
  }
  update();
  return update;
}

// Camera-local geometry sits between the near plane and the collision radius.
// Keep the centre of the screen clear, including on narrow phone canvases.
function mountInspection(camera) {
  const props = new Map();
  for (const item of ["yuzu", "barley", "toast"]) {
    const pieces = [];
    function shape(g, tint, x, y, z) {
      const n = g.attributes.normal, rgb = new Float32Array(n.count * 3);
      const c = new T.Color(tint);
      for (let j = 0; j < n.count; j++) {
        const shade = .72 + .19 * n.getY(j) + .06 * n.getZ(j) - .12 * n.getX(j);
        rgb.set([c.r * shade, c.g * shade, c.b * shade], j * 3);
      }
      g.setAttribute("color", new T.BufferAttribute(rgb, 3));
      pieces.push(g.translate(x, y, z));
    }
    if (item === "toast") {
      // Folded paper tray with a lightly charred crust and a fried egg.
      shape(new T.BoxGeometry(18, .4, 16), ivory, 0, -2, 0);
      for (const s of [-1, 1]) {
        shape(new T.BoxGeometry(.4, 2, 16).rotateZ(-s * .2), ivory, s * 9, -1.1, 0);
        shape(new T.BoxGeometry(18, 1.2, .4), ivory, 0, -1.5, s * 8);
      }
      shape(new T.BoxGeometry(13, 2.5, 12), 0x974620, 0, -.55, 0);
      shape(new T.BoxGeometry(12, .3, 11), 0xefab54, 0, .77, 0);
      shape(new T.CylinderGeometry(4.7, 5, .6, 9).scale(1.1, 1, .93), 0xfff9d9, 0, 1.15, 0);
      shape(new T.SphereGeometry(2.1, 10, 6).scale(1, .55, 1), 0xffac23, .6, 1.52, .3);
      for (let i = 0; i < 6; i++) {
        const a = i * 2.31;
        shape(new T.BoxGeometry(.35, .15, .85).rotateY(a), 0x6d913e, 3.6 * Math.cos(a), 1.5, 3.6 * Math.sin(a));
      }
    } else {
      const citrus = item === "yuzu";
      shape(new T.CylinderGeometry(5, 3.7, 14, 14), ivory, 0, 0, 0);
      shape(new T.CylinderGeometry(4.68, 4.12, 6, 14), citrus ? 0xe88722 : 0x24796c, 0, 0, 0);
      shape(new T.CylinderGeometry(5.2, 5.2, .45, 14), 0xfff3cb, 0, 7.1, 0);
      shape(new T.CylinderGeometry(4.78, 4.78, .08, 14), citrus ? 0xffc540 : 0x974714, 0, 7.33, 0);
      shape(new T.CylinderGeometry(1.55, 1.55, .25, 12).rotateX(Math.PI / 2), ivory, 0, 0, 4.54);
      if (citrus) for (let i = 0; i < 5; i++) {
        const a = i * 2.41;
        shape(new T.BoxGeometry(.38, .12, 1.4).rotateY(a), 0xff8a17, i * .8 * Math.cos(a), 7.42, i * .8 * Math.sin(a));
      }
    }
    const mesh = new T.Mesh(mergeGeometries(pieces), new T.MeshBasicMaterial({ vertexColors: true }));
    for (const part of pieces) part.dispose();
    mesh.name = "Inspect " + item;
    mesh.rotation.set(item === "toast" ? .52 : .14, -.18, -.08);
    mesh.visible = false;
    camera.add(mesh);
    props.set(item, mesh);
  }
  let active;
  return (item) => {
    const next = props.get(item);
    if (next !== active) {
      if (active) active.visible = false;
      active = next;
    }
    if (!active) return;
    const halfHeight = .18 * Math.tan(camera.fov * Math.PI / 360);
    active.position.set(.12 * halfHeight * Math.min(1, camera.aspect), -.42 * halfHeight, -.18);
    active.scale.setScalar(halfHeight * Math.min(.034, camera.aspect * .052));
    active.visible = true;
  };
}
