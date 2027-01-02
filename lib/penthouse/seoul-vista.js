// What Room 03's window looks at: an original, fictional stretch of Seoul.
// Low roofs, slab apartments, a narrow band of river under a low bridge, a far
// shore and one small off-centre tower against open sky. Scenery only: nothing
// here is walkable or solid. One mesh, one draw call, one colour set per hour.
import { BufferGeometry, Color, Float32BufferAttribute, Mesh, ShaderMaterial } from "three";

export const VISTA = Object.freeze({ near: 11, river: [47, 55], bridge: 51, shore: 58, sky: 84, ground: -4.6, water: -4.3, span: [-62, 84] });
const linear = (h) => new Color(h).toArray();
const roll = (i) => { const a = Math.sin(i * 127.13 + 4.7) * 43758.5453; return a - Math.floor(a); };
const mix = (a, b, t) => a.map((x, k) => x + (b[k] - x) * t);

export function vistaData() {
  const position = [], night = [], day = [], drift = [], index = [];
  const haze = { night: linear(0x34406a), day: linear(0x98a6ae) };
  const far = (c, x, when) => mix(c, haze[when], Math.min(0.82, Math.max(0, (x - 14) / 66)));
  function quad(corners, n, d, run = 0) {
    const at = position.length / 3;
    corners.forEach((p, i) => { position.push(...p); night.push(...(Array.isArray(n[0]) ? n[i] : n)); day.push(...(Array.isArray(d[0]) ? d[i] : d)); drift.push(run); });
    index.push(at, at + 1, at + 2, at, at + 2, at + 3);
  }
  // Faces the window can see: west, the two flanks and the roof.
  function block(x, y0, z, w, h, d, n, dd, roof) {
    const x0 = x - w / 2, x1 = x + w / 2, z0 = z - d / 2, z1 = z + d / 2, y1 = y0 + h;
    const shade = (c, k, when) => far(c.map((v) => v * k), x, when), foot = (k) => [shade(n, k * 0.62, "night"), shade(n, k * 0.62, "night"), shade(n, k, "night"), shade(n, k, "night")];
    quad([[x0, y0, z1], [x0, y0, z0], [x0, y1, z0], [x0, y1, z1]].reverse(), foot(1).reverse(), shade(dd, 0.86, "day"));
    quad([[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]].reverse(), shade(n, 0.72, "night"), shade(dd, 1.08, "day"));
    quad([[x1, y0, z1], [x0, y0, z1], [x0, y1, z1], [x1, y1, z1]].reverse(), shade(n, 0.62, "night"), shade(dd, 0.66, "day"));
    quad([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]].reverse(), shade(roof?.[0] ?? n, 1, "night"), shade(roof?.[1] ?? dd, 1, "day"));
  }
  const lights = [0xffc37a, 0xffb061, 0xffd9a0, 0xa9c8e8, 0xf0e2c0].map(linear), dark = linear(0x141a2c), glassDay = linear(0x6f8088);
  function lamp(x, y, z, h, w, i, chance) {
    const on = roll(i) < chance, c = on ? lights[Math.floor(roll(i + 0.5) * lights.length)].map((v) => v * (0.2 + 0.55 * roll(i + 0.2))) : dark;
    quad([[x, y, z + w / 2], [x, y + h, z + w / 2], [x, y + h, z - w / 2], [x, y, z - w / 2]], far(c, on ? 14 + (x - 14) * 0.42 : x, "night"), far(glassDay, x, "day"));
  }

  const { ground, water, span: [z0, z1], river, bridge, shore, sky } = VISTA;
  // Sky: an arc of open air. Night keeps a warm city line, day a pale one.
  const bands = [[-9, 0x5a4a63, 0xc9ac8c], [1.5, 0x55507a, 0xc4b09b], [6, 0x3a4680, 0x9db3bd], [16, 0x20305f, 0x7fa5bf], [34, 0x121d42, 0x5a90ba], [62, 0x0a1230, 0x3f7bb0]];
  const ring = (i, y) => { const a = -1.2 + (2.4 * i) / 14; return [Math.cos(a) * sky, y, Math.sin(a) * sky + 5]; };
  for (let i = 0; i < 14; i++) for (let j = 1; j < bands.length; j++) {
    const [a, b] = [bands[j - 1], bands[j]], n = [linear(a[1]), linear(a[1]), linear(b[1]), linear(b[1])], d = [linear(a[2]), linear(a[2]), linear(b[2]), linear(b[2])];
    quad([ring(i, a[0]), ring(i + 1, a[0]), ring(i + 1, b[0]), ring(i, b[0])], n, d);
  }
  // Land on both sides, then the river between them.
  const flat = (a, b, y, n, d) => quad([[a, y, z1], [b, y, z1], [b, y, z0], [a, y, z0]], [n[0], n[1], n[1], n[0]].map(linear), [d[0], d[1], d[1], d[0]].map(linear));
  flat(9.4, river[0], ground, [0x10141f, 0x1c2238], [0x77786f, 0x9aa09b]); flat(river[1], sky, ground, [0x202846, 0x34406a], [0x9aa69f, 0xbdc6c8]);
  flat(river[0] - 1, river[1] + 3, water, [0x26375f, 0x47507e], [0x5f8292, 0x8ca9b4]);

  // Neighbouring roofs: green waterproofing, water tanks, stair heads, vents.
  let s = 1;
  for (let row = 0; row < 4; row++) for (let z = -16 + row * 1.7; z < 34; ) {
    const w = 2.6 + roll(s) * 2.6, d = 2.4 + roll(s + 0.1) * 2.6, h = 1.5 + roll(s + 0.2) * 2.2 - row * 0.1, x = 13 + row * 4.8 + roll(s + 0.3) * 1.2, y = ground;
    const wall = [[0x2b2a35, 0xa8917c], [0x24303a, 0xb7ab98], [0x3a2b2c, 0x9c6f58], [0x2a2f3c, 0xc9bda6]][Math.floor(roll(s + 0.4) * 4)].map(linear), green = roll(s + 0.5) < 0.62;
    block(x, y, z + d / 2, w, h, d * 0.92, wall[0], wall[1], (green ? [0x1c3a36, 0x4f8a6a] : [0x282a33, 0x9a968c]).map(linear));
    if (roll(s + 0.6) < 0.7) block(x + w * 0.2, y + h, z + d * 0.35, 0.9, 0.85, 0.9, linear(0x32333f), linear(0xb9b0a0));
    if (roll(s + 0.7) < 0.55) block(x - w * 0.22, y + h, z + d * 0.66, 0.6, 0.55, 0.6, linear(0x3b5a78), linear(0x5f93b8));
    for (let i = 0; i < 3; i++) lamp(x - w / 2 - 0.02, y + h - 0.75 - (i === 2 ? 0.85 : 0), z + d * (0.25 + 0.42 * (i % 2)), 0.34, 0.4, s * 9 + i, 0.5);
    z += d + 0.25 + roll(s + 0.8) * 0.9; s++;
  }
  // Slab apartments in repeated ranks: the long lit grids of a Seoul evening.
  for (const [n, [x, z, w, d, h]] of [[33, -17, 2.4, 9.5, 9.6], [36, -4.5, 2.4, 9, 7.4], [38, 15.5, 2.4, 7.5, 8.6], [34, 26.5, 2.4, 9, 10.4], [35, 40, 2.4, 9, 12.4], [43, -26, 2.4, 9, 11.4], [43.5, 3.6, 2.4, 4.4, 6.4], [43, 33, 2.4, 5, 11.6], [41, 52, 2.6, 10, 11]].entries()) {
    const c = [[0x222a44, 0xd3c9b8], [0x28304a, 0x99948b], [0x262a3e, 0xb0a48c]][n % 3].map(linear);
    block(x, ground, z, w, h, d, c[0], c[1], [0x1b2138, 0xb2aca2].map(linear)); block(x, ground + h, z + d * 0.2, 1.2, 0.8, 1.3, c[0], c[1]);
    for (let y = 0.8; y < h - 0.7; y += 0.92) for (let k = 0; k < Math.floor(d / 1.05); k++) lamp(x - w / 2 - 0.03, ground + y, z - d / 2 + 0.75 + k * 1.05, 0.34, 0.5, n * 997 + y * 61 + k * 7, 0.38);
  }
  // A low bridge. Its piers stand apart, so water and light show between them.
  const deck = [0x4a5273, 0xb9b8b0].map(linear); block(bridge, water + 1.5, 11, 1.2, 0.34, z1 - z0, deck[0], deck[1]);
  for (let z = z0 + 6; z < z1; z += 8.4) { block(bridge, water, z, 0.7, 1.5, 0.75, linear(0x39415f), linear(0xa19f98)); quad([[bridge - 0.72, water + 2.55, z + 0.09], [bridge - 0.72, water + 2.75, z + 0.09], [bridge - 0.72, water + 2.75, z - 0.09], [bridge - 0.72, water + 2.55, z - 0.09]], linear(0xffcf8c), linear(0xb9b8b0)); quad([[bridge - 2.9, water + 0.02, z + 0.16], [bridge - 1.2, water + 0.02, z + 0.16], [bridge - 1.2, water + 0.02, z - 0.16], [bridge - 2.9, water + 0.02, z - 0.16]], linear(0x9a7a68), linear(0x9db7c0)); }
  for (let i = 0; i < 22; i++) { const out = i % 2, z = z0 + ((i + roll(i + 40) * 0.7) / 22) * (z1 - z0), y = water + 1.93 + out * 0.03, x = bridge - 0.66 + out * 0.01; quad([[x, y, z + 0.16], [x, y + 0.13, z + 0.16], [x, y + 0.13, z - 0.16], [x, y, z - 0.16]], linear(out ? 0xff5a43 : 0xffe9c4), linear(out ? 0x8b4a42 : 0x5d646a), out ? -2.1 : 2.6); }
  // Far shore: hazy blocks, a wooded rise and a tower no one will mistake for the subject.
  for (let i = 0; i < 40; i++) { const z = z0 + (i + roll(i + 70) * 0.6) * ((z1 - z0) / 40), h = 3 + roll(i + 71) * 5.6, x = shore + 2 + roll(i + 72) * 8; block(x, ground, z, 2.2, h, 2 + roll(i + 73) * 1.4, linear(0x2a335a), linear(0xb4b6b4)); for (let k = 0; k < 3; k++) lamp(x - 1.13, ground + 1 + roll(i * 7 + k) * (h - 1.6), z - 0.7 + k * 0.7, 0.34, 0.34, i * 31 + k + 5000, 0.62); }
  const ridge = (z) => 8.4 * Math.exp(-(((z - 33) / 17) ** 2)) + 3.2 * Math.exp(-(((z - 4) / 24) ** 2)) + 0.5 * Math.sin(z * 0.6);
  for (let z = z0; z < z1; z += 4) { const p = (q, y) => [73, y, q], a = ridge(z), b = ridge(z + 4), n = [0x2b3560, 0x222c55].map(linear), d = [0x9fb0ac, 0x86a094].map(linear); quad([p(z, ground), p(z + 4, ground), p(z + 4, ground + 1 + b), p(z, ground + 1 + a)].reverse(), [n[1], n[1], n[0], n[0]], [d[1], d[1], d[0], d[0]]); }
  const tz = 30, ty = ground + ridge(tz) + 0.6, steel = [linear(0x59639a), linear(0xa3adb2)];
  const slat = (y, h, low, high, from, to, glow) => { const x = 72; quad([[x, ty + y, tz + from + low], [x, ty + y + h, tz + to + high], [x, ty + y + h, tz + to - high], [x, ty + y, tz + from - low]], glow ? linear(0xffc271) : steel[0], steel[1]); };
  for (const o of [-1, 1]) slat(-0.4, 3.5, 0.15, 0.1, o * 0.85, o * 0.18);
  for (const [y, h, w, glow] of [[1.4, 0.14, 0.52], [3, 0.2, 0.62], [3.2, 0.62, 0.42, 1], [3.82, 0.16, 0.6], [3.98, 0.5, 0.31, 1], [4.48, 0.14, 0.44], [4.62, 2.08, 0.05]]) slat(y, h, w, w, 0, 0, glow);
  quad([[71.9, ty + 6.7, tz + 0.12], [71.9, ty + 6.94, tz + 0.12], [71.9, ty + 6.94, tz - 0.12], [71.9, ty + 6.7, tz - 0.12]], linear(0xff6a4d), steel[1]);
  return { position, night, day, drift, index };
}

