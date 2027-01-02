// Offline light for Room 03: direct lamps with traced shadows, a sky-lit window
// area, short-range occlusion and a cheap bounce. The result is one linear
// colour per corner. The browser only multiplies it by the atlas.
export const RANGE = 4;

function bvh(tris) {
  const n = tris.length, order = Array.from({ length: n }, (_, i) => i), mid = tris.map((t) => [0, 1, 2].map((k) => (t[0][k] + t[1][k] + t[2][k]) / 3));
  const nodes = [];
  const build = (from, to) => {
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], id = nodes.push({ lo, hi }) - 1;
    for (let i = from; i < to; i++) for (const p of tris[order[i]]) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], p[k]); hi[k] = Math.max(hi[k], p[k]); }
    if (to - from <= 4) { Object.assign(nodes[id], { from, to }); return id; }
    const axis = [0, 1, 2].reduce((a, k) => (hi[k] - lo[k] > hi[a] - lo[a] ? k : a), 0);
    const part = order.slice(from, to).sort((a, b) => mid[a][axis] - mid[b][axis] || a - b);
    for (let i = 0; i < part.length; i++) order[from + i] = part[i];
    const half = (from + to) >> 1; nodes[id].a = build(from, half); nodes[id].b = build(half, to); return id;
  };
  build(0, n);
  const flat = order.map((i) => { const [a, b, c] = tris[i]; return [a, [b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]]]; });
  /** Is anything between o and o + d·max? */
  return (o, d, max) => {
    const inv = d.map((x) => 1 / (Math.abs(x) < 1e-9 ? 1e-9 : x)), stack = [0];
    while (stack.length) {
      const nd = nodes[stack.pop()]; let t0 = 0, t1 = max;
      for (let k = 0; k < 3; k++) { const a = (nd.lo[k] - o[k]) * inv[k], b = (nd.hi[k] - o[k]) * inv[k]; t0 = Math.max(t0, Math.min(a, b)); t1 = Math.min(t1, Math.max(a, b)); }
      if (t0 > t1) continue;
      if (nd.from === undefined) { stack.push(nd.a, nd.b); continue; }
      for (let i = nd.from; i < nd.to; i++) {
        const [a, e, f] = flat[i], px = d[1] * f[2] - d[2] * f[1], py = d[2] * f[0] - d[0] * f[2], pz = d[0] * f[1] - d[1] * f[0], det = e[0] * px + e[1] * py + e[2] * pz;
        if (Math.abs(det) < 1e-10) continue;
        const s = 1 / det, tx = o[0] - a[0], ty = o[1] - a[1], tz = o[2] - a[2], u = (tx * px + ty * py + tz * pz) * s;
        if (u < 0 || u > 1) continue;
        const qx = ty * e[2] - tz * e[1], qy = tz * e[0] - tx * e[2], qz = tx * e[1] - ty * e[0], w = (d[0] * qx + d[1] * qy + d[2] * qz) * s;
        if (w < 0 || u + w > 1) continue;
        const t = (f[0] * qx + f[1] * qy + f[2] * qz) * s;
        if (t > 0.004 && t < max) return true;
      }
    }
    return false;
  };
}
const HEMI = Array.from({ length: 40 }, (_, i) => { const y = 1 - (i + 0.5) / 40, r = Math.sqrt(1 - y * y), a = i * 2.399963; return [Math.cos(a) * r, y, Math.sin(a) * r]; });
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** Light every corner. `lights`: { at:[..points], color, power, range, aim?, cone?, normal? }. */
export function bake(tris, lights, ambient) {
  const blocks = bvh(tris.filter((t) => t.shade && !t.mat.glow).map((t) => t.p)), seen = new Map();
  const shine = (p, n) => {
    const key = [...p, ...n].map((x) => Math.round(x * 500)).join();
    if (seen.has(key)) return seen.get(key);
    const o = p.map((x, k) => x + n[k] * 0.012), out = [0, 0, 0];
    let open = 0, sum = 0;
    const s = Math.abs(n[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], ux = s[1] * n[2] - s[2] * n[1], uy = s[2] * n[0] - s[0] * n[2], uz = s[0] * n[1] - s[1] * n[0], l = Math.hypot(ux, uy, uz), U = [ux / l, uy / l, uz / l], W = [n[1] * U[2] - n[2] * U[1], n[2] * U[0] - n[0] * U[2], n[0] * U[1] - n[1] * U[0]];
    for (const [a, y, c] of HEMI) { const d = [0, 1, 2].map((k) => U[k] * a + n[k] * y + W[k] * c); sum += y; if (!blocks(o, d, 0.9)) open += y; }
    const ao = 0.18 + 0.82 * (open / sum), up = 0.5 + 0.5 * n[1];
    for (let k = 0; k < 3; k++) out[k] += ao * (ambient.sky[k] * up + ambient.ground[k] * (1 - up));
    for (const lamp of lights) {
      let got = 0;
      for (const q of lamp.at) {
        const v = [q[0] - o[0], q[1] - o[1], q[2] - o[2]], dist = Math.hypot(...v), d = v.map((x) => x / dist);
        if (dist > lamp.range) continue;
        // Wrap a little, so curved cloth and leaves do not break into bands.
        const wrap = lamp.wrap ?? 0.08, face = (dot(n, d) + wrap) / (1 + wrap);
        if (face <= 0) continue;
        let gain = 1;
        if (lamp.normal) gain *= Math.max(0, -dot(lamp.normal, d));
        if (lamp.aim) { const c = -dot(lamp.aim, d), [inner, outer] = lamp.cone; gain *= Math.max(lamp.spill ?? 0, Math.min(1, Math.max(0, (c - outer) / (inner - outer)))); }
        if (gain <= 0 || blocks(o, d, dist - (lamp.skin ?? 0.03))) continue;
        const cut = (1 - (dist / lamp.range) ** 4) ** 2;
        got += (face * gain * cut) / (dist * dist + (lamp.soft ?? 0.05));
      }
      got *= lamp.power / lamp.at.length;
      for (let k = 0; k < 3; k++) out[k] += got * lamp.color[k];
    }
    seen.set(key, out); return out;
  };
  for (const t of tris) {
    const [a, b, c] = t.p, e = b.map((x, k) => x - a[k]), f = c.map((x, k) => x - a[k]);
    const g = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], avg = [0, 1, 2].map((k) => t.n[0][k] + t.n[1][k] + t.n[2][k]);
    if (dot(g, avg) < 0) { t.p.reverse(); t.n.reverse(); t.uv.reverse(); }
    // Pull each sample toward the middle of its face: corners sit on other surfaces.
    const m = [0, 1, 2].map((k) => (a[k] + b[k] + c[k]) / 3);
    t.rgb = t.p.map((p, i) => {
      const { tint, glow } = t.mat;
      if (glow) return tint.map((x) => Math.min(RANGE, x * glow));
      const pull = Math.min(0.12, 0.02 / Math.max(0.02, Math.hypot(p[0] - m[0], p[1] - m[1], p[2] - m[2])));
      const n = t.n[i], q = p.map((x, k) => x + (m[k] - x) * pull);
      let e1 = shine(q, n);
      if (t.mat.thin) { const back = shine(q, n.map((x) => -x)); e1 = e1.map((x, k) => Math.max(x, back[k] * 0.75) * 0.8 + back[k] * 0.2); }
      return tint.map((x, k) => Math.min(RANGE, x * e1[k]));
    });
  }
  // Neighbouring faces that share a corner, a normal and an atlas point share one
  // colour. That removes facet noise and lets the writer index the mesh.
  const joined = new Map();
  for (const t of tris) t.p.forEach((p, i) => {
    const key = [...p.map((x) => Math.round(x * 4000)), ...t.n[i].map((x) => Math.round(x * 24)), ...t.uv[i].map((x) => Math.round(x * 4096)), ...t.mat.tint.map((x) => Math.round(x * 999)), t.part].join();
    const sum = joined.get(key) ?? joined.set(key, [0, 0, 0, 0]).get(key);
    for (let k = 0; k < 3; k++) sum[k] += t.rgb[i][k]; sum[3]++; (t.join ??= [])[i] = sum;
  });
  for (const t of tris) t.rgb = t.join.map(([r, g, b, n]) => [r / n, g / n, b / n]);
  return shine;
}
