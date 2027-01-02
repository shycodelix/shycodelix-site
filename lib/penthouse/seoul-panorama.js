// R-477: what the lounge and hall glass look out on, in the manner of the
// Room 03 vista: an original, fictional Seoul. Low roofs, ranks of slab
// apartments, a river with a bridge, a far bank, hills and one hill tower.
// Scenery only. One mesh and one draw call, with a night and a day colour for
// each vertex. Windows are drawn in the shader, so they cost no triangles.
import { BufferGeometry, Color, Float32BufferAttribute, Mesh, ShaderMaterial } from "three";

/** `river` is the distance from home, north or west, where the water begins and ends. */
export const PANORAMA = Object.freeze({ ground: -4.7, river: [35, 44], edge: 62 });
const linear = (h) => new Color(h).toArray();
const roll = (i) => { const a = Math.sin(i * 91.17 + 2.3) * 2437.5453; return a - Math.floor(a); };
const mix = (a, b, t) => a.map((x, k) => x + (b[k] - x) * t);

export function panoramaData() {
  const position = [], night = [], day = [], pane = [], index = [], blocks = [], { ground, river: [near, bank], edge } = PANORAMA;
  const haze = { night: linear(0x3d4474), day: linear(0xa4b0b8) };
  const air = (c, x, z, when) => mix(c, haze[when], Math.min(.8, Math.max(0, (Math.hypot(x, z) - 16) / 62)));
  const each = (c) => Array.isArray(c[0]) ? c : [c, c, c, c];
  /** `cells` counts windows across and up; the seed picks which are lit. Zero means a plain face. */
  function quad(corners, n, d, cells = [0, 0], seed = 0) {
    const first = position.length / 3, ns = each(n), ds = each(d), uv = [[0, 0], [cells[0], 0], [cells[0], cells[1]], [0, cells[1]]];
    corners.forEach((p, i) => { position.push(...p); night.push(...air(ns[i], p[0], p[2], "night")); day.push(...air(ds[i], p[0], p[2], "day")); pane.push(uv[i][0], uv[i][1], cells[0] ? seed : 0); });
    index.push(first, first + 1, first + 2, first, first + 2, first + 3);
  }
  const lit = (corners, n, d = n) => { const first = position.length / 3; for (const p of corners) { position.push(...p); night.push(...n); day.push(...air(d, p[0], p[2], "day")); pane.push(0, 0, 0); } index.push(first, first + 1, first + 2, first, first + 2, first + 3); };
  /** South and east faces look at the apartment; the roof is seen from above. */
  function block(x, z, w, d, h, wall, roof, { from = ground, windows = 0, seed = 1, solid = true } = {}) {
    const [x0, x1, z0, z1, y0, y1] = [x - w / 2, x + w / 2, z - d / 2, z + d / 2, from, from + h], tone = (c, k) => c.map((v) => v * k), foot = (c, k) => [tone(c, k * .6), tone(c, k * .6), tone(c, k), tone(c, k)];
    const grid = (wide) => windows ? [Math.max(2, Math.round(wide / windows)), Math.max(2, Math.round(h / (windows * 1.15)))] : [0, 0];
    quad([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], foot(wall[0], 1), foot(wall[1], .95), grid(w), seed);
    quad([[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], foot(wall[0], .78), foot(wall[1], .8), grid(d), seed + .37);
    quad([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], foot(wall[0], .6), foot(wall[1], .62), grid(d), seed + .61);
    quad([[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], roof[0], roof[1]);
    if (solid) blocks.push({ x, z, w, d, h: from - ground + h });
  }
  const pair = (a, b) => [linear(a), linear(b)];
  const brick = [pair(0x54393a, 0x9c6a54), pair(0x3c4150, 0xb5aa9a), pair(0x4b4147, 0xc2b29a), pair(0x39404e, 0x8d8a86)], roofs = [pair(0x24443f, 0x4f8a6a), pair(0x33353f, 0x9a968c), pair(0x24443f, 0x58927a)], slab = [pair(0x343c5c, 0xd3c9b8), pair(0x3d4464, 0xaaa59c), pair(0x3f3c58, 0xbfae94)];

  // Two banks around a bend of water. The live water plane lies just below.
  const land = (x0, x1, z0, z1, n, d) => quad([[x0, ground, z1], [x1, ground, z1], [x1, ground, z0], [x0, ground, z0]], linear(n), linear(d));
  land(-near, 42, -near, -8.6, 0x1c2236, 0x84857c); land(-near, -9.4, -8.6, 42, 0x1c2236, 0x84857c); land(-84, 42, -84, -bank, 0x2a3156, 0x9aa69f); land(-84, -bank, -bank, 42, 0x2a3156, 0x9aa69f);
  // Streets: warm lines of lamps running away between the roofs.
  for (const s of [-27, -13.2, .4, 14.2, 28]) for (let r = 15.4; r < near - 1; r += 2.3) for (const o of [-.34, .34]) {
    for (const [x, z] of [[s + o, -r], [-r, s + o + 1]]) if (x > -near + 1 && (z < -15.2 || x < -12)) { const y = ground + .5; lit([[x - .06, y, z], [x + .06, y, z], [x + .06, y + .12, z], [x - .06, y + .12, z]], [1, .7, .34], linear(0xb9b5aa)); lit([[x - .5, ground + .012, z + .7], [x + .5, ground + .012, z + .7], [x + .5, ground + .012, z - .7], [x - .5, ground + .012, z - .7]], [.3, .19, .11], linear(0x8f8c83)); }
  }

  let s = 1;
  /** Runs along the north side (`way` 0) or the west side (`way` 1), `r` out from home. */
  const put = (way, along, r, w, d, h, ...rest) => way ? block(-r, along, d, w, h, ...rest) : block(along, -r, w, d, h, ...rest);
  for (const way of [0, 1]) {
    // Near roofs stay below the sill: tanks, stair heads and green waterproofing.
    for (let row = 0; row < 3; row++) for (let a = way ? -11 + row : -33 + row; a < 32; s++) {
      const w = 2 + roll(s) * 1.9, d = 1.9 + roll(s + .1) * .9, h = 1.5 + roll(s + .2) * 2.1 + row * .5, r = (way ? 14.6 : 17.4) + row * 3.3, key = Math.floor(roll(s + .4) * 4), top = ground + h;
      if (way || a < 32) { put(way, a + w / 2, r, w, d, h, brick[key], roofs[key % 3], { windows: .46, seed: s }); const spot = (o, q, ww, dd, hh, c) => put(way, a + w * o, r + q, ww, dd, hh, c, c, { from: top, solid: false }); if (roll(s + .6) < .7) spot(.3, -.3, .6, .6, .5, pair(0x3e3f50, 0xb9b0a0)); if (roll(s + .7) < .5) spot(.72, .25, .42, .42, .44, pair(0x40648a, 0x5f93b8)); }
      // A few upright shop signs, as glowing strips on a street corner.
      if (roll(s + .9) < .3) { const c = [[1, .32, .36], [.3, .85, .8], [1, .66, .25], [.45, .6, 1]][s % 4], y = top - 1.25; if (way) lit([[-r + d / 2 + .05, y, a + .3], [-r + d / 2 + .05, y, a + .08], [-r + d / 2 + .05, y + 1, a + .08], [-r + d / 2 + .05, y + 1, a + .3]], c, linear(0xb0a89c)); else lit([[a + .08, y, -r + d / 2 + .05], [a + .3, y, -r + d / 2 + .05], [a + .3, y + 1, -r + d / 2 + .05], [a + .08, y + 1, -r + d / 2 + .05]], c, linear(0xb0a89c)); }
      a += w + .35 + roll(s + .8) * .8;
    }
    // Slab apartments in ranks, numbered on the gable, with a few taller towers.
    for (let a = way ? -19 : -31, k = 0; a < 33; k++, s++) { const w = 4.4 + roll(s) * 2.6, h = 4.4 + roll(s + .3) * 4.8, r = 28 + roll(s + .2) * 4; put(way, a + w / 2, r, w, 1.7, h, slab[k % 3], pair(0x2c3352, 0xb2aca2), { windows: .5, seed: s }); put(way, a + w * .7, r, .9, .8, .6, slab[k % 3], slab[k % 3], { from: ground + h, solid: false }); a += w + 2.2 + roll(s + .5) * 5.4; }
    // The far bank: three ranks that fade into the haze.
    for (let rank = 0; rank < 3; rank++) for (let a = -58 + rank; a < 40; s++) { const w = 2.2 + roll(s) * 2.8, tall = roll(s + .4) > .86, h = 2.8 + rank + roll(s + .3) * 4 + (tall ? 5 : 0), r = bank + 2.6 + rank * 4.2 + roll(s + .2) * 1.4; if (!(way && a < -bank - 12)) put(way, a + w / 2, r, w, 1.8, h, slab[s % 3], pair(0x2c3352, 0xb2aca2), { windows: .56, seed: s }); if (tall) { const [x, z] = way ? [-r + .95, a + w / 2] : [a + w / 2, -r + .95], y = ground + h; lit([[x - .09, y, z], [x + .09, y, z], [x + .09, y + .2, z], [x - .09, y + .2, z]], [1, .2, .14], linear(0xa09a98)); } a += w + .5 + roll(s + .5) * 1.4; }
  }
  // A low bridge across the northern reach, a light on every pier.
  const deck = pair(0x6a6f94, 0xb9b8b0), bx = 12; block(bx, -(near + bank) / 2, 1.1, bank - near + 1.5, .3, deck, deck, { from: ground + 1.3, solid: false });
  for (let z = near + .6; z < bank; z += 2.1) { block(bx, -z, .5, .4, 1.3, deck, deck, { solid: false }); for (const o of [-.5, .5]) lit([[bx + o - .05, ground + 2, -z], [bx + o + .05, ground + 2, -z], [bx + o + .05, ground + 2.12, -z], [bx + o - .05, ground + 2.12, -z]], [1, .76, .42], linear(0xc9c5ba)); }
  // Lights of the far bank, drawn down into the water.
  for (let k = 0; k < 46; k++) { const a = -34 + k * 1.55 + roll(k + 900), long = 1.4 + roll(k + 901) * 3.6, c = mix([.34, .2, .1], [.13, .2, .3], roll(k + 902) > .7 ? 1 : 0), y = -4.8, q = bank - .1; lit([[a, y, -q + long], [a + .2, y, -q + long], [a + .2, y, -q], [a, y, -q]], c, linear(0x8ca9b4)); if (a > -30) lit([[-q + long, y, a + .2], [-q + long, y, a], [-q, y, a], [-q, y, a + .2]], c, linear(0x8ca9b4)); }

  // Hills behind everything, then the tower on the highest shoulder.
  const ridge = (t, l) => (l ? 4.2 : 5.6) + 4.6 * Math.exp(-(((t - .62) / .2) ** 2)) * (l ? .5 : 1) + 1.3 * Math.sin(t * 9 + l) + .5 * Math.sin(t * 31 + l * 2), ring = (t, r) => { const a = Math.PI * (.93 + t * .86); return [Math.cos(a) * r, Math.sin(a) * r]; };
  for (const [l, r, n, d] of [[0, edge, 0x2e3763, 0x93a6a4], [1, edge - 2.4, 0x262e55, 0x7f9790]]) for (let i = 0; i < 48; i++) { const [a, b] = [i / 48, (i + 1) / 48], [p, q] = [ring(a, r), ring(b, r)]; quad([[p[0], ground, p[1]], [q[0], ground, q[1]], [q[0], ground + ridge(b, l), q[1]], [p[0], ground + ridge(a, l), p[1]]], [linear(0x414876), linear(0x414876), linear(n), linear(n)], linear(d)); }
  const [tx, tz] = ring(.62, edge - .4), ty = ground + ridge(.62, 0) - .3, len = Math.hypot(tx, tz), side = [-tz / len, tx / len];
  // The same tower as on the street: two leaning legs under square lantern rooms.
  const plate = (y0, y1, w0, w1, n, d, from = 0, to = from) => { const at = (y, o) => [tx + side[0] * o, ty + y, tz + side[1] * o]; lit([at(y0, from - w0), at(y0, from + w0), at(y1, to + w1), at(y1, to - w1)], n, d); };
  const steel = linear(0x7c83b4), pale = linear(0x98a4ac), amber = [1, .68, .3]; for (const o of [-1, 1]) plate(-.5, 3.9, .17, .11, steel, pale, o * .95, o * .2);
  plate(1.7, 1.86, .6, .58, steel, pale); plate(3.7, 3.92, .42, .68, steel, pale); plate(3.92, 4.66, .48, .48, amber, pale); plate(4.66, 4.82, .7, .62, steel, pale); plate(4.82, 5.4, .36, .36, amber, pale); plate(5.4, 5.56, .52, .44, steel, pale); plate(5.56, 7.3, .07, .02, steel, pale); plate(7.3, 7.48, .08, .08, [1, .22, .15], pale);
  return { position, night, day, pane, index, blocks };
}

export function mountPanorama(scene) {
  const data = panoramaData(), geometry = new BufferGeometry();
  for (const name of ["position", "night", "day", "pane"]) geometry.setAttribute(name, new Float32BufferAttribute(data[name], 3));
  geometry.setIndex(data.index);
  const material = new ShaderMaterial({
    side: 2, fog: false, uniforms: { sun: { value: 0 } },
    vertexShader: `attribute vec3 night,day,pane; uniform float sun; varying vec3 ink; varying vec2 cell; varying float deep; flat varying float seed;
      void main(){ ink=mix(night,day,sun); cell=pane.xy; seed=pane.z; deep=length(position.xz); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform float sun; varying vec3 ink; varying vec2 cell; varying float deep; flat varying float seed;
      float hash(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*437.5453); }
      void main(){
        vec3 c=ink;
        if(seed>0.){
          // Panes sharpen up close and melt to their average before they shimmer.
          vec2 f=fract(cell),w=max(fwidth(cell),vec2(1e-4)),lo=smoothstep(vec2(.2,.24)-w,vec2(.2,.24)+w,f),hi=1.-smoothstep(vec2(.8,.78)-w,vec2(.8,.78)+w,f);
          float fine=1.-smoothstep(.45,1.1,max(w.x,w.y)),glass=mix(.33,lo.x*lo.y*hi.x*hi.y,fine);
          vec2 id=floor(cell)+floor(seed*7.)+.5; float a=hash(id),b=hash(id+9.7),on=step(.7,a);
          vec3 warm=mix(vec3(1.,.58,.24),vec3(1.,.8,.5),b); if(b>.86)warm=vec3(.5,.72,.95);
          float fade=clamp(1.15-deep/75.,.3,1.);
          vec3 dark=mix(ink*.42,vec3(.3,.37,.42),sun),lamp=warm*(.2+.46*b*b)*fade;
          c=mix(c,mix(dark,lamp,mix(.27,on,fine)*(1.-sun)),glass);
        }
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new Mesh(geometry, material); mesh.name = "Seoul from the lounge glass"; mesh.frustumCulled = false; mesh.renderOrder = 1; scene.add(mesh);
  return mesh;
}