export function mountVista(scene) {
  const { position, night, day, drift, index } = vistaData(), geometry = new BufferGeometry();
  for (const [name, list, size] of [["position", position, 3], ["night", night, 3], ["day", day, 3], ["drift", drift, 1]]) geometry.setAttribute(name, new Float32BufferAttribute(list, size));
  geometry.setIndex(index);
  const material = new ShaderMaterial({
    side: 2, fog: false,
    uniforms: { sun: { value: 0 }, elapsed: { value: 0 }, span: { value: VISTA.span } },
    vertexShader: `attribute vec3 night,day; attribute float drift; uniform float sun,elapsed; uniform vec2 span; varying vec3 ink,spot;
      void main(){ vec3 p=position; if(drift!=0.)p.z=span.x+mod(p.z-span.x+elapsed*drift,span.y-span.x); ink=mix(night,day,sun); spot=p; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`,
    // Seen only through the opening in the east wall (x = 9), never round the
    // building through the lounge glass.
    fragmentShader: `varying vec3 ink,spot; void main(){
      vec3 at=mix(cameraPosition,spot,(9.-cameraPosition.x)/(spot.x-cameraPosition.x));
      if(at.y<.9||at.y>2.64||at.z<4.7||at.z>7.5)discard;
      gl_FragColor=vec4(ink,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  });
  const mesh = new Mesh(geometry, material);
  mesh.name = "Seoul through the Room 03 window"; mesh.frustumCulled = false; mesh.renderOrder = -0.5; // over the shared sky, under the room
  mesh.visible = false;
  scene.add(mesh);
  return mesh;
}
